import { OsintCache } from './cache.mjs';
import fetch from 'node-fetch';

export class WatchtowerService {
  
  async fetchAllOverpass(bboxString = null) {
    let searchBbox = this.bbox;
    let isGlobalQuery = false;
    let area = 999;
    if (bboxString) {
      let [sw_lon, sw_lat, ne_lon, ne_lat] = bboxString.split(',').map(parseFloat);
      
      // Fix wrapped longitudes
      while (sw_lon > 180) sw_lon -= 360;
      while (sw_lon < -180) sw_lon += 360;
      while (ne_lon > 180) ne_lon -= 360;
      while (ne_lon < -180) ne_lon += 360;
      
      // Clamp latitudes
      sw_lat = Math.max(-90, Math.min(90, sw_lat));
      ne_lat = Math.max(-90, Math.min(90, ne_lat));
      
      // Handle anti-meridian crossover (Overpass doesn't support min > max without split, so we clamp)
      if (sw_lon > ne_lon) {
         // Just clamp to global for now or swap
         sw_lon = -180;
         ne_lon = 180;
      }
      
      searchBbox = `${sw_lat},${sw_lon},${ne_lat},${ne_lon}`;
      area = Math.abs(ne_lat - sw_lat) * Math.abs(ne_lon - sw_lon);

      if (area > 25) {
        isGlobalQuery = true;
      }
    }

    const now = Date.now();
    if (this.lastOverpassFetch && (now - this.lastOverpassFetch < 15000) && this.cachedOverpassData && this.lastOverpassBbox === searchBbox) {
      console.log('[Sphinx Watchtower] Serving combined Overpass data from 15s cache');
      return this.cachedOverpassData;
    }

    let queryInner = '';
    
    // Critical Infrastructure (Safe for global zoom - NODES ONLY)
    queryInner += `
        node["telecom"="data_center"](${searchBbox});
        node["building"="data_center"](${searchBbox});
        node["proposed:telecom"="data_center"](${searchBbox});
        node["construction:telecom"="data_center"](${searchBbox});
        node["proposed:building"="data_center"](${searchBbox});
        node["construction:building"="data_center"](${searchBbox});
        node["building"="construction"]["construction"="data_center"](${searchBbox});

        node["man_made"="radar"](${searchBbox});
        node["military"="radar"](${searchBbox});
        
        node["amenity"="meteorological_station"](${searchBbox});
        node["man_made"="monitoring_station"]["monitoring:weather"="yes"](${searchBbox});
    `;

    // Regional Infrastructure (Queried when zoomed in slightly, area <= 25)
    if (!isGlobalQuery) {
      queryInner += `
        way["telecom"="data_center"](${searchBbox});
        way["building"="data_center"](${searchBbox});
        way["proposed:telecom"="data_center"](${searchBbox});
        way["construction:telecom"="data_center"](${searchBbox});
        way["proposed:building"="data_center"](${searchBbox});
        way["construction:building"="data_center"](${searchBbox});
        way["building"="construction"]["construction"="data_center"](${searchBbox});
        way["man_made"="radar"](${searchBbox});
        way["military"="radar"](${searchBbox});
        way["man_made"="monitoring_station"]["monitoring:weather"="yes"](${searchBbox});

        node["tourism"~"^(camp_site|wilderness_hut|caravan_site)$"](${searchBbox});
        way["tourism"~"^(camp_site|wilderness_hut|caravan_site)$"](${searchBbox});

        node["leisure"~"^(park|nature_reserve)$"](${searchBbox});

        node["aeroway"="helipad"](${searchBbox});
        way["aeroway"="helipad"](${searchBbox});
        node["aeroway"="aerodrome"](${searchBbox});
        way["aeroway"="aerodrome"](${searchBbox});
        
        node["amenity"="police"](${searchBbox});
        way["amenity"="police"](${searchBbox});
        node["amenity"="fire_station"](${searchBbox});
        way["amenity"="fire_station"](${searchBbox});
        node["amenity"="hospital"](${searchBbox});
        way["amenity"="hospital"](${searchBbox});
      `;
    }

    // Local Infrastructure (Queried only when zoomed in tightly, e.g. city or forest level)
    if (!isGlobalQuery && area <= 25) {
      queryInner += `
        way["leisure"~"^(park|nature_reserve)$"](${searchBbox});
        way["boundary"~"^(protected_area|forest)$"](${searchBbox});

        way["highway"="track"](${searchBbox});
        way["designation"="forest_service_road"](${searchBbox});

        node["natural"="spring"](${searchBbox});
        way["natural"="spring"](${searchBbox});
        node["amenity"="drinking_water"](${searchBbox});
        
        node["power"="substation"](${searchBbox});
        way["power"="substation"](${searchBbox});
        node["power"="plant"](${searchBbox});
        way["power"="plant"](${searchBbox});
        
        node["man_made"="surveillance"](${searchBbox});
        way["man_made"="surveillance"](${searchBbox});
        node["highway"="speed_camera"](${searchBbox});
        node["camera:type"="ALPR"](${searchBbox});
        node["camera:mount"](${searchBbox});
      `;
    }

    const query = `
      [out:json][timeout:25];
      (
        ${queryInner}
      );
      out center tags qt;
    `;

    let osmElements = [];
    try {
      const fetch = (await import('node-fetch')).default || (await import('node-fetch'));
      const endpoints = ['https://lz4.overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', this.overpassUrl];
      let lastErr = null;

      for (const endpoint of endpoints) {
        let timeoutId;
        try {
          const controller = new AbortController();
          timeoutId = setTimeout(() => controller.abort(), 2500);

          const response = await fetch(endpoint, {
            method: 'POST',
            body: 'data=' + encodeURIComponent(query),
            headers: { 
              'Content-Type': 'application/x-www-form-urlencoded',
              'User-Agent': 'SphinxOSINT/2.0 (sentaient_dev@sentaient.com)'
            },
            signal: controller.signal
          });

          if (!response.ok) throw new Error(`Overpass API Error: ${response.status}`);
          const data = await response.json();
          if (data && Array.isArray(data.elements)) {
            osmElements = data.elements;
            if (osmElements.length > 0) {
              this.cache.saveFeatures(osmElements);
            }
            lastErr = null;
            break;
          }
        } catch (err) {
          console.warn('[Sphinx Overpass Endpoint Error]', endpoint, err.message);
          lastErr = err;
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
        }
      }
      if (lastErr && osmElements.length === 0) throw lastErr;
    } catch (error) {
      console.error("[Sphinx Watchtower] Network fetch failed, falling back to SQLite cache:", error.message, "\nBbox is:", bboxString);
      if (bboxString) {
        let [sw_lon, sw_lat, ne_lon, ne_lat] = bboxString.split(',').map(parseFloat);
        osmElements = this.cache.getFeaturesInBbox(sw_lat, sw_lon, ne_lat, ne_lon);
        console.log(`[Sphinx Watchtower] Served ${osmElements.length} elements from offline cache.`);
      } else {
        return { error: true, message: error.message };
      }
    }

    try {

      const springs = [];
      const power = [];
      const aviation = [];
      const emergency = [];
      const cameras = [];
      const weatherStations = [];
      const dataCenters = [];
      const radars = [];
      const publicLands = [];
      const campsites = [];
      const trails = [];

      osmElements.forEach(element => {
        let lat = element.lat || (element.center && element.center.lat);
        let lon = element.lon || (element.center && element.center.lon);
        if (!lat && element.bounds) {
           lat = (element.bounds.minlat + element.bounds.maxlat) / 2;
           lon = (element.bounds.minlon + element.bounds.maxlon) / 2;
        }
        if (!lat || !lon) return;
        const tags = element.tags || {};
        
        let geom = { type: 'Point', coordinates: [lon, lat] };
        if (element.type === 'way' && element.geometry) {
          const coords = element.geometry.map(g => [g.lon, g.lat]);
          if (coords.length > 2 && coords[0][0] === coords[coords.length-1][0] && coords[0][1] === coords[coords.length-1][1]) {
            geom = { type: 'Polygon', coordinates: [coords] };
          } else {
            geom = { type: 'LineString', coordinates: coords };
          }
        } else if (element.type === 'relation' && element.members) {
           // For relations, try to build a polygon from the first outer way if possible, or just fallback to point
           const outerWay = element.members.find(m => m.type === 'way' && m.role === 'outer' && m.geometry);
           if (outerWay) {
             const coords = outerWay.geometry.map(g => [g.lon, g.lat]);
             if (coords.length > 2 && coords[0][0] === coords[coords.length-1][0] && coords[0][1] === coords[coords.length-1][1]) {
               geom = { type: 'Polygon', coordinates: [coords] };
             }
           }
        }


        if (tags['natural'] === 'spring' || tags['amenity'] === 'drinking_water') {
          springs.push({ type: 'Feature', properties: { type: 'spring', name: tags['name'] || 'Natural Spring', water: tags['drinking_water'] || 'unknown' }, geometry: geom });
        } else if (tags['power']) {
          power.push({ type: 'Feature', properties: { type: 'power', sub_type: tags['power'], name: tags['name'] || 'Power Infrastructure', operator: tags['operator'] || 'Unknown', voltage: tags['voltage'] || 'Unknown' }, geometry: geom });
        } else if (tags['aeroway']) {
          aviation.push({ type: 'Feature', properties: { type: 'aviation', sub_type: tags['aeroway'], name: tags['name'] || 'Aviation Facility', icao: tags['icao'] || 'None' }, geometry: geom });
        } else if (tags['amenity'] === 'police' || tags['amenity'] === 'fire_station' || tags['amenity'] === 'hospital') {
          emergency.push({ type: 'Feature', properties: { type: 'emergency', sub_type: tags['amenity'], name: tags['name'] || 'Emergency Facility' }, geometry: geom });
        } else if (tags['man_made'] === 'surveillance' || tags['highway'] === 'speed_camera' || tags['camera:type'] === 'ALPR' || tags['camera:mount']) {
          cameras.push({ type: 'Feature', properties: { type: 'camera', sub_type: tags['camera:type'] || 'CCTV', name: tags['name'] || 'Surveillance Node', operator: tags['operator'] || 'Unknown' }, geometry: geom });
        } else if (tags['man_made'] === 'monitoring_station' || tags['amenity'] === 'meteorological_station') {
          weatherStations.push({ type: 'Feature', properties: { type: 'weather_station', name: tags['name'] || 'Weather Station', operator: tags['operator'] || 'Unknown' }, geometry: geom });
        } else if (
          tags['telecom'] === 'data_center' || tags['building'] === 'data_center' ||
          tags['proposed:telecom'] === 'data_center' || tags['construction:telecom'] === 'data_center' ||
          tags['proposed:building'] === 'data_center' || tags['construction:building'] === 'data_center' ||
          (tags['building'] === 'construction' && tags['construction'] === 'data_center')
        ) {
          const isPlanned = !!(tags['proposed:telecom'] || tags['construction:telecom'] || tags['proposed:building'] || tags['construction:building'] || tags['building'] === 'construction');
          dataCenters.push({ type: 'Feature', properties: { type: 'data_center', name: tags['name'] || (isPlanned ? 'Planned Data Center' : 'Data Center'), operator: tags['operator'] || 'Unknown', status: isPlanned ? 'Planned / Construction' : 'Active' }, geometry: geom });
        } else if (tags['man_made'] === 'radar' || tags['military'] === 'radar' || (tags['name'] && tags['name'].includes('HAARP'))) {
          radars.push({ type: 'Feature', properties: { type: 'radar', name: tags['name'] || 'Radar Array / Array Facility', operator: tags['operator'] || 'Unknown' }, geometry: geom });
        } else if (tags['boundary'] === 'national_park' || tags['boundary'] === 'protected_area' || tags['boundary'] === 'forest' || tags['leisure'] === 'park' || tags['leisure'] === 'nature_reserve' || (tags['operator'] && /Bureau of Land Management|Forest Service|Park Service|Department of Natural Resources/i.test(tags['operator']))) {
          publicLands.push({ type: 'Feature', properties: { type: 'public_land', name: tags['name'] || 'Public Land / Park', operator: tags['operator'] || 'Unknown', boundary: tags['boundary'] || tags['leisure'] || 'public_land' }, geometry: geom });
        } else if (tags['tourism'] === 'camp_site' || tags['tourism'] === 'wilderness_hut' || tags['tourism'] === 'caravan_site') {
          campsites.push({ type: 'Feature', properties: { type: 'campsite', name: tags['name'] || 'Campsite', operator: tags['operator'] || 'Unknown', tourism: tags['tourism'] }, geometry: geom });
        } else if (tags['highway'] === 'path' || tags['highway'] === 'footway' || tags['highway'] === 'track' || tags['motorcycle'] === 'yes' || tags['atv'] === 'yes' || tags['4wd_only'] === 'yes' || tags['designation'] === 'forest_service_road') {
          trails.push({ type: 'Feature', properties: { type: 'trail', name: tags['name'] || 'Trail / Service Road', highway: tags['highway'] || 'track', surface: tags['surface'] || 'unknown', designation: tags['designation'] || 'none' }, geometry: geom });
        }
      });

      console.log(`[Sphinx Watchtower] Fetched combined Overpass data. (Springs: ${springs.length}, Power: ${power.length}, Aviation: ${aviation.length}, Emergency: ${emergency.length}, Cameras: ${cameras.length}, Weather: ${weatherStations.length}, DataCenters: ${dataCenters.length}, Radars: ${radars.length}, PublicLands: ${publicLands.length}, Campsites: ${campsites.length}, Trails: ${trails.length})`);

      this.lastOverpassFetch = Date.now();
      this.lastOverpassBbox = searchBbox;
      this.cachedOverpassData = { 
        data_centers: { type: 'FeatureCollection', features: dataCenters },
        radars: { type: 'FeatureCollection', features: radars },
        public_lands: { type: 'FeatureCollection', features: publicLands },
        campsites: { type: 'FeatureCollection', features: campsites },
        weather_stations: { type: 'FeatureCollection', features: weatherStations },
        aviation: { type: 'FeatureCollection', features: aviation }
      };
      
      // Only overwrite local dense infrastructure if we actually queried it (area <= 25)
      if (!isGlobalQuery) {
        this.cachedOverpassData.springs = { type: 'FeatureCollection', features: springs };
        this.cachedOverpassData.power = { type: 'FeatureCollection', features: power };
        this.cachedOverpassData.emergency = { type: 'FeatureCollection', features: emergency };
        this.cachedOverpassData.cameras = { type: 'FeatureCollection', features: cameras };
        this.cachedOverpassData.trails = { type: 'FeatureCollection', features: trails };
      }
      
      // If BBOX is massive and 0 elements found, log warning without returning error
      if (osmElements.length === 0 && area > 250) {
        console.warn('[Sphinx Watchtower] BBOX is large with 0 global elements found.');
      }
      
      return this.cachedOverpassData;
    } catch (error) {
      console.error('[Sphinx Watchtower] Failed to fetch combined Overpass Data:', error.message);
      return { error: true, message: error.message };
    }
  }
  constructor() {
    this.cache = new OsintCache();
    this.overpassUrl = 'https://overpass-api.de/api/interpreter';
    this.bbox = '38.8,-77.1,39.0,-76.9';
    this._fccDb = null;
    this._cellsDb = null;
    this._rtreeChecked = new Set();
  }

