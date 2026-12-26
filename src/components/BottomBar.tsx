/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CloudSun,
  Compass,
  Map as MapIcon,
  Moon,
  Navigation,
  PhoneCall,
  Sun,
  Wrench,
} from 'lucide-react';
import { AnalogClock } from './AnalogClock.tsx';
import type { WorkspaceTab } from './TopBar.tsx';

interface BottomBarProps {
  activeTab: WorkspaceTab;
  toolboxOpen: boolean;
  onSelectTab: (tab: WorkspaceTab) => void;
  onToggleToolbox: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export function BottomBar({
  activeTab,
  toolboxOpen,
  onSelectTab,
  onToggleToolbox,
  isDarkMode = false,
  onToggleTheme,
}: BottomBarProps) {
  const quickItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof Navigation;
    tone?: string;
  }> = [
    { id: 'gps-route', label: 'GPS زنده', icon: Navigation },
    { id: 'workbench', label: 'نقشه کامل', icon: MapIcon },
    { id: 'weather', label: 'هواشناسی', icon: CloudSun },
    { id: 'emergency', label: '۱۱۵', icon: PhoneCall, tone: 'text-rose-700' },
  ];

  return (
    <footer
      dir="rtl"
      className="fixed bottom-0 inset-x-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 sm:px-6"
    >
      <div className="max-w-[1520px] h-full mx-auto flex items-center justify-between gap-3">
        {/* Analog Clock + Iranian Shamsi Calendar */}
        <AnalogClock size={38} showDate />

        {/* Primary Quick Jump Actions */}
        <nav
          aria-label="دسترسی سریع نوار پایین"
          className="hidden md:flex items-center gap-1"
        >
          {quickItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-teal-900 text-white'
                    : item.tone
                      ? `${item.tone} hover:bg-rose-50`
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Toolbox Toggle + Mobile Quick Map/GPS Shortcut */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('gps-route')}
            aria-label="باز کردن مسیریابی زنده GPS"
            className={`md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg transition cursor-pointer ${
              activeTab === 'gps-route'
                ? 'bg-teal-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" />
          </button>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDarkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              title={isDarkMode ? 'حالت روشن' : 'حالت تاریک'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleToolbox}
            aria-expanded={toolboxOpen}
            aria-controls="quick-side-toolbox"
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer border ${
              toolboxOpen
                ? 'bg-teal-900 text-white border-teal-900'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">جعبه ابزار سریع</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
