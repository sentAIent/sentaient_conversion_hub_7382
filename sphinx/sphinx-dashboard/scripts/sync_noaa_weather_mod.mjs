#!/usr/bin/env node
// sync_noaa_weather_mod.mjs
// Fuses two authentic public datasets into SPHINX's structured NOAA Weather Modification Registry:
//  1. Official NOAA Central Library JSON feed (https://library.noaa.gov/ld.php?content_id=71666198)
//     Mandated under 15 U.S.C. § 330 (Public Law 92-205) — 1999 to present.
//  2. Donohue & Lamb (2025) MIT-licensed Form 17-4 structured extraction CSV
//     (https://github.com/jdonohue44/US-Cloud-Seeding-Analysis, Zenodo DOI 10.5281/zenodo.14925811)
//
// Zero fabricated rows. Seeding agents & apparatus are populated ONLY when explicitly present
// in the Form 17-4 CSV or NOAA title/activity text.
//
// Usage:
//   node sphinx/sphinx-dashboard/scripts/sync_noaa_weather_mod.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');

const NOAA_JSON_URL = 'https://library.noaa.gov/ld.php?content_id=71666198';
const FORM_174_CSV_URL =
  'https://raw.githubusercontent.com/jdonohue44/US-Cloud-Seeding-Analysis/main/data/cleaned_cloud_seeding_us_2000_2025.csv';

const OUT_PATHS = [
  path.join(repoRoot, 'netlify/functions/data/noaa-weather-modification.json'),
  path.join(repoRoot, 'sphinx/sphinx-dashboard/public/data/noaa-weather-modification.json'),
];

const US_STATES = {
  AL: { name: 'Alabama', lat: 32.8067, lon: -86.7911 },
  AK: { name: 'Alaska', lat: 63.5888, lon: -154.4931 },
  AZ: { name: 'Arizona', lat: 34.0489, lon: -111.0937 },
  AR: { name: 'Arkansas', lat: 34.7999, lon: -92.1999 },
  CA: { name: 'California', lat: 36.7783, lon: -119.4179 },
  CO: { name: 'Colorado', lat: 39.5501, lon: -105.7821 },
  CT: { name: 'Connecticut', lat: 41.6032, lon: -73.0877 },
  DE: { name: 'Delaware', lat: 38.9108, lon: -75.5277 },
  DC: { name: 'District of Columbia', lat: 38.9072, lon: -77.0369 },
  FL: { name: 'Florida', lat: 27.6648, lon: -81.5158 },
  GA: { name: 'Georgia', lat: 32.1656, lon: -82.9001 },
  HI: { name: 'Hawaii', lat: 19.8968, lon: -155.5828 },
  ID: { name: 'Idaho', lat: 44.0682, lon: -114.742 },
  IL: { name: 'Illinois', lat: 40.6331, lon: -89.3985 },
  IN: { name: 'Indiana', lat: 40.2672, lon: -86.1349 },
  IA: { name: 'Iowa', lat: 41.878, lon: -93.0977 },
  KS: { name: 'Kansas', lat: 39.0119, lon: -98.4842 },
  KY: { name: 'Kentucky', lat: 37.8393, lon: -84.27 },
  LA: { name: 'Louisiana', lat: 30.9843, lon: -91.9623 },
  ME: { name: 'Maine', lat: 45.2538, lon: -69.4455 },
  MD: { name: 'Maryland', lat: 39.0458, lon: -76.6413 },
  MA: { name: 'Massachusetts', lat: 42.4072, lon: -71.3824 },
  MI: { name: 'Michigan', lat: 44.3148, lon: -85.6024 },
  MN: { name: 'Minnesota', lat: 46.7296, lon: -94.6859 },
  MS: { name: 'Mississippi', lat: 32.3547, lon: -89.3985 },
  MO: { name: 'Missouri', lat: 37.9643, lon: -91.8318 },
  MT: { name: 'Montana', lat: 46.8797, lon: -110.3626 },
  NE: { name: 'Nebraska', lat: 41.4925, lon: -99.9018 },
  NV: { name: 'Nevada', lat: 38.8026, lon: -116.4194 },
  NH: { name: 'New Hampshire', lat: 43.1939, lon: -71.5724 },
  NJ: { name: 'New Jersey', lat: 40.0583, lon: -74.4057 },
  NM: { name: 'New Mexico', lat: 34.5199, lon: -105.8701 },
  NY: { name: 'New York', lat: 43.2994, lon: -74.2179 },
  NC: { name: 'North Carolina', lat: 35.7596, lon: -79.0193 },
  ND: { name: 'North Dakota', lat: 47.5515, lon: -101.002 },
  OH: { name: 'Ohio', lat: 40.4173, lon: -82.9071 },
  OK: { name: 'Oklahoma', lat: 35.4676, lon: -97.5164 },
  OR: { name: 'Oregon', lat: 43.8041, lon: -120.5542 },
  PA: { name: 'Pennsylvania', lat: 41.2033, lon: -77.1945 },
  PR: { name: 'Puerto Rico', lat: 18.2208, lon: -66.5901 },
  RI: { name: 'Rhode Island', lat: 41.5801, lon: -71.4774 },
  SC: { name: 'South Carolina', lat: 33.8361, lon: -81.1637 },
  SD: { name: 'South Dakota', lat: 43.9695, lon: -99.9018 },
  TN: { name: 'Tennessee', lat: 35.5175, lon: -86.5804 },
  TX: { name: 'Texas', lat: 31.9686, lon: -99.9018 },
  UT: { name: 'Utah', lat: 39.321, lon: -111.0937 },
  VT: { name: 'Vermont', lat: 44.5588, lon: -72.5778 },
  VA: { name: 'Virginia', lat: 37.4316, lon: -78.6569 },
  WA: { name: 'Washington', lat: 47.7511, lon: -120.7401 },
  WV: { name: 'West Virginia', lat: 38.5976, lon: -80.4545 },
  WI: { name: 'Wisconsin', lat: 43.7844, lon: -88.7879 },
  WY: { name: 'Wyoming', lat: 43.076, lon: -107.2903 },
};

const STATE_NAME_TO_CODE = Object.fromEntries(
  Object.entries(US_STATES).map(([code, meta]) => [meta.name.toLowerCase(), code])
);

