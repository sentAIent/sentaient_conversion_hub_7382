// sphinx-core/lib/weather_forecast.mjs
// Multi-horizon weather and wind forecast service with Open-Meteo integration & climate averages

import fetch from 'node-fetch';

function decodeWmoCode(code, rainMm = 0, snowCm = 0, cloudPct = 40) {
  if (snowCm >= 1.2 || code === 75 || code === 86) return { conditionText: 'Heavy Snow', icon: '❄️' };
  if (snowCm > 0 || (code >= 71 && code <= 77) || code === 85) return { conditionText: 'Snow Showers', icon: '❄️' };
  if (code === 95 || code === 96 || code === 99) return { conditionText: 'Thunderstorm', icon: '⛈️' };
  if (code === 66 || code === 67 || code === 56 || code === 57) return { conditionText: 'Freezing Rain', icon: '🌨️' };
  if (rainMm >= 5 || code === 65 || code === 82) return { conditionText: 'Heavy Rain', icon: '🌧️' };
  if (rainMm > 0.2 || (code >= 61 && code <= 63) || code === 80 || code === 81) return { conditionText: 'Rain', icon: '🌦️' };
  if (code >= 51 && code <= 55) return { conditionText: 'Light Drizzle', icon: '🌦️' };
  if (code === 45 || code === 48) return { conditionText: 'Fog / Mist', icon: '🌫️' };
  if (code === 3 || cloudPct >= 75) return { conditionText: 'Overcast', icon: '☁️' };
  if (code === 2 || cloudPct >= 35) return { conditionText: 'Partly Cloudy', icon: '⛅' };
  if (code === 1 || cloudPct >= 15) return { conditionText: 'Mainly Clear', icon: '🌤️' };
  return { conditionText: 'Clear Sky', icon: '☀️' };
}

export class WeatherForecastService {
  constructor() {
    this.cache = new Map();
    this.cacheTtlMs = 300000; // 5 minutes
  }

  getMonthlyClimateNormals(lat) {
    // Climatological standard normals based on latitude and solar insolation
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const isNorthern = lat >= 0;
    const absLat = Math.min(Math.abs(lat), 75);

    const annualMean = 28 - (absLat * 0.55);
    const amplitude = 3 + (absLat * 0.28);

    return months.map((month, idx) => {
      const phase = isNorthern ? (idx - 6) : idx;
      const seasonalFactor = Math.cos((phase / 12) * 2 * Math.PI);
      const meanC = Math.round((annualMean - (amplitude * seasonalFactor)) * 10) / 10;
      const diurnalSpread = 6 + (absLat * 0.08);
      const highC = Math.round((meanC + diurnalSpread / 2) * 10) / 10;
      const lowC = Math.round((meanC - diurnalSpread / 2) * 10) / 10;
      const precipMm = Math.round(Math.max(15, 60 + 35 * Math.sin((idx / 12) * 2 * Math.PI)));

      return {
        month,
        monthIndex: idx + 1,
        meanTempC: meanC,
        meanTempF: Math.round(((meanC * 9) / 5 + 32) * 10) / 10,
        avgHighC: highC,
        avgHighF: Math.round(((highC * 9) / 5 + 32) * 10) / 10,
        avgLowC: lowC,
        avgLowF: Math.round(((lowC * 9) / 5 + 32) * 10) / 10,
        precipMm
      };
    });
  }

