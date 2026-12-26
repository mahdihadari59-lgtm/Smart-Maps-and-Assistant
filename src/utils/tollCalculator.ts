/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  TOLL_VEHICLE_CLASSES,
  type HormozganTollCorridor,
  type TollVehicleClass,
} from '../data/hormozganTolls.ts';

export interface TollCalculationResult {
  corridorCount: number;
  vehicleClass: TollVehicleClass;
  roundTrip: boolean;
  hasElectronicTag: boolean;
  subtotalToman: number;
  tagDiscountToman: number;
  totalToman: number;
  latePenaltyEstimateToman: number;
  totalDistanceKm: number;
}

export function getVehicleClassMultiplier(vehicleClass: TollVehicleClass): number {
  return TOLL_VEHICLE_CLASSES.find((v) => v.id === vehicleClass)?.multiplier ?? 1;
}

/** Rounds Toman amount cleanly to the nearest 500 Toman. */
export function roundToNearest500(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount / 500) * 500;
}

export function computeSingleCorridorFeeToman(
  corridor: Pick<HormozganTollCorridor, 'baseSedanFeeToman'>,
  vehicleClass: TollVehicleClass
): number {
  const mult = getVehicleClassMultiplier(vehicleClass);
  return roundToNearest500(corridor.baseSedanFeeToman * mult);
}

export function calculateElectronicToll(params: {
  corridors: HormozganTollCorridor[];
  vehicleClass: TollVehicleClass;
  roundTrip: boolean;
  hasElectronicTag: boolean;
}): TollCalculationResult {
  const trips = params.roundTrip ? 2 : 1;
  const rawSubtotal = params.corridors.reduce(
    (sum, c) => sum + computeSingleCorridorFeeToman(c, params.vehicleClass) * trips,
    0
  );
  // Electronic ETC tags typically qualify for a 5% instant-payment discount on highway tolls
  const tagDiscountToman = params.hasElectronicTag
    ? roundToNearest500(rawSubtotal * 0.05)
    : 0;
  const totalToman = Math.max(0, rawSubtotal - tagDiscountToman);
  // Unpaid tolls past the grace period may accrue late fee surcharges (~10% reference)
  const latePenaltyEstimateToman = roundToNearest500(totalToman * 0.1);
  const totalDistanceKm = Number(
    params.corridors.reduce((sum, c) => sum + c.lengthKm * trips, 0).toFixed(1)
  );

  return {
    corridorCount: params.corridors.length,
    vehicleClass: params.vehicleClass,
    roundTrip: params.roundTrip,
    hasElectronicTag: params.hasElectronicTag,
    subtotalToman: rawSubtotal,
    tagDiscountToman,
    totalToman,
    latePenaltyEstimateToman,
    totalDistanceKm,
  };
}

export function formatTomanFa(amount: number): string {
  return `${Math.max(0, Math.round(amount)).toLocaleString('fa-IR')} تومان`;
}

export function buildTollsCsv(
  corridors: HormozganTollCorridor[],
  vehicleClass: TollVehicleClass
): string {
  const safeCell = (val: string | number) => {
    const raw = String(val).replace(/\r?\n/g, ' ').trim();
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = [
    'code',
    'name_fa',
    'type_fa',
    'length_km',
    'electronic_system',
    'sedan_fee_toman',
    'selected_class_fee_toman',
    'camera_count',
  ].join(',');
  const rows = corridors.map((c) =>
    [
      safeCell(c.code),
      safeCell(c.nameFa),
      safeCell(c.typeLabelFa),
      safeCell(c.lengthKm),
      safeCell(c.electronicSystem),
      safeCell(c.baseSedanFeeToman),
      safeCell(computeSingleCorridorFeeToman(c, vehicleClass)),
      safeCell(c.plateCameraCount),
    ].join(',')
  );
  return `\uFEFF${[header, ...rows].join('\n')}`;
}
