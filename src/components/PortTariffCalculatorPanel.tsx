/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  BookmarkPlus,
  Calculator,
  FileSpreadsheet,
  FolderOpen,
  History,
  Info,
  Printer,
  Receipt,
  Scale,
  Square,
  TrainFront,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  CONTAINER_UNIT_TYPES,
  CUSTOMS_TARIFF_GROUPS,
  HORMOZGAN_PORT_TARIFFS,
  PORT_OPERATION_LABELS,
  type ContainerUnitType,
  type HormozganPortId,
  type PortOperationType,
} from '../data/portTariffsData.ts';
import {
  buildPortTariffCsv,
  calculatePortTransitCost,
  formatPortTomanFa,
} from '../utils/portTariffCalculator.ts';
import {
  compareHormozganPorts,
  loadBrokerPresets,
  loadBrokerUsdRate,
  loadSavedPortQuotes,
  saveBrokerUsdRate,
  saveCustomBrokerPresets,
  savePortQuotes,
  type BrokerCargoPreset,
  type SavedPortQuote,
} from '../utils/portQuoteStorage.ts';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';
import { trackAnalyticsEvent } from '../utils/googleAnalytics.ts';
import { formatIsoToShamsi, toPersianDigits } from '../utils/shamsiCalendar.ts';

const OPERATIONS: PortOperationType[] = [
  'import',
  'export',
  'transit_external',
  'transshipment',
];

