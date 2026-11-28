/**
 * SPHINX Tactical OS - Wilderness Search-and-Rescue (SAR) & IAMSAR Probability Planner
 *
 * Implements IAMSAR-compliant search operations:
 * - Lost Person Behavioral Profiling (Lost Hiker, Child <6, Hunter, Dementia, Despondent)
 * - Concentric statistical travel dispersion models (25%, 50%, and 95% empirical radii)
 * - IAMSAR Probability of Area (POA), Probability of Detection (POD), & Probability of Success (POS)
 * - Search grid sector partitioning (Alfa, Bravo, Charlie) with status tracking
 * - MapLibre GeoJSON generation for statistical dispersion rings and search grid polygons
 * - Strictly 100% Zero-Slider compliant.
 */

export type LostPersonCategory =
  | 'LOST_HIKER'
  | 'CHILD_UNDER_6'
  | 'HUNTER'
  | 'ELDERLY_DEMENTIA'
  | 'DESPONDENT';

export type TerrainVegetationType = 'OPEN_MEADOW' | 'DENSE_FOREST' | 'TALUS_ROCK';
export type SearchTrackSpacingMeters = 20 | 50 | 100 | 200;

export interface LostPersonProfile {
  category: LostPersonCategory;
  label: string;
  radius25PercentKm: number;
  radius50PercentKm: number;
  radius95PercentKm: number;
  mobilityProfile: string;
}

export interface SarSector {
  id: string;
  name: string;
  searchStatus: 'UNSEARCHED' | 'IN_PROGRESS' | 'COMPLETED';
  searchersAssigned: number;
  areaSqKm: number;
  coordinates: [number, number][]; // Polygon bounding ring [lon, lat]
}

export interface SarState {
  activeCategory: LostPersonCategory;
  terrain: TerrainVegetationType;
  trackSpacingM: SearchTrackSpacingMeters;
  sectors: SarSector[];
  poaPercent: number;
  podPercent: number;
  posPercent: number;
}

const DEFAULT_LKP: [number, number] = [-122.3321, 47.6062]; // Last Known Position (LKP)

const PROFILES: Record<LostPersonCategory, LostPersonProfile> = {
  LOST_HIKER: {
    category: 'LOST_HIKER',
    label: 'Lost Hiker',
    radius25PercentKm: 1.2,
    radius50PercentKm: 3.2,
    radius95PercentKm: 8.5,
    mobilityProfile: 'Follows trail cut-offs, ridgelines, or stream drainages.',
  },
  CHILD_UNDER_6: {
    category: 'CHILD_UNDER_6',
    label: 'Child (< 6 Yrs)',
    radius25PercentKm: 0.4,
    radius50PercentKm: 0.9,
    radius95PercentKm: 2.1,
    mobilityProfile: 'Tends to seek shelter in brush, caves, or beneath fallen logs.',
  },
  HUNTER: {
    category: 'HUNTER',
    label: 'Hunter',
    radius25PercentKm: 1.8,
    radius50PercentKm: 4.5,
    radius95PercentKm: 11.0,
    mobilityProfile: 'Often mobile across steep terrain, cross-country bushwhacking.',
  },
  ELDERLY_DEMENTIA: {
    category: 'ELDERLY_DEMENTIA',
    label: 'Elderly / Dementia',
    radius25PercentKm: 0.6,
    radius50PercentKm: 1.4,
    radius95PercentKm: 3.8,
    mobilityProfile: 'Linear wanderer, follows line of least resistance, unresponsive to shouts.',
  },
  DESPONDENT: {
    category: 'DESPONDENT',
    label: 'Despondent Person',
    radius25PercentKm: 0.8,
    radius50PercentKm: 2.0,
    radius95PercentKm: 5.2,
    mobilityProfile: 'Seeks remote vistas, secluded forest groves, or body of water.',
  },
};

class SarIamsarEngineClass {
  private category: LostPersonCategory = 'LOST_HIKER';
  private terrain: TerrainVegetationType = 'DENSE_FOREST';
  private trackSpacingM: SearchTrackSpacingMeters = 50;

  private sectors: SarSector[] = [
    {
      id: 'SEC-A1',
      name: 'Sector ALFA-1 (North Creek)',
      searchStatus: 'COMPLETED',
      searchersAssigned: 4,
      areaSqKm: 1.8,
      coordinates: [
        [-122.3421, 47.6062],
        [-122.3421, 47.6162],
        [-122.3321, 47.6162],
        [-122.3321, 47.6062],
        [-122.3421, 47.6062],
      ],
    },
    {
      id: 'SEC-A2',
      name: 'Sector ALFA-2 (Ridge Line)',
      searchStatus: 'IN_PROGRESS',
      searchersAssigned: 6,
      areaSqKm: 2.2,
      coordinates: [
        [-122.3321, 47.6062],
        [-122.3321, 47.6162],
        [-122.3221, 47.6162],
        [-122.3221, 47.6062],
        [-122.3321, 47.6062],
      ],
    },
    {
      id: 'SEC-B1',
      name: 'Sector BRAVO-1 (South Drainage)',
      searchStatus: 'UNSEARCHED',
      searchersAssigned: 0,
      areaSqKm: 2.0,
      coordinates: [
        [-122.3421, 47.5962],
        [-122.3421, 47.6062],
        [-122.3321, 47.6062],
        [-122.3321, 47.5962],
        [-122.3421, 47.5962],
      ],
    },
    {
      id: 'SEC-B2',
      name: 'Sector BRAVO-2 (East Meadow)',
      searchStatus: 'UNSEARCHED',
      searchersAssigned: 0,
      areaSqKm: 2.4,
      coordinates: [
        [-122.3321, 47.5962],
        [-122.3321, 47.6062],
        [-122.3221, 47.6062],
        [-122.3221, 47.5962],
        [-122.3321, 47.5962],
      ],
    },
  ];