  generateFallbackForecast(lat, lon) {
    const monthly = this.getMonthlyClimateNormals(lat);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const currentMonthIdx = now.getMonth();
    const currentNormal = monthly[currentMonthIdx];
    const baseTemp = currentNormal.meanTempC;
    const isCold = baseTemp <= 3;

    // 264 hours = 11 full calendar days (Today through Day +10)
    const hourly = [];
    for (let i = 0; i < 264; i++) {
      const forecastTime = new Date(startOfToday.getTime() + i * 3600000);
      const y = forecastTime.getFullYear();
      const m = String(forecastTime.getMonth() + 1).padStart(2, '0');
      const d = String(forecastTime.getDate()).padStart(2, '0');
      const dateIso = `${y}-${m}-${d}`;
      const hour = forecastTime.getHours();
      const diurnal = Math.sin(((hour - 9) / 24) * 2 * Math.PI);
      const tempC = Math.round((baseTemp + diurnal * 4 + Math.sin(i / 18) * 1.8) * 10) / 10;
      const windSpeedKnots = Math.round(Math.max(2, 12 + Math.sin(i / 4) * 5) * 10) / 10;
      const windGustKnots = Math.round((windSpeedKnots * 1.45) * 10) / 10;
      const windDirectionDeg = Math.round((240 + Math.sin(i / 6) * 45 + 360) % 360);
      const feelsLikeC = Math.round((tempC - (windSpeedKnots > 10 ? 1.8 : 0.4)) * 10) / 10;
      const precipProb = Math.round(Math.max(0, Math.min(95, 25 + Math.sin(i / 7) * 45)));
      const rainMm = !isCold && precipProb > 55 ? Math.round((precipProb - 50) * 0.06 * 10) / 10 : 0;
      const snowfallCm = isCold && precipProb > 55 ? Math.round((precipProb - 50) * 0.05 * 10) / 10 : 0;
      const cloudCoverPct = Math.round(Math.min(100, Math.max(10, 35 + Math.sin(i / 5) * 35)));
      const pressureHpa = Math.round((1013 + Math.cos(i / 12) * 5) * 10) / 10;
      const uvIndex = hour >= 8 && hour <= 17 ? Math.max(0, Math.round(Math.sin(((hour - 7) / 11) * Math.PI) * (1 - cloudCoverPct / 180) * 7 * 10) / 10) : 0;
      const { conditionText, icon } = decodeWmoCode(rainMm > 0 ? 61 : snowfallCm > 0 ? 73 : cloudCoverPct > 65 ? 3 : 2, rainMm, snowfallCm, cloudCoverPct);

      hourly.push({
        time: `${dateIso}T${String(hour).padStart(2, '0')}:00`,
        date: dateIso,
        hourLabel: forecastTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        tempC,
        tempF: Math.round(((tempC * 9) / 5 + 32) * 10) / 10,
        feelsLikeC,
        feelsLikeF: Math.round(((feelsLikeC * 9) / 5 + 32) * 10) / 10,
        humidity: Math.round(Math.min(95, Math.max(25, 55 + diurnal * -15))),
        windSpeedKnots,
        windGustKnots,
        windDirectionDeg,
        precipProb,
        rainMm,
        rainIn: Math.round(rainMm * 0.0393701 * 100) / 100,
        snowfallCm,
        snowfallIn: Math.round(snowfallCm * 0.393701 * 10) / 10,
        snowDepthIn: isCold ? Math.round((1.2 + Math.floor(i / 24) * 0.2) * 10) / 10 : 0,
        cloudCoverPct,
        pressureHpa,
        uvIndex,
        weatherCode: rainMm > 0 ? 61 : snowfallCm > 0 ? 73 : cloudCoverPct > 65 ? 3 : 2,
        conditionText,
        icon
      });
    }

    const daily = [];
    for (let d = 0; d < 14; d++) {
      const dayDate = new Date(startOfToday.getTime() + d * 86400000);
      const y = dayDate.getFullYear();
      const m = String(dayDate.getMonth() + 1).padStart(2, '0');
      const dayNum = String(dayDate.getDate()).padStart(2, '0');
      const maxC = Math.round((currentNormal.avgHighC + (Math.sin(d) * 3)) * 10) / 10;
      const minC = Math.round((currentNormal.avgLowC + (Math.sin(d) * 2)) * 10) / 10;
      const precipSumMm = Math.round(Math.max(0, Math.sin(d) * 6) * 10) / 10;
      const snowfallSumCm = isCold ? Math.round(Math.max(0, Math.sin(d) * 4) * 10) / 10 : 0;
      daily.push({
        date: `${y}-${m}-${dayNum}`,
        dayLabel: d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : dayDate.toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' }),
        tempMaxC: maxC,
        tempMaxF: Math.round(((maxC * 9) / 5 + 32) * 10) / 10,
        tempMinC: minC,
        tempMinF: Math.round(((minC * 9) / 5 + 32) * 10) / 10,
        windMaxKnots: Math.round(16 + Math.sin(d * 1.5) * 6),
        gustMaxKnots: Math.round(24 + Math.sin(d * 1.5) * 8),
        windDirDominant: 245,
        precipSumMm,
        rainSumMm: isCold ? 0 : precipSumMm,
        snowfallSumCm,
        precipProbMax: Math.round(Math.max(10, Math.sin(d * 0.8) * 60)),
        weatherCode: isCold && snowfallSumCm > 0 ? 73 : precipSumMm > 1 ? 61 : 2
      });
    }

    return {
      success: true,
      cached: false,
      isFallback: true,
      location: { lat, lon },
      current: {
        tempC: baseTemp,
        tempF: Math.round(((baseTemp * 9) / 5 + 32) * 10) / 10,
        humidity: 60,
        pressureHpa: 1013.2,
        windSpeedKnots: 15.2,
        windGustKnots: 22.8,
        windDirectionDeg: 245,
        stormWarning: false
      },
      hourly,
      daily: daily.slice(0, 7),
      weekly: daily,
      monthly
    };
  }