// Curated basin, watershed, mountain range, and district gazetteer for real target-area geocoding.
const BASIN_GAZETTEER = [
  // Utah
  { match: /\balta\b|\bsnowbird\b|little cottonwood/i, state: 'UT', label: 'Alta / Snowbird (Little Cottonwood)', lat: 40.583, lon: -111.637, radiusKm: 30, precision: 'basin', client: 'Alta Ski Area / Snowbird' },
  { match: /six creeks/i, state: 'UT', label: 'Six Creeks (Wasatch Front)', lat: 40.66, lon: -111.72, radiusKm: 35, precision: 'basin', client: 'Salt Lake County / Metropolitan Water District' },
  { match: /western uintas|uinta basin|uintas/i, state: 'UT', label: 'Uinta Mountains Basin', lat: 40.72, lon: -110.55, radiusKm: 70, precision: 'basin', client: 'Utah Division of Water Resources / Weber Basin' },
  { match: /northern utah|cache|box elder|bear river/i, state: 'UT', label: 'Northern Utah / Bear River Range', lat: 41.73, lon: -111.65, radiusKm: 65, precision: 'basin', client: 'Utah Division of Water Resources' },
  { match: /tooele/i, state: 'UT', label: 'Tooele Valley / Stansbury Mountains', lat: 40.5, lon: -112.45, radiusKm: 45, precision: 'basin', client: 'Tooele County Water District' },
  { match: /central.*south.*utah|central utah|southern utah|sevier|beaver|tushar|panguitch|pahvant/i, state: 'UT', label: 'Central & Southern Utah (Tushar / Sevier)', lat: 38.45, lon: -112.35, radiusKm: 85, precision: 'basin', client: 'Utah Division of Water Resources' },
  { match: /wasatch plateau|emery|carbon county|sanpete/i, state: 'UT', label: 'Wasatch Plateau / Sanpete', lat: 39.38, lon: -111.35, radiusKm: 55, precision: 'basin', client: 'Utah Division of Water Resources' },
  { match: /manti|la sal|moab|san juan.*ut|abajo/i, state: 'UT', label: 'Manti-La Sal Mountains', lat: 38.48, lon: -109.25, radiusKm: 50, precision: 'basin', client: 'Utah Division of Water Resources' },
  { match: /weber|ogden|morgan/i, state: 'UT', label: 'Weber / Ogden River Basin', lat: 41.15, lon: -111.75, radiusKm: 45, precision: 'basin', client: 'Weber Basin Water Conservancy District' },
  { match: /provo|utah lake|deer creek/i, state: 'UT', label: 'Provo River / Wasatch Back', lat: 40.42, lon: -111.55, radiusKm: 40, precision: 'basin', client: 'Central Utah Water Conservancy District' },
  { match: /powder mountain|snowbasin/i, state: 'UT', label: 'Ogden / Snowbasin Range', lat: 41.22, lon: -111.86, radiusKm: 30, precision: 'basin' },

  // California
  { match: /kaweah/i, state: 'CA', label: 'Kaweah River Basin (Sierra Nevada)', lat: 36.45, lon: -118.78, radiusKm: 45, precision: 'basin', client: 'Kaweah Delta Water Conservation District' },
  { match: /\bkern\b/i, state: 'CA', label: 'Kern River Basin (Southern Sierra)', lat: 35.92, lon: -118.35, radiusKm: 55, precision: 'basin', client: 'Kern County Water Agency' },
  { match: /kings river/i, state: 'CA', label: 'Kings River Basin (Sierra Nevada)', lat: 36.93, lon: -118.92, radiusKm: 55, precision: 'basin', client: 'Kings River Conservation District' },
  { match: /san joaquin/i, state: 'CA', label: 'Upper San Joaquin River Basin', lat: 37.25, lon: -119.25, radiusKm: 55, precision: 'basin', client: 'Southern California Edison' },
  { match: /feather river|lake almanor|plumas|butte/i, state: 'CA', label: 'Feather River / Lake Almanor', lat: 40.18, lon: -121.05, radiusKm: 60, precision: 'basin', client: 'Pacific Gas & Electric (PG&E)' },
  { match: /american river|smud|sacramento.*sierra|el dorado/i, state: 'CA', label: 'Upper American River Basin', lat: 38.82, lon: -120.42, radiusKm: 45, precision: 'basin', client: 'Sacramento Municipal Utility District (SMUD)' },
  { match: /mokelumne/i, state: 'CA', label: 'Mokelumne River Basin', lat: 38.48, lon: -120.25, radiusKm: 40, precision: 'basin', client: 'Pacific Gas & Electric (PG&E)' },
  { match: /tuolumne|hetch hetchy|don pedro/i, state: 'CA', label: 'Tuolumne River Basin', lat: 37.92, lon: -119.95, radiusKm: 45, precision: 'basin', client: 'Turlock / Modesto Irrigation District' },
  { match: /stanislaus|calaveras/i, state: 'CA', label: 'Stanislaus River Basin', lat: 38.22, lon: -120.2, radiusKm: 40, precision: 'basin', client: 'Pacific Gas & Electric (PG&E)' },
  { match: /yuba/i, state: 'CA', label: 'Yuba River Basin', lat: 39.42, lon: -120.85, radiusKm: 40, precision: 'basin', client: 'Yuba Water Agency' },
  { match: /santa barbara|twitchell|cachuma/i, state: 'CA', label: 'Santa Barbara County Watersheds', lat: 34.62, lon: -119.92, radiusKm: 55, precision: 'basin', client: 'Santa Barbara County Water Agency' },
  { match: /eastern sierra|bishop|mammoth|owens|mono/i, state: 'CA', label: 'Eastern Sierra / Owens Valley', lat: 37.48, lon: -118.65, radiusKm: 60, precision: 'basin', client: 'Los Angeles Dept. of Water and Power (LADWP)' },
  { match: /lake tahoe|tahoe|truckee/i, state: 'CA', label: 'Lake Tahoe / Truckee Basin', lat: 39.15, lon: -120.08, radiusKm: 45, precision: 'basin', client: 'Desert Research Institute (DRI)' },
  { match: /pit river|mccloud|shasta/i, state: 'CA', label: 'Lake Almanor / Shasta / Pit River', lat: 40.98, lon: -121.65, radiusKm: 60, precision: 'basin', client: 'Pacific Gas & Electric (PG&E)' },
  { match: /los angeles|san gabriel/i, state: 'CA', label: 'San Gabriel Mountains (LA County)', lat: 34.28, lon: -117.85, radiusKm: 45, precision: 'basin', client: 'Los Angeles County Dept. of Public Works' },
  { match: /san bernardino|riverside|santa ana/i, state: 'CA', label: 'Santa Ana / San Bernardino Basin', lat: 34.15, lon: -117.15, radiusKm: 45, precision: 'basin', client: 'Santa Ana Watershed Project Authority' },
  { match: /monterey|salinas/i, state: 'CA', label: 'Monterey / Salinas Basin', lat: 36.4, lon: -121.45, radiusKm: 50, precision: 'basin' },
  { match: /san luis obispo|lopez/i, state: 'CA', label: 'San Luis Obispo County', lat: 35.28, lon: -120.65, radiusKm: 40, precision: 'basin' },
  { match: /san diego/i, state: 'CA', label: 'San Diego County Watersheds', lat: 33.0, lon: -116.85, radiusKm: 45, precision: 'basin' },
  { match: /sacramento.*fog|san francisco.*fog|marine cloud/i, state: 'CA', label: 'California Coast / Bay Area', lat: 37.77, lon: -122.42, radiusKm: 45, precision: 'region' },

  // Colorado
  { match: /never summer|north park|jackson county/i, state: 'CO', label: 'Never Summer Mountains / North Park', lat: 40.48, lon: -105.95, radiusKm: 40, precision: 'basin', client: 'Jackson County Water Conservancy District' },
  { match: /grand mesa/i, state: 'CO', label: 'Grand Mesa', lat: 39.03, lon: -108.05, radiusKm: 40, precision: 'basin', client: 'Grand Mesa Water Users' },
  { match: /san juan|durango|pagosa|animas|dolores|silverton|telluride/i, state: 'CO', label: 'San Juan Mountains', lat: 37.65, lon: -107.75, radiusKm: 65, precision: 'basin', client: 'Southwestern Water Conservation District' },
  { match: /vail|beaver creek|eagle/i, state: 'CO', label: 'Vail / Beaver Creek (Gore Range)', lat: 39.63, lon: -106.45, radiusKm: 35, precision: 'basin', client: 'Vail Resorts' },
  { match: /steamboat|park range|routt|yampa/i, state: 'CO', label: 'Park Range / Steamboat (Yampa)', lat: 40.48, lon: -106.75, radiusKm: 45, precision: 'basin', client: 'Upper Yampa Water Conservancy District' },
  { match: /central mountains|upper arkansas|gunnison|crest.*butte|chaffee|leadville|fremont|aspen|roaring fork/i, state: 'CO', label: 'Central Colorado / Upper Gunnison & Arkansas', lat: 38.85, lon: -106.55, radiusKm: 70, precision: 'basin', client: 'Colorado Water Conservation Board' },
  { match: /upper colorado|grand county|winter park|summit|breckenridge|frisco|keystone/i, state: 'CO', label: 'Upper Colorado / Summit & Grand Counties', lat: 39.85, lon: -106.0, radiusKm: 50, precision: 'basin', client: 'Northern Water / Denver Water' },
  { match: /st\.?\s*vrain|boulder|front range|poudre|larimer/i, state: 'CO', label: 'Northern Front Range / Poudre Basin', lat: 40.55, lon: -105.55, radiusKm: 45, precision: 'basin', client: 'St. Vrain & Left Hand Water Conservancy District' },
  { match: /sangre de cristo|san luis valley|rio grande.*co|creede/i, state: 'CO', label: 'Rio Grande / Sangre de Cristo (CO)', lat: 37.68, lon: -106.6, radiusKm: 60, precision: 'basin', client: 'Rio Grande Water Conservation District' },
  { match: /eastern colorado|sanborn|kit carson|yuma|plains/i, state: 'CO', label: 'Eastern Colorado Plains', lat: 39.35, lon: -102.8, radiusKm: 75, precision: 'region' },

  // Texas
  { match: /west texas|san angelo|concho|midland|odessa|big spring/i, state: 'TX', label: 'West Texas (Concho / Permian Basin)', lat: 31.65, lon: -100.85, radiusKm: 95, precision: 'basin', client: 'West Texas Weather Modification Association' },
  { match: /south texas|\bstwma\b|pleasanton|jourdanton|atascosa|san antonio|karnes|bee/i, state: 'TX', label: 'South Texas Weather Modification Area', lat: 28.85, lon: -98.45, radiusKm: 90, precision: 'basin', client: 'South Texas Weather Modification Association' },
  { match: /edwards aquifer|uvalde|bandera|medina|real county|kerr/i, state: 'TX', label: 'Edwards Aquifer Recharge Zone', lat: 29.55, lon: -99.45, radiusKm: 75, precision: 'basin', client: 'Edwards Aquifer Authority' },
  { match: /panhandle|amarillo|lubbock|high plains|plainview/i, state: 'TX', label: 'Texas Panhandle / High Plains', lat: 34.45, lon: -101.85, radiusKm: 95, precision: 'basin', client: 'Panhandle Groundwater Conservation District' },
  { match: /trans.?pecos|pecos|fort stockton|monahans|alpine/i, state: 'TX', label: 'Trans-Pecos Weather Modification Area', lat: 30.88, lon: -102.95, radiusKm: 90, precision: 'basin', client: 'Trans-Pecos Weather Modification Association' },
  { match: /southwest texas|del rio|eagle pass|winter garden|dimmit/i, state: 'TX', label: 'Southwest Texas / Winter Garden', lat: 28.65, lon: -100.1, radiusKm: 80, precision: 'basin', client: 'Southwest Texas Rain Enhancement Association' },
  { match: /rolling plains|abilene|wichita falls|knox|haskell/i, state: 'TX', label: 'Texas Rolling Plains', lat: 33.15, lon: -99.75, radiusKm: 85, precision: 'basin', client: 'Texas Dept. of Licensing and Regulation (TDLR)' },
  { match: /brazos|waco|temple|central texas/i, state: 'TX', label: 'Central Texas / Brazos Valley', lat: 31.35, lon: -97.45, radiusKm: 70, precision: 'region' },

  // Idaho
  { match: /boise river|boise mountains|marrow|lucky peak/i, state: 'ID', label: 'Boise River Basin', lat: 43.82, lon: -115.65, radiusKm: 55, precision: 'basin', client: 'Boise Project Board of Control / Idaho Power' },
  { match: /payette|mccall|cascade|long valley/i, state: 'ID', label: 'Payette River Basin', lat: 44.52, lon: -115.95, radiusKm: 55, precision: 'basin', client: 'Idaho Power Company' },
  { match: /upper snake|teton|palisades|henry'?s fork|rexburg|island park/i, state: 'ID', label: 'Upper Snake River Basin', lat: 43.85, lon: -111.55, radiusKm: 75, precision: 'basin', client: 'Idaho Water Resource Board / Water District 01' },
  { match: /wood river|sun valley|ketchum|big wood|little wood|blaine/i, state: 'ID', label: 'Wood River Basin (Sun Valley)', lat: 43.68, lon: -114.35, radiusKm: 45, precision: 'basin', client: 'Idaho Water Resource Board' },
  { match: /west central|treasure valley|weiser|adams/i, state: 'ID', label: 'West Central Idaho Mountains', lat: 44.65, lon: -116.55, radiusKm: 55, precision: 'basin', client: 'Idaho Power Company' },
  { match: /lemhi|salmon river|sawtooth|stanley|custer/i, state: 'ID', label: 'Upper Salmon / Sawtooth Range', lat: 44.22, lon: -114.85, radiusKm: 55, precision: 'basin', client: 'Idaho Water Resource Board' },
  { match: /south.?eastern idaho|bear lake|caribou|soda springs|bannock|franklin/i, state: 'ID', label: 'Southeastern Idaho / Caribou Range', lat: 42.65, lon: -111.45, radiusKm: 60, precision: 'basin', client: 'Idaho Water Resource Board' },
  { match: /magic valley|twin falls|south hills|cassia/i, state: 'ID', label: 'South Hills / Magic Valley', lat: 42.22, lon: -114.25, radiusKm: 45, precision: 'basin' },

  // Nevada
  { match: /ruby mountains|elko|humboldt|lamoille/i, state: 'NV', label: 'Ruby Mountains / Upper Humboldt', lat: 40.62, lon: -115.48, radiusKm: 55, precision: 'basin', client: 'Nevada Cloud Seeding Program / DRI' },
  { match: /spring mountains|las vegas|mt\.?\s*charleston/i, state: 'NV', label: 'Spring Mountains (Clark County)', lat: 36.27, lon: -115.65, radiusKm: 35, precision: 'basin', client: 'Desert Research Institute (DRI)' },
  { match: /toiyabe|austin|reese|central nevada|white pine|ely|schell/i, state: 'NV', label: 'Central Nevada (Toiyabe / Schell Creek)', lat: 39.25, lon: -116.25, radiusKm: 75, precision: 'basin', client: 'Desert Research Institute (DRI)' },
  { match: /walker river|carson|reno|washoe|virginia range|sierras?.*nv/i, state: 'NV', label: 'Truckee / Carson / Walker Basins (NV)', lat: 39.15, lon: -119.65, radiusKm: 55, precision: 'basin', client: 'Desert Research Institute (DRI)' },
  { match: /independence|tuscarora|santa rosa|winnemucca|oywhee|owyhee/i, state: 'NV', label: 'Northern Nevada Ranges (Owyhee / Santa Rosa)', lat: 41.55, lon: -116.85, radiusKm: 70, precision: 'basin', client: 'Desert Research Institute (DRI)' },

  // Wyoming
  { match: /wind river|pinedale|lander|fremont.*wy|sublette/i, state: 'WY', label: 'Wind River Range', lat: 43.12, lon: -109.62, radiusKm: 60, precision: 'basin', client: 'Wyoming Water Development Commission' },
  { match: /medicine bow|sierra madre|snowy range|encampment|carbon.*wy/i, state: 'WY', label: 'Medicine Bow / Sierra Madre Range', lat: 41.32, lon: -106.58, radiusKm: 55, precision: 'basin', client: 'Wyoming Water Development Commission' },
  { match: /wyoming range|salt river.*wy|star valley|lincoln/i, state: 'WY', label: 'Wyoming & Salt River Ranges', lat: 42.65, lon: -110.75, radiusKm: 50, precision: 'basin', client: 'Wyoming Water Development Commission' },
  { match: /bighorn|big horn|sheridan|buffalo/i, state: 'WY', label: 'Bighorn Mountains', lat: 44.35, lon: -107.18, radiusKm: 55, precision: 'basin', client: 'Wyoming Water Development Commission' },
  { match: /laramie|teton.*wy|jackson hole/i, state: 'WY', label: 'Teton / Western Wyoming', lat: 43.65, lon: -110.78, radiusKm: 45, precision: 'basin', client: 'Wyoming Water Development Commission' },

  // North Dakota
  { match: /ndcmp|north dakota|bowman|williams|mckenzie|ward|mountrail|burke|slope|williston|minot|watford/i, state: 'ND', label: 'Western North Dakota (NDCMP)', lat: 47.72, lon: -102.95, radiusKm: 95, precision: 'basin', client: 'North Dakota Atmospheric Resource Board' },

  // Kansas
  { match: /kansas|wkwdp|western kansas|goodland|colby|garden city|dodge city|gmd|lakin/i, state: 'KS', label: 'Western Kansas (GMD #1)', lat: 38.48, lon: -101.25, radiusKm: 85, precision: 'basin', client: 'Western Kansas Groundwater Management District #1' },

  // Oregon
  { match: /westfall|malheur|baker|wallowa|blue mountain|eastern oregon|john day|deschutes/i, state: 'OR', label: 'Eastern Oregon / Blue Mountains', lat: 44.35, lon: -118.25, radiusKm: 65, precision: 'basin' },
  { match: /medford|klamath|crater|rogue/i, state: 'OR', label: 'Southern Oregon / Rogue Valley (Medford)', lat: 42.33, lon: -122.88, radiusKm: 55, precision: 'basin' },

  // New Mexico
  { match: /new mexico|sandia|jemez|taos|sangre.*nm|sacramento.*nm|ruidoso|gila/i, state: 'NM', label: 'New Mexico Mountain Watersheds', lat: 35.95, lon: -105.75, radiusKm: 65, precision: 'basin' },

  // Arizona, Washington, Montana, Oklahoma, Alaska, North Carolina, Georgia, Puerto Rico
  { match: /pinal|tucson|phoenix|white mountain|arizona|salt river.*az|mogollon/i, state: 'AZ', label: 'Arizona Watershed / Test Area', lat: 33.95, lon: -111.05, radiusKm: 60, precision: 'region' },
  { match: /yakima|cascades.*wa|spokane|washington|sea.?tac|fog.*wa/i, state: 'WA', label: 'Washington State Target Area', lat: 47.45, lon: -121.35, radiusKm: 55, precision: 'region' },
  { match: /montana|beaverhead|gallatin|bozeman|flathead|missoula/i, state: 'MT', label: 'Montana Mountain Target Area', lat: 45.8, lon: -111.4, radiusKm: 65, precision: 'region' },
  { match: /oklahoma|altus|wichita mountain|panhandle.*ok/i, state: 'OK', label: 'Western Oklahoma Target Area', lat: 35.1, lon: -99.2, radiusKm: 65, precision: 'region' },
  { match: /alaska|anchorage|fairbanks|juneau/i, state: 'AK', label: 'Alaska Test / Fog Area', lat: 64.2, lon: -149.5, radiusKm: 70, precision: 'region' },
  { match: /north carolina|asheville|blue ridge|charlotte/i, state: 'NC', label: 'North Carolina Target Area', lat: 35.6, lon: -82.55, radiusKm: 55, precision: 'region' },
  { match: /georgia|atlanta|savannah/i, state: 'GA', label: 'Georgia Target Area', lat: 33.4, lon: -84.0, radiusKm: 55, precision: 'region' },
  { match: /puerto rico|san juan/i, state: 'PR', label: 'Puerto Rico Target Area', lat: 18.22, lon: -66.59, radiusKm: 45, precision: 'region' },
  { match: /alberta|canada/i, state: 'ND', label: 'Northern Plains / Cross-Border', lat: 48.95, lon: -103.5, radiusKm: 60, precision: 'region' },
];

const AGENT_RULES = [
  { label: 'Silver Iodide', re: /\bsilver\s*iodide\b|\bagi\b|\bag[- ]?i\b/i },
  { label: 'Dry Ice (CO2)', re: /\bdry\s*ice\b|\bcarbon\s*dioxide\b|\bco2\b/i },
  { label: 'Liquid Propane', re: /\bliquid\s*propane\b|\bpropane\b/i },
  { label: 'Hygroscopic Salts', re: /\bhygroscopic\b|\bflare.*salt|\bsalt\s*aerosol|\bcloud\s*condensation/i },
  { label: 'Calcium Chloride', re: /\bcalcium\s*chloride\b|\bcacl2\b/i },
  { label: 'Sodium Chloride', re: /\bsodium\s*chloride\b|\bnacl\b/i },
  { label: 'Potassium Chloride', re: /\bpotassium\s*chloride\b|\bkcl\b/i },
  { label: 'Sea Salt Aerosol', re: /\bsea\s*salt\b|\bmarine\s*aerosol/i },
  { label: 'Acetone / AgI Solution', re: /\bacetone\b/i },
  { label: 'Urea', re: /\burea\b/i },
  { label: 'Water Spray / Mist', re: /\bwater\s*(?:droplet|spray|mist)\b/i },
];

const APPARATUS_RULES = [
  { label: 'Airborne', re: /\bairborne\b|\baircraft\b|\bplane\b|\baerial\b/i },
  { label: 'Ground Generator', re: /\bground\b|\bgenerator\b|\bice\s*nuclei\s*generator\b|\bpropane\s*dispenser/i },
  { label: 'Flare / Pyrotechnic', re: /\bflare\b|\bpyrotechnic\b|\bburn[- ]?in[- ]?place\b|\bejectable\b/i },
  { label: 'Drone / UAS', re: /\bdrone\b|\buas\b|\buav\b|\buncrewed\b|\bunmanned\b/i },
  { label: 'Rocket / Cannon', re: /\brocket\b|\bcannon\b|\banti[- ]?hail/i },
];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim().length > 0)) rows.push(row);
  }
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((cols) => {
    const obj = {};
    header.forEach((h, idx) => {
      obj[h] = (cols[idx] ?? '').trim();
    });
    return obj;
  });
}

function stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function canonicalizeContractor(raw) {
  const s = String(raw || '').trim();
  if (!s || /^unknown$|^n\/?a$|^none$|^not recorded$/i.test(s)) return 'Not recorded';
  if (/north american weather consultants|\bnawc\b/i.test(s)) {
    return 'North American Weather Consultants (NAWC)';
  }
  if (/rainmaker/i.test(s)) {
    return 'Rainmaker Technology Corporation';
  }
  if (/weather modification(?:,?\s*inc|\s*llc|\s*international|\s*corp)?|\bwmi\b/i.test(s)) {
    return 'Weather Modification International (WMI)';
  }
  if (/western weather consultants|\bwwc\b/i.test(s)) {
    return 'Western Weather Consultants';
  }
  if (/desert research institute|\bdri\b/i.test(s)) {
    return 'Desert Research Institute (DRI)';
  }
  if (/pacific gas.*electric|\bpg&?e\b/i.test(s)) {
    return 'Pacific Gas & Electric (PG&E)';
  }
  if (/rhs consulting|\brhs\b/i.test(s)) {
    return 'RHS Consulting';
  }
  if (/sacramento municipal utility|\bsmud\b/i.test(s)) {
    return 'Sacramento Municipal Utility District (SMUD)';
  }
  if (/idaho power/i.test(s)) {
    return 'Idaho Power Company';
  }
  if (/southern california edison|\bsce\b/i.test(s)) {
    return 'Southern California Edison';
  }
  if (/south texas weather mod/i.test(s)) {
    return 'South Texas Weather Modification Association';
  }
  if (/west texas weather mod/i.test(s)) {
    return 'West Texas Weather Modification Association';
  }
  if (/southwest texas rain/i.test(s)) {
    return 'Southwest Texas Rain Enhancement Association';
  }
  if (/trans.?pecos/i.test(s)) {
    return 'Trans-Pecos Weather Modification Association';
  }
  if (/panhandle groundwater/i.test(s)) {
    return 'Panhandle Groundwater Conservation District';
  }
  if (/seeding operations.*research|\bsoar\b/i.test(s)) {
    return 'SOAR (Seeding Operations & Atmospheric Research)';
  }
  if (/national center for atmospheric research|\bncar\b/i.test(s)) {
    return 'NSF NCAR';
  }
  if (/atmospheric.*inc/i.test(s)) {
    return 'Atmospherics Incorporated';
  }
  if (/make sunsets/i.test(s)) {
    return 'Make Sunsets';
  }
  if (/vail resorts|vail associates/i.test(s)) {
    return 'Vail Resorts';
  }
  // Title-case clean fallback
  return s.replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\s+/g, ' ').trim();
}

