// Retrieves real-time municipal OpenData 911/crime feeds (zero API keys) and falls back to Sphinx calibrated models
import { getSphinxApiUrl } from '../apiConfig';

export interface CrimeIncident {
  id: string;
  type: string;
  category: 'violent' | 'property' | 'substance' | 'public_order';
  severity: 'high' | 'medium' | 'low';
  neighborhood: string;
  lat: number;
  lon: number;
  timestamp: string;
  description: string;
  source: string;
  isSynthetic?: boolean;
}

export interface NeighborhoodProfile {
  name: string;
  city: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
  radiusKm: number;
  safetyScore: number; // 0-100 (100 is safest)
  riskLevel: 'LOW' | 'MODERATE' | 'ELEVATED' | 'HIGH' | 'CRITICAL';
  violentCrimeIndex: number; // 100 = national average
  propertyCrimeIndex: number;
  topIncidents: string[];
  tacticalNotes: string;
}

export interface CityCrimeData {
  city: string;
  centerLat?: number;
  centerLon?: number;
  dataOrigin?: 'live_api' | 'estimated_model';
  feedLabel?: string;
  neighborhoods: NeighborhoodProfile[];
  incidents: CrimeIncident[];
  totalIncidents: number;
  geojson: any;
}

export const PRESET_METRO_NEIGHBORHOODS: Record<string, NeighborhoodProfile[]> = {
  'chicago': [
    { name: 'Englewood', city: 'Chicago', state: 'IL', country: 'USA', lat: 41.775, lon: -87.641, radiusKm: 2.5, safetyScore: 18, riskLevel: 'CRITICAL', violentCrimeIndex: 380, propertyCrimeIndex: 260, topIncidents: ['Homicide', 'Armed Robbery', 'Aggravated Battery'], tacticalNotes: 'Avoid secondary thoroughfares after dark. High gang nexus.' },
    { name: 'West Garfield Park', city: 'Chicago', state: 'IL', country: 'USA', lat: 41.880, lon: -87.728, radiusKm: 2.0, safetyScore: 22, riskLevel: 'CRITICAL', violentCrimeIndex: 350, propertyCrimeIndex: 240, topIncidents: ['Narcotics', 'Weapons Violations', 'Robbery'], tacticalNotes: 'Elevated open-air narcotics corridors along Pulaski.' },
    { name: 'The Loop / Downtown', city: 'Chicago', state: 'IL', country: 'USA', lat: 41.883, lon: -87.629, radiusKm: 1.8, safetyScore: 68, riskLevel: 'MODERATE', violentCrimeIndex: 95, propertyCrimeIndex: 180, topIncidents: ['Larceny / Theft', 'Robbery', 'Pickpocketing'], tacticalNotes: 'Commercial hub; heightened retail theft and opportunistic muggings near CTA transit stops.' },
    { name: 'Lincoln Park', city: 'Chicago', state: 'IL', country: 'USA', lat: 41.921, lon: -87.648, radiusKm: 2.2, safetyScore: 88, riskLevel: 'LOW', violentCrimeIndex: 35, propertyCrimeIndex: 85, topIncidents: ['Vehicle Theft / Car Break-ins', 'Bicycle Theft', 'Package Theft'], tacticalNotes: 'Affluent residential area with high property crime target value.' },
    { name: 'River North', city: 'Chicago', state: 'IL', country: 'USA', lat: 41.892, lon: -87.634, radiusKm: 1.5, safetyScore: 62, riskLevel: 'ELEVATED', violentCrimeIndex: 110, propertyCrimeIndex: 165, topIncidents: ['Nightlife Altercations', 'Pickpocketing', 'Robbery'], tacticalNotes: 'High nightlife concentration; situational awareness vital post-01:00.' }
  ],
  'new york': [
    { name: 'Brownsville / East NY', city: 'New York', state: 'NY', country: 'USA', lat: 40.665, lon: -73.912, radiusKm: 2.4, safetyScore: 24, riskLevel: 'CRITICAL', violentCrimeIndex: 320, propertyCrimeIndex: 210, topIncidents: ['Assault', 'Robbery', 'Shootings'], tacticalNotes: 'Historical hotspot for transit and public housing incidents.' },
    { name: 'Midtown Manhattan', city: 'New York', state: 'NY', country: 'USA', lat: 40.754, lon: -73.984, radiusKm: 2.0, safetyScore: 65, riskLevel: 'MODERATE', violentCrimeIndex: 90, propertyCrimeIndex: 210, topIncidents: ['Grand Larceny', 'Pickpocketing', 'Assault'], tacticalNotes: 'Extreme pedestrian density attracts pickpockets and retail theft rings.' },
    { name: 'South Bronx / Mott Haven', city: 'New York', state: 'NY', country: 'USA', lat: 40.814, lon: -73.921, radiusKm: 2.2, safetyScore: 32, riskLevel: 'HIGH', violentCrimeIndex: 275, propertyCrimeIndex: 195, topIncidents: ['Robbery', 'Assault', 'Auto Theft'], tacticalNotes: 'Industrial-residential perimeter; maintain high situational alertness.' },
    { name: 'Upper East Side', city: 'New York', state: 'NY', country: 'USA', lat: 40.773, lon: -73.956, radiusKm: 2.5, safetyScore: 92, riskLevel: 'LOW', violentCrimeIndex: 25, propertyCrimeIndex: 65, topIncidents: ['Bicycle / Scooter Theft', 'Package Theft'], tacticalNotes: 'Consistently one of the lowest violent crime sectors in NYC.' },
    { name: 'Harlem', city: 'New York', state: 'NY', country: 'USA', lat: 40.811, lon: -73.946, radiusKm: 2.0, safetyScore: 54, riskLevel: 'ELEVATED', violentCrimeIndex: 160, propertyCrimeIndex: 140, topIncidents: ['Street Robbery', 'Grand Larceny', 'Assault'], tacticalNotes: '125th St corridor experiences dense commercial foot traffic with episodic street crime.' }
  ],
  'san francisco': [
    { name: 'Tenderloin', city: 'San Francisco', state: 'CA', country: 'USA', lat: 37.784, lon: -122.414, radiusKm: 1.0, safetyScore: 20, riskLevel: 'CRITICAL', violentCrimeIndex: 340, propertyCrimeIndex: 310, topIncidents: ['Open-air Drug Market', 'Assault', 'Robbery', 'Vandalism'], tacticalNotes: 'Significant narcotics activity along Eddy and Ellis St; vehicle break-ins virtually guaranteed.' },
    { name: 'Mission District', city: 'San Francisco', state: 'CA', country: 'USA', lat: 37.759, lon: -122.419, radiusKm: 2.0, safetyScore: 52, riskLevel: 'ELEVATED', violentCrimeIndex: 140, propertyCrimeIndex: 220, topIncidents: ['Vehicle Burglary (Bip)', 'Phone Snatching', 'Robbery'], tacticalNotes: 'Mission & 16th/24th BART stations are focal points for street crime.' },
    { name: 'South of Market (SoMa)', city: 'San Francisco', state: 'CA', country: 'USA', lat: 37.778, lon: -122.404, radiusKm: 1.8, safetyScore: 48, riskLevel: 'ELEVATED', violentCrimeIndex: 155, propertyCrimeIndex: 280, topIncidents: ['Commercial Burglary', 'Vehicle Theft', 'Assault'], tacticalNotes: 'Property crime epicenter; secure all personal devices.' },
    { name: 'Marina / Pacific Heights', city: 'San Francisco', state: 'CA', country: 'USA', lat: 37.801, lon: -122.436, radiusKm: 2.2, safetyScore: 89, riskLevel: 'LOW', violentCrimeIndex: 30, propertyCrimeIndex: 110, topIncidents: ['Catalytic Converter Theft', 'Garage Burglary'], tacticalNotes: 'Affluent residential enclave; violent crime rare.' }
  ],
  'los angeles': [
    { name: 'Skid Row / Downtown East', city: 'Los Angeles', state: 'CA', country: 'USA', lat: 34.044, lon: -118.243, radiusKm: 1.5, safetyScore: 19, riskLevel: 'CRITICAL', violentCrimeIndex: 390, propertyCrimeIndex: 270, topIncidents: ['Aggravated Assault', 'Robbery', 'Narcotics'], tacticalNotes: 'Concentrated encampments along San Pedro & 5th/6th St. Extreme caution.' },
    { name: 'Hollywood', city: 'Los Angeles', state: 'CA', country: 'USA', lat: 34.101, lon: -118.328, radiusKm: 2.2, safetyScore: 50, riskLevel: 'ELEVATED', violentCrimeIndex: 165, propertyCrimeIndex: 245, topIncidents: ['Theft from Person', 'Assault', 'Vehicle Burglary'], tacticalNotes: 'Hollywood Blvd tourist corridor prone to street robberies and scams.' },
    { name: 'South LA / Watts', city: 'Los Angeles', state: 'CA', country: 'USA', lat: 33.943, lon: -118.243, radiusKm: 2.5, safetyScore: 28, riskLevel: 'HIGH', violentCrimeIndex: 310, propertyCrimeIndex: 190, topIncidents: ['Drive-by Shootings', 'Armed Robbery', 'Grand Theft Auto'], tacticalNotes: 'Historic gang corridors; observe transit artery boundaries.' },
    { name: 'Santa Monica / Brentwood', city: 'Los Angeles', state: 'CA', country: 'USA', lat: 34.019, lon: -118.491, radiusKm: 3.0, safetyScore: 82, riskLevel: 'LOW', violentCrimeIndex: 45, propertyCrimeIndex: 130, topIncidents: ['Bicycle Theft', 'Retail Shoplifting', 'Vehicle Trespassing'], tacticalNotes: 'High municipal policing; low violent risk.' }
  ],
  'washington': [
    { name: 'Anacostia / Ward 8', city: 'Washington', state: 'DC', country: 'USA', lat: 38.865, lon: -76.985, radiusKm: 2.5, safetyScore: 26, riskLevel: 'HIGH', violentCrimeIndex: 315, propertyCrimeIndex: 220, topIncidents: ['Armed Robbery', 'Assault with Dangerous Weapon', 'Carjacking'], tacticalNotes: 'Heightened violent incident rates east of the Anacostia River.' },
    { name: 'Downtown / Chinatown', city: 'Washington', state: 'DC', country: 'USA', lat: 38.899, lon: -77.021, radiusKm: 1.5, safetyScore: 56, riskLevel: 'ELEVATED', violentCrimeIndex: 135, propertyCrimeIndex: 205, topIncidents: ['Youth Altercations', 'Retail Larceny', 'Robbery'], tacticalNotes: 'Gallery Place Metro transit node exhibits frequent evening disturbances.' },
    { name: 'Georgetown', city: 'Washington', state: 'DC', country: 'USA', lat: 38.909, lon: -77.065, radiusKm: 2.0, safetyScore: 89, riskLevel: 'LOW', violentCrimeIndex: 32, propertyCrimeIndex: 115, topIncidents: ['Theft from Auto', 'Bicycle Theft'], tacticalNotes: 'High security presence and university police coverage.' }
  ],
  'washington d.c.': [
    { name: 'Anacostia / Ward 8', city: 'Washington', state: 'DC', country: 'USA', lat: 38.865, lon: -76.985, radiusKm: 2.5, safetyScore: 26, riskLevel: 'HIGH', violentCrimeIndex: 315, propertyCrimeIndex: 220, topIncidents: ['Armed Robbery', 'Assault with Dangerous Weapon', 'Carjacking'], tacticalNotes: 'Heightened violent incident rates east of the Anacostia River.' },
    { name: 'Downtown / Chinatown', city: 'Washington', state: 'DC', country: 'USA', lat: 38.899, lon: -77.021, radiusKm: 1.5, safetyScore: 56, riskLevel: 'ELEVATED', violentCrimeIndex: 135, propertyCrimeIndex: 205, topIncidents: ['Youth Altercations', 'Retail Larceny', 'Robbery'], tacticalNotes: 'Gallery Place Metro transit node exhibits frequent evening disturbances.' },
    { name: 'Georgetown', city: 'Washington', state: 'DC', country: 'USA', lat: 38.909, lon: -77.065, radiusKm: 2.0, safetyScore: 89, riskLevel: 'LOW', violentCrimeIndex: 32, propertyCrimeIndex: 115, topIncidents: ['Theft from Auto', 'Bicycle Theft'], tacticalNotes: 'High security presence and university police coverage.' }
  ],
  'miami': [
    { name: 'Overtown / Liberty City', city: 'Miami', state: 'FL', country: 'USA', lat: 25.792, lon: -80.201, radiusKm: 2.0, safetyScore: 24, riskLevel: 'CRITICAL', violentCrimeIndex: 330, propertyCrimeIndex: 220, topIncidents: ['Aggravated Assault', 'Robbery', 'Narcotics'], tacticalNotes: 'Elevated crime corridor north of downtown.' },
    { name: 'Brickell / Downtown', city: 'Miami', state: 'FL', country: 'USA', lat: 25.762, lon: -80.191, radiusKm: 1.5, safetyScore: 68, riskLevel: 'MODERATE', violentCrimeIndex: 85, propertyCrimeIndex: 195, topIncidents: ['Grand Larceny', 'Vehicle Break-ins', 'Bicycle Theft'], tacticalNotes: 'Financial center; high pedestrian density and retail theft.' },
    { name: 'South Beach', city: 'Miami', state: 'FL', country: 'USA', lat: 25.782, lon: -80.131, radiusKm: 2.2, safetyScore: 58, riskLevel: 'ELEVATED', violentCrimeIndex: 125, propertyCrimeIndex: 240, topIncidents: ['Nightlife Altercations', 'Pickpocketing', 'Robbery'], tacticalNotes: 'Ocean Drive nightlife; elevated theft after midnight.' },
    { name: 'Coral Gables', city: 'Miami', state: 'FL', country: 'USA', lat: 25.721, lon: -80.268, radiusKm: 2.8, safetyScore: 91, riskLevel: 'LOW', violentCrimeIndex: 22, propertyCrimeIndex: 70, topIncidents: ['Package Theft', 'Property Trespassing'], tacticalNotes: 'Strict municipal patrols and low incident frequency.' }
  ],
  'houston': [
    { name: 'Sunnyside / South Park', city: 'Houston', state: 'TX', country: 'USA', lat: 29.664, lon: -95.362, radiusKm: 2.5, safetyScore: 22, riskLevel: 'CRITICAL', violentCrimeIndex: 360, propertyCrimeIndex: 240, topIncidents: ['Aggravated Assault', 'Weapons Violations', 'Robbery'], tacticalNotes: 'Frequent violent incident reports; transit caution advised.' },
    { name: 'Downtown / Midtown', city: 'Houston', state: 'TX', country: 'USA', lat: 29.754, lon: -95.367, radiusKm: 1.8, safetyScore: 55, riskLevel: 'MODERATE', violentCrimeIndex: 120, propertyCrimeIndex: 210, topIncidents: ['Vehicle Theft', 'Larceny', 'Burglary'], tacticalNotes: 'Commercial hub with elevated auto break-ins.' },
    { name: 'The Heights', city: 'Houston', state: 'TX', country: 'USA', lat: 29.799, lon: -95.398, radiusKm: 2.2, safetyScore: 84, riskLevel: 'LOW', violentCrimeIndex: 38, propertyCrimeIndex: 95, topIncidents: ['Bicycle Theft', 'Catalytic Converter Theft'], tacticalNotes: 'Established residential zone with active community patrol.' }
  ],
  'seattle': [
    { name: 'Pioneer Square / Chinatown', city: 'Seattle', state: 'WA', country: 'USA', lat: 47.601, lon: -122.333, radiusKm: 1.5, safetyScore: 38, riskLevel: 'HIGH', violentCrimeIndex: 260, propertyCrimeIndex: 310, topIncidents: ['Assault', 'Larceny', 'Narcotics'], tacticalNotes: '3rd Ave transit corridor exhibits elevated street altercations.' },
    { name: 'Capitol Hill', city: 'Seattle', state: 'WA', country: 'USA', lat: 47.625, lon: -122.321, radiusKm: 1.8, safetyScore: 62, riskLevel: 'MODERATE', violentCrimeIndex: 110, propertyCrimeIndex: 215, topIncidents: ['Vehicle Prowl', 'Nightlife Disputes', 'Burglary'], tacticalNotes: 'Dense nightlife area; heightened vehicle break-ins along Broadway.' },
    { name: 'Ballard', city: 'Seattle', state: 'WA', country: 'USA', lat: 47.668, lon: -122.384, radiusKm: 2.2, safetyScore: 82, riskLevel: 'LOW', violentCrimeIndex: 45, propertyCrimeIndex: 120, topIncidents: ['Property Trespass', 'Bicycle Theft'], tacticalNotes: 'Active maritime and residential district with low violent crime rate.' }
  ],
  'denver': [
    { name: 'LoDo / Ballpark / Downtown', city: 'Denver', state: 'CO', country: 'USA', lat: 39.754, lon: -104.997, radiusKm: 1.8, safetyScore: 48, riskLevel: 'ELEVATED', violentCrimeIndex: 180, propertyCrimeIndex: 290, topIncidents: ['Vehicle Theft', 'Motor Vehicle Prowl', 'Assault'], tacticalNotes: 'High vehicle theft density near Union Station & Coors Field.' },
    { name: 'Capitol Hill / Colfax', city: 'Denver', state: 'CO', country: 'USA', lat: 39.739, lon: -104.978, radiusKm: 1.6, safetyScore: 54, riskLevel: 'ELEVATED', violentCrimeIndex: 165, propertyCrimeIndex: 240, topIncidents: ['Theft from Motor Vehicle', 'Robbery', 'Narcotics'], tacticalNotes: 'Colfax Ave transit corridor has recurring foot-traffic incidents.' },
    { name: 'Cherry Creek', city: 'Denver', state: 'CO', country: 'USA', lat: 39.718, lon: -104.953, radiusKm: 2.0, safetyScore: 89, riskLevel: 'LOW', violentCrimeIndex: 30, propertyCrimeIndex: 90, topIncidents: ['Bicycle Theft', 'Retail Larceny'], tacticalNotes: 'Affluent shopping and residential district; high security presence.' }
  ],
  'dallas': [
    { name: 'Deep Ellum / Downtown', city: 'Dallas', state: 'TX', country: 'USA', lat: 32.783, lon: -96.786, radiusKm: 1.6, safetyScore: 46, riskLevel: 'ELEVATED', violentCrimeIndex: 210, propertyCrimeIndex: 280, topIncidents: ['Aggravated Assault', 'Vehicle Burglary', 'Weapons Violations'], tacticalNotes: 'Main St nightlife corridor post-02:00 requires heightened vigilance.' },
    { name: 'Oak Cliff', city: 'Dallas', state: 'TX', country: 'USA', lat: 32.742, lon: -96.824, radiusKm: 2.4, safetyScore: 42, riskLevel: 'ELEVATED', violentCrimeIndex: 230, propertyCrimeIndex: 195, topIncidents: ['Robbery', 'Assault', 'Stolen Vehicle'], tacticalNotes: 'Historic residential-commercial sector with pocketed risk variations.' },
    { name: 'Uptown / Highland Park', city: 'Dallas', state: 'TX', country: 'USA', lat: 32.802, lon: -96.801, radiusKm: 2.2, safetyScore: 86, riskLevel: 'LOW', violentCrimeIndex: 35, propertyCrimeIndex: 110, topIncidents: ['Vehicle Break-ins', 'Bicycle Theft'], tacticalNotes: 'Dense residential midrises with proactive private and city security.' }
  ],
  'atlanta': [
    { name: 'Downtown / Five Points', city: 'Atlanta', state: 'GA', country: 'USA', lat: 33.754, lon: -84.391, radiusKm: 1.8, safetyScore: 40, riskLevel: 'HIGH', violentCrimeIndex: 250, propertyCrimeIndex: 310, topIncidents: ['Robbery', 'Larceny from Auto', 'Aggravated Assault'], tacticalNotes: 'MARTA transit transfer hub has elevated daytime pickpocketing and night incidents.' },
    { name: 'Midtown', city: 'Atlanta', state: 'GA', country: 'USA', lat: 33.785, lon: -84.384, radiusKm: 2.0, safetyScore: 68, riskLevel: 'MODERATE', violentCrimeIndex: 95, propertyCrimeIndex: 185, topIncidents: ['Auto Burglary', 'Larceny', 'Altercations'], tacticalNotes: 'Tech Square & Peachtree St corridor; secure parked vehicle interiors.' },
    { name: 'Buckhead', city: 'Atlanta', state: 'GA', country: 'USA', lat: 33.841, lon: -84.379, radiusKm: 2.5, safetyScore: 78, riskLevel: 'MODERATE', violentCrimeIndex: 75, propertyCrimeIndex: 160, topIncidents: ['Vehicle Theft', 'High-End Retail Larceny'], tacticalNotes: 'Commercial luxury corridor with occasional targeted vehicle break-ins.' }
  ]
};

