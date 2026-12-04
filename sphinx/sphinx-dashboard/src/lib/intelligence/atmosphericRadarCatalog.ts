// Comprehensive Catalog of NOAA NEXRAD WSR-88D Doppler Radars, GOES Satellites, Jet Stream & High-Power RF Towers

export interface NexradRadarStation {
  id: string; // ICAO, e.g. "KATX"
  name: string;
  state: string;
  region: 'NORTHEAST' | 'SOUTHEAST' | 'MIDWEST' | 'CENTRAL_PLAINS' | 'ROCKIES' | 'WEST_COAST' | 'ALASKA_PACIFIC';
  lat: number;
  lon: number;
  elevationM: number;
  frequencyBand: string; // e.g. "2.7 – 3.0 GHz (S-Band)"
  peakPowerKw: number; // 750 kW
  beamWidthDeg: number; // 0.95 deg
  maxDopplerRangeKm: number; // 460 km
  operationalStatus: 'ACTIVE_SWEEP' | 'SURVEILLANCE' | 'CALIBRATION';
  nwsUrl: string;
  iemUrl: string;
}

export interface GoesSatelliteFeed {
  id: string;
  name: string;
  orbit: string;
  band: string;
  wavelength: string;
  primaryMission: string;
  viewUrl: string;
  previewImageUrl: string;
}

export interface JetStreamSector {
  sectorId: string;
  sectorName: string;
  boundingLatLon: [number, number];
  altitudeMslFt: number;
  averageCoreKnots: number;
  flightLevel: string;
  flowPattern: 'ZONAL_FAST' | 'MERIDIONAL_TROUGH' | 'RIDGE_BLOCKING' | 'CUT_OFF_LOW';
  atmosphericImpact: string;
}

export interface HighPowerRfTower {
  id: string;
  callsignOrName: string;
  structureType: 'TELEVISION_BROADCAST' | 'AM_FM_ARRAY' | 'CELLULAR_5G_MACRO' | 'MILITARY_COMM' | 'RESEARCH_HF';
  locationDescription: string;
  lat: number;
  lon: number;
  heightAglM: number;
  heightAmslM: number;
  erpKw: number;
  frequencyRange: string;
  fccAsrNumber?: string;
}

