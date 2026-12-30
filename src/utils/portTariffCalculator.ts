/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CONTAINER_UNIT_TYPES,
  CUSTOMS_TARIFF_GROUPS,
  HORMOZGAN_PORT_TARIFFS,
  PORT_OPERATION_LABELS,
  type ContainerUnitType,
  type HormozganPortId,
  type PortOperationType,
} from '../data/portTariffsData.ts';

export interface PortTariffInput {
  portId: HormozganPortId;
  operation: PortOperationType;
  containerType: ContainerUnitType;
  quantity: number;
  storageDays: number;
  tariffGroupId: string;
  declaredValueUsd: number;
  usdToTomanRate: number;
  useRailConnection: boolean;
}

export interface PortTariffBreakdown {
  portNameFa: string;
  portCode: string;
  operationLabelFa: string;
  containerLabelFa: string;
  quantity: number;
  storageDays: number;
  billableStorageDays: number;
  freeStorageDays: number;
  portDuesToman: number;
  thcHandlingToman: number;
  storageToman: number;
  reeferPowerToman: number;
  docAndXrayToman: number;
  railDiscountToman: number;
  customsDutyToman: number;
  customsVatToman: number;
  portSubtotalToman: number;
  customsSubtotalToman: number;
  grandTotalToman: number;
  estimatedTotalUsd: number;
}

function round1000(val: number): number {
  return Math.max(0, Math.round(val / 1000) * 1000);
}

export function calculatePortTransitCost(input: PortTariffInput): PortTariffBreakdown {
  const port =
    HORMOZGAN_PORT_TARIFFS.find((p) => p.id === input.portId) ?? HORMOZGAN_PORT_TARIFFS[0];
  const unit =
    CONTAINER_UNIT_TYPES.find((u) => u.id === input.containerType) ?? CONTAINER_UNIT_TYPES[0];
  const opMeta = PORT_OPERATION_LABELS[input.operation];
  const group =
    CUSTOMS_TARIFF_GROUPS.find((g) => g.id === input.tariffGroupId) ?? CUSTOMS_TARIFF_GROUPS[0];

  const qty = Math.max(1, Math.min(200, Math.round(input.quantity || 1)));
  const days = Math.max(0, Math.min(60, Math.round(input.storageDays || 0)));
  const billableStorageDays = Math.max(0, days - port.freeStorageDays);
  const fxRate = Math.max(1_000, Number(input.usdToTomanRate) || 70_000);
  const cargoUsd = Math.max(0, Number(input.declaredValueUsd) || 0);

  // Port dues & THC adjusted by port profile and operation discount
  const portDuesToman = round1000(
    unit.basePortDueToman * port.basePortDueFactor * opMeta.discountFactor * qty
  );
  const thcHandlingToman = round1000(
    unit.baseThcToman * port.thcFactor * (input.operation === 'transshipment' ? 1.15 : 1) * qty
  );

  // Progressive storage multiplier for extended dwell time (> 10 billable days costs 1.35x)
  const firstTierDays = Math.min(billableStorageDays, 10);
  const extraTierDays = Math.max(0, billableStorageDays - 10);
  const storageToman = round1000(
    port.storageDailyBaseToman *
      unit.storageMultiplier *
      (firstTierDays + extraTierDays * 1.35) *
      qty
  );

  const reeferPowerToman = round1000(unit.reeferDailyToman * days * qty);
  const docAndXrayToman = round1000(port.docAndXrayToman * (1 + (qty - 1) * 0.25));

  const railDiscountToman =
    port.supportsRail && input.useRailConnection
      ? round1000((portDuesToman + thcHandlingToman) * port.railDiscountRate)
      : 0;

  const portSubtotalToman = Math.max(
    0,
    portDuesToman +
      thcHandlingToman +
      storageToman +
      reeferPowerToman +
      docAndXrayToman -
      railDiscountToman
  );

  // Customs duty & VAT (only for import operations)
  const customsBaseToman = cargoUsd * fxRate;
  const customsDutyToman = opMeta.dutyApplies
    ? round1000((customsBaseToman * group.dutyRatePercent) / 100)
    : 0;
  const customsVatToman = opMeta.dutyApplies
    ? round1000(((customsBaseToman + customsDutyToman) * group.vatRatePercent) / 100)
    : 0;
  const customsSubtotalToman = customsDutyToman + customsVatToman;

  const grandTotalToman = portSubtotalToman + customsSubtotalToman;
  const estimatedTotalUsd = Number((grandTotalToman / fxRate).toFixed(2));

  return {
    portNameFa: port.nameFa,
    portCode: port.code,
    operationLabelFa: opMeta.labelFa,
    containerLabelFa: unit.labelFa,
    quantity: qty,
    storageDays: days,
    billableStorageDays,
    freeStorageDays: port.freeStorageDays,
    portDuesToman,
    thcHandlingToman,
    storageToman,
    reeferPowerToman,
    docAndXrayToman,
    railDiscountToman,
    customsDutyToman,
    customsVatToman,
    portSubtotalToman,
    customsSubtotalToman,
    grandTotalToman,
    estimatedTotalUsd,
  };
}

export function formatPortTomanFa(amount: number): string {
  return `${Math.round(amount).toLocaleString('fa-IR')} تومان`;
}

function sanitizeCell(value: string | number): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildPortTariffCsv(result: PortTariffBreakdown): string {
  const rows: Array<[string, string | number]> = [
    ['بندر تجاری', result.portNameFa],
    ['کد بندر', result.portCode],
    ['نوع عملیات', result.operationLabelFa],
    ['واحد / کانتینر', result.containerLabelFa],
    ['تعداد واحد', result.quantity],
    ['روزهای توقف', result.storageDays],
    ['روزهای انبارداری مشمول هزینه', result.billableStorageDays],
    ['حقوق و عوارض بندری (تومان)', result.portDuesToman],
    ['عملیات THC و تخلیه/بارگیری (تومان)', result.thcHandlingToman],
    ['هزینه انبارداری پلکانی (تومان)', result.storageToman],
    ['برق و پایش کانتینر یخچالی (تومان)', result.reeferPowerToman],
    ['اسناد، باسکول و ایکس‌ری (تومان)', result.docAndXrayToman],
    ['تخفیف اتصال ریلی (تومان)', result.railDiscountToman],
    ['جمع هزینه‌های بندری (تومان)', result.portSubtotalToman],
    ['برآورد حقوق ورودی گمرک (تومان)', result.customsDutyToman],
    ['برآورد مالیات بر ارزش افزوده گمرکی (تومان)', result.customsVatToman],
    ['مجموع نهایی تقریبی (تومان)', result.grandTotalToman],
    ['معادل دلاری تقریبی (USD)', result.estimatedTotalUsd],
  ];
  const header = [sanitizeCell('شرح ردیف'), sanitizeCell('مقدار')].join(',');
  const body = rows.map(([k, v]) => [sanitizeCell(k), sanitizeCell(v)].join(','));
  return `\uFEFF${[header, ...body].join('\n')}`;
}
