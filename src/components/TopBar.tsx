/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { User } from 'firebase/auth';
import { LogOut, Waves, Anchor, Moon, Sun } from 'lucide-react';

export type WorkspaceTab =
  | 'dashboard'
  | 'emergency'
  | 'weather'
  | 'neighborhoods'
  | 'translator'
  | 'premium'
  | 'ai'
  | 'driving'
  | 'gps-route'
  | 'workbench'
  | 'traffic'
  | 'voice-reports'
  | 'roads'
  | 'graph'
  | 'pipeline'
  | 'tourism'
  | 'culture'
  | 'business'
  | 'analytics'
  | 'database'
  | 'batch'
  | 'voice'
  | 'counties'
  | 'settings';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  isDarkMode = false,
  onToggleTheme,
}: TopBarProps) {
  const tabs: Array<{ id: WorkspaceTab; label: string; badge?: string }> = [
    { id: 'dashboard', label: 'داشبورد هوشمند' },
    { id: 'gps-route', label: 'مسیریابی GPS زنده', badge: 'LIVE' },
    { id: 'emergency', label: 'تماس اضطراری', badge: '115' },
    { id: 'weather', label: 'هواشناسی خلیج فارس' },
    { id: 'neighborhoods', label: 'پایش محله‌محور' },
    { id: 'translator', label: 'مترجم بندری' },
    { id: 'premium', label: 'اشتراک پرمیوم', badge: 'PRO' },
    { id: 'ai', label: 'هوش مصنوعی و RAG' },
    { id: 'driving', label: 'دستیار راننده' },
    { id: 'workbench', label: 'نقشه و ژئواینتلیجنس' },
    { id: 'traffic', label: 'ترافیک شهری' },
    { id: 'voice-reports', label: 'گزارش صوتی جاده', badge: 'REC' },
    { id: 'roads', label: 'شبکه خیابان‌ها' },
    { id: 'graph', label: 'گراف دانش' },
    { id: 'pipeline', label: 'جمع‌آوری خودکار' },
    { id: 'tourism', label: 'گردشگری' },
    { id: 'culture', label: 'فرهنگ و تاریخ' },
    { id: 'business', label: 'کسب‌وکارها' },
    { id: 'analytics', label: 'تحلیل داده‌ها' },
    { id: 'database', label: 'پایگاه داده' },
    { id: 'batch', label: 'صف پردازش' },
    { id: 'voice', label: 'صوتی و چت' },
    { id: 'counties', label: '۱۳ شهرستان', badge: '13' },
    { id: 'settings', label: 'تنظیمات' },
  ];

  return (
    <header className="bg-gradient-to-l from-teal-900 via-teal-800 to-slate-900 text-white sticky top-0 z-30 shadow-md backdrop-blur-md" dir="rtl">
      <div className="max-w-[1520px] mx-auto px-4 h-18 flex items-center justify-between gap-4">
        {/* Brand & Southern Water Coastal Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('dashboard');
          }}
          className="flex items-center gap-3 text-white shrink-0 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-500 text-white flex items-center justify-center font-bold shadow-lg border border-cyan-400/30 group-hover:scale-105 transition-transform">
            <Waves className="w-6 h-6 text-cyan-100 animate-pulse" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight tracking-wide flex items-center gap-1.5">
              <span>هرمزگان هوشمند</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded border border-cyan-400/35">سواحل خلیج فارس</span>
            </div>
            <div className="text-[10px] text-teal-200/80 font-mono tracking-wider">Hormozgan Smart Coastal Hub</div>
          </div>
        </a>

        {/* Scrollable Soft Station Navigation Tabs */}
        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs font-semibold py-2 px-1 max-w-[680px] lg:max-w-none"
        >
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`px-3.5 py-2 rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-300 shadow-md scale-105'
                    : 'bg-white/10 text-teal-100 border-white/10 hover:bg-white/20 hover:text-white'
                }`}
              >
                {t.label}
                {t.badge && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${isActive ? 'bg-slate-950 text-cyan-300' : 'bg-red-500 text-white'}`}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Theme Toggle & User Auth Section */}
        <div className="flex items-center gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDarkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              title={isDarkMode ? 'حالت روشن' : 'حالت تاریک'}
              className="p-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-cyan-200 transition-colors cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-cyan-200" />}
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email || 'Account'}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-teal-100 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl transition-colors whitespace-nowrap cursor-pointer shadow-sm"
            >
              <span className="max-w-[110px] truncate">{user.email || 'حساب کاربری'}</span>
              <LogOut className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded-2xl transition-colors whitespace-nowrap shadow-md cursor-pointer flex items-center gap-1.5"
            >
              <Anchor className="w-3.5 h-3.5 text-slate-950" />
              {authLoading ? 'در حال بررسی...' : 'ورود با گوگل'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