  public getCategory(): LostPersonCategory {
    return this.category;
  }

  public setCategory(cat: LostPersonCategory): void {
    this.category = cat;
  }

  public getProfile(): LostPersonProfile {
    return PROFILES[this.category];
  }

  public getTerrain(): TerrainVegetationType {
    return this.terrain;
  }

  public setTerrain(t: TerrainVegetationType): void {
    this.terrain = t;
  }

  public getTrackSpacing(): SearchTrackSpacingMeters {
    return this.trackSpacingM;
  }

  public setTrackSpacing(spacing: SearchTrackSpacingMeters): void {
    this.trackSpacingM = spacing;
  }

  public toggleSectorStatus(sectorId: string): void {
    const sec = this.sectors.find(s => s.id === sectorId);
    if (!sec) return;
    if (sec.searchStatus === 'UNSEARCHED') {
      sec.searchStatus = 'IN_PROGRESS';
      sec.searchersAssigned = 4;
    } else if (sec.searchStatus === 'IN_PROGRESS') {
      sec.searchStatus = 'COMPLETED';
    } else {
      sec.searchStatus = 'UNSEARCHED';
      sec.searchersAssigned = 0;
    }
  }

  public getState(): SarState {
    // IAMSAR POD calculus based on vegetation sweep width
    let sweepWidthM = 25;
    if (this.terrain === 'OPEN_MEADOW') sweepWidthM = 60;
    if (this.terrain === 'TALUS_ROCK') sweepWidthM = 35;

    const coverage = sweepWidthM / this.trackSpacingM;
    // Exponential sensor detection model POD = 1 - e^(-coverage)
    const rawPod = 1 - Math.exp(-coverage);
    const podPercent = Math.round(rawPod * 100);

    const completedSectors = this.sectors.filter(s => s.searchStatus === 'COMPLETED').length;
    const poaPercent = Math.min(95, Math.round(40 + completedSectors * 15));
    const posPercent = Math.round((poaPercent * podPercent) / 100);

    return {
      activeCategory: this.category,
      terrain: this.terrain,
      trackSpacingM: this.trackSpacingM,
      sectors: [...this.sectors],
      poaPercent,
      podPercent,
      posPercent,
    };
  }

  private computeCircleCoordinates(origin: [number, number], radiusKm: number): number[][] {
    const coords: number[][] = [];
    const steps = 32;
    const degLat = radiusKm / 111.32;
    const degLon = radiusKm / (111.32 * Math.cos((origin[1] * Math.PI) / 180));

    for (let i = 0; i <= steps; i++) {
      const rad = (i / steps) * 2 * Math.PI;
      coords.push([
        origin[0] + Math.cos(rad) * degLon,
        origin[1] + Math.sin(rad) * degLat,
      ]);
    }
    return coords;
  }

  /**
   * Generates GeoJSON FeatureCollection for MapLibre rendering
   */
  public getSarGeoJSON(): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];
    const profile = this.getProfile();

    // 1. Last Known Position (LKP) Pin
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: DEFAULT_LKP,
      },
      properties: {
        type: 'SAR_LKP_PIN',
        label: `LKP: ${profile.label}`,
      },
    });

    // 2. Statistical Concentric Radii (25%, 50%, 95%)
    const radii = [
      { r: profile.radius25PercentKm, label: '25% Ring', color: '#10b981' },
      { r: profile.radius50PercentKm, label: '50% Ring', color: '#f59e0b' },
      { r: profile.radius95PercentKm, label: '95% Ring', color: '#ef4444' },
    ];

    radii.forEach(({ r, label, color }) => {
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [this.computeCircleCoordinates(DEFAULT_LKP, r)],
        },
        properties: {
          type: 'SAR_DISPERSION_RING',
          radiusKm: r,
          label,
          strokeColor: color,
        },
      });
    });

    // 3. Search Grids
    this.sectors.forEach((sec) => {
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [sec.coordinates],
        },
        properties: {
          type: 'SAR_SEARCH_SECTOR',
          id: sec.id,
          name: sec.name,
          status: sec.searchStatus,
          searchers: sec.searchersAssigned,
        },
      });
    });

    return {
      type: 'FeatureCollection',
      features,
    };
  }
}

export const SarIamsarEngine = new SarIamsarEngineClass();
