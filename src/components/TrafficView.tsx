/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ShieldAlert, Video, AlertTriangle, Bell, Radio, MapPin, CheckCircle2, AlertOctagon, TrendingUp, Calendar, Download, FileText } from 'lucide-react';
import { BandarLengehTrafficPanel } from './BandarLengehTrafficPanel.tsx';
import { CitizenHighwayTrafficCenter } from './CitizenHighwayTrafficCenter.tsx';
import { TrafficSpeedCameraVoicePanel } from './TrafficSpeedCameraVoicePanel.tsx';
import { sanitizeTrafficCsvCell } from '../utils/highwayTrafficMonitor.ts';

export function TrafficView() {
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState<number[]>([]);
  const [selectedHighway, setSelectedHighway] = useState<'bandar-minab' | 'payambar-azam' | 'sahel-lengeh'>('bandar-minab');
  const [trafficPlanCity, setTrafficPlanCity] = useState<'bandar-abbas' | 'bandar-lengeh'>('bandar-abbas');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const realTimeAlerts = [
    {
      id: 1,
      highway: 'محور مواصلاتی بندرعباس - میناب (کیلومتر ۱۲)',
      type: 'تراکم شدید و ترافیک سنگین',
      severity: 'بحرانی',
      time: '۳ دقیقه پیش',
      message: 'تراکم بالای خودروها به دلیل تردد خودروهای سنگین و کاهش سرعت میانگین به ۱۵ کیلومتر بر ساعت.',
    },
    {
      id: 2,
      highway: 'بلوار پیامبر اعظم (مسکن مهر)',
      type: 'هشدار خطر و احتیاط',
      severity: 'متوسط',
      time: '۸ دقیقه پیش',
      message: 'تزریق بار ترافیکی ساعت اوج عصرگاهی در تقاطع خیابان ابراهیمی و بلوار اصلی.',
    },
    {
      id: 3,
      highway: 'محور ساحلی بندر لنگه - مقام',
      type: 'پدیده مه‌گرفتگی و کاهش دید افقی',
      severity: 'پرخطر',
      time: '۱۵ دقیقه پیش',
      message: 'کاهش دید افقی در حاشیه سواحل غربی استان؛ رعایت فاصله طولی و سرعت مطمئنه الزامی است.',
    },
    {
      id: 4,
      highway: 'پایانه مسافربری دریایی اسکله شهید حقانی',
      type: 'وضعیت تردد شناورها',
      severity: 'عادی',
      time: '۲۵ دقیقه پیش',
      message: 'شناورهای مسافربری به مقصد قشم و هرمز با شرایط جوی پایدار در حال تردد هستند.',
    },
  ];

  const trafficCameras = [
    { id: 1, name: 'دوربین میدان انقلاب بندرعباس', status: 'آنلاین', speedAvg: 42, congestion: 'عادی', lat: 27.1832, lon: 56.2666 },
    { id: 2, name: 'دوربین بلوار ساحلی (اسکله حقانی)', status: 'آنلاین', speedAvg: 55, congestion: 'روان', lat: 27.1767, lon: 56.2793 },
    { id: 3, name: 'دوربین کمربندی میناب - بندرعباس', status: 'احتیاط', speedAvg: 28, congestion: 'نیمه‌سنگین', lat: 27.1311, lon: 57.0872 },
    { id: 4, name: 'دوربین ورودی جزیره قشم (درگهان)', status: 'آنلاین', speedAvg: 48, congestion: 'عادی', lat: 26.9581, lon: 56.2718 },
    { id: 5, name: 'دوربین بلوار امام خمینی (بازار اوزی‌ها)', status: 'تراکم بالا', speedAvg: 15, congestion: 'سنگین', lat: 27.1856, lon: 56.2715 },
  ];

  const accidentHotspots = [
    { zone: 'محور مواصلاتی بندرعباس - میناب (کیلومتر ۱۵)', risk: 'بحرانی', accidentsCount: 42, cameras: 6 },
    { zone: 'پیچ خطرناک محور بندر لنگه - مقام', risk: 'پرخطر', accidentsCount: 29, cameras: 4 },
    { zone: 'تقاطع غیرهمسطح طلائیه بندرعباس', risk: 'متوسط', accidentsCount: 18, cameras: 8 },
    { zone: 'محور ساحلی جاسک - سیریک', risk: 'پرخطر', accidentsCount: 31, cameras: 3 },
  ];

  // Hourly congestion forecast data per selected arterial highway (06:00 to 22:00)
  const forecastByHighway: Record<
    'bandar-minab' | 'payambar-azam' | 'sahel-lengeh',
    Array<{ hour: string; load: number; level: string }>
  > = {
    'bandar-minab': [
      { hour: '06:00', load: 40, level: 'روان' },
      { hour: '08:00', load: 85, level: 'سنگین (پیک صبح)' },
      { hour: '10:00', load: 52, level: 'عادی' },
      { hour: '12:00', load: 64, level: 'نیمه‌سنگین' },
      { hour: '14:00', load: 55, level: 'عادی' },
      { hour: '16:00', load: 74, level: 'نیمه‌سنگین' },
      { hour: '18:00', load: 92, level: 'بحرانی (پیک عصر)' },
      { hour: '20:00', load: 68, level: 'متوسط' },
      { hour: '22:00', load: 34, level: 'روان' },
    ],
    'payambar-azam': [
      { hour: '06:00', load: 32, level: 'روان' },
      { hour: '08:00', load: 78, level: 'سنگین' },
      { hour: '10:00', load: 48, level: 'عادی' },
      { hour: '12:00', load: 70, level: 'نیمه‌سنگین' },
      { hour: '14:00', load: 58, level: 'متوسط' },
      { hour: '16:00', load: 82, level: 'سنگین' },
      { hour: '18:00', load: 95, level: 'بحرانی (پیک)' },
      { hour: '20:00', load: 76, level: 'سنگین' },
      { hour: '22:00', load: 42, level: 'عادی' },
    ],
    'sahel-lengeh': [
      { hour: '06:00', load: 24, level: 'روان' },
      { hour: '08:00', load: 56, level: 'متوسط' },
      { hour: '10:00', load: 44, level: 'عادی' },
      { hour: '12:00', load: 48, level: 'عادی' },
      { hour: '14:00', load: 38, level: 'روان' },
      { hour: '16:00', load: 62, level: 'نیمه‌سنگین' },
      { hour: '18:00', load: 72, level: 'نیمه‌سنگین' },
      { hour: '20:00', load: 46, level: 'عادی' },
      { hour: '22:00', load: 22, level: 'روان' },
    ],
  };

  const hourlyForecast = forecastByHighway[selectedHighway];

  // Historical heatmap data (Days vs Peak Slots)
  const heatmapDays = [
    { day: 'شنبه', slots: [20, 85, 40, 55, 90, 45] },
    { day: 'یکشنبه', slots: [15, 80, 35, 50, 85, 40] },
    { day: 'دوشنبه', slots: [25, 88, 45, 60, 92, 50] },
    { day: 'سه‌شنبه', slots: [20, 82, 38, 52, 88, 42] },
    { day: 'چهارشنبه', slots: [30, 95, 50, 70, 98, 60] },
    { day: 'پنج‌شنبه', slots: [40, 70, 65, 80, 75, 55] },
    { day: 'جمعه', slots: [10, 25, 45, 60, 50, 30] },
  ];

  const slotLabels = ['07:00 (صبح)', '09:00 (پیک)', '12:00 (ظهر)', '15:00 (عصر)', '18:00 (پیک مغرب)', '21:00 (شب)'];

  const activeAlerts = realTimeAlerts.filter(a => !dismissedAlerts.includes(a.id));

  // Export handlers for Governorate & Transportation Department
  const handleExportExcel = () => {
    const safeRow = (cols: Array<string | number>) => cols.map(sanitizeTrafficCsvCell).join(',');
    const lines: string[] = [
      sanitizeTrafficCsvCell('گزارش تحلیلی ترافیک و حمل و نقل استان هرمزگان - فرمانداری'),
      '',
      sanitizeTrafficCsvCell(`بخش اول: پیش‌بینی بار ترافیکی ساعتی (${selectedHighway})`),
      safeRow(['ساعت', 'بار ترافیکی (%)', 'سطح تراکم']),
      ...hourlyForecast.map((item) => safeRow([item.hour, `${item.load}%`, item.level])),
      '',
      sanitizeTrafficCsvCell('بخش دوم: دوربین‌های پایش ترافیک'),
      safeRow(['نام دوربین', 'وضعیت', 'سرعت متوسط (km/h)', 'تراکم']),
      ...trafficCameras.map((cam) => safeRow([cam.name, cam.status, cam.speedAvg, cam.congestion])),
      '',
      sanitizeTrafficCsvCell('بخش سوم: نقاط حادثه‌خیز استان'),
      safeRow(['محور و محدوده', 'سطح ریسک', 'حوادث سالانه', 'دوربین‌های فعال']),
      ...accidentHotspots.map((h) => safeRow([h.zone, h.risk, h.accidentsCount, h.cameras])),
    ];

    const csvContent = `\uFEFF${lines.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Hormozgan_Traffic_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice('گزارش تحلیلی ترافیک با موفقیت به فرمت اکسل (CSV) صادر شد.');
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handleExportPDF = () => {
    window.print();
    setExportNotice('درخواست چاپ و صدور نسخه رسمی PDF گزارش ترافیک ارسال شد.');
    setTimeout(() => setExportNotice(null), 4000);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-800 mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
            سامانه پیش‌بینی هوشمند تراکم و تحلیل تاریخی ترافیک هرمزگان
          </div>
          <h2 className="text-xl font-bold text-slate-900">پیش‌بینی پیشرفته بار ترافیکی معابر و نقشه‌های حرارتی ساعات اوج تردد</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            ویژه فرمانداری و سازمان حمل و نقل جاده‌ای استان هرمزگان — گزارش‌های تحلیلی، پایش دوربین‌ها و خروجی‌های رسمی.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            خروجی اکسل (Excel / CSV)
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            گزارش رسمی PDF (چاپ)
          </button>

          <button
            type="button"
            onClick={() => setAlertsEnabled(!alertsEnabled)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              alertsEnabled ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <Bell className={`w-4 h-4 ${alertsEnabled ? 'text-emerald-600 animate-bounce' : 'text-slate-400'}`} />
            {alertsEnabled ? 'هشدار فشاری (فعال)' : 'هشدار فشاری (غیرفعال)'}
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-4 py-3 rounded-xl flex items-center justify-between">
          <span className="font-semibold">{exportNotice}</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
      )}

      {/* Real-time Firestore crowdsourced highway reporting & automatic Persian voice alerts */}
      <CitizenHighwayTrafficCenter />

      {/* Voice alerts for Bandar Abbas urban & provincial entry speed cameras */}
      <TrafficSpeedCameraVoicePanel />

      {/* SQLite-backed Bandar Abbas & Bandar Lengeh Traffic Bill & Vector Layer */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <MapPin className="w-4 h-4 text-teal-700" />
            انتخاب لایه ترافیکی و دوربین‌های ثبت تخلف در پایگاه داده SQLite:
          </div>
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => setTrafficPlanCity('bandar-abbas')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                trafficPlanCity === 'bandar-abbas' ? 'bg-teal-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              شهرستان بندرعباس
            </button>
            <button
              type="button"
              onClick={() => setTrafficPlanCity('bandar-lengeh')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                trafficPlanCity === 'bandar-lengeh' ? 'bg-teal-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              شهرستان بندر لنگه
            </button>
          </div>
        </div>
        <BandarLengehTrafficPanel city={trafficPlanCity} />
      </div>

      {/* Advanced Congestion Forecasting Charts Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-700" />
              نمودار پیش‌بینی بار ترافیکی ساعتی بزرگراه‌های استان (24-Hour Forecast)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">برآورد لحظه‌ای تراکم بر اساس مدل هوش مصنوعی ترافیک هرمزگان</p>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => setSelectedHighway('bandar-minab')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedHighway === 'bandar-minab' ? 'bg-teal-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مواصلاتی بندرعباس - میناب
            </button>
            <button
              type="button"
              onClick={() => setSelectedHighway('payambar-azam')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedHighway === 'payambar-azam' ? 'bg-teal-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              بلوار پیامبر اعظم
            </button>
            <button
              type="button"
              onClick={() => setSelectedHighway('sahel-lengeh')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedHighway === 'sahel-lengeh' ? 'bg-teal-700 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ساحلی لنگه
            </button>
          </div>
        </div>

        {/* Visual Bar / Line Chart Simulation */}
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-3 pt-2">
          {hourlyForecast.map((item, idx) => (
            <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col items-center justify-between text-center gap-3">
              <span className="text-[11px] font-mono font-bold text-slate-700">{item.hour}</span>
              <div className="w-full bg-slate-200 h-28 rounded-lg overflow-hidden flex items-end justify-center p-1">
                <div
                  className={`w-full rounded-md transition-all duration-500 ${
                    item.load > 80 ? 'bg-red-500' : item.load > 60 ? 'bg-amber-500' : 'bg-teal-600'
                  }`}
                  style={{ height: `${item.load}%` }}
                ></div>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs font-bold font-mono text-slate-900">{item.load}%</span>
                <div className="text-[10px] text-slate-500 truncate max-w-[70px]">{item.level}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Historical Rush-Hour Heatmaps Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-600" />
          نقشه حرارتی تاریخی ساعات اوج تردد هفتگی (Historical Rush-Hour Heatmap)
        </h3>
        <p className="text-xs text-slate-500">ماتریس تراکم ترافیک بر اساس روزهای هفته و بازه‌های زمانی کلیدی در معابر هرمزگان.</p>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">روز هفته</th>
                {slotLabels.map((slot, i) => (
                  <th key={i} className="px-4 py-3 text-center">{slot}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
              {heatmapDays.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 font-bold font-sans text-slate-900">{row.day}</td>
                  {row.slots.map((val, sIdx) => {
                    const bgColor =
                      val > 85 ? 'bg-red-500 text-white font-bold' :
                      val > 65 ? 'bg-amber-400 text-slate-950 font-bold' :
                      val > 45 ? 'bg-teal-200 text-teal-950' : 'bg-emerald-100 text-emerald-900';
                    return (
                      <td key={sIdx} className="px-4 py-3.5 text-center">
                        <span className={`inline-block px-3 py-1.5 rounded-lg text-xs ${bgColor}`}>
                          {val}%
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Real-Time Push Alerts Feed */}
      {alertsEnabled && activeAlerts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Radio className="w-4 h-4 text-amber-600" />
              هشدارهای مرجع محورهای مواصلاتی و دریایی استان
            </h3>
            <span className="text-[11px] font-mono bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full font-bold">
              {activeAlerts.length} هشدار فعال
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`border rounded-2xl p-4 space-y-3 shadow-xs transition-all ${
                  alert.severity === 'بحرانی'
                    ? 'bg-red-50/70 border-red-200 text-red-950'
                    : alert.severity === 'پرخطر'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertOctagon className={`w-4 h-4 ${alert.severity === 'بحرانی' ? 'text-red-600' : 'text-amber-600'}`} />
                    <span className="text-xs font-bold">{alert.type}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/80 border border-slate-200/60 text-slate-600">
                    {alert.time}
                  </span>
                </div>

                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-700" />
                  {alert.highway}
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{alert.message}</p>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setDismissedAlerts([...dismissedAlerts, alert.id])}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 rounded bg-white/80 border border-slate-200 cursor-pointer"
                  >
                    تایید و بستن هشدار
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Traffic Cameras Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Video className="w-4 h-4 text-sky-600" />
          دوربین‌های نظارت تصویری و پایش ترافیک
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trafficCameras.map((cam) => (
            <div key={cam.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{cam.name}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  cam.status === 'آنلاین' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {cam.status}
                </span>
              </div>
              <div className="bg-slate-900 text-slate-200 rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                <span>سرعت متوسط: {cam.speedAvg} km/h</span>
                <span className="text-teal-400">{cam.congestion}</span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                مختصات: {cam.lat}, {cam.lon}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Accident Hotspots Table */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          نقاط حادثه‌خیز ثبت‌شده و ضریب ریسک محورهای مواصلاتی
        </h3>
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">محور و محدوده جغرافیایی</th>
                <th className="px-5 py-3">سطح ریسک</th>
                <th className="px-5 py-3">حوادث ثبت‌شده</th>
                <th className="px-5 py-3">دوربین‌های فعال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {accidentHotspots.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{item.zone}</td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      item.risk === 'بحرانی' ? 'bg-red-100 text-red-800' : item.risk === 'پرخطر' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'
                    }`}>
                      {item.risk}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono">{item.accidentsCount} مورد سالانه</td>
                  <td className="px-5 py-3.5 font-mono">{item.cameras} دستگاه</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