// Generates calibrated incident points for any neighborhood profile
export function synthesizeNeighborhoodIncidents(profile: NeighborhoodProfile, count = 12): CrimeIncident[] {
  const incidents: CrimeIncident[] = [];
  const violentTypes = ['AGGRAVATED ASSAULT', 'ARMED ROBBERY', 'STRONGARM ROBBERY', 'WEAPONS DISCHARGE'];
  const propertyTypes = ['MOTOR VEHICLE THEFT', 'BURGLARY / B&E', 'THEFT FROM VEHICLE', 'GRAND LARCENY', 'VANDALISM'];
  const substanceTypes = ['CONTROLLED SUBSTANCE SALE', 'POSSESSION NARCOTICS'];

  const isCritical = profile.safetyScore < 30;
  const isHigh = profile.safetyScore >= 30 && profile.safetyScore < 50;

  for (let i = 0; i < count; i++) {
    const isViolent = isCritical ? Math.random() < 0.45 : isHigh ? Math.random() < 0.25 : Math.random() < 0.1;
    const isSubstance = isCritical ? Math.random() < 0.3 : Math.random() < 0.1;

    let category: 'violent' | 'property' | 'substance' = 'property';
    let type = propertyTypes[Math.floor(Math.random() * propertyTypes.length)];
    let severity: 'high' | 'medium' | 'low' = 'low';

    if (isViolent) {
      category = 'violent';
      type = violentTypes[Math.floor(Math.random() * violentTypes.length)];
      severity = 'high';
    } else if (isSubstance) {
      category = 'substance';
      type = substanceTypes[Math.floor(Math.random() * substanceTypes.length)];
      severity = 'medium';
    } else {
      severity = Math.random() > 0.5 ? 'medium' : 'low';
    }

    const angle = Math.random() * 2 * Math.PI;
    const distKm = Math.sqrt(Math.random()) * profile.radiusKm;
    const dLat = (distKm / 111.32) * Math.cos(angle);
    const dLon = (distKm / (111.32 * Math.cos((profile.lat * Math.PI) / 180))) * Math.sin(angle);

    const hoursAgo = Math.floor(Math.random() * 72);
    const incidentTime = new Date(Date.now() - hoursAgo * 3600000).toISOString();

    incidents.push({
      id: `incident-${profile.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${i}-${Date.now().toString().slice(-4)}`,
      type,
      category,
      severity,
      neighborhood: profile.name,
      lat: Number((profile.lat + dLat).toFixed(5)),
      lon: Number((profile.lon + dLon).toFixed(5)),
      timestamp: incidentTime,
      description: `Estimated ${type.toLowerCase()} risk profile in ${profile.name}`,
      source: 'Estimated Baseline Model (No Live 911 Feed)',
      isSynthetic: true,
    });
  }

  return incidents;
}