// -------------------------------------------------------------
// 1. Curated National NEXRAD WSR-88D Doppler Array
// -------------------------------------------------------------
export const NEXRAD_RADAR_STATIONS: NexradRadarStation[] = [
  // West Coast
  {
    id: 'KATX',
    name: 'Seattle / Camano Island WSR-88D',
    state: 'WA',
    region: 'WEST_COAST',
    lat: 48.1947,
    lon: -122.4958,
    elevationM: 151,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KATX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=ATX'
  },
  {
    id: 'KRTX',
    name: 'Portland / Scappoose WSR-88D',
    state: 'OR',
    region: 'WEST_COAST',
    lat: 45.7147,
    lon: -122.9644,
    elevationM: 485,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KRTX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=RTX'
  },
  {
    id: 'KMUX',
    name: 'San Francisco Bay Area / Mount Umunhum',
    state: 'CA',
    region: 'WEST_COAST',
    lat: 37.1553,
    lon: -121.8983,
    elevationM: 1047,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KMUX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=MUX'
  },
  {
    id: 'KSOX',
    name: 'Santa Ana Mountains / Orange County',
    state: 'CA',
    region: 'WEST_COAST',
    lat: 33.8178,
    lon: -117.6358,
    elevationM: 928,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KSOX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=SOX'
  },
  {
    id: 'KNKX',
    name: 'San Diego / Miramar WSR-88D',
    state: 'CA',
    region: 'WEST_COAST',
    lat: 32.9189,
    lon: -117.0419,
    elevationM: 324,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KNKX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=NKX'
  },

  // Rockies & Intermountain
  {
    id: 'KFTG',
    name: 'Denver / Front Range WSR-88D',
    state: 'CO',
    region: 'ROCKIES',
    lat: 39.7867,
    lon: -104.5458,
    elevationM: 1675,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KFTG/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=FTG'
  },
  {
    id: 'KMTX',
    name: 'Salt Lake City / Promontory Point',
    state: 'UT',
    region: 'ROCKIES',
    lat: 41.2628,
    lon: -112.4478,
    elevationM: 2011,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KMTX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=MTX'
  },
  {
    id: 'KFSX',
    name: 'Flagstaff / Mormon Mountain',
    state: 'AZ',
    region: 'ROCKIES',
    lat: 34.5744,
    lon: -111.1983,
    elevationM: 2217,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KFSX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=FSX'
  },

  // Central Plains (Tornado Alley)
  {
    id: 'KTLX',
    name: 'Oklahoma City / Twin Lakes WSR-88D',
    state: 'OK',
    region: 'CENTRAL_PLAINS',
    lat: 35.3331,
    lon: -97.2778,
    elevationM: 370,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KTLX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=TLX'
  },
  {
    id: 'KFWS',
    name: 'Dallas / Fort Worth WSR-88D',
    state: 'TX',
    region: 'CENTRAL_PLAINS',
    lat: 32.5731,
    lon: -97.3031,
    elevationM: 228,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KFWS/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=FWS'
  },
  {
    id: 'KICT',
    name: 'Wichita WSR-88D',
    state: 'KS',
    region: 'CENTRAL_PLAINS',
    lat: 37.6547,
    lon: -97.4431,
    elevationM: 421,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KICT/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=ICT'
  },
  {
    id: 'KDMX',
    name: 'Des Moines / Johnston WSR-88D',
    state: 'IA',
    region: 'CENTRAL_PLAINS',
    lat: 41.7314,
    lon: -93.7228,
    elevationM: 300,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KDMX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=DMX'
  },

  // Midwest & Great Lakes
  {
    id: 'KLOT',
    name: 'Chicago / Romeoville WSR-88D',
    state: 'IL',
    region: 'MIDWEST',
    lat: 41.6044,
    lon: -88.0847,
    elevationM: 202,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KLOT/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=LOT'
  },
  {
    id: 'KDTX',
    name: 'Detroit / White Lake WSR-88D',
    state: 'MI',
    region: 'MIDWEST',
    lat: 42.6997,
    lon: -83.4719,
    elevationM: 341,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KDTX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=DTX'
  },
  {
    id: 'KMPX',
    name: 'Minneapolis / Chanhassen WSR-88D',
    state: 'MN',
    region: 'MIDWEST',
    lat: 44.8489,
    lon: -93.5656,
    elevationM: 326,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KMPX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=MPX'
  },
  {
    id: 'KLSX',
    name: 'St. Louis / Weldon Spring WSR-88D',
    state: 'MO',
    region: 'MIDWEST',
    lat: 38.6989,
    lon: -90.6828,
    elevationM: 204,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KLSX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=LSX'
  },

  // Northeast Corridor
  {
    id: 'KOKX',
    name: 'New York / Upton Brookhaven',
    state: 'NY',
    region: 'NORTHEAST',
    lat: 40.8656,
    lon: -72.8639,
    elevationM: 40,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KOKX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=OKX'
  },
  {
    id: 'KDIX',
    name: 'Philadelphia / Fort Dix WSR-88D',
    state: 'NJ',
    region: 'NORTHEAST',
    lat: 39.9469,
    lon: -74.4108,
    elevationM: 52,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KDIX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=DIX'
  },
  {
    id: 'KBOX',
    name: 'Boston / Taunton WSR-88D',
    state: 'MA',
    region: 'NORTHEAST',
    lat: 41.9558,
    lon: -71.1369,
    elevationM: 61,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KBOX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=BOX'
  },
  {
    id: 'KLWX',
    name: 'Washington DC / Sterling WSR-88D',
    state: 'VA',
    region: 'NORTHEAST',
    lat: 38.9761,
    lon: -77.4875,
    elevationM: 104,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KLWX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=LWX'
  },

  // Southeast & Gulf Coast
  {
    id: 'KAMX',
    name: 'Miami / Biscayne WSR-88D',
    state: 'FL',
    region: 'SOUTHEAST',
    lat: 25.6111,
    lon: -80.4128,
    elevationM: 18,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KAMX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=AMX'
  },
  {
    id: 'KHGX',
    name: 'Houston / Galveston WSR-88D',
    state: 'TX',
    region: 'SOUTHEAST',
    lat: 29.4719,
    lon: -95.0789,
    elevationM: 26,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KHGX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=HGX'
  },
  {
    id: 'KLIX',
    name: 'New Orleans / Slidell WSR-88D',
    state: 'LA',
    region: 'SOUTHEAST',
    lat: 30.3367,
    lon: -89.8256,
    elevationM: 37,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KLIX/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=LIX'
  },
  {
    id: 'KFFC',
    name: 'Atlanta / Peachtree City WSR-88D',
    state: 'GA',
    region: 'SOUTHEAST',
    lat: 33.3636,
    lon: -84.5658,
    elevationM: 275,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/KFFC/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=FFC'
  },

  // Alaska & Pacific
  {
    id: 'PAHG',
    name: 'Anchorage / Kenai WSR-88D',
    state: 'AK',
    region: 'ALASKA_PACIFIC',
    lat: 60.7258,
    lon: -151.3514,
    elevationM: 77,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/PAHG/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=AHG'
  },
  {
    id: 'PHKI',
    name: 'Kauai / South Kohala WSR-88D',
    state: 'HI',
    region: 'ALASKA_PACIFIC',
    lat: 21.9567,
    lon: -159.5622,
    elevationM: 49,
    frequencyBand: '2.7 – 3.0 GHz (S-Band Dual-Pol)',
    peakPowerKw: 750,
    beamWidthDeg: 0.95,
    maxDopplerRangeKm: 460,
    operationalStatus: 'ACTIVE_SWEEP',
    nwsUrl: 'https://radar.weather.gov/station/PHKI/standard',
    iemUrl: 'https://mesonet.agron.iastate.edu/current/mcview.phtml?prod=comprad&site=HKI'
  }
];

