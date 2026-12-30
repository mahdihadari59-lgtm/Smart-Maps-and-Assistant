/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ContainerUnitType,
  HormozganPortId,
  PortOperationType,
} from '../data/portTariffsData.ts';
import {
  calculatePortTransitCost,
  type PortTariffBreakdown,
  type PortTariffInput,
} from './portTariffCalculator.ts';

export interface BrokerCargoPreset {
  id: string;
  labelFa: string;
  operation: PortOperationType;
  containerType: ContainerUnitType;
  quantity: number;
  storageDays: number;
  tariffGroupId: string;
  declaredValueUsd: number;
  useRailConnection: boolean;
  isBuiltIn?: boolean;
}

export interface SavedPortQuote {
  id: string;
  titleFa: string;
  createdAtIso: string;
  input: PortTariffInput;
  result: PortTariffBreakdown;
}

export interface PortComparisonSummary {
  rajaee: PortTariffBreakdown;
  bahonar: PortTariffBreakdown;
  cheaperPortId: HormozganPortId | 'tie';
  savingsToman: number;
  differencePercent: number;
}

const PRESETS_KEY = 'hdp_broker_cargo_presets_v1';
const QUOTES_KEY = 'hdp_saved_port_quotes_v1';
const FX_RATE_KEY = 'hdp_broker_fx_rate_v1';

export const DEFAULT_BROKER_PRESETS: BrokerCargoPreset[] = [
  {
    id: 'builtin-raw',
    labelFa: 'مواد اولیه صنعتی (۴۰ فوت)',
    operation: 'import',
    containerType: '40ft_dry',
    quantity: 1,
    storageDays: 7,
    tariffGroupId: 'industrial_raw',
    declaredValueUsd: 22000,
    useRailConnection: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin-machinery',
    labelFa: 'ماشین‌آلات و تجهیزات (۴۰ HC)',
    operation: 'import',
    containerType: '40ft_hc',
    quantity: 1,
    storageDays: 10,
    tariffGroupId: 'machinery',
    declaredValueUsd: 45000,
    useRailConnection: false,
    isBuiltIn: true,
  },
  {
    id: 'builtin-reefer',
    labelFa: 'کالای یخچالی صادراتی (۲۰ فوت)',
    operation: 'export',
    containerType: '20ft_reefer',
    quantity: 2,
    storageDays: 4,
    tariffGroupId: 'transit_exempt',
    declaredValueUsd: 18000,
    useRailConnection: false,
    isBuiltIn: true,
  },
  {
    id: 'builtin-transit',
    labelFa: 'ترانزیت خارجی معاف از گمرک',
    operation: 'transit_external',
    containerType: '40ft_dry',
    quantity: 1,
    storageDays: 5,
    tariffGroupId: 'transit_exempt',
    declaredValueUsd: 30000,
    useRailConnection: true,
    isBuiltIn: true,
  },
];

export function compareHormozganPorts(
  baseInput: Omit<PortTariffInput, 'portId'>
): PortComparisonSummary {
  const rajaee = calculatePortTransitCost({
    ...baseInput,
    portId: 'shahid_rajaee',
  });
  const bahonar = calculatePortTransitCost({
    ...baseInput,
    portId: 'shahid_bahonar',
    useRailConnection: false,
  });

  const diff = Math.abs(rajaee.grandTotalToman - bahonar.grandTotalToman);
  const higher = Math.max(rajaee.grandTotalToman, bahonar.grandTotalToman, 1);
  const cheaperPortId: HormozganPortId | 'tie' =
    rajaee.grandTotalToman === bahonar.grandTotalToman
      ? 'tie'
      : rajaee.grandTotalToman < bahonar.grandTotalToman
        ? 'shahid_rajaee'
        : 'shahid_bahonar';

  return {
    rajaee,
    bahonar,
    cheaperPortId,
    savingsToman: diff,
    differencePercent: Number(((diff / higher) * 100).toFixed(1)),
  };
}

export function loadBrokerUsdRate(fallback = 70000): number {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(FX_RATE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 1000 && num <= 5000000 ? Math.round(num) : fallback;
  } catch {
    return fallback;
  }
}

export function saveBrokerUsdRate(rate: number): void {
  if (typeof window === 'undefined') return;
  try {
    if (Number.isFinite(rate) && rate >= 1000) {
      window.localStorage.setItem(FX_RATE_KEY, String(Math.round(rate)));
    }
  } catch {
    // Ignore storage failures
  }
}

export function loadBrokerPresets(): BrokerCargoPreset[] {
  if (typeof window === 'undefined') return DEFAULT_BROKER_PRESETS;
  try {
    const raw = window.localStorage.getItem(PRESETS_KEY);
    if (!raw) return DEFAULT_BROKER_PRESETS;
    const custom = JSON.parse(raw);
    if (!Array.isArray(custom)) return DEFAULT_BROKER_PRESETS;
    return [...DEFAULT_BROKER_PRESETS, ...custom.slice(0, 12)];
  } catch {
    return DEFAULT_BROKER_PRESETS;
  }
}

export function saveCustomBrokerPresets(allPresets: BrokerCargoPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    const customOnly = allPresets.filter((p) => !p.isBuiltIn).slice(0, 12);
    window.localStorage.setItem(PRESETS_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore storage failures
  }
}

export function loadSavedPortQuotes(): SavedPortQuote[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function savePortQuotes(quotes: SavedPortQuote[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUOTES_KEY, JSON.stringify(quotes.slice(0, 20)));
  } catch {
    // Ignore storage failures
  }
}