  async getForecast(rawLat, rawLon) {
    const lat = parseFloat(rawLat) || 38.907;
    const lon = parseFloat(rawLon) || -77.037;
    const key = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
    const now = Date.now();

    if (this.cache.has(key)) {
      const cached = this.cache.get(key);
      if (now - cached.time < this.cacheTtlMs) {
        return { ...cached.data, cached: true };
      }
    }

    let timeout;
    try {
      const controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), 6000);

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,weather_code&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,rain,snowfall,snow_depth,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&forecast_days=14&wind_speed_unit=kn&timezone=auto`;

      const res = await fetch(url, {
        headers: { 'User-Agent': 'SphinxTactical/2.0' },
        signal: controller.signal
      });

      if (res.ok) {
        const raw = await res.json();
        const curr = raw.current || {};
        const hourlyRaw = raw.hourly || {};
        const dailyRaw = raw.daily || {};

        const speed = Number(curr.wind_speed_10m) || 12;
        const gust = Number(curr.wind_gusts_10m) || speed * 1.4;
        const pres = Number(curr.surface_pressure) || 1013.25;
        const tempC = Number(curr.temperature_2m) || 18;

        const hourly = [];
        const times = hourlyRaw.time || [];
        // 264 hours covers all 24 hours for Today through Day +10 (11 calendar days)
        const limit = Math.min(times.length, 264);
        for (let i = 0; i < limit; i++) {
          const rawTime = times[i] || '';
          const t = new Date(rawTime);
          const dateIso = rawTime.slice(0, 10);
          const hTemp = Number(hourlyRaw.temperature_2m?.[i] ?? tempC);
          const hFeelsC = Number(hourlyRaw.apparent_temperature?.[i] ?? hTemp);
          const hWind = Number(hourlyRaw.wind_speed_10m?.[i] ?? speed);
          const hGust = Number(hourlyRaw.wind_gusts_10m?.[i] ?? hWind * 1.35);
          const hRainMm = Number(hourlyRaw.rain?.[i] ?? hourlyRaw.precipitation?.[i] ?? 0);
          const hSnowCm = Number(hourlyRaw.snowfall?.[i] ?? 0);
          const hSnowDepthCm = Number(hourlyRaw.snow_depth?.[i] ?? 0);
          const hCloudPct = Math.round(Number(hourlyRaw.cloud_cover?.[i] ?? 35));
          const hCode = Number(hourlyRaw.weather_code?.[i] ?? 2);
          const { conditionText, icon } = decodeWmoCode(hCode, hRainMm, hSnowCm, hCloudPct);

          hourly.push({
            time: rawTime,
            date: dateIso,
            hourLabel: isNaN(t.getTime()) ? rawTime.slice(11, 16) : t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
            tempC: Math.round(hTemp * 10) / 10,
            tempF: Math.round(((hTemp * 9) / 5 + 32) * 10) / 10,
            feelsLikeC: Math.round(hFeelsC * 10) / 10,
            feelsLikeF: Math.round(((hFeelsC * 9) / 5 + 32) * 10) / 10,
            humidity: Math.round(Number(hourlyRaw.relative_humidity_2m?.[i]) || 60),
            windSpeedKnots: Math.round(hWind * 10) / 10,
            windGustKnots: Math.round(hGust * 10) / 10,
            windDirectionDeg: Math.round(Number(hourlyRaw.wind_direction_10m?.[i]) || 0),
            precipProb: Math.round(Number(hourlyRaw.precipitation_probability?.[i]) || 0),
            rainMm: Math.round(hRainMm * 10) / 10,
            rainIn: Math.round(hRainMm * 0.0393701 * 100) / 100,
            snowfallCm: Math.round(hSnowCm * 10) / 10,
            snowfallIn: Math.round(hSnowCm * 0.393701 * 10) / 10,
            snowDepthIn: Math.round(hSnowDepthCm * 0.393701 * 10) / 10,
            cloudCoverPct: hCloudPct,
            pressureHpa: Math.round((Number(hourlyRaw.surface_pressure?.[i]) || pres) * 10) / 10,
            uvIndex: Math.round((Number(hourlyRaw.uv_index?.[i]) || 0) * 10) / 10,
            weatherCode: hCode,
            conditionText,
            icon
          });
        }

        const daily = [];
        const dDates = dailyRaw.time || [];
        for (let d = 0; d < dDates.length; d++) {
          const dt = new Date(`${dDates[d]}T12:00:00`);
          const maxC = Number(dailyRaw.temperature_2m_max?.[d] ?? tempC + 4);
          const minC = Number(dailyRaw.temperature_2m_min?.[d] ?? tempC - 4);
          daily.push({
            date: dDates[d],
            dayLabel: d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : dt.toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' }),
            tempMaxC: Math.round(maxC * 10) / 10,
            tempMaxF: Math.round(((maxC * 9) / 5 + 32) * 10) / 10,
            tempMinC: Math.round(minC * 10) / 10,
            tempMinF: Math.round(((minC * 9) / 5 + 32) * 10) / 10,
            windMaxKnots: Math.round((Number(dailyRaw.wind_speed_10m_max?.[d]) || speed) * 10) / 10,
            gustMaxKnots: Math.round((Number(dailyRaw.wind_gusts_10m_max?.[d]) || gust) * 10) / 10,
            windDirDominant: Math.round(Number(dailyRaw.wind_direction_10m_dominant?.[d]) || 240),
            precipSumMm: Math.round((Number(dailyRaw.precipitation_sum?.[d]) || 0) * 10) / 10,
            rainSumMm: Math.round((Number(dailyRaw.rain_sum?.[d]) || 0) * 10) / 10,
            snowfallSumCm: Math.round((Number(dailyRaw.snowfall_sum?.[d]) || 0) * 10) / 10,
            precipProbMax: Math.round(Number(dailyRaw.precipitation_probability_max?.[d]) || 0),
            weatherCode: Number(dailyRaw.weather_code?.[d]) || 0
          });
        }

        const payload = {
          success: true,
          cached: false,
          isFallback: false,
          location: { lat, lon },
          current: {
            tempC: Math.round(tempC * 10) / 10,
            tempF: Math.round(((tempC * 9) / 5 + 32) * 10) / 10,
            humidity: Math.round(Number(curr.relative_humidity_2m) || 60),
            pressureHpa: Math.round(pres * 10) / 10,
            windSpeedKnots: Math.round(speed * 10) / 10,
            windGustKnots: Math.round(gust * 10) / 10,
            windDirectionDeg: Math.round(Number(curr.wind_direction_10m) || 0),
            cloudCoverPct: Math.round(Number(curr.cloud_cover) || 35),
            stormWarning: pres < 1005 || gust > 35
          },
          hourly,
          daily: daily.slice(0, 7),
          weekly: daily,
          monthly: this.getMonthlyClimateNormals(lat)
        };

        this.cache.set(key, { time: now, data: payload });
        return payload;
      }
    } catch (err) {
      // Return fallback below
    } finally {
      if (timeout) clearTimeout(timeout);
    }

    const fallback = this.generateFallbackForecast(lat, lon);
    this.cache.set(key, { time: now, data: fallback });
    return fallback;
  }
}