// -------------------------------------------------------------
// 2. NOAA GOES Satellite Environmental Feeds
// -------------------------------------------------------------
export const GOES_SATELLITE_FEEDS: GoesSatelliteFeed[] = [
  {
    id: 'goes-east-wv-ch8',
    name: 'GOES-East (GOES-16) Upper-Level Water Vapor',
    orbit: 'Geostationary 75.2°W',
    band: 'Band 8 (6.2 µm)',
    wavelength: '6.2 µm (High-Troposphere Water Vapor)',
    primaryMission: 'Tracks upper-troposphere dynamics, Jet Stream cores, Rossby wave cut-offs, dry intrusions, and atmospheric river transport corridors.',
    viewUrl: 'https://www.star.nesdis.noaa.gov/GOES/conus_band.php?sat=G16&band=08&length=24',
    previewImageUrl: 'https://cdn.star.nesdis.noaa.gov/GOES16/ABI/CONUS/08/latest.jpg'
  },
  {
    id: 'goes-east-wv-ch9',
    name: 'GOES-East (GOES-16) Mid-Level Water Vapor',
    orbit: 'Geostationary 75.2°W',
    band: 'Band 9 (6.9 µm)',
    wavelength: '6.9 µm (Mid-Troposphere Water Vapor)',
    primaryMission: 'Mid-level vorticity advection, deformation zones, tropical cyclone outflow, and severe convective pre-storm moisture convergence.',
    viewUrl: 'https://www.star.nesdis.noaa.gov/GOES/conus_band.php?sat=G16&band=09&length=24',
    previewImageUrl: 'https://cdn.star.nesdis.noaa.gov/GOES16/ABI/CONUS/09/latest.jpg'
  },
  {
    id: 'goes-east-ir-ch13',
    name: 'GOES-East (GOES-16) Clean Infrared',
    orbit: 'Geostationary 75.2°W',
    band: 'Band 13 (10.3 µm)',
    wavelength: '10.3 µm (Clean Longwave IR)',
    primaryMission: 'Day & night cloud-top brightness temperature, overshooting storm tops, severe convective vigor, and cold front propagation.',
    viewUrl: 'https://www.star.nesdis.noaa.gov/GOES/conus_band.php?sat=G16&band=13&length=24',
    previewImageUrl: 'https://cdn.star.nesdis.noaa.gov/GOES16/ABI/CONUS/13/latest.jpg'
  },
  {
    id: 'goes-east-geocolor',
    name: 'GOES-East (GOES-16) GeoColor TrueColor/NightIR',
    orbit: 'Geostationary 75.2°W',
    band: 'Multispectral GeoColor Composite',
    wavelength: 'RGB Blend + 10.3 µm Night IR + Night Lights',
    primaryMission: 'True-color daytime surface and cloud reflection, nighttime city lights, wildland smoke plume mapping, and volcanic ash dispersion.',
    viewUrl: 'https://www.star.nesdis.noaa.gov/GOES/conus.php?sat=G16',
    previewImageUrl: 'https://cdn.star.nesdis.noaa.gov/GOES16/ABI/CONUS/GEOCOLOR/latest.jpg'
  },
  {
    id: 'goes-west-geocolor',
    name: 'GOES-West (GOES-18) Pacific GeoColor Full-Disk',
    orbit: 'Geostationary 137.2°W',
    band: 'Multispectral GeoColor Composite',
    wavelength: 'RGB Blend + Night IR',
    primaryMission: 'Pacific atmospheric rivers, Aleutian low cyclogenesis, trans-Pacific pineapple express moisture trains, and West Coast onshore surges.',
    viewUrl: 'https://www.star.nesdis.noaa.gov/GOES/conus.php?sat=G18',
    previewImageUrl: 'https://cdn.star.nesdis.noaa.gov/GOES18/ABI/CONUS/GEOCOLOR/latest.jpg'
  }
];

