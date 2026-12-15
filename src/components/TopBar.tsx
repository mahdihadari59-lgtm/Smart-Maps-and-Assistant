/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { User } from 'firebase/auth';
import { LogOut } from 'lucide-react';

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
  | 'settings';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const tabs: Array<{ id: WorkspaceTab; label: string; badge?: string }> = [
    { id: 'dashboard', label: 'داشبورد هوشمند' },
    { id: 'emergency', label: 'تماس اضطراری', badge: '115' },
    { id: 'weather', label: 'هواشناسی و باد' },
    { id: 'neighborhoods', label: 'پایش محله‌محور' },
    { id: 'translator', label: 'مترجم بندری' },
    { id: 'premium', label: 'اشتراک پرمیوم', badge: 'PRO' },
    { id: 'ai', label: 'هوش مصنوعی و RAG' },
    { id: 'driving', label: 'دستیار راننده' },
    { id: 'gps-route', label: 'مسیریابی GPS زنده', badge: 'LIVE' },
    { id: 'workbench', label: 'نقشه و ژئواینتلیجنس' },
    { id: 'traffic', label: 'ترافیک شهری' },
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
    { id: 'settings', label: 'تنظیمات' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs" dir="rtl">
      <div className="max-w-[1520px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('dashboard');
          }}
          className="flex items-center gap-2 text-slate-900 shrink-0 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            HDP
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-bold leading-tight">هرمزگان هوشمند</div>
            <div className="text-[10px] text-slate-500 font-mono">Hormozgan Platform</div>
          </div>
        </a>

        {/* Scrollable Navigation Tabs */}
        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar text-xs font-semibold py-2 px-1 max-w-[720px] lg:max-w-none"
        >
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.label}
                {t.badge && (
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${isActive ? 'bg-white text-teal-800' : 'bg-red-100 text-red-800'}`}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Auth Section */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email || 'Account'}`}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="max-w-[100px] truncate">{user.email || 'Account'}</span>
              <LogOut className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap shadow-xs cursor-pointer"
            >
              {authLoading ? 'در حال بررسی...' : 'ورود با گوگل'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
