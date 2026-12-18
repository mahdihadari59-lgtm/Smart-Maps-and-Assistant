/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { X, Minimize2, Maximize2, ExternalLink, Navigation, CloudSun, ShieldAlert, PhoneCall, Languages, Compass } from 'lucide-react';
import { LiveGpsRoutingView } from './LiveGpsRoutingView';
import { TrafficView } from './TrafficView';
import { WeatherForecastView } from './WeatherForecastView';
import { EmergencyView } from './EmergencyView';
import { TranslatorView } from './TranslatorView';
import type { GeoRecord } from '../types/geo';

type PopupType = 'gps' | 'traffic' | 'weather' | 'emergency' | 'translator' | null;

interface PopupModalManagerProps {
  records: GeoRecord[];
}

export function PopupModalManager({ records }: PopupModalManagerProps) {
  const [activePopup, setActivePopup] = useState<PopupType>(null);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);

  const popups = [
    { id: 'gps' as PopupType, label: 'مسیریابی زنده', icon: Navigation, color: 'bg-teal-600' },
    { id: 'traffic' as PopupType, label: 'ترافیک معابر', icon: ShieldAlert, color: 'bg-red-600' },
    { id: 'weather' as PopupType, label: 'هواشناسی و طوفان', icon: CloudSun, color: 'bg-sky-600' },
    { id: 'emergency' as PopupType, label: 'اضطراری ۱۱۵', icon: PhoneCall, color: 'bg-rose-600' },
    { id: 'translator' as PopupType, label: 'مترجم بندری', icon: Languages, color: 'bg-amber-600' },
  ];

  return (
    <>
      {/* Floating Dock Launcher at Bottom-Left / Bottom-Right */}
      <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2 bg-slate-950/90 backdrop-blur-md p-2 rounded-2xl border border-slate-800 shadow-2xl" dir="rtl">
        <div className="text-[11px] font-bold text-teal-400 px-2 hidden sm:block">پنجره‌های سریع:</div>
        {popups.map((p) => {
          const Icon = p.icon;
          const isActive = activePopup === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                if (activePopup === p.id) {
                  setActivePopup(null);
                } else {
                  setActivePopup(p.id);
                  setIsMinimized(false);
                }
              }}
              title={p.label}
              className={`p-2.5 rounded-xl text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                isActive ? `${p.color} ring-2 ring-white/50 scale-105` : 'bg-white/10 hover:bg-white/20'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-xs font-semibold hidden md:inline">{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Modal Popup Window */}
      {activePopup && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6" dir="rtl">
          <div className={`bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden transition-all ${
            isMinimized ? 'h-20 max-w-md' : ''
          }`}>
            {/* Window Header */}
            <div className="bg-gradient-to-l from-slate-900 to-teal-950 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-600 flex items-center justify-center font-bold">
                  <Compass className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    {activePopup === 'gps' && 'پنجره شناور: مسیریابی زنده و دستیار صوتی رانندگی'}
                    {activePopup === 'traffic' && 'پنجره شناور: تحلیل ترافیک و دوربین‌های نظارتی'}
                    {activePopup === 'weather' && 'پنجره شناور: هواشناسی و هشدارهای طوفان خلیج فارس'}
                    {activePopup === 'emergency' && 'پنجره شناور: مراکز اضطراری و امداد استان هرمزگان'}
                    {activePopup === 'translator' && 'پنجره شناور: مترجم تخصصی گویش بندری'}
                  </h3>
                  <span className="text-[10px] text-teal-300 font-mono">سامانه هرمزگان هوشمند (HDP)</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 transition cursor-pointer"
                  title={isMinimized ? 'بزرگ کردن پنجره' : 'کوچک کردن پنجره'}
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setActivePopup(null)}
                  className="p-1.5 hover:bg-rose-500/20 rounded-lg text-rose-300 transition cursor-pointer"
                  title="بستن پنجره"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Window Content Body */}
            {!isMinimized && (
              <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
                {activePopup === 'gps' && <LiveGpsRoutingView records={records} />}
                {activePopup === 'traffic' && <TrafficView />}
                {activePopup === 'weather' && <WeatherForecastView />}
                {activePopup === 'emergency' && <EmergencyView />}
                {activePopup === 'translator' && <TranslatorView />}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