// Generate complete CityCrimeData with GeoJSON
export function generateCityCrimeData(cityName: string, targetLat = 38.907, targetLon = -77.037): CityCrimeData {
  const norm = cityName.toLowerCase().trim();
  let profiles: NeighborhoodProfile[] = [];

  for (const [key, pList] of Object.entries(PRESET_METRO_NEIGHBORHOODS)) {
    if (norm.includes(key) || key.includes(norm)) {
      profiles = pList;
      break;
    }
  }

  if (profiles.length === 0) {
    const formatted = cityName.charAt(0).toUpperCase() + cityName.slice(1);
    profiles = [
      {
        name: `${formatted} Downtown Core`,
        city: formatted,
        country: 'Global',
        lat: targetLat,
        lon: targetLon,
        radiusKm: 1.8,
        safetyScore: 58,
        riskLevel: 'MODERATE',
        violentCrimeIndex: 115,
        propertyCrimeIndex: 190,
        topIncidents: ['Commercial Larceny', 'Street Robbery', 'Vandalism'],
        tacticalNotes: 'High pedestrian concentration; transit hubs attract opportunistic property theft.'
      },
      {
        name: `${formatted} North Residential Sector`,
        city: formatted,
        country: 'Global',
        lat: targetLat + 0.03,
        lon: targetLon + 0.02,
        radiusKm: 2.2,
        safetyScore: 84,
        riskLevel: 'LOW',
        violentCrimeIndex: 40,
        propertyCrimeIndex: 85,
        topIncidents: ['Vehicle Larceny', 'Package Theft'],
        tacticalNotes: 'Residential low-density zone with minimal violent incident frequency.'
      },
      {
        name: `${formatted} South Logistics Corridor`,
        city: formatted,
        country: 'Global',
        lat: targetLat - 0.035,
        lon: targetLon - 0.025,
        radiusKm: 2.5,
        safetyScore: 36,
        riskLevel: 'HIGH',
        violentCrimeIndex: 250,
        propertyCrimeIndex: 230,
        topIncidents: ['Commercial Burglary', 'Aggravated Assault', 'Vehicle Theft'],
        tacticalNotes: 'Industrial zone with low nighttime ambient lighting and increased vulnerability.'
      },
      {
        name: `${formatted} East Arts & Entertainment District`,
        city: formatted,
        country: 'Global',
        lat: targetLat + 0.012,
        lon: targetLon - 0.03,
        radiusKm: 1.5,
        safetyScore: 66,
        riskLevel: 'MODERATE',
        violentCrimeIndex: 90,
        propertyCrimeIndex: 160,
        topIncidents: ['Pickpocketing', 'Nightlife Altercations', 'Bicycle Theft'],
        tacticalNotes: 'Active nightlife corridor; exercise situational awareness after midnight.'
      }
    ];
  }

  const allIncidents: CrimeIncident[] = [];
  profiles.forEach(p => {
    allIncidents.push(...synthesizeNeighborhoodIncidents(p, 10));
  });

  const geojson = {
    type: 'FeatureCollection',
    features: [
      ...allIncidents.map(inc => ({
        type: 'Feature',
        id: inc.id,
        geometry: {
          type: 'Point',
          coordinates: [inc.lon, inc.lat]
        },
        properties: {
          ...inc,
          markerType: 'incident'
        }
      })),
      ...profiles.map(p => ({
        type: 'Feature',
        id: `zone-${p.name}`,
        geometry: {
          type: 'Point',
          coordinates: [p.lon, p.lat]
        },
        properties: {
          ...p,
          markerType: 'neighborhood_zone'
        }
      }))
    ]
  };

  return {
    city: cityName,
    centerLat: targetLat,
    centerLon: targetLon,
    dataOrigin: 'estimated_model',
    neighborhoods: profiles,
    incidents: allIncidents,
    totalIncidents: allIncidents.length,
    geojson
  };
}

