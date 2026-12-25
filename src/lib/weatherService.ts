/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type WeatherSeverity = 'normal' | 'caution' | 'warning';

export interface LiveWeatherCurrent {
  temperatureC: number;
  apparentTemperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  windDirectionFa: string;
  pressureHpa: number;
  weatherCode: number;
  conditionFa: string;
  iconKey: 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'storm' | 'wind';
}

export interface LiveWeatherDaily {
  dateIso: string;
  tempMaxC: number;
  tempMinC: number;
  windMaxKmh: number;
  precipitationProb: number;
  weatherCode: number;
  conditionFa: string;
  iconKey: LiveWeatherCurrent['iconKey'];
  severity: WeatherSeverity;
}

export interface MarineAdvisory {
  level: WeatherSeverity;
  labelFa: string;
  waveEstimateM: string;
  adviceFa: string;
}

export interface LiveWeatherResponse {
  source: 'live' | 'fallback';
  city: string;
  lat: number;
  lon: number;
  fetchedAt: string;
  timezone: string;
  current: LiveWeatherCurrent;
  daily: LiveWeatherDaily[];
  marineAdvisory: MarineAdvisory;
}

export function mapWmoCodeToMeta(code: number): {
  conditionFa: string;
  iconKey: LiveWeatherCurrent['iconKey'];
} {
  if (code === 0) return { conditionFa: 'صاف و آفتابی', iconKey: 'sun' };
  if (code === 1) return { conditionFa: 'عمدتاً صاف', iconKey: 'sun' };
  if (code === 2) return { conditionFa: 'نیمه‌ابری', iconKey: 'partly' };
  if (code === 3) return { conditionFa: 'ابری', iconKey: 'cloud' };
  if (code === 45 || code === 48) return { conditionFa: 'مه و غبار ساحلی', iconKey: 'fog' };
  if ([51, 53, 55, 56, 57].includes(code)) return { conditionFa: 'نم‌نم باران', iconKey: 'rain' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { conditionFa: 'بارندگی رگباری', iconKey: 'rain' };
  }
  if ([95, 96, 99].includes(code)) return { conditionFa: 'رعدوبرق و ناپایداری شدید', iconKey: 'storm' };
  return { conditionFa: 'آفتابی با رطوبت ساحلی', iconKey: 'partly' };
}

export function windDirectionToFa(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'شمالی';
  if (normalized < 67.5) return 'شمال‌شرقی';
  if (normalized < 112.5) return 'شرقی';
  if (normalized < 157.5) return 'جنوب‌شرقی';
  if (normalized < 202.5) return 'جنوبی';
  if (normalized < 247.5) return 'جنوب‌غربی';
  if (normalized < 292.5) return 'غربی';
  return 'شمال‌غربی';
}

export function computeMarineAdvisory(windSpeedKmh: number, weatherCode: number): MarineAdvisory {
  if (weatherCode >= 95 || windSpeedKmh >= 38) {
    return {
      level: 'warning',
      labelFa: 'هشدار جدی دریایی',
      waveEstimateM: '۲.۰ تا ۲.۸ متر',
      adviceFa: 'تردد شناورهای سبک و قایق‌های صیادی در تنگه هرمز تا آرام‌شدن دریا توصیه نمی‌شود.',
    };
  }
  if (windSpeedKmh >= 24 || weatherCode === 45 || weatherCode === 48 || weatherCode >= 61) {
    return {
      level: 'caution',
      labelFa: 'احتیاط در تردد دریایی و جاده‌ای',
      waveEstimateM: '۱.۲ تا ۱.۸ متر',
      adviceFa: 'در محورهای ساحلی فاصله طولی را رعایت کنید و پیش از سفر دریایی استعلام بندری بگیرید.',
    };
  }
  return {
    level: 'normal',
    labelFa: 'شرایط پایدار دریایی',
    waveEstimateM: '۰.۴ تا ۰.۹ متر',
    adviceFa: 'شرایط جوی برای رانندگی در محورهای هرمزگان و تردد دریایی مساعد است.',
  };
}

function buildFallbackWeather(lat: number, lon: number, city: string): LiveWeatherResponse {
  const now = new Date();
  const baseTemp = 27 + Math.round((27.5 - Math.min(Math.max(lat, 25.5), 28.0)) * 2);
  const daily: LiveWeatherDaily[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() + i * 86400000);
    const iso = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
    const wind = 16 + ((i * 5) % 14);
    const code = i === 2 ? 2 : i === 5 ? 1 : 0;
    const meta = mapWmoCodeToMeta(code);
    return {
      dateIso: iso,
      tempMaxC: baseTemp + (i % 3),
      tempMinC: baseTemp - 7 + (i % 2),
      windMaxKmh: wind,
      precipitationProb: i === 2 ? 15 : 5,
      weatherCode: code,
      conditionFa: meta.conditionFa,
      iconKey: meta.iconKey,
      severity: wind >= 38 ? 'warning' : wind >= 24 ? 'caution' : 'normal',
    };
  });

  const currentCode = 0;
  const currentMeta = mapWmoCodeToMeta(currentCode);
  return {
    source: 'fallback',
    city,
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    fetchedAt: now.toISOString(),
    timezone: 'Asia/Tehran',
    current: {
      temperatureC: baseTemp,
      apparentTemperatureC: baseTemp + 2,
      humidityPercent: 62,
      windSpeedKmh: 18,
      windDirectionDeg: 135,
      windDirectionFa: windDirectionToFa(135),
      pressureHpa: 1014,
      weatherCode: currentCode,
      conditionFa: currentMeta.conditionFa,
      iconKey: currentMeta.iconKey,
    },
    daily,
    marineAdvisory: computeMarineAdvisory(18, currentCode),
  };
}

