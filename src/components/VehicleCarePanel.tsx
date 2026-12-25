/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Car,
  CheckCircle2,
  Gauge,
  Plus,
  RotateCcw,
  Search,
  Stethoscope,
  Trash2,
  Volume2,
  Wrench,
} from 'lucide-react';
import {
  DIAGNOSTIC_CATEGORY_META,
  VEHICLE_FAULT_DIAGNOSTICS,
  type DiagnosticCategory,
  type MonthlyServiceTask,
  type VehiclePartRecord,
} from '../data/vehicleCareData.ts';
import { toPersianDigits } from '../utils/shamsiCalendar.ts';
import {
  evaluatePartStatus,
  filterDiagnostics,
  getCurrentYearMonthKey,
  loadVehicleCareState,
  saveVehicleCareState,
  type VehicleCareState,
} from '../utils/vehicleCare.ts';

interface VehicleCarePanelProps {
  onSpeak?: (text: string) => void;
}

type CareTab = 'diagnostics' | 'parts' | 'monthly';

export function VehicleCarePanel({ onSpeak }: VehicleCarePanelProps) {
  const [state, setState] = useState<VehicleCareState>(() => loadVehicleCareState());
  const [activeTab, setActiveTab] = useState<CareTab>('diagnostics');
  const [diagCategory, setDiagCategory] = useState<DiagnosticCategory>('all');
  const [diagSearch, setDiagSearch] = useState('');

  // Add part form
  const [newPartName, setNewPartName] = useState('');
  const [newPartCategory, setNewPartCategory] = useState('مصرفی');
  const [newPartIntervalKm, setNewPartIntervalKm] = useState(10000);

  // Add monthly task form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const currentMonthKey = getCurrentYearMonthKey();

  useEffect(() => {
    saveVehicleCareState(state);
  }, [state]);

  const filteredDiagnostics = useMemo(
    () => filterDiagnostics(VEHICLE_FAULT_DIAGNOSTICS, diagCategory, diagSearch),
    [diagCategory, diagSearch]
  );

  const partSummaries = useMemo(
    () =>
      state.parts.map((part) => ({
        part,
        evalResult: evaluatePartStatus(part, state.currentOdometerKm),
      })),
    [state.parts, state.currentOdometerKm]
  );

  const overduePartsCount = useMemo(
    () => partSummaries.filter((p) => p.evalResult.status === 'overdue').length,
    [partSummaries]
  );
  const dueSoonPartsCount = useMemo(
    () => partSummaries.filter((p) => p.evalResult.status === 'due_soon').length,
    [partSummaries]
  );
  const monthlyDoneCount = useMemo(
    () => state.monthlyTasks.filter((t) => t.doneForMonth === currentMonthKey).length,
    [state.monthlyTasks, currentMonthKey]
  );

  const handleMarkPartReplaced = (partId: string) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) =>
        p.id === partId
          ? {
              ...p,
              lastReplacedKm: prev.currentOdometerKm,
              lastReplacedDateIso: todayIso,
            }
          : p
      ),
    }));
  };

  const handleDeletePart = (partId: string) => {
    setState((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.id !== partId),
    }));
  };

  const handleAddPart = () => {
    const name = newPartName.trim();
    if (name.length < 2) return;
    const record: VehiclePartRecord = {
      id: `part-${Date.now()}`,
      nameFa: name.slice(0, 80),
      categoryFa: newPartCategory.trim() || 'مصرفی',
      intervalKm: Math.max(500, Math.round(newPartIntervalKm || 10000)),
      intervalMonths: 6,
      lastReplacedKm: state.currentOdometerKm,
      lastReplacedDateIso: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, parts: [record, ...prev.parts] }));
    setNewPartName('');
    setNewPartIntervalKm(10000);
  };

  const handleToggleMonthlyTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      monthlyTasks: prev.monthlyTasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              doneForMonth: t.doneForMonth === currentMonthKey ? null : currentMonthKey,
            }
          : t
      ),
    }));
  };

  const handleAddMonthlyTask = () => {
    const title = newTaskTitle.trim();
    if (title.length < 3) return;
    const task: MonthlyServiceTask = {
      id: `srv-${Date.now()}`,
      titleFa: title.slice(0, 120),
      frequencyLabelFa: 'ماهانه',
      detailFa: 'مورد ثبت‌شده توسط راننده برای بازبینی دوره‌ای خودرو.',
      doneForMonth: null,
    };
    setState((prev) => ({ ...prev, monthlyTasks: [task, ...prev.monthlyTasks] }));
    setNewTaskTitle('');
  };

  const handleDeleteMonthlyTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      monthlyTasks: prev.monthlyTasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleResetMonthlyChecklist = () => {
    setState((prev) => ({
      ...prev,
      monthlyTasks: prev.monthlyTasks.map((t) => ({ ...t, doneForMonth: null })),
    }));
  };

  const speakHealthSummary = () => {
    if (!onSpeak) return;
    const overdueNames = partSummaries
      .filter((p) => p.evalResult.status === 'overdue')
      .map((p) => p.part.nameFa);
    const remainingMonthly = state.monthlyTasks.length - monthlyDoneCount;
    const msg =
      overdueNames.length > 0
        ? `گزارش سلامت ${state.vehicleName}. کیلومتر فعلی ${state.currentOdometerKm}. ${overdueNames.length} قطعه نیاز به تعویض فوری دارد: ${overdueNames.join(' و ')}. همچنین ${remainingMonthly} مورد از سرویس ماهانه باقی مانده است.`
        : `وضعیت قطعات ${state.vehicleName} در کیلومتر ${state.currentOdometerKm} مطلوب است. ${dueSoonPartsCount} قطعه نزدیک موعد تعویض و ${remainingMonthly} مورد از چک‌لیست ماهانه باقی مانده است.`;
    onSpeak(msg);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5" dir="rtl">
      {/* Header & Vehicle Odometer Control */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-full px-3 py-0.5">
            <Car className="w-3.5 h-3.5" />
            <span>مراقبت و نگهداری هوشمند خودرو (اقلیم هرمزگان)</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            عیب‌یابی خودرو، دفترچه تعویض قطعات و سرویس‌های ماهانه
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
            <Gauge className="w-4 h-4 text-teal-700 shrink-0" />
            <label htmlFor="vehicle-odo-input" className="text-slate-600 font-semibold whitespace-nowrap">
              کیلومتر فعلی:
            </label>
            <input
              id="vehicle-odo-input"
              type="number"
              min={0}
              max={999999}
              step={100}
              value={state.currentOdometerKm}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  currentOdometerKm: Math.max(0, Math.round(Number(e.target.value) || 0)),
                }))
              }
              className="w-24 bg-white border border-slate-300 rounded-lg px-2 py-1 font-mono font-bold text-slate-900 text-left outline-none focus:border-teal-600"
              dir="ltr"
            />
          </div>

          {onSpeak && (
            <button
              type="button"
              onClick={speakHealthSummary}
              className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Volume2 className="w-3.5 h-3.5" />
              خوانش وضعیت خودرو
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3">
          <div className="text-[11px] font-semibold text-rose-700">موعد تعویض گذشته</div>
          <div className="text-xl font-black text-rose-800 mt-0.5 tabular-nums">
            {toPersianDigits(overduePartsCount)}
          </div>
        </div>
        <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3">
          <div className="text-[11px] font-semibold text-amber-800">نزدیک موعد تعویض</div>
          <div className="text-xl font-black text-amber-900 mt-0.5 tabular-nums">
            {toPersianDigits(dueSoonPartsCount)}
          </div>
        </div>
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
          <div className="text-[11px] font-semibold text-emerald-700">چک‌لیست این ماه</div>
          <div className="text-xl font-black text-emerald-800 mt-0.5 tabular-nums">
            {toPersianDigits(monthlyDoneCount)} / {toPersianDigits(state.monthlyTasks.length)}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'diagnostics', label: 'عیب‌یابی خودرو', icon: Stethoscope },
            { id: 'parts', label: 'تعویض قطعات', icon: Wrench },
            { id: 'monthly', label: 'سرویس‌های ماهانه', icon: CalendarCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Diagnostics */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={diagSearch}
                onChange={(e) => setDiagSearch(e.target.value)}
                placeholder="جست‌وجوی علامت (مثلاً: جوش آوردن، لنت، کولر، چراغ چک)..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-teal-600 outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DIAGNOSTIC_CATEGORY_META) as DiagnosticCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDiagCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    diagCategory === cat
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {DIAGNOSTIC_CATEGORY_META[cat].labelFa}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredDiagnostics.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-2.5 ${
                  item.severity === 'critical'
                    ? 'bg-rose-50/40 border-rose-200'
                    : item.severity === 'warning'
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.severity === 'critical'
                          ? 'bg-rose-100 text-rose-800'
                          : item.severity === 'warning'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {DIAGNOSTIC_CATEGORY_META[item.category].labelFa}
                    </span>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                      {item.symptomFa}
                    </h4>
                  </div>

                  {onSpeak && (
                    <button
                      type="button"
                      onClick={() =>
                        onSpeak(
                          `${item.symptomFa}. اقدام فوری: ${item.immediateActionFa} نکته ویژه هرمزگان: ${item.hormozganTipFa}`
                        )
                      }
                      title="خوانش صوتی راهنمای عیب‌یابی"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-teal-700 hover:bg-teal-50 cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <ul className="text-[11px] text-slate-700 space-y-1 list-disc pr-4">
                  {item.possibleCausesFa.map((cause, idx) => (
                    <li key={idx}>{cause}</li>
                  ))}
                </ul>

                <div className="bg-white/90 border border-slate-200 rounded-xl p-2.5 text-[11px] text-slate-800 leading-relaxed">
                  <strong>اقدام فوری:</strong> {item.immediateActionFa}
                </div>

                <div className="text-[11px] text-teal-900 bg-teal-50/70 border border-teal-200/80 rounded-xl px-2.5 py-1.5">
                  <strong>اقلیم هرمزگان:</strong> {item.hormozganTipFa}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Parts Replacement */}
      {activeTab === 'parts' && (
        <div className="space-y-4">
          {/* Quick add custom part */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
            <div className="flex-1 space-y-1">
              <label htmlFor="new-part-name" className="block text-[11px] font-bold text-slate-700">
                افزودن قطعه جدید به دفترچه خودرو
              </label>
              <input
                id="new-part-name"
                type="text"
                value={newPartName}
                onChange={(e) => setNewPartName(e.target.value)}
                placeholder="مثلاً: روغن گیربکس، فیلتر بنزین، تسمه دینام..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
            </div>
            <div className="w-full sm:w-28 space-y-1">
              <label htmlFor="new-part-cat" className="block text-[11px] font-bold text-slate-700">
                بخش
              </label>
              <input
                id="new-part-cat"
                type="text"
                value={newPartCategory}
                onChange={(e) => setNewPartCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none"
              />
            </div>
            <div className="w-full sm:w-32 space-y-1">
              <label htmlFor="new-part-int" className="block text-[11px] font-bold text-slate-700">
                بازه تعویض (کم)
              </label>
              <input
                id="new-part-int"
                type="number"
                min={500}
                step={500}
                value={newPartIntervalKm}
                onChange={(e) => setNewPartIntervalKm(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono outline-none"
                dir="ltr"
              />
            </div>
            <button
              type="button"
              onClick={handleAddPart}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              افزودن
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {partSummaries.map(({ part, evalResult }) => {
              const barColor =
                evalResult.status === 'overdue'
                  ? 'bg-rose-600'
                  : evalResult.status === 'due_soon'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';
              return (
                <div
                  key={part.id}
                  className={`rounded-2xl border p-4 space-y-2.5 ${
                    evalResult.status === 'overdue'
                      ? 'bg-rose-50/40 border-rose-200'
                      : evalResult.status === 'due_soon'
                        ? 'bg-amber-50/30 border-amber-200'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {part.nameFa}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {part.categoryFa} · آخرین تعویض: {toPersianDigits(part.lastReplacedKm)} کم · بازه:{' '}
                        {toPersianDigits(part.intervalKm)} کم
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                        evalResult.status === 'overdue'
                          ? 'bg-rose-100 text-rose-800'
                          : evalResult.status === 'due_soon'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {evalResult.status === 'overdue'
                        ? `${toPersianDigits(Math.abs(evalResult.remainingKm))} کم تأخیر`
                        : `${toPersianDigits(evalResult.remainingKm)} کم مانده`}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${barColor}`}
                      style={{ width: `${evalResult.usagePct}%` }}
                    />
                  </div>

                  {part.notes && (
                    <div className="text-[11px] text-slate-600">{part.notes}</div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleMarkPartReplaced(part.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ثبت تعویض امروز ({toPersianDigits(state.currentOdometerKm)} کم)
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeletePart(part.id)}
                      aria-label={`حذف ${part.nameFa}`}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Monthly Services */}
      {activeTab === 'monthly' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex-1 flex gap-2">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddMonthlyTask();
                }}
                placeholder="افزودن مورد سرویس ماهانه یا دوره‌ای جدید..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
              <button
                type="button"
                onClick={handleAddMonthlyTask}
                className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                افزودن
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetMonthlyChecklist}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              شروع ماه جدید
            </button>
          </div>

          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
            {state.monthlyTasks.map((task) => {
              const isDone = task.doneForMonth === currentMonthKey;
              return (
                <div
                  key={task.id}
                  className={`p-3.5 flex items-start justify-between gap-3 transition ${
                    isDone ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleMonthlyTask(task.id)}
                    className="flex items-start gap-3 text-right flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </span>
                    <div className="space-y-0.5">
                      <div
                        className={`text-xs sm:text-sm font-bold ${
                          isDone ? 'text-emerald-900 line-through' : 'text-slate-900'
                        }`}
                      >
                        {task.titleFa}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {task.frequencyLabelFa} · {task.detailFa}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteMonthlyTask(task.id)}
                    aria-label={`حذف ${task.titleFa}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