function parseUsDateToIso(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) {
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const yr = s.match(/(19|20)\d{2}/);
    return yr ? `${yr[0]}-01-01` : null;
  }
  let year = Number(m[3]);
  if (year < 100) year += year >= 70 ? 1900 : 2000;
  const month = String(Number(m[1])).padStart(2, '0');
  const day = String(Number(m[2])).padStart(2, '0');
  if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return null;
  return `${year}-${month}-${day}`;
}

function parseDateRange(rawRange, fallbackYear) {
  const txt = String(rawRange || '').trim();
  const matches = [...txt.matchAll(/\b(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2})\b/g)].map((m) => m[1]);
  let startDateIso = matches[0] ? parseUsDateToIso(matches[0]) : null;
  let endDateIso = matches[1] ? parseUsDateToIso(matches[1]) : null;
  if (!startDateIso) {
    const years = [...txt.matchAll(/\b((?:19|20)\d{2})\b/g)].map((m) => Number(m[1]));
    if (years[0]) startDateIso = `${years[0]}-01-01`;
    if (years[1]) endDateIso = `${years[1]}-12-31`;
  }
  if (!startDateIso && fallbackYear) {
    startDateIso = `${fallbackYear}-01-01`;
  }
  if (!endDateIso && startDateIso) {
    endDateIso = startDateIso;
  }
  const startYear = startDateIso ? Number(startDateIso.slice(0, 4)) : fallbackYear || null;
  const endYear = endDateIso ? Number(endDateIso.slice(0, 4)) : startYear;
  return { startDateIso, endDateIso, startYear, endYear };
}