  _resolveUsCarrierName(mcc, net) {
    if (net === null || net === undefined || net === '') return 'Unknown Carrier';
    const numericNet = Number(net);
    const numericMcc = mcc == null ? null : Number(mcc);
    const usMccs = new Set([310, 311, 312, 313, 316]);
    if (!Number.isNaN(numericNet) && (numericMcc === null || usMccs.has(numericMcc))) {
      if (numericMcc === 311 && numericNet === 220) return 'UScellular (MNC 220)';
      const mncMap = {
        4: 'Verizon',
        5: 'Verizon',
        12: 'Verizon',
        70: 'AT&T',
        90: 'AT&T',
        120: 'Sprint / T-Mobile',
        150: 'AT&T',
        160: 'T-Mobile',
        170: 'AT&T',
        200: 'T-Mobile',
        210: 'T-Mobile',
        220: 'T-Mobile',
        230: 'T-Mobile',
        240: 'T-Mobile',
        250: 'T-Mobile',
        260: 'T-Mobile',
        270: 'T-Mobile',
        310: 'T-Mobile',
        340: 'Dish 5G',
        341: 'Dish 5G',
        380: 'AT&T',
        410: 'AT&T',
        480: 'Verizon',
        489: 'Verizon',
        490: 'T-Mobile',
        560: 'AT&T',
        580: 'UScellular',
        660: 'T-Mobile',
        680: 'AT&T',
        800: 'T-Mobile'
      };
      if (mncMap[numericNet]) return `${mncMap[numericNet]} (MNC ${numericNet})`;
      return `MNC ${numericNet}`;
    }
    return `MCC ${mcc ?? '?'} / MNC ${net}`;
  }