// -------------------------------------------------------------
// 3. Real-Time Jet Stream Diagnostics (250 hPa Upper Troposphere)
// -------------------------------------------------------------
export const JET_STREAM_SECTORS: JetStreamSector[] = [
  {
    sectorId: 'jet-pacific-northwest',
    sectorName: 'Pacific Northwest Inflow / Aleutian Trough',
    boundingLatLon: [47.5, -125.0],
    altitudeMslFt: 34000,
    averageCoreKnots: 135,
    flightLevel: 'FL340 (250 hPa)',
    flowPattern: 'MERIDIONAL_TROUGH',
    atmosphericImpact: 'Carries deep Pacific atmospheric river moisture; triggers orographic precipitation over Cascades and Sierra Nevada.'
  },
  {
    sectorId: 'jet-central-plains',
    sectorName: 'Central Plains Tornado Alley Shear Core',
    boundingLatLon: [36.5, -98.0],
    altitudeMslFt: 36000,
    averageCoreKnots: 155,
    flightLevel: 'FL360 (250 hPa)',
    flowPattern: 'ZONAL_FAST',
    atmosphericImpact: 'Creates intense vertical wind shear and upper-level divergence, accelerating severe convective supercell development.'
  },
  {
    sectorId: 'jet-great-lakes',
    sectorName: 'Great Lakes Polar Jet Divergence',
    boundingLatLon: [43.0, -84.0],
    altitudeMslFt: 32000,
    averageCoreKnots: 145,
    flightLevel: 'FL320 (300 hPa)',
    flowPattern: 'ZONAL_FAST',
    atmosphericImpact: 'Drives rapid cyclogenesis, lake-effect snow squall development, and sub-zero Arctic air mass advection.'
  },
  {
    sectorId: 'jet-northeast-corridor',
    sectorName: "Mid-Atlantic & Northeast Nor'easter Jet Streak",
    boundingLatLon: [40.5, -73.5],
    altitudeMslFt: 35000,
    averageCoreKnots: 170,
    flightLevel: 'FL350 (250 hPa)',
    flowPattern: 'MERIDIONAL_TROUGH',
    atmosphericImpact: "Right-entrance quadrant divergence fuels bombogenesis in coastal nor'easters and Atlantic gale-force pressure gradients."
  }
];