interface CacheEntry {
  expiresAt: number;
  payload: LiveWeatherResponse;
}

const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 60;
const weatherCache = new Map<string, CacheEntry>();

export async function getLiveWeatherForCoord(
  lat: number,
  lon: number,
  city = 'بندرعباس'
): Promise<LiveWeatherResponse> {
  const safeCity = city.trim().slice(0, 60) || 'بندرعباس';
  const gridLat = Math.round(lat * 20) / 20;
  const gridLon = Math.round(lon * 20) / 20;
  const cacheKey = `${gridLat.toFixed(2)},${gridLon.toFixed(2)}`;
  const nowMs = Date.now();

  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > nowMs) {
    return {
      ...cached.payload,
      city: safeCity,
    };
  }

  // Strictly allowlisted HTTPS Open-Meteo endpoint (no user-controlled host/path)
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', gridLat.toFixed(4));
  url.searchParams.set('longitude', gridLon.toFixed(4));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_probability_max'
  );
  url.searchParams.set('timezone', 'Asia/Tehran');
  url.searchParams.set('forecast_days', '7');

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const raw = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
        wind_direction_10m?: number;
        surface_pressure?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        wind_speed_10m_max?: number[];
        precipitation_probability_max?: number[];
      };
    };

    if (!raw?.current || !raw?.daily?.time?.length) {
      throw new Error('Incomplete Open-Meteo response');
    }

    const currentCode = Number(raw.current.weather_code ?? 0);
    const currentMeta = mapWmoCodeToMeta(currentCode);
    const windSpeed = Math.round(Number(raw.current.wind_speed_10m ?? 0));
    const windDeg = Math.round(Number(raw.current.wind_direction_10m ?? 0));

    const daily: LiveWeatherDaily[] = raw.daily.time.slice(0, 7).map((dateIso, i) => {
      const code = Number(raw.daily?.weather_code?.[i] ?? 0);
      const meta = mapWmoCodeToMeta(code);
      const windMax = Math.round(Number(raw.daily?.wind_speed_10m_max?.[i] ?? 0));
      const severity: WeatherSeverity =
        code >= 95 || windMax >= 38
          ? 'warning'
          : windMax >= 24 || code === 45 || code === 48 || code >= 61
            ? 'caution'
            : 'normal';

      return {
        dateIso,
        tempMaxC: Math.round(Number(raw.daily?.temperature_2m_max?.[i] ?? 0)),
        tempMinC: Math.round(Number(raw.daily?.temperature_2m_min?.[i] ?? 0)),
        windMaxKmh: windMax,
        precipitationProb: Math.round(Number(raw.daily?.precipitation_probability_max?.[i] ?? 0)),
        weatherCode: code,
        conditionFa: meta.conditionFa,
        iconKey: meta.iconKey,
        severity,
      };
    });

    const payload: LiveWeatherResponse = {
      source: 'live',
      city: safeCity,
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      fetchedAt: new Date().toISOString(),
      timezone: 'Asia/Tehran',
      current: {
        temperatureC: Math.round(Number(raw.current.temperature_2m ?? 0)),
        apparentTemperatureC: Math.round(Number(raw.current.apparent_temperature ?? 0)),
        humidityPercent: Math.round(Number(raw.current.relative_humidity_2m ?? 0)),
        windSpeedKmh: windSpeed,
        windDirectionDeg: windDeg,
        windDirectionFa: windDirectionToFa(windDeg),
        pressureHpa: Math.round(Number(raw.current.surface_pressure ?? 1013)),
        weatherCode: currentCode,
        conditionFa: currentMeta.conditionFa,
        iconKey: currentMeta.iconKey,
      },
      daily,
      marineAdvisory: computeMarineAdvisory(windSpeed, currentCode),
    };

    if (weatherCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = weatherCache.keys().next().value;
      if (oldestKey) weatherCache.delete(oldestKey);
    }
    weatherCache.set(cacheKey, {
      expiresAt: nowMs + WEATHER_CACHE_TTL_MS,
      payload,
    });

    return payload;
  } catch {
    return buildFallbackWeather(lat, lon, safeCity);
  }
}