  _parseBbox(bboxString) {
    const parts = String(bboxString).split(',').map(Number);
    if (parts.length !== 4 || parts.some(n => !Number.isFinite(n))) return null;
    const minLon = Math.max(-180, Math.min(180, Math.min(parts[0], parts[2])));
    const maxLon = Math.max(-180, Math.min(180, Math.max(parts[0], parts[2])));
    const minLat = Math.max(-90, Math.min(90, Math.min(parts[1], parts[3])));
    const maxLat = Math.max(-90, Math.min(90, Math.max(parts[1], parts[3])));
    return { minLon, minLat, maxLon, maxLat };
  }

  _ensureRTreeIndex(Database, dbPath, tableName, rtreeName) {
    if (this._rtreeChecked.has(rtreeName)) return true;
    let roDb;
    try {
      roDb = new Database(dbPath, { readonly: true });
      const exists = roDb.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(rtreeName);
      if (exists) {
        this._rtreeChecked.add(rtreeName);
        return true;
      }
    } catch {
      return false;
    } finally {
      if (roDb) roDb.close();
    }

    let rwDb;
    try {
      rwDb = new Database(dbPath);
      rwDb.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS ${rtreeName} USING rtree(id, minLat, maxLat, minLon, maxLon);`);
      const countRow = rwDb.prepare(`SELECT COUNT(*) AS cnt FROM ${rtreeName}`).get();
      if (!countRow || countRow.cnt === 0) {
        rwDb.exec(`
          INSERT INTO ${rtreeName} (id, minLat, maxLat, minLon, maxLon)
          SELECT rowid, lat, lat, lon, lon
          FROM ${tableName}
          WHERE lat IS NOT NULL AND lon IS NOT NULL;
        `);
      }
      this._rtreeChecked.add(rtreeName);
      console.log(`[Sphinx Watchtower] Built R-Tree spatial index ${rtreeName} on ${tableName}.`);
      return true;
    } catch (error) {
      console.warn(`[Sphinx Watchtower] Failed to build R-Tree ${rtreeName}:`, error.message);
      return false;
    } finally {
      if (rwDb) rwDb.close();
    }
  }

  _sampleRowIds(ids, maxCount = 1500) {
    if (ids.length <= maxCount) return ids;
    const sampled = [];
    const step = ids.length / maxCount;
    for (let i = 0; i < maxCount; i++) {
      sampled.push(ids[Math.floor(i * step)]);
    }
    return sampled;
  }

  _queryRTreeRowIds(db, rtreeName, minLat, maxLat, minLon, maxLon, maxCount = 1500) {
    const latSpan = maxLat - minLat;
    const lonSpan = maxLon - minLon;
    const stmt = db.prepare(
      `SELECT id FROM ${rtreeName} WHERE maxLat >= ? AND minLat <= ? AND maxLon >= ? AND minLon <= ? LIMIT ?`
    );

    if (latSpan * lonSpan > 100) {
      const grid = 6;
      const latStep = latSpan / grid;
      const lonStep = lonSpan / grid;
      const perCell = Math.max(1, Math.ceil(maxCount / (grid * grid)));
      const seen = new Set();
      for (let i = 0; i < grid; i++) {
        const la0 = minLat + i * latStep;
        const la1 = i === grid - 1 ? maxLat : la0 + latStep;
        for (let j = 0; j < grid; j++) {
          const lo0 = minLon + j * lonStep;
          const lo1 = j === grid - 1 ? maxLon : lo0 + lonStep;
          const cellRows = stmt.all(la0, la1, lo0, lo1, perCell);
          for (const r of cellRows) {
            seen.add(r.id);
            if (seen.size >= maxCount) return Array.from(seen);
          }
        }
      }
      return Array.from(seen);
    }

    const matchedIds = stmt.all(minLat, maxLat, minLon, maxLon, 15000).map(r => r.id);
    return this._sampleRowIds(matchedIds, maxCount);
  }

  _fetchRowsByRowIds(db, columnsSql, tableName, rowIds) {
    const rows = [];
    const chunkSize = 500;
    for (let i = 0; i < rowIds.length; i += chunkSize) {
      const chunk = rowIds.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '?').join(',');
      const stmt = db.prepare(`SELECT rowid AS _rid, ${columnsSql} FROM ${tableName} WHERE rowid IN (${placeholders})`);
      rows.push(...stmt.all(...chunk));
    }
    return rows;
  }

  async fetchCellTowers(bboxString = null) {
    if (!bboxString) return { type: 'FeatureCollection', features: [] };
    const parsed = this._parseBbox(bboxString);
    if (!parsed) return { type: 'FeatureCollection', features: [] };
    const { minLon, minLat, maxLon, maxLat } = parsed;

    let features = [];
    const Database = (await import('better-sqlite3')).default;
    const fsMod = await import('fs');
    const path = await import('path');
    const { fileURLToPath } = await import('url');
    const __dirname = path.dirname(fileURLToPath(import.meta.url));

    // 1. Fetch Exact Physical Towers from FCC ASR Database via R-Tree
    const fccDbPath = path.join(__dirname, '../data/fcc-asr.db');
    if (fsMod.existsSync(fccDbPath)) {
      try {
        const hasRTree = this._ensureRTreeIndex(Database, fccDbPath, 'towers', 'towers_rtree');
        if (!this._fccDb) {
          this._fccDb = new Database(fccDbPath, { readonly: true });
        }
        let rows = [];
        if (hasRTree) {
          const sampledIds = this._queryRTreeRowIds(this._fccDb, 'towers_rtree', minLat, maxLat, minLon, maxLon, 1500);
          if (sampledIds.length > 0) {
            rows = this._fetchRowsByRowIds(
              this._fccDb,
              'id, asr, lat, lon, owner, structure_type, height, lighting',
              'towers',
              sampledIds
            );
          }
        } else {
          rows = this._fccDb.prepare(`
            SELECT rowid AS _rid, id, asr, lat, lon, owner, structure_type, height, lighting
            FROM towers
            WHERE lat >= ? AND lat <= ? AND lon >= ? AND lon <= ?
            LIMIT 1500
          `).all(minLat, maxLat, minLon, maxLon);
        }

        const fccTowers = rows.map(row => {
          const rawHeight = Number(row.height);
          const rawStructStr = row.structure_type == null ? '' : String(row.structure_type).trim();
          const structAsNum = rawStructStr && !/[a-zA-Z]/.test(rawStructStr) ? Number(rawStructStr) : NaN;
          let validHeight = Number.isFinite(rawHeight) && rawHeight > 0 && rawHeight <= 1000 ? rawHeight : null;
          let structureType = rawStructStr || 'Registered Tower';
          if (Number.isFinite(structAsNum) && structAsNum > 0 && structAsNum <= 1000) {
            if (!validHeight) validHeight = structAsNum;
            structureType = 'Registered Tower';
          }
          return {
            type: 'Feature',
            id: `fcc-${row.asr || row.id || row._rid}`,
            properties: {
              type: 'cell_tower',
              is_physical: true,
              radio: 'FCC Registered',
              net: row.owner || 'FCC Registrant',
              cell: row.asr || row.id,
              structure_type: structureType,
              height: validHeight,
              lighting: row.lighting,
              range: validHeight || 100
            },
            geometry: { type: 'Point', coordinates: [row.lon, row.lat] }
          };
        });

        features = features.concat(fccTowers);
        console.log(`[Sphinx Watchtower] Discovered ${fccTowers.length} physical towers from FCC ASR.`);
      } catch (error) {
        console.warn('[Sphinx Watchtower] Failed to query FCC ASR database:', error.message);
        if (this._fccDb) {
          try { this._fccDb.close(); } catch {}
          this._fccDb = null;
        }
      }
    }

    // 2. Fetch Coverage Centroids from OpenCelliD Local DB via R-Tree
    const dbPath = path.join(__dirname, '../data/towers.db');
    if (fsMod.existsSync(dbPath)) {
      try {
        const hasRTree = this._ensureRTreeIndex(Database, dbPath, 'cells', 'cells_rtree');
        if (!this._cellsDb) {
          this._cellsDb = new Database(dbPath, { readonly: true });
        }
        let rows = [];
        if (hasRTree) {
          const sampledIds = this._queryRTreeRowIds(this._cellsDb, 'cells_rtree', minLat, maxLat, minLon, maxLon, 1500);
          if (sampledIds.length > 0) {
            rows = this._fetchRowsByRowIds(
              this._cellsDb,
              'radio, mcc, net, cell, lon, lat, range',
              'cells',
              sampledIds
            );
          }
        } else {
          rows = this._cellsDb.prepare(`
            SELECT rowid AS _rid, radio, mcc, net, cell, lon, lat, range
            FROM cells
            WHERE lat >= ? AND lat <= ? AND lon >= ? AND lon <= ?
            LIMIT 1500
          `).all(minLat, maxLat, minLon, maxLon);
        }

        const centroidTowers = rows.map(row => ({
          type: 'Feature',
          id: `cell-${row.radio || 'unk'}-${row.net ?? '0'}-${row.cell ?? row._rid}-${row._rid}`,
          properties: {
            type: 'cell_tower',
            is_physical: false,
            radio: row.radio,
            net: this._resolveUsCarrierName(row.mcc, row.net),
            cell: row.cell,
            range: row.range
          },
          geometry: { type: 'Point', coordinates: [row.lon, row.lat] }
        }));

        features = features.concat(centroidTowers);
      } catch (error) {
        console.warn('[Sphinx Watchtower] Failed to query local cell tower database:', error.message);
        if (this._cellsDb) {
          try { this._cellsDb.close(); } catch {}
          this._cellsDb = null;
        }
      }
    }

    console.log(`[Sphinx Watchtower] Discovered ${features.length} total Cell Towers in bbox.`);
    return { type: 'FeatureCollection', features };
  }
}