// -------------------------------------------------------------
// 4. High-Power RF Broadcast Towers & Structures
// -------------------------------------------------------------
export const HIGH_POWER_RF_TOWERS: HighPowerRfTower[] = [
  {
    id: 'tower-sutro',
    callsignOrName: 'Sutro Tower Broadcast Superstructure',
    structureType: 'TELEVISION_BROADCAST',
    locationDescription: 'Mount Sutro, San Francisco, CA (Major West Coast FM/TV Tri-Leg Mast)',
    lat: 37.7552,
    lon: -122.4528,
    heightAglM: 297.8,
    heightAmslM: 552.0,
    erpKw: 1000.0,
    frequencyRange: '54 MHz – 608 MHz (VHF/UHF DTV) + 88 – 108 MHz FM',
    fccAsrNumber: 'ASR-1004123'
  },
  {
    id: 'tower-kxas-cedar-hill',
    callsignOrName: 'Cedar Hill Antenna Farm (Senior Mast)',
    structureType: 'TELEVISION_BROADCAST',
    locationDescription: 'Cedar Hill, TX (Dallas-Fort Worth Broadcast Supercluster)',
    lat: 32.5867,
    lon: -96.9689,
    heightAglM: 524.3,
    heightAmslM: 778.0,
    erpKw: 1000.0,
    frequencyRange: 'VHF/UHF DTV & 5G C-Band Co-locations',
    fccAsrNumber: 'ASR-1018902'
  },
  {
    id: 'tower-kvly',
    callsignOrName: 'KVLY-TV Mast (Tallest Man-Made Mast in Americas)',
    structureType: 'TELEVISION_BROADCAST',
    locationDescription: 'Blanchard, Traill County, ND (Guyed transmission mast)',
    lat: 47.3422,
    lon: -97.2892,
    heightAglM: 605.6,
    heightAmslM: 894.0,
    erpKw: 1000.0,
    frequencyRange: 'Digital UHF (Channel 44 / 653 MHz)',
    fccAsrNumber: 'ASR-1000725'
  },
  {
    id: 'tower-haarp-iri',
    callsignOrName: 'HAARP Ionospheric Research Instrument',
    structureType: 'RESEARCH_HF',
    locationDescription: 'Gakona, AK (180-Cross-Dipole High Frequency Phased Array)',
    lat: 62.3917,
    lon: -145.1500,
    heightAglM: 22.0,
    heightAmslM: 632.0,
    erpKw: 3600.0,
    frequencyRange: '2.7 MHz – 10.0 MHz High Frequency',
    fccAsrNumber: 'NTIA-FED-002'
  },
  {
    id: 'tower-wabc-lodi',
    callsignOrName: 'WABC-AM 770 High-Power Clear Channel Mast',
    structureType: 'AM_FM_ARRAY',
    locationDescription: 'Lodi, Bergen County, NJ (50 kW Class A Non-Directional Clear Channel)',
    lat: 40.8753,
    lon: -74.0847,
    heightAglM: 200.0,
    heightAmslM: 215.0,
    erpKw: 50.0,
    frequencyRange: '770 kHz AM Groundwave Carrier',
    fccAsrNumber: 'ASR-1011400'
  }
];