function haversineKmCrime(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function classifyCrimeOffense(rawType: string): {
  category: CrimeIncident['category'];
  severity: CrimeIncident['severity'];
} {
  const t = String(rawType || '').toUpperCase();
  if (
    /HOMICIDE|MURDER|SHOOT|STAB|ASSAULT|BATTERY|ROBBERY|CARJACK|KIDNAP|SEXUAL|RAPE|WEAPON|FIREARM|ARSON|DEADLY|SHOTS/i.test(
      t
    )
  ) {
    return { category: 'violent', severity: 'high' };
  }
  if (/DRUG|NARCOTIC|CONTROLLED SUBSTANCE|OPIOID|METH|COCAINE/i.test(t)) {
    return { category: 'substance', severity: 'medium' };
  }
  if (/BURGLARY|THEFT|LARCENY|STOLEN|VEHICLE|AUTO|VANDALISM|TRESPASS|PROWL|FRAUD|BREAKING/i.test(t)) {
    return { category: 'property', severity: /BURGLARY|AUTO|STOLEN/i.test(t) ? 'medium' : 'low' };
  }
  return { category: 'public_order', severity: /THREAT|DOMESTIC|DISTURBANCE|EMERGENCY/i.test(t) ? 'medium' : 'low' };
}

export function normalizeSocrataIncident(
  row: any,
  agencyLabel: string,
  cityLabel: string,
  idx: number
): CrimeIncident | null {
  if (!row || typeof row !== 'object') return null;
  const lat = Number(
    row.latitude ??
      row.lat ??
      row.location?.coordinates?.[1] ??
      row.location_1?.coordinates?.[1] ??
      row.geocoded_column?.coordinates?.[1]
  );
  const lon = Number(
    row.longitude ??
      row.lon ??
      row.lng ??
      row.location?.coordinates?.[0] ??
      row.location_1?.coordinates?.[0] ??
      row.geocoded_column?.coordinates?.[0]
  );
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) {
    return null;
  }

  const rawType = String(
    row.primary_type ||
      row.incident_category ||
      row.crm_cd_desc ||
      row.offense ||
      row.offense_parent_group ||
      row.ofns_desc ||
      row.offense_description ||
      row.crime_type ||
      row.description ||
      'Police Incident'
  ).trim();
  const subType = String(
    row.description || row.incident_subcategory || row.pd_desc || row.offense_desc || row.premise_desc || ''
  ).trim();
  const neighborhood = String(
    row.analysis_neighborhood ||
      row.neighborhood ||
      row.mcpp ||
      row.boro_nm ||
      row.area_name ||
      row.beat ||
      row.district ||
      cityLabel
  ).trim();
  const tsRaw =
    row.date ||
    row.incident_datetime ||
    row.date_rptd ||
    row.report_datetime ||
    row.cmplnt_fr_dt ||
    row.date1 ||
    row.occ_date_time ||
    row.reported_date;
  const parsedTs = tsRaw ? Date.parse(String(tsRaw)) : NaN;
  const timestamp = Number.isFinite(parsedTs) ? new Date(parsedTs).toISOString() : new Date().toISOString();
  const { category, severity } = classifyCrimeOffense(`${rawType} ${subType}`);

  return {
    id: `live_${agencyLabel.toLowerCase().replace(/[^a-z0-9]/g, '')}_${row.id || row.incident_id || row.dr_no || row.case_number || idx}_${lat.toFixed(3)}`,
    type: rawType,
    category,
    severity,
    neighborhood,
    lat: Number(lat.toFixed(5)),
    lon: Number(lon.toFixed(5)),
    timestamp,
    description: subType && subType !== rawType ? `${rawType} — ${subType}` : rawType,
    source: `${agencyLabel} Official OpenData`,
    isSynthetic: false,
  };
}

