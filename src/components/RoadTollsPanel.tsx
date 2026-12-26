/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Camera,
  CheckSquare,
  CreditCard,
  FileSpreadsheet,
  Info,
  Receipt,
  Search,
  Smartphone,
  Square,
  Volume2,
} from 'lucide-react';
import {
  ELECTRONIC_PAYMENT_CHANNELS,
  HORMOZGAN_TOLL_CORRIDORS,
  TOLL_VEHICLE_CLASSES,
  type HormozganTollCorridor,
  type TollVehicleClass,
} from '../data/hormozganTolls.ts';
import {
  buildTollsCsv,
  calculateElectronicToll,
  computeSingleCorridorFeeToman,
  formatTomanFa,
} from '../utils/tollCalculator.ts';
import { speakPersianFluently, stopPersianSpeech } from '../utils/persianSpeech.ts';

type CorridorTypeFilter = 'all' | HormozganTollCorridor['type'];

const TYPE_FILTERS: Array<{ id: CorridorTypeFilter; label: string }> = [
  { id: 'all', label: 'همه دروازه‌ها' },
  { id: 'freeway', label: 'آزادراهی' },
  { id: 'transit_gate', label: 'بین‌شهری' },
  { id: 'port_ring', label: 'بندری / ترانزیتی' },
  { id: 'maritime_terminal', label: 'دریایی (قشم)' },
];

