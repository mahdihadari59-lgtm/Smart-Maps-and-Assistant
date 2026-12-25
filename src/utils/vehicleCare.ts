/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  DEFAULT_MONTHLY_SERVICES,
  createDefaultVehicleParts,
  type DiagnosticCategory,
  type MonthlyServiceTask,
  type VehicleFaultItem,
  type VehiclePartRecord,
} from '../data/vehicleCareData.ts';

export type PartHealthStatus = 'ok' | 'due_soon' | 'overdue';

export interface PartStatusEvaluation {
  status: PartHealthStatus;
  drivenKm: number;
  remainingKm: number;
  usagePct: number;
  nextDueKm: number;
}

export interface VehicleCareState {
  vehicleName: string;
  currentOdometerKm: number;
  parts: VehiclePartRecord[];
  monthlyTasks: MonthlyServiceTask[];
}

export const VEHICLE_CARE_STORAGE_KEY = 'hdp_vehicle_care_v1';

export function getCurrentYearMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function evaluatePartStatus(
  part: Pick<VehiclePartRecord, 'lastReplacedKm' | 'intervalKm'>,
  currentOdometerKm: number
): PartStatusEvaluation {
  const safeInterval = Math.max(500, Math.round(part.intervalKm || 5000));
  const safeLast = Math.max(0, Math.round(part.lastReplacedKm || 0));
  const safeCurrent = Math.max(safeLast, Math.round(currentOdometerKm || 0));
  const drivenKm = safeCurrent - safeLast;
  const nextDueKm = safeLast + safeInterval;
  const remainingKm = nextDueKm - safeCurrent;
  const usagePct = Math.min(100, Math.max(0, Math.round((drivenKm / safeInterval) * 100)));

  let status: PartHealthStatus = 'ok';
  if (remainingKm <= 0) {
    status = 'overdue';
  } else if (remainingKm <= Math.round(safeInterval * 0.2)) {
    status = 'due_soon';
  }

  return {
    status,
    drivenKm,
    remainingKm,
    usagePct,
    nextDueKm,
  };
}

export function filterDiagnostics(
  items: VehicleFaultItem[],
  category: DiagnosticCategory,
  searchQuery: string
): VehicleFaultItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.symptomFa.toLowerCase().includes(q) ||
      item.immediateActionFa.toLowerCase().includes(q) ||
      item.hormozganTipFa.toLowerCase().includes(q) ||
      item.possibleCausesFa.some((c) => c.toLowerCase().includes(q))
    );
  });
}

export function buildDefaultVehicleCareState(): VehicleCareState {
  const defaultOdo = 68500;
  return {
    vehicleName: 'خودروی شخصی من',
    currentOdometerKm: defaultOdo,
    parts: createDefaultVehicleParts(defaultOdo),
    monthlyTasks: DEFAULT_MONTHLY_SERVICES.map((t) => ({ ...t })),
  };
}

export function loadVehicleCareState(): VehicleCareState {
  if (typeof window === 'undefined') return buildDefaultVehicleCareState();
  try {
    const raw = window.localStorage.getItem(VEHICLE_CARE_STORAGE_KEY);
    if (!raw) return buildDefaultVehicleCareState();
    const parsed = JSON.parse(raw) as Partial<VehicleCareState>;
    const fallback = buildDefaultVehicleCareState();
    return {
      vehicleName:
        typeof parsed.vehicleName === 'string' && parsed.vehicleName.trim()
          ? parsed.vehicleName.trim().slice(0, 60)
          : fallback.vehicleName,
      currentOdometerKm:
        typeof parsed.currentOdometerKm === 'number' && Number.isFinite(parsed.currentOdometerKm)
          ? Math.max(0, Math.round(parsed.currentOdometerKm))
          : fallback.currentOdometerKm,
      parts:
        Array.isArray(parsed.parts) && parsed.parts.length > 0
          ? parsed.parts
          : fallback.parts,
      monthlyTasks:
        Array.isArray(parsed.monthlyTasks) && parsed.monthlyTasks.length > 0
          ? parsed.monthlyTasks
          : fallback.monthlyTasks,
    };
  } catch {
    return buildDefaultVehicleCareState();
  }
}

export function saveVehicleCareState(state: VehicleCareState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VEHICLE_CARE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}
