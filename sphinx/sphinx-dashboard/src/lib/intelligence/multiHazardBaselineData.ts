// multiHazardBaselineData.ts
// SPHINX Tactical OS - Global Disaster Baseline & Longitudinal Environmental Testing Registry
//
// Models the 22 Most Impactful and Catastrophic Disasters in Human History:
// - Nuclear & Radiological Catastrophes (Chernobyl, Fukushima, Rocky Flats, Three Mile Island, Hanford)
// - Chemical & Industrial Disasters (Bhopal, Seveso, Love Canal, Minamata, Times Beach, Toulouse AZF, Beirut Port, Libby Asbestos)
// - Military Munitions & Petrochemical Spills (Iowa AAP, Kuwait Oil Fires, Camp Lejeune, Deepwater Horizon, Texas City, East Palestine, Gulf Refinery)
// - Natural Geo-Hazards & Volcanic/Limnic Eruptions (Mount St. Helens, Lake Nyos, Great Smog of London, Centralia Mine Fire, Wildfire Mine Tailings)

import { DetonationEvent, SiteHazardProfile, MonitoringStation, TimeSeriesReading } from './toxicDetonationEngine';

// Re-export modular profiles
export * from './disasters/nuclearDisasters';
export * from './disasters/chemicalIndustrialDisasters';
export * from './disasters/militaryPetrochemicalDisasters';
export * from './disasters/naturalGeoDisasters';

import { NUCLEAR_DISASTER_EVENTS, CHERNOBYL_SITE_PROFILE, FUKUSHIMA_SITE_PROFILE, ROCKY_FLATS_SITE_PROFILE, THREE_MILE_ISLAND_SITE_PROFILE, HANFORD_SITE_HAZARD_PROFILE } from './disasters/nuclearDisasters';
import { CHEMICAL_DISASTER_EVENTS, BHOPAL_SITE_PROFILE, SEVESO_SITE_PROFILE, LOVE_CANAL_SITE_PROFILE, MINAMATA_SITE_PROFILE, TIMES_BEACH_SITE_PROFILE, TOULOUSE_AZF_SITE_PROFILE, BEIRUT_PORT_SITE_PROFILE, LIBBY_ASBESTOS_SITE_PROFILE } from './disasters/chemicalIndustrialDisasters';
import { MILITARY_PETROCHEM_EVENTS, IAAAP_SITE_HAZARD_PROFILE, KUWAIT_OIL_FIRES_SITE_PROFILE, CAMP_LEJEUNE_SITE_PROFILE, DEEPWATER_HORIZON_SITE_PROFILE, TEXAS_CITY_SITE_PROFILE, EAST_PALESTINE_SITE_HAZARD_PROFILE, GULF_REFINERY_SITE_HAZARD_PROFILE } from './disasters/militaryPetrochemicalDisasters';
import { NATURAL_GEO_EVENTS, MT_ST_HELENS_SITE_PROFILE, LAKE_NYOS_SITE_PROFILE, LONDON_SMOG_SITE_PROFILE, CENTRALIA_MINE_FIRE_SITE_PROFILE, WILDFIRE_MINE_TAILINGS_SITE_HAZARD_PROFILE } from './disasters/naturalGeoDisasters';

// Export canonical IAAAP stations for backward compatibility
export const IAAAP_MONITORING_STATIONS: MonitoringStation[] = MILITARY_PETROCHEM_EVENTS[0].monitoringStations || [];

// Comprehensive Registry of all 22 Catastrophic Disasters
export const COMPREHENSIVE_DETONATION_EVENTS: DetonationEvent[] = [
  ...MILITARY_PETROCHEM_EVENTS,
  ...NUCLEAR_DISASTER_EVENTS,
  ...CHEMICAL_DISASTER_EVENTS,
  ...NATURAL_GEO_EVENTS
];