function classifyDocumentType(title, noaaNumber, url) {
  const lowerUrl = String(url || '').toLowerCase();
  const lowerTitle = String(title || '').toLowerCase();
  const lowerNum = String(noaaNumber || '').toLowerCase();
  const ext = lowerUrl.split('?')[0].split('.').pop() || '';
  if (['png', 'jpg', 'jpeg', 'bmp', 'gif', 'tif', 'tiff'].includes(ext) || /\bmap\b/.test(lowerTitle) || /-m\b/.test(lowerNum)) {
    return 'Map';
  }
  if (/\battachment\b|\baddendum\b|\bamendment\b|\bappendix\b|\bsupplement\b/.test(lowerTitle) || /-a\b/.test(lowerNum)) {
    return 'Attachment';
  }
  if (/\bfinal\b/.test(lowerTitle) || /\bfinal\b/.test(lowerUrl) || /-f\b/.test(lowerNum) || /\b17-4a\b/.test(lowerUrl)) {
    return 'Final report';
  }
  return 'Initial or interim report';
}

function classifyTypes(rawActivity, title, apparatusList) {
  const combined = `${rawActivity || ''} ${title || ''}`.toLowerCase();
  const types = new Set();
  if (/snow|snowpack|snowfall|winter precip/.test(combined)) types.add('Snowpack Augmentation');
  if (/rain|precip|drought|water supply|runoff|cloud seed/.test(combined)) {
    if (!(/snow/.test(combined) && !/rain|precip/.test(combined))) {
      types.add('Rain Augmentation');
    }
  }
  if (/hail/.test(combined)) types.add('Hail Mitigation');
  if (/fog/.test(combined)) types.add('Fog Dissipation');
  if (/ground generator|ground[- ]based/.test(combined) || apparatusList.includes('Ground Generator')) {
    types.add('Ground Generator');
  }
  if (/brighten|sun dim|solar radiation|stratospheric|reflective|albedo|make sunsets|cooling/.test(combined)) {
    types.add('Cloud Brightening / Sun Dimming');
  }
  if (/lightning/.test(combined)) types.add('Lightning Prevention');
  if (/research|experiment|study|test|trial|demo|eval/.test(combined)) types.add('Research');
  if (types.size === 0) {
    types.add(rawActivity ? 'Other' : 'Other');
  }
  return [...types];
}

