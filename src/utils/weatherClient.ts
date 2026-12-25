/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  LiveWeatherCurrent,
  LiveWeatherDaily,
  LiveWeatherResponse,
  MarineAdvisory,
  WeatherSeverity,
} from '../lib/weatherService.ts';

export type {
  LiveWeatherCurrent,
  LiveWeatherDaily,
  LiveWeatherResponse,
  MarineAdvisory,
  WeatherSeverity,
};

export async function fetchLiveWeather(
  lat: number,
  lon: number,
  city = 'بندرعباس'
): Promise<LiveWeatherResponse> {
  const params = new URLSearchParams({
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
    city: city.slice(0, 60),
  });
  const res = await fetch(`/api/weather/live?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Weather API returned HTTP ${res.status}`);
  }
  return (await res.json()) as LiveWeatherResponse;
}

export function severityLabelFa(level: WeatherSeverity): string {
  if (level === 'warning') return 'هشدار';
  if (level === 'caution') return 'احتیاط';
  return 'پایدار';
}