export function normalizeLvmpdFeature(feature: any, idx: number): CrimeIncident | null {
  if (!feature || typeof feature !== 'object') return null;
  const attrs = feature.attributes || feature.properties || feature;
  const geom = feature.geometry;
  const lat = Number(geom?.y ?? geom?.coordinates?.[1] ?? attrs.Latitude ?? attrs.LAT ?? attrs.lat);
  const lon = Number(geom?.x ?? geom?.coordinates?.[0] ?? attrs.Longitude ?? attrs.LON ?? attrs.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;

  const rawType = String(
    attrs.Type_Description ||
      attrs.TYPE_DESCRIPTION ||
      attrs.Offense_Description ||
      attrs.NIBRS_Offense ||
      attrs.Call_Type ||
      attrs.Incident_Type ||
      attrs.Disposition ||
      'LVMPD Dispatch'
  ).trim();
  const neighborhood = String(
    attrs.Area_Command || attrs.Sector || attrs.Beat || attrs.City || 'Las Vegas Metro'
  ).trim();
  const rawTime = attrs.Event_Date ?? attrs.Date ?? attrs.Create_Time ?? attrs.Reported_Date;
  const parsedTs =
    typeof rawTime === 'number' ? rawTime : rawTime ? Date.parse(String(rawTime)) : NaN;
  const timestamp = Number.isFinite(parsedTs) ? new Date(parsedTs).toISOString() : new Date().toISOString();
  const { category, severity } = classifyCrimeOffense(rawType);

  return {
    id: `live_lvmpd_${attrs.OBJECTID || attrs.ObjectId || attrs.Event_Number || idx}_${lat.toFixed(3)}`,
    type: rawType,
    category,
    severity,
    neighborhood,
    lat: Number(lat.toFixed(5)),
    lon: Number(lon.toFixed(5)),
    timestamp,
    description: `${rawType}${attrs.Address ? ` near ${attrs.Address}` : ''}`,
    source: 'LVMPD Official OpenData',
    isSynthetic: false,
  };
}

function buildCityCrimeDataFromLiveIncidents(
  cityName: string,
  targetLat: number,
  targetLon: number,
  feedLabel: string,
  incidents: CrimeIncident[]
): CityCrimeData {
  const byNeighborhood = new Map<string, CrimeIncident[]>();
  for (const inc of incidents) {
    const key = inc.neighborhood || cityName;
    if (!byNeighborhood.has(key)) byNeighborhood.set(key, []);
    byNeighborhood.get(key)!.push(inc);
  }

  const profiles: NeighborhoodProfile[] = Array.from(byNeighborhood.entries())
    .slice(0, 8)
    .map(([name, list]) => {
      const avgLat = list.reduce((s, i) => s + i.lat, 0) / list.length;
      const avgLon = list.reduce((s, i) => s + i.lon, 0) / list.length;
      const violentCount = list.filter((i) => i.category === 'violent').length;
      const propertyCount = list.filter((i) => i.category === 'property').length;
      const penalty = Math.min(80, violentCount * 14 + propertyCount * 4 + list.length * 1.5);
      const safetyScore = Math.max(15, Math.min(95, Math.round(96 - penalty)));
      const riskLevel: NeighborhoodProfile['riskLevel'] =
        safetyScore < 30
          ? 'CRITICAL'
          : safetyScore < 50
            ? 'HIGH'
            : safetyScore < 68
              ? 'ELEVATED'
              : safetyScore < 82
                ? 'MODERATE'
                : 'LOW';
      const topIncidents = [...new Set(list.map((i) => i.type))].slice(0, 3);
      return {
        name,
        city: cityName,
        country: 'USA',
        lat: Number(avgLat.toFixed(5)),
        lon: Number(avgLon.toFixed(5)),
        radiusKm: 2.2,
        safetyScore,
        riskLevel,
        violentCrimeIndex: Math.round(80 + violentCount * 45),
        propertyCrimeIndex: Math.round(80 + propertyCount * 22),
        topIncidents,
        tacticalNotes: `Derived from ${list.length} recent official dispatch records via ${feedLabel}.`,
      };
    });

  const geojson = {
    type: 'FeatureCollection',
    features: [
      ...incidents.map((inc) => ({
        type: 'Feature',
        id: inc.id,
        geometry: { type: 'Point', coordinates: [inc.lon, inc.lat] },
        properties: { ...inc, markerType: 'incident' },
      })),
      ...profiles.map((p) => ({
        type: 'Feature',
        id: `zone-${p.name}`,
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        properties: { ...p, markerType: 'neighborhood_zone' },
      })),
    ],
  };

  return {
    city: cityName,
    centerLat: targetLat,
    centerLon: targetLon,
    dataOrigin: 'live_api',
    feedLabel,
    neighborhoods: profiles,
    incidents,
    totalIncidents: incidents.length,
    geojson,
  };
}

const SOCRATA_PORTALS: Array<{
  matchNames: string[];
  lat: number;
  lon: number;
  agency: string;
  url: string;
}> = [
  {
    matchNames: ['chicago'],
    lat: 41.8781,
    lon: -87.6298,
    agency: 'Chicago PD',
    url: 'https://data.cityofchicago.org/resource/ijzp-q8t2.json?$limit=35&$order=date%20DESC',
  },
  {
    matchNames: ['san francisco'],
    lat: 37.7749,
    lon: -122.4194,
    agency: 'San Francisco PD',
    url: 'https://data.sfgov.org/resource/wg3w-h783.json?$limit=35&$order=incident_datetime%20DESC',
  },
  {
    matchNames: ['los angeles', 'hollywood', 'santa monica'],
    lat: 34.0522,
    lon: -118.2437,
    agency: 'LAPD',
    url: 'https://data.lacity.org/resource/2nrs-mtv8.json?$limit=35&$order=date_rptd%20DESC',
  },
  {
    matchNames: ['seattle'],
    lat: 47.6062,
    lon: -122.3321,
    agency: 'Seattle PD',
    url: 'https://data.seattle.gov/resource/tazs-3rd5.json?$limit=35&$order=report_datetime%20DESC',
  },
  {
    matchNames: ['new york', 'manhattan', 'brooklyn', 'bronx', 'queens'],
    lat: 40.7128,
    lon: -74.006,
    agency: 'NYPD',
    url: 'https://data.cityofnewyork.us/resource/5uac-w243.json?$limit=35&$order=cmplnt_fr_dt%20DESC',
  },
  {
    matchNames: ['dallas'],
    lat: 32.7767,
    lon: -96.797,
    agency: 'Dallas PD',
    url: 'https://www.dallasopendata.com/resource/qv6i-rri7.json?$limit=35&$order=date1%20DESC',
  },
  {
    matchNames: ['austin'],
    lat: 30.2672,
    lon: -97.7431,
    agency: 'Austin PD',
    url: 'https://data.austintexas.gov/resource/fdj4-gpfu.json?$limit=35&$order=occ_date_time%20DESC',
  },
  {
    matchNames: ['kansas city'],
    lat: 39.0997,
    lon: -94.5786,
    agency: 'Kansas City PD',
    url: 'https://data.kcmo.org/resource/pxaa-ahcm.json?$limit=35',
  },
];

let cachedLvmpdServiceUrl: string | null = null;

async function fetchLvmpdLiveCrime(cityName: string, lat: number, lon: number): Promise<CityCrimeData | null> {
  try {
    if (!cachedLvmpdServiceUrl) {
      const dirRes = await fetch('https://services.arcgis.com/jjSk6t82vIntwDbs/arcgis/rest/services?f=json', {
        signal: AbortSignal.timeout(3500),
      });
      if (!dirRes.ok) return null;
      const dirJson = await dirRes.json();
      const services = Array.isArray(dirJson?.services) ? dirJson.services : [];
      const candidate =
        services.find((s: any) => s?.type === 'FeatureServer' && /calls.*30|calls_for_service/i.test(String(s?.name || ''))) ||
        services.find((s: any) => s?.type === 'FeatureServer' && /nibrs|crime|calls/i.test(String(s?.name || '')));
      if (!candidate?.url) return null;
      cachedLvmpdServiceUrl = String(candidate.url).replace(/^http:/i, 'https:');
    }

    const qUrl = `${cachedLvmpdServiceUrl}/0/query?where=1%3D1&outFields=*&orderByFields=OBJECTID%20DESC&resultRecordCount=40&outSR=4326&f=json`;
    const qRes = await fetch(qUrl, { signal: AbortSignal.timeout(4500) });
    if (!qRes.ok) return null;
    const qJson = await qRes.json();
    const rawFeatures = Array.isArray(qJson?.features) ? qJson.features : [];
    const normalized = rawFeatures
      .map((feat: any, idx: number) => normalizeLvmpdFeature(feat, idx))
      .filter((x: CrimeIncident | null): x is CrimeIncident => Boolean(x));

    if (normalized.length === 0) return null;
    return buildCityCrimeDataFromLiveIncidents(cityName, lat, lon, 'LVMPD OpenData', normalized);
  } catch {
    return null;
  }
}

export async function fetchLiveOpenDataCrime(
  cityName: string,
  lat: number,
  lon: number
): Promise<CityCrimeData | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  const lower = cityName.toLowerCase();

  // 1. Las Vegas / Clark County / Henderson (LVMPD ArcGIS REST)
  const nearLasVegas =
    /las vegas|henderson|north las vegas|summerlin|paradise|clark county/i.test(lower) ||
    haversineKmCrime(lat, lon, 36.1699, -115.1398) <= 80;
  if (nearLasVegas) {
    const lvmpd = await fetchLvmpdLiveCrime(cityName, lat, lon);
    if (lvmpd) return lvmpd;
  }

  // 2. Supported US Socrata Police OpenData Portals
  const portal = SOCRATA_PORTALS.find(
    (p) => p.matchNames.some((m) => lower.includes(m)) || haversineKmCrime(lat, lon, p.lat, p.lon) <= 65
  );
  if (!portal) return null;

  try {
    const res = await fetch(portal.url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    const normalized = rows
      .map((row: any, idx: number) => normalizeSocrataIncident(row, portal.agency, cityName, idx))
      .filter((x: CrimeIncident | null): x is CrimeIncident => Boolean(x));
    if (normalized.length === 0) return null;
    return buildCityCrimeDataFromLiveIncidents(cityName, lat, lon, `${portal.agency} OpenData`, normalized);
  } catch {
    return null;
  }
}

// Fetch helper: tries live official police OpenData first, then configured backend, then calibrated fallback model
export async function getCityCrimeData(cityName: string, lat = 38.907, lon = -77.037): Promise<CityCrimeData> {
  const liveOpenData = await fetchLiveOpenDataCrime(cityName, lat, lon);
  if (liveOpenData && liveOpenData.incidents.length > 0) {
    return liveOpenData;
  }

  const crimeUrl = getSphinxApiUrl(`/api/crime/city?name=${encodeURIComponent(cityName)}&lat=${lat}&lon=${lon}`);
  if (crimeUrl) {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 600);
      const res = await fetch(crimeUrl, { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        const incidents = Array.isArray(json?.incidents)
          ? json.incidents.map((inc: any) => {
              const src = String(inc?.source || '');
              const looksSynthetic =
                inc?.isSynthetic === true ||
                !src ||
                /Sphinx Crime Intel|Estimated|Mock|Simulated/i.test(src);
              return { ...inc, isSynthetic: looksSynthetic };
            })
          : [];
        const hasLiveIncident = incidents.some((i: any) => i.isSynthetic === false);
        return {
          ...json,
          incidents,
          dataOrigin:
            json?.dataOrigin || (hasLiveIncident ? 'live_api' : 'estimated_model'),
        };
      }
    } catch (e) {
      // Fall through to client synthesis
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  return generateCityCrimeData(cityName, lat, lon);
}