function extractByRules(text, rules) {
  if (!text) return [];
  const out = [];
  for (const r of rules) {
    if (r.re.test(text)) out.push(r.label);
  }
  return out;
}

function inferFunding(client, contractor, title) {
  const c = `${client || ''} ${contractor || ''} ${title || ''}`.toLowerCase();
  if (/district|authority|board|commission|department|dept\.|county|state of|division of|bureau|agency|municipal|conservation|conservancy|university|dri|ncar|noaa|public works|association|water users|smud|ladwp|ndcmp/.test(c)) {
    if (/pg&e|pacific gas|edison|idaho power|ski|resort|vail|alta|snowbird|make sunsets|private/.test(c)) {
      return 'partially_taxpayer';
    }
    return 'fully_taxpayer';
  }
  if (/pg&e|pacific gas|southern california edison|idaho power|ski|resort|vail|alta|snowbird|make sunsets|corp|llc|inc\./.test(c)) {
    return 'private';
  }
  return 'unclear';
}

function resolveStateCode(csvRow, noaaNumber, title, filename) {
  if (csvRow?.state) {
    const clean = csvRow.state.trim().toLowerCase();
    if (STATE_NAME_TO_CODE[clean]) return STATE_NAME_TO_CODE[clean];
    const upper = clean.toUpperCase();
    if (US_STATES[upper]) return upper;
    for (const [name, code] of Object.entries(STATE_NAME_TO_CODE)) {
      if (clean.includes(name)) return code;
    }
  }
  const numCode = String(noaaNumber || '').match(/^\d{4}([A-Z]{2})/) || String(noaaNumber || '').match(/^([A-Z]{2})\d{4}/);
  if (numCode && US_STATES[numCode[1]]) return numCode[1];
  if (/pacific gas\s*&\s*electric|\bpg&e\b/i.test(`${title || ''} ${filename || ''}`)) return 'CA';

  const hay = `${title || ''} ${filename || ''}`.toLowerCase();
  // Explicit state names (longest first to avoid West Virginia / Virginia collisions)
  const names = Object.entries(STATE_NAME_TO_CODE).sort((a, b) => b[0].length - a[0].length);
  for (const [name, code] of names) {
    if (new RegExp(`\\b${name.replace(/\s+/g, '\\s+')}\\b`, 'i').test(hay)) {
      return code;
    }
  }
  // Basin gazetteer fallback
  for (const b of BASIN_GAZETTEER) {
    if (b.match.test(hay)) return b.state;
  }
  return null;
}