export function PortTariffCalculatorPanel() {
  const [portId, setPortId] = useState<HormozganPortId>('shahid_rajaee');
  const [operation, setOperation] = useState<PortOperationType>('import');
  const [containerType, setContainerType] = useState<ContainerUnitType>('40ft_dry');
  const [quantity, setQuantity] = useState<number>(1);
  const [storageDays, setStorageDays] = useState<number>(7);
  const [tariffGroupId, setTariffGroupId] = useState<string>('industrial_raw');
  const [declaredValueUsd, setDeclaredValueUsd] = useState<number>(15000);
  const [usdToTomanRate, setUsdToTomanRate] = useState<number>(() => loadBrokerUsdRate(70000));
  const [useRailConnection, setUseRailConnection] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [presets, setPresets] = useState<BrokerCargoPreset[]>(() => loadBrokerPresets());
  const [newPresetName, setNewPresetName] = useState<string>('');
  const [savedQuotes, setSavedQuotes] = useState<SavedPortQuote[]>(() => loadSavedPortQuotes());
  const [quoteTitle, setQuoteTitle] = useState<string>('');

  useEffect(() => {
    saveBrokerUsdRate(usdToTomanRate);
  }, [usdToTomanRate]);

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const activePort = useMemo(
    () => HORMOZGAN_PORT_TARIFFS.find((p) => p.id === portId) ?? HORMOZGAN_PORT_TARIFFS[0],
    [portId]
  );

  const activeOp = PORT_OPERATION_LABELS[operation];
  const activeGroup = useMemo(
    () => CUSTOMS_TARIFF_GROUPS.find((g) => g.id === tariffGroupId) ?? CUSTOMS_TARIFF_GROUPS[0],
    [tariffGroupId]
  );

  const result = useMemo(
    () =>
      calculatePortTransitCost({
        portId,
        operation,
        containerType,
        quantity,
        storageDays,
        tariffGroupId,
        declaredValueUsd,
        usdToTomanRate,
        useRailConnection,
      }),
    [
      portId,
      operation,
      containerType,
      quantity,
      storageDays,
      tariffGroupId,
      declaredValueUsd,
      usdToTomanRate,
      useRailConnection,
    ]
  );

  const comparison = useMemo(
    () =>
      compareHormozganPorts({
        operation,
        containerType,
        quantity,
        storageDays,
        tariffGroupId,
        declaredValueUsd,
        usdToTomanRate,
        useRailConnection,
      }),
    [
      operation,
      containerType,
      quantity,
      storageDays,
      tariffGroupId,
      declaredValueUsd,
      usdToTomanRate,
      useRailConnection,
    ]
  );

  const handleApplyPreset = (preset: BrokerCargoPreset) => {
    setOperation(preset.operation);
    setContainerType(preset.containerType);
    setQuantity(preset.quantity);
    setStorageDays(preset.storageDays);
    setTariffGroupId(preset.tariffGroupId);
    setDeclaredValueUsd(preset.declaredValueUsd);
    setUseRailConnection(activePort.supportsRail && preset.useRailConnection);
  };

  const handleSavePreset = () => {
    const label = newPresetName.trim();
    if (!label) return;
    const item: BrokerCargoPreset = {
      id: `custom-${Date.now()}`,
      labelFa: label,
      operation,
      containerType,
      quantity,
      storageDays,
      tariffGroupId,
      declaredValueUsd,
      useRailConnection,
    };
    const next = [...presets, item];
    setPresets(next);
    saveCustomBrokerPresets(next);
    setNewPresetName('');
  };

  const handleDeletePreset = (id: string) => {
    const next = presets.filter((p) => p.id !== id || p.isBuiltIn);
    setPresets(next);
    saveCustomBrokerPresets(next);
  };

  const handleSaveQuote = () => {
    const title =
      quoteTitle.trim() || `${result.portNameFa} · ${result.operationLabelFa} (${result.quantity} واحد)`;
    const quote: SavedPortQuote = {
      id: `quote-${Date.now()}`,
      titleFa: title,
      createdAtIso: new Date().toISOString(),
      input: {
        portId,
        operation,
        containerType,
        quantity,
        storageDays,
        tariffGroupId,
        declaredValueUsd,
        usdToTomanRate,
        useRailConnection,
      },
      result,
    };
    const next = [quote, ...savedQuotes];
    setSavedQuotes(next);
    savePortQuotes(next);
    setQuoteTitle('');
  };

  const handleLoadQuote = (q: SavedPortQuote) => {
    setPortId(q.input.portId);
    setOperation(q.input.operation);
    setContainerType(q.input.containerType);
    setQuantity(q.input.quantity);
    setStorageDays(q.input.storageDays);
    setTariffGroupId(q.input.tariffGroupId);
    setDeclaredValueUsd(q.input.declaredValueUsd);
    setUsdToTomanRate(q.input.usdToTomanRate);
    setUseRailConnection(q.input.useRailConnection);
  };

  const handleDeleteQuote = (id: string) => {
    const next = savedQuotes.filter((q) => q.id !== id);
    setSavedQuotes(next);
    savePortQuotes(next);
  };

  const handleExportCsv = () => {
    const csv = buildPortTariffCsv(result);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hormozgan-port-tariff-${portId}-${operation}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    trackAnalyticsEvent('export_port_tariff_csv', {
      port: portId,
      operation,
      value_usd: result.estimatedTotalUsd,
    });
  };

  const handleSpeakSummary = async () => {
    if (isSpeaking) {
      stopPersianSpeech();
      setIsSpeaking(false);
      return;
    }
    const text = `برآورد هزینه‌های بندری و ترانزیتی برای ${result.quantity} واحد ${result.containerLabelFa} در ${result.portNameFa} با عملیات ${result.operationLabelFa}. جمع هزینه‌های بندری ${result.portSubtotalToman.toLocaleString('fa-IR')} تومان${
      result.customsSubtotalToman > 0
        ? ` و برآورد حقوق و عوارض گمرکی ${result.customsSubtotalToman.toLocaleString('fa-IR')} تومان`
        : ''
    }. مجموع نهایی تقریبی ${result.grandTotalToman.toLocaleString('fa-IR')} تومان است.`;

    setIsSpeaking(true);
    trackAnalyticsEvent('calculate_port_tariff', {
      port: portId,
      operation,
      quantity: result.quantity,
    });
    await speakPersianFluently(text, {
      style: 'navigation',
      language: 'fa-IR',
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Intro Notice */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-950 dark:text-amber-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <span>
            محاسبه‌گر بر پایه مدل تعرفه‌های راهنمای <strong>بندر شهید رجایی</strong> و{' '}
            <strong>بندر شهید باهنر</strong> طراحی شده است؛ جهت صورت‌حساب رسمی پیش از ترخیص با سامانه جامع امور گمرکی و سازمان بنادر استعلام بگیرید.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            چاپ / PDF پیش‌فاکتور
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            خروجی CSV
          </button>
        </div>
      </div>

      {/* Broker Cargo Presets & Saved FX Rate Bar */}
      <div className="print:hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FolderOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            پیش‌فرض‌های سریع ترخیص‌کاران (ذخیره روی دستگاه)
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="نام پیش‌فرض جدید..."
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] text-slate-900 dark:text-white w-40"
            />
            <button
              type="button"
              onClick={handleSavePreset}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              ذخیره پیش‌فرض
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <div
              key={p.id}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px]"
            >
              <button
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="font-bold text-slate-800 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer"
              >
                {p.labelFa}
              </button>
              {!p.isBuiltIn && (
                <button
                  type="button"
                  onClick={() => handleDeletePreset(p.id)}
                  aria-label="حذف پیش‌فرض"
                  className="text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main 2-Column Calculator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Form Inputs */}
        <div className="print:hidden xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <Calculator className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            مشخصات محموله، کانتینر و عملیات گمرکی
          </div>

          {/* Port Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HORMOZGAN_PORT_TARIFFS.map((port) => {
              const selected = port.id === portId;
              return (
                <button
                  key={port.id}
                  type="button"
                  onClick={() => {
                    setPortId(port.id);
                    if (!port.supportsRail) setUseRailConnection(false);
                  }}
                  className={`rounded-2xl border p-3.5 text-right transition cursor-pointer ${
                    selected
                      ? 'border-teal-600 bg-teal-700 text-white shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-teal-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold flex items-center gap-1.5">
                      <Anchor className="w-3.5 h-3.5" />
                      {port.nameFa}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-lg ${
                        selected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {port.code}
                    </span>
                  </div>
                  <p className={`mt-1.5 text-[11px] leading-relaxed ${selected ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {port.specialtyFa}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Operation Type Pills */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              نوع عملیات بندری و گمرکی
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {OPERATIONS.map((op) => {
                const active = op === operation;
                return (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setOperation(op)}
                    className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition cursor-pointer ${
                      active
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {PORT_OPERATION_LABELS[op].labelFa}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{activeOp.noteFa}</p>
          </div>

          {/* Container Unit + Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label
                htmlFor="port-container-type"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                نوع کانتینر / واحد بار
              </label>
              <select
                id="port-container-type"
                value={containerType}
                onChange={(e) => setContainerType(e.target.value as ContainerUnitType)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                {CONTAINER_UNIT_TYPES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.labelFa}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="port-qty"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                تعداد واحد
              </label>
              <input
                id="port-qty"
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
          </div>

          {/* Storage Days Slider */}
          <div className="space-y-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                مدت توقف و انبارداری در محوطه بندری
              </span>
              <span className="font-extrabold text-teal-700 dark:text-teal-300 tabular-nums">
                {toPersianDigits(storageDays)} روز (معافیت اولیه: {toPersianDigits(activePort.freeStorageDays)} روز)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={1}
              value={storageDays}
              onChange={(e) => setStorageDays(Number(e.target.value))}
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              روزهای مشمول هزینه انبارداری پلکانی:{' '}
              <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                {toPersianDigits(result.billableStorageDays)} روز
              </strong>
            </div>
          </div>

          {/* Customs Valuation (when import) */}
          {activeOp.dutyApplies && (
            <div className="space-y-3 rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/50 dark:bg-indigo-950/30 p-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="customs-group"
                  className="block text-xs font-bold text-indigo-950 dark:text-indigo-200"
                >
                  گروه کالایی و تعرفه گمرکی (HS Code)
                </label>
                <select
                  id="customs-group"
                  value={tariffGroupId}
                  onChange={(e) => setTariffGroupId(e.target.value)}
                  className="w-full rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  {CUSTOMS_TARIFF_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.labelFa} ({g.hsPrefix}) — حقوق {toPersianDigits(g.dutyRatePercent)}%
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-indigo-800/80 dark:text-indigo-300/90">
                  {activeGroup.noteFa}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="cargo-usd"
                    className="block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                  >
                    ارزش کل اظهارنامه (دلار USD)
                  </label>
                  <input
                    id="cargo-usd"
                    type="number"
                    min={0}
                    step={500}
                    value={declaredValueUsd}
                    onChange={(e) => setDeclaredValueUsd(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="fx-rate"
                    className="block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                  >
                    نرخ تسعیر مبنا (تومان / دلار)
                  </label>
                  <input
                    id="fx-rate"
                    type="number"
                    min={1000}
                    step={1000}
                    value={usdToTomanRate}
                    onChange={(e) => setUsdToTomanRate(Math.max(1000, Number(e.target.value) || 70000))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Rail Discount Toggle for Shahid Rajaee */}
          <label
            className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs cursor-pointer ${
              activePort.supportsRail
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200'
                : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2 font-bold">
              <TrainFront className="w-4 h-4 shrink-0" />
              خروج ریلی از بندر (تخفیف ۱۲٪ عوارض و THC)
            </span>
            <input
              type="checkbox"
              disabled={!activePort.supportsRail}
              checked={activePort.supportsRail && useRailConnection}
              onChange={(e) => setUseRailConnection(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
        </div>

        {/* Cost Breakdown Receipt (Print-Ready Pre-Invoice) */}
        <div className="xl:col-span-5 print:col-span-12 rounded-2xl bg-slate-900 print:bg-white text-white print:text-slate-950 border border-slate-800 print:border-slate-300 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-teal-400" />
              <div>
                <div className="text-sm font-extrabold">پیش‌فاکتور راهنمای ترانزیتی</div>
                <div className="text-[11px] text-slate-400">
                  {result.portNameFa} · {result.operationLabelFa}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleSpeakSummary()}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                isSpeaking ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-500'
              }`}
            >
              {isSpeaking ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
              {isSpeaking ? 'توقف' : 'خوانش'}
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">حقوق و عوارض بندری</span>
              <span className="font-bold tabular-nums">{formatPortTomanFa(result.portDuesToman)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">عملیات THC (تخلیه و بارگیری)</span>
              <span className="font-bold tabular-nums">{formatPortTomanFa(result.thcHandlingToman)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">
                انبارداری پلکانی ({toPersianDigits(result.billableStorageDays)} روز مازاد)
              </span>
              <span className="font-bold tabular-nums">{formatPortTomanFa(result.storageToman)}</span>
            </div>
            {result.reeferPowerToman > 0 && (
              <div className="flex items-center justify-between text-sky-300">
                <span>برق و پایش کانتینر یخچالی</span>
                <span className="font-bold tabular-nums">{formatPortTomanFa(result.reeferPowerToman)}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-300">اسناد، بارنامه، باسکول و ایکس‌ری</span>
              <span className="font-bold tabular-nums">{formatPortTomanFa(result.docAndXrayToman)}</span>
            </div>
            {result.railDiscountToman > 0 && (
              <div className="flex items-center justify-between text-emerald-300">
                <span>تخفیف حمل ترکیبی ریلی</span>
                <span className="font-bold tabular-nums">-{formatPortTomanFa(result.railDiscountToman)}</span>
              </div>
            )}

            <div className="border-t border-slate-800 pt-2.5 flex items-center justify-between text-teal-200">
              <span className="font-bold">جمع هزینه‌های بندری</span>
              <span className="font-extrabold tabular-nums">{formatPortTomanFa(result.portSubtotalToman)}</span>
            </div>

            {result.customsSubtotalToman > 0 && (
              <div className="space-y-2 border-t border-slate-800 pt-2.5">
                <div className="flex items-center justify-between text-indigo-200">
                  <span>برآورد حقوق ورودی گمرک ({toPersianDigits(activeGroup.dutyRatePercent)}%)</span>
                  <span className="font-bold tabular-nums">{formatPortTomanFa(result.customsDutyToman)}</span>
                </div>
                <div className="flex items-center justify-between text-indigo-200">
                  <span>مالیات بر ارزش افزوده ({toPersianDigits(activeGroup.vatRatePercent)}%)</span>
                  <span className="font-bold tabular-nums">{formatPortTomanFa(result.customsVatToman)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-gradient-to-l from-teal-700/80 to-indigo-800/80 border border-teal-500/40 p-4 space-y-1">
            <div className="text-[11px] text-teal-100">مجموع نهایی برآوردشده</div>
            <div className="text-xl sm:text-2xl font-black text-white tabular-nums">
              {formatPortTomanFa(result.grandTotalToman)}
            </div>
            <div className="text-[11px] text-teal-100/90 font-mono" dir="ltr">
              ≈ ${result.estimatedTotalUsd.toLocaleString('en-US')} USD
            </div>
          </div>

          <p className="text-[11px] text-slate-400 print:text-slate-600 leading-relaxed">{activePort.notesFa}</p>

          {/* Save Quote Controls */}
          <div className="print:hidden pt-3 border-t border-slate-800 flex items-center gap-2">
            <input
              type="text"
              value={quoteTitle}
              onChange={(e) => setQuoteTitle(e.target.value)}
              placeholder="عنوان پیش‌فاکتور برای بایگانی..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] text-white placeholder-slate-400"
            />
            <button
              type="button"
              onClick={handleSaveQuote}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-600 hover:bg-teal-500 px-3 py-2 text-[11px] font-bold text-white cursor-pointer shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              ذخیره پیش‌فاکتور
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison: Shahid Rajaee vs Shahid Bahonar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            مقایسه هم‌زمان هزینه بندر شهید رجایی و شهید باهنر
          </h4>
          {comparison.cheaperPortId !== 'tie' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 px-3 py-1 font-bold tabular-nums">
                به‌صرفه‌تر:{' '}
                {comparison.cheaperPortId === 'shahid_rajaee' ? 'شهید رجایی' : 'شهید باهنر'} (صرفه‌جویی{' '}
                {formatPortTomanFa(comparison.savingsToman)} · {toPersianDigits(comparison.differencePercent)}٪)
              </span>
              {portId !== comparison.cheaperPortId && (
                <button
                  type="button"
                  onClick={() => setPortId(comparison.cheaperPortId as HormozganPortId)}
                  className="print:hidden rounded-xl bg-teal-700 hover:bg-teal-800 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                >
                  انتخاب گزینه ارزان‌تر
                </button>
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                <th className="py-2 px-3 font-bold">ردیف هزینه</th>
                <th className="py-2 px-3 font-bold">شهید رجایی (BND-SRPC)</th>
                <th className="py-2 px-3 font-bold">شهید باهنر (BND-SBPC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              <tr>
                <td className="py-2 px-3 text-slate-700 dark:text-slate-300">حقوق و عوارض بندری</td>
                <td className="py-2 px-3 font-semibold">{formatPortTomanFa(comparison.rajaee.portDuesToman)}</td>
                <td className="py-2 px-3 font-semibold">{formatPortTomanFa(comparison.bahonar.portDuesToman)}</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-slate-700 dark:text-slate-300">THC (تخلیه و بارگیری)</td>
                <td className="py-2 px-3 font-semibold">{formatPortTomanFa(comparison.rajaee.thcHandlingToman)}</td>
                <td className="py-2 px-3 font-semibold">{formatPortTomanFa(comparison.bahonar.thcHandlingToman)}</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-slate-700 dark:text-slate-300">انبارداری پلکانی</td>
                <td className="py-2 px-3 font-semibold">
                  {formatPortTomanFa(comparison.rajaee.storageToman)} ({toPersianDigits(comparison.rajaee.billableStorageDays)} روز)
                </td>
                <td className="py-2 px-3 font-semibold">
                  {formatPortTomanFa(comparison.bahonar.storageToman)} ({toPersianDigits(comparison.bahonar.billableStorageDays)} روز)
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-slate-700 dark:text-slate-300">تخفیف ریلی (۱۲٪)</td>
                <td className="py-2 px-3 font-semibold text-emerald-700 dark:text-emerald-300">
                  {comparison.rajaee.railDiscountToman > 0
                    ? `-${formatPortTomanFa(comparison.rajaee.railDiscountToman)}`
                    : '—'}
                </td>
                <td className="py-2 px-3 text-slate-400">غیرقابل‌اعمال</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-slate-700 dark:text-slate-300">جمع هزینه‌های بندری</td>
                <td className="py-2 px-3 font-bold text-teal-700 dark:text-teal-300">
                  {formatPortTomanFa(comparison.rajaee.portSubtotalToman)}
                </td>
                <td className="py-2 px-3 font-bold text-teal-700 dark:text-teal-300">
                  {formatPortTomanFa(comparison.bahonar.portSubtotalToman)}
                </td>
              </tr>
              <tr className="bg-slate-50 dark:bg-slate-800/60">
                <td className="py-2.5 px-3 font-extrabold text-slate-900 dark:text-white">
                  مجموع نهایی برآوردی
                </td>
                <td
                  className={`py-2.5 px-3 font-black ${
                    comparison.cheaperPortId === 'shahid_rajaee'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {formatPortTomanFa(comparison.rajaee.grandTotalToman)}
                </td>
                <td
                  className={`py-2.5 px-3 font-black ${
                    comparison.cheaperPortId === 'shahid_bahonar'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {formatPortTomanFa(comparison.bahonar.grandTotalToman)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Pre-Invoices History */}
      {savedQuotes.length > 0 && (
        <div className="print:hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <History className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            بایگانی پیش‌فاکتورهای ذخیره‌شده ({toPersianDigits(savedQuotes.length)})
          </div>
          <div className="space-y-2 max-h-[240px] overflow-y-auto pl-1">
            {savedQuotes.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-white">{q.titleFa}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatIsoToShamsi(q.createdAtIso).fullDateFa} · نرخ ارز:{' '}
                    {toPersianDigits(q.input.usdToTomanRate.toLocaleString('en-US'))} تومان · جمع:{' '}
                    <strong className="text-teal-700 dark:text-teal-300">
                      {formatPortTomanFa(q.result.grandTotalToman)}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleLoadQuote(q)}
                    className="rounded-lg border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                  >
                    بارگذاری
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuote(q.id)}
                    aria-label="حذف پیش‌فاکتور"
                    className="p-1 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
