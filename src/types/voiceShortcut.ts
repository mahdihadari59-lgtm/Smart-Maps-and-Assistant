/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DriverShortcutActionType =
  | 'nearest_fuel'
  | 'emergency'
  | 'marine_weather'
  | 'nearest_police'
  | 'traffic_status'
  | 'dialect_phrase'
  | 'navigate_target'
  | 'custom_speech';

export interface DriverVoiceShortcut {
  id: string;
  ownerId: string;
  keyword: string;
  aliasesText: string;
  actionType: DriverShortcutActionType;
  targetQuery: string;
  customResponse: string;
  enabled: boolean;
  isPreset: boolean;
  usageCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UpsertDriverShortcutInput {
  id?: string;
  keyword: string;
  aliasesText: string;
  actionType: DriverShortcutActionType;
  targetQuery?: string;
  customResponse?: string;
  enabled?: boolean;
  isPreset?: boolean;
}

export interface DriverShortcutItem {
  title: string;
  subtitle: string;
  address?: string;
  phone?: string;
  distanceKm?: number | null;
  lat?: number | null;
  lon?: number | null;
  source?: string;
}

export interface DriverShortcutResolution {
  actionType: DriverShortcutActionType;
  headline: string;
  spokenText: string;
  city: string;
  badge: string;
  primaryPhone?: string;
  suggestedTarget?: {
    name: string;
    lat: number;
    lon: number;
    city: string;
  };
  items: DriverShortcutItem[];
  sourceSummary: string;
}

export const DRIVER_SHORTCUT_ACTION_LABELS: Record<DriverShortcutActionType, string> = {
  nearest_fuel: 'نزدیک‌ترین پمپ بنزین و CNG',
  emergency: 'اعلام فوری اورژانس و بیمارستان',
  marine_weather: 'گزارش هواشناسی دریا و اسکله',
  nearest_police: 'نزدیک‌ترین کلانتری و راهور',
  traffic_status: 'گزارش وضعیت ترافیک و مسیر جایگزین',
  dialect_phrase: 'تلفظ عبارت راهنمای بندری از دیتابیس',
  navigate_target: 'مسیر‌یابی به مقصد یا مکان مشخص',
  custom_speech: 'پخش متن صوتی سفارشی راننده',
};

export const DRIVER_SHORTCUT_BOUNDS = {
  keywordMin: 2,
  keywordMax: 80,
  aliasesMax: 300,
  targetQueryMax: 120,
  customResponseMax: 320,
} as const;