function geocodeRecord(stateCode, title, csvRow, filename) {
  const hay = `${title || ''} ${csvRow?.project || ''} ${csvRow?.target_area || ''} ${filename || ''}`;
  for (const b of BASIN_GAZETTEER) {
    if ((!stateCode || b.state === stateCode) && b.match.test(hay)) {
      return {
        lat: b.lat,
        lon: b.lon,
        radiusKm: b.radiusKm,
        geoPrecision: b.precision,
        targetLabel: csvRow?.target_area ? csvRow.target_area.replace(/\b([a-z])/g, (m) => m.toUpperCase()) : b.label,
        hintClient: b.client || null,
        hintState: b.state,
      };
    }
  }
  if (stateCode && US_STATES[stateCode]) {
    return {
      lat: US_STATES[stateCode].lat,
      lon: US_STATES[stateCode].lon,
      radiusKm: 90,
      geoPrecision: 'state_centroid',
      targetLabel: csvRow?.target_area
        ? csvRow.target_area.replace(/\b([a-z])/g, (m) => m.toUpperCase())
        : `${US_STATES[stateCode].name} (state area)`,
      hintClient: null,
      hintState: stateCode,
    };
  }
  return {
    lat: 39.8283,
    lon: -98.5795,
    radiusKm: 120,
    geoPrecision: 'state_centroid',
    targetLabel: 'United States (location unspecified in filing)',
    hintClient: null,
    hintState: null,
  };
}