export function RoadTollsPanel() {
  const [vehicleClass, setVehicleClass] = useState<TollVehicleClass>('sedan');
  const [selectedIds, setSelectedIds] = useState<string[]>(['toll-bnd-sirjan']);
  const [roundTrip, setRoundTrip] = useState(false);
  const [hasElectronicTag, setHasElectronicTag] = useState(true);
  const [typeFilter, setTypeFilter] = useState<CorridorTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    return () => {
      stopPersianSpeech();
    };
  }, []);

  const selectedCorridors = useMemo(
    () => HORMOZGAN_TOLL_CORRIDORS.filter((c) => selectedIds.includes(c.id)),
    [selectedIds]
  );

  const calculation = useMemo(
    () =>
      calculateElectronicToll({
        corridors: selectedCorridors,
        vehicleClass,
        roundTrip,
        hasElectronicTag,
      }),
    [selectedCorridors, vehicleClass, roundTrip, hasElectronicTag]
  );

  const filteredCorridors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HORMOZGAN_TOLL_CORRIDORS.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.nameFa.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.electronicSystem.toLowerCase().includes(q) ||
        c.typeLabelFa.toLowerCase().includes(q)
      );
    });
  }, [typeFilter, searchQuery]);

  const activeClassMeta = useMemo(
    () => TOLL_VEHICLE_CLASSES.find((v) => v.id === vehicleClass) ?? TOLL_VEHICLE_CLASSES[0],
    [vehicleClass]
  );

  const toggleCorridor = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    const csv = buildTollsCsv(filteredCorridors, vehicleClass);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hormozgan-electronic-tolls-${vehicleClass}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSpeakSummary = () => {
    if (selectedCorridors.length === 0) {
      void speakPersianFluently('لطفاً حداقل یک محور یا دروازه عوارضی را برای محاسبه انتخاب کنید.');
      return;
    }
    const tripLabel = roundTrip ? 'رفت و برگشت' : 'یک‌طرفه';
    const text = `برآورد عوارض الکترونیکی برای ${activeClassMeta.labelFa}، سفر ${tripLabel} در ${selectedCorridors.length} محور انتخابی، مبلغ ${calculation.totalToman.toLocaleString('fa-IR')} تومان است.${
      calculation.tagDiscountToman > 0
        ? ` شامل ${calculation.tagDiscountToman.toLocaleString('fa-IR')} تومان تخفیف پرداخت با تگ الکترونیکی.`
        : ''
    }`;
    void speakPersianFluently(text, { style: 'navigation', language: 'fa-IR' });
  };

  return (
    <section className="space-y-5" dir="rtl">
      {/* Banner Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
            <Receipt className="w-3.5 h-3.5 text-teal-700" />
            <span>سامانه عوارض آزادراهی و پرداخت الکترونیکی استان هرمزگان</span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
            نرخ عوارض جاده‌ای، پایانه بندری و محاسبه‌گر آنلاین ETC
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
            تعرفه‌های نمایش‌داده‌شده برآورد مرجع برای مقایسه رده‌های خودرو و برنامه‌ریزی سفر است؛ برای استعلام و تسویه قطعی قبض پلاک از سامانه‌های رسمی آنی‌رو یا سپندار استفاده کنید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSpeakSummary}
            className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <Volume2 className="w-4 h-4" />
            خوانش نرخ عوارض
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            خروجی CSV
          </button>
        </div>
      </div>

      {/* Interactive Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-teal-700" />
              محاسبه‌گر نرخ پرداخت الکترونیکی
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setRoundTrip((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer transition ${
                  roundTrip
                    ? 'bg-teal-800 text-white border-teal-800'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {roundTrip ? 'رفت و برگشت (فعال)' : 'سفر یک‌طرفه'}
              </button>
              <button
                type="button"
                onClick={() => setHasElectronicTag((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer transition ${
                  hasElectronicTag
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                تگ ETC ({hasElectronicTag ? '۵٪ تخفیف' : 'غیرفعال'})
              </button>
            </div>
          </div>

          {/* Vehicle class selector */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700">رده وسیله نقلیه:</span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {TOLL_VEHICLE_CLASSES.map((cls) => {
                const active = vehicleClass === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setVehicleClass(cls.id)}
                    className={`px-2.5 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>{cls.shortFa}</div>
                    <div className={`text-[10px] font-mono mt-0.5 ${active ? 'text-cyan-300' : 'text-slate-400'}`}>
                      ×{cls.multiplier}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Corridor multi-select chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">انتخاب محورها و دروازه‌های مسیر:</span>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds((prev) =>
                    prev.length === HORMOZGAN_TOLL_CORRIDORS.length
                      ? ['toll-bnd-sirjan']
                      : HORMOZGAN_TOLL_CORRIDORS.map((c) => c.id)
                  )
                }
                className="text-teal-700 font-bold hover:underline cursor-pointer"
              >
                {selectedIds.length === HORMOZGAN_TOLL_CORRIDORS.length ? 'فقط محور اصلی' : 'انتخاب همه'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {HORMOZGAN_TOLL_CORRIDORS.map((corridor) => {
                const checked = selectedIds.includes(corridor.id);
                const fee = computeSingleCorridorFeeToman(corridor, vehicleClass);
                return (
                  <button
                    key={corridor.id}
                    type="button"
                    onClick={() => toggleCorridor(corridor.id)}
                    className={`p-3 rounded-xl border text-right flex items-start justify-between gap-2 transition cursor-pointer ${
                      checked
                        ? 'bg-teal-50/80 border-teal-500 text-teal-950'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{corridor.nameFa}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {corridor.electronicSystem} · {corridor.lengthKm.toLocaleString('fa-IR')} کم
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-900 shrink-0 tabular-nums">
                      {fee.toLocaleString('fa-IR')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 bg-gradient-to-b from-slate-900 to-teal-950 text-white rounded-2xl p-5 space-y-4 shadow-md border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-300">خلاصه برآورد پرداخت</span>
            <span className="text-[11px] font-mono bg-white/10 px-2 py-0.5 rounded-lg">
              {calculation.corridorCount.toLocaleString('fa-IR')} دروازه
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-slate-300">مبلغ قابل پرداخت ({activeClassMeta.shortFa})</div>
            <div className="text-3xl font-black text-white tabular-nums">
              {formatTomanFa(calculation.totalToman)}
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3 text-xs">
            <div className="flex items-center justify-between text-slate-200">
              <span>جمع پایه ({roundTrip ? 'رفت و برگشت' : 'یک‌طرفه'}):</span>
              <span className="font-bold tabular-nums">{formatTomanFa(calculation.subtotalToman)}</span>
            </div>
            <div className="flex items-center justify-between text-emerald-300">
              <span>تخفیف تگ الکترونیکی (۵٪):</span>
              <span className="font-bold tabular-nums">−{formatTomanFa(calculation.tagDiscountToman)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>مسافت کل مسیرهای انتخابی:</span>
              <span className="font-mono font-bold tabular-nums">
                {calculation.totalDistanceKm.toLocaleString('fa-IR')} km
              </span>
            </div>
          </div>

          <div className="bg-amber-500/15 border border-amber-400/30 rounded-xl p-3 text-[11px] text-amber-100 flex items-start gap-2 leading-relaxed">
            <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              در صورت عدم تسویه ظرف مهلت مجاز، حدود{' '}
              <strong>{formatTomanFa(calculation.latePenaltyEstimateToman)}</strong> جریمه تأخیر ممکن است به بدهی اضافه شود.
            </span>
          </div>
        </div>
      </div>

      {/* Toll Corridors Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="font-bold text-sm text-slate-900">
            جدول تعرفه دروازه‌ها و سامانه‌های ثبت پلاک استان هرمزگان
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جست‌وجوی محور یا سامانه..."
                className="pr-8 pl-3 py-1.5 rounded-xl border border-slate-300 text-xs outline-none focus:border-teal-600"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {TYPE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    typeFilter === f.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">محور / دروازه</th>
                <th className="px-4 py-3 whitespace-nowrap">نوع</th>
                <th className="px-4 py-3 whitespace-nowrap">سامانه الکترونیکی</th>
                <th className="px-4 py-3 whitespace-nowrap">دوربین پلاک</th>
                <th className="px-4 py-3 whitespace-nowrap">نرخ سواری</th>
                <th className="px-4 py-3 whitespace-nowrap">نرخ {activeClassMeta.shortFa}</th>
                <th className="px-4 py-3 min-w-[200px]">معافیت و توضیحات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCorridors.map((c) => {
                const classFee = computeSingleCorridorFeeToman(c, vehicleClass);
                return (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{c.nameFa}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {c.code} · {c.lengthKm.toLocaleString('fa-IR')} km
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-semibold">
                        {c.typeLabelFa}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                        {c.electronicSystem}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <Camera className="w-3.5 h-3.5 text-slate-500" />
                        {c.plateCameraCount.toLocaleString('fa-IR')}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums text-slate-600">
                      {formatTomanFa(c.baseSedanFeeToman)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums font-extrabold text-teal-800">
                      {formatTomanFa(classFee)}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 leading-relaxed">
                      {c.noteFa}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Electronic Payment Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ELECTRONIC_PAYMENT_CHANNELS.map((ch) => (
          <div
            key={ch.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                {ch.id === 'ch-ussd' ? (
                  <Smartphone className="w-4 h-4 text-teal-700 shrink-0" />
                ) : (
                  <CreditCard className="w-4 h-4 text-indigo-600 shrink-0" />
                )}
                {ch.nameFa}
              </div>
              <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded" dir="ltr">
                {ch.codeOrHint}
              </span>
            </div>
            <div className="text-[11px] font-semibold text-teal-700">{ch.methodFa}</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{ch.benefitFa}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