async function fetchText(url, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SPHINX-NOAA-WeatherMod-Sync/1.0' },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log('[sync] Fetching NOAA Weather Modification JSON feed...');
  const noaaText = await fetchText(NOAA_JSON_URL, 45000);
  const noaaJson = JSON.parse(noaaText);
  const noaaRows = Array.isArray(noaaJson) ? noaaJson : noaaJson.data || [];
  if (noaaRows.length < 1000) {
    throw new Error(`Expected >=1000 NOAA rows, received ${noaaRows.length}`);
  }
  console.log(`[sync] Received ${noaaRows.length} official NOAA filing rows.`);

  console.log('[sync] Fetching Donohue & Lamb (2025) Form 17-4 structured CSV...');
  const csvText = await fetchText(FORM_174_CSV_URL, 30000);
  const csvRows = parseCsv(csvText);
  console.log(`[sync] Parsed ${csvRows.length} structured Form 17-4 rows.`);

  // Index Form 17-4 rows by normalized filename AND by (state|normProject|year)
  const byFilename = new Map();
  const byStateTitleYear = new Map();
  const byStateNumPrefix = new Map();
  for (const row of csvRows) {
    if (row.filename) {
      byFilename.set(normalizeKey(row.filename), row);
      const pref = row.filename.match(/^(\d{4}[A-Z]{2}[A-Z0-9]*)/i);
      if (pref) byStateNumPrefix.set(pref[1].toUpperCase(), row);
    }
    const stateCode = resolveStateCode(row, '', row.project, row.filename);
    if (stateCode && row.project && row.year) {
      byStateTitleYear.set(`${stateCode}|${normalizeKey(row.project)}|${row.year}`, row);
    }
  }

  let form174Matches = 0;
  let agentPopulatedCount = 0;
  let basinGeocodedCount = 0;

  const records = noaaRows.map((raw, idx) => {
    const title = stripHtml(raw['Project Designation']) || 'Untitled Weather Modification Filing';
    const rawProjHtml = String(raw['Project Number'] || '');
    const hrefMatch = rawProjHtml.match(/href="([^"]+)"/i);
    let noaaUrl = hrefMatch ? hrefMatch[1].trim() : '';
    if (noaaUrl.startsWith('http://library.oarcloud.noaa.gov')) {
      noaaUrl = noaaUrl.replace(/^http:\/\//, 'https://');
    } else if (noaaUrl.startsWith('http://library.noaa.gov')) {
      noaaUrl = noaaUrl.replace(/^http:\/\//, 'https://');
    }
    const noaaNumber = stripHtml(rawProjHtml) || `NOAA-${idx + 1}`;
    const filename = noaaUrl ? decodeURIComponent(noaaUrl.split('?')[0].split('/').pop() || '') : '';
    const rawActivity = stripHtml(raw.Activity);
    const rawDateRange = stripHtml(raw['Project Date Range']);
    const numYearMatch = noaaNumber.match(/\b((?:19|20)\d{2})\b/);
    const { startDateIso, endDateIso, startYear, endYear } = parseDateRange(
      rawDateRange,
      numYearMatch ? Number(numYearMatch[1]) : null
    );

    // Match Form 17-4 structured extraction
    let matched = byFilename.get(normalizeKey(filename)) || null;
    if (!matched) {
      const compactNum = noaaNumber.replace(/\s+/g, '').toUpperCase();
      if (byStateNumPrefix.has(compactNum)) {
        matched = byStateNumPrefix.get(compactNum);
      } else {
        const baseNoSuffix = compactNum.replace(/-[0-9MF A]+$/i, '');
        if (baseNoSuffix.length >= 8 && byStateNumPrefix.has(baseNoSuffix)) {
          matched = byStateNumPrefix.get(baseNoSuffix);
        }
      }
    }
    const prelimState = resolveStateCode(matched, noaaNumber, title, filename);
    if (!matched && prelimState && startYear) {
      matched =
        byStateTitleYear.get(`${prelimState}|${normalizeKey(title)}|${startYear}`) ||
        byStateTitleYear.get(`${prelimState}|${normalizeKey(title)}|${endYear}`) ||
        null;
    }
    if (matched) form174Matches++;

    const stateCode = resolveStateCode(matched, noaaNumber, title, filename) || prelimState || 'US';
    const stateName = US_STATES[stateCode]?.name || 'United States';
    const geo = geocodeRecord(stateCode === 'US' ? null : stateCode, title, matched, filename);
    if (geo.geoPrecision === 'basin') basinGeocodedCount++;

    const agentSourceText = [matched?.agent, rawActivity, title].filter(Boolean).join(' ; ');
    const agents = extractByRules(agentSourceText, AGENT_RULES);
    if (agents.length > 0) agentPopulatedCount++;

    const apparatusText = [matched?.apparatus, rawActivity, title].filter(Boolean).join(' ; ');
    const apparatus = extractByRules(apparatusText, APPARATUS_RULES);

    const documentType = classifyDocumentType(title, noaaNumber, noaaUrl);
    const types = classifyTypes(
      [rawActivity, matched?.purpose].filter(Boolean).join(' '),
      title,
      apparatus
    );

    const contractor = canonicalizeContractor(matched?.operator_affiliation || '');
    const client = geo.hintClient || (contractor !== 'Not recorded' && /district|authority|board|utility|edison|power|pg&e|vail|alta/i.test(contractor) ? contractor : 'Not recorded');
    const funding = inferFunding(client, contractor, title);

    // Rainmaker acquired NAWC in October 2024
    const isPostAcquisitionNawc =
      contractor === 'North American Weather Consultants (NAWC)' &&
      startDateIso &&
      startDateIso >= '2024-10-01';
    const parentEntity = isPostAcquisitionNawc ? 'Rainmaker Technology Corporation' : null;
    const acquisitionNote = isPostAcquisitionNawc
      ? 'Rainmaker Technology Corporation acquired NAWC in October 2024; post-sale filings appear under both NAWC and Rainmaker.'
      : null;

    return {
      id: `noaa-wm-${String(noaaNumber).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || idx}-${idx}`,
      noaaNumber,
      noaaUrl,
      filename,
      title,
      stateCode: geo.hintState || stateCode,
      stateName: US_STATES[geo.hintState || stateCode]?.name || stateName,
      targetArea: geo.targetLabel,
      controlArea: matched?.control_area ? matched.control_area.replace(/\b([a-z])/g, (m) => m.toUpperCase()) : null,
      lat: Number(geo.lat.toFixed(4)),
      lon: Number(geo.lon.toFixed(4)),
      radiusKm: geo.radiusKm,
      geoPrecision: geo.geoPrecision,
      rawDateRange,
      startDateIso,
      endDateIso,
      startYear,
      endYear,
      season: matched?.season || null,
      rawActivity: rawActivity || (matched?.purpose ? matched.purpose.replace(/\b([a-z])/g, (m) => m.toUpperCase()) : ''),
      documentType,
      types,
      agents,
      apparatus,
      contractor,
      parentEntity,
      acquisitionNote,
      client,
      funding,
      hasForm174Enrichment: Boolean(matched),
      sourceRef: matched ? 'NOAA Library + Form 17-4 CSV' : 'NOAA Library',
    };
  });

  // Sort newest first
  records.sort((a, b) => {
    const ad = a.startDateIso || `${a.startYear || 0}-01-01`;
    const bd = b.startDateIso || `${b.startYear || 0}-01-01`;
    if (bd !== ad) return bd.localeCompare(ad);
    return a.noaaNumber.localeCompare(b.noaaNumber);
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const activeNowCount = records.filter(
    (r) =>
      r.documentType !== 'Map' &&
      r.documentType !== 'Attachment' &&
      r.startDateIso &&
      r.endDateIso &&
      r.startDateIso <= todayIso &&
      r.endDateIso >= todayIso
  ).length;
  const years = records.map((r) => r.startYear).filter((y) => Number.isFinite(y));

  const payload = {
    schemaVersion: '1.0',
    updatedAt: new Date().toISOString(),
    sources: [
      {
        name: 'NOAA Central Library — Weather Modification Project Reports',
        url: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
        feedUrl: NOAA_JSON_URL,
        authority: '15 U.S.C. § 330 (Public Law 92-205)',
        note: 'Non-federal filings only; federal and military programs are exempt under 15 C.F.R. § 908.1.',
      },
      {
        name: 'Donohue & Lamb (2025) Structured Cloud Seeding Dataset',
        url: 'https://github.com/jdonohue44/US-Cloud-Seeding-Analysis',
        doi: '10.5281/zenodo.14925811',
        license: 'MIT / CC-BY-4.0',
        note: 'Structured NOAA Form 17-4 extraction (seeding agents, apparatus, operators, target/control basins, 2000–2025).',
      },
    ],
    stats: {
      totalRecords: records.length,
      reportsOnlyCount: records.filter((r) => r.documentType === 'Initial or interim report' || r.documentType === 'Final report').length,
      mapsAndAttachmentsCount: records.filter((r) => r.documentType === 'Map' || r.documentType === 'Attachment').length,
      form174Matches,
      agentPopulatedCount,
      basinGeocodedCount,
      activeNowCount,
      minYear: Math.min(...years),
      maxYear: Math.max(...years),
    },
    records,
  };

  const jsonOut = JSON.stringify(payload);
  for (const outPath of OUT_PATHS) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, jsonOut, 'utf8');
    console.log(`[sync] Wrote ${outPath} (${(jsonOut.length / 1024).toFixed(1)} KB)`);
  }

  console.log('[sync] SUMMARY:', JSON.stringify(payload.stats, null, 2));
}

main().catch((err) => {
  console.error('[sync] FAILED:', err);
  process.exit(1);
});
