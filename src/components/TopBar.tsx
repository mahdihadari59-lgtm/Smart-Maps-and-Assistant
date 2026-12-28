/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { User } from 'firebase/auth';
import {
  Anchor,
  Compass,
  Cpu,
  Home,
  Languages,
  LogOut,
  Moon,
  Navigation,
  Search,
  Settings,
  Sun,
  Waves,
} from 'lucide-react';
import {
  getHubForTab,
  WORKSPACE_HUBS,
  type HubId,
  type WorkspaceTab,
} from '../data/workspaceNavigation.ts';

export type { WorkspaceTab };

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
  onOpenGlobalSearch?: () => void;
}

function HubIcon({ hubId }: { hubId: HubId }) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (hubId) {
    case 'home':
      return <Home className={cls} />;
    case 'mobility':
      return <Navigation className={cls} />;
    case 'explore':
      return <Compass className={cls} />;
    case 'language':
      return <Languages className={cls} />;
    case 'data':
      return <Cpu className={cls} />;
    case 'account':
      return <Settings className={cls} />;
  }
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
  onOpenGlobalSearch,
}: TopBarProps) {
  const activeHub = getHubForTab(activeTab);

  return (
    <header
      className="sticky top-0 z-30 shadow-md backdrop-blur-md"
      dir="rtl"
    >
      {/* Primary 6-Hub Header Bar */}
      <div className="bg-gradient-to-l from-teal-900 via-teal-800 to-slate-900 text-white">
        <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-3 px-4">
          {/* Brand */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('dashboard');
            }}
            className="group flex shrink-0 items-center gap-2.5 text-white cursor-pointer"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-tr from-cyan-600 to-teal-500 font-bold shadow-lg transition-transform group-hover:scale-105">
              <Waves className="h-5 w-5 text-cyan-100" />
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-1.5 text-sm font-extrabold leading-tight">
                <span>هرمزگان هوشمند</span>
                <span className="rounded border border-cyan-400/35 bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                  خلیج فارس
                </span>
              </div>
              <div className="font-mono text-[10px] tracking-wider text-teal-200/80">
                Hormozgan Smart Coastal Hub
              </div>
            </div>
          </a>

          {/* 6 Focused Navigation Hubs */}
          <nav
            aria-label="ناوبری اصلی شش‌گانه سامانه"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-1 py-1 text-xs font-bold"
          >
            {WORKSPACE_HUBS.map((hub) => {
              const isActive = hub.id === activeHub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => onSelectTab(hub.defaultTab)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3 py-2 transition-all cursor-pointer ${
                    isActive
                      ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-sm'
                      : 'border-white/10 bg-white/10 text-teal-100 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <HubIcon hubId={hub.id} />
                  <span>{hub.label}</span>
                  {hub.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                        isActive ? 'bg-slate-950 text-cyan-300' : 'bg-red-500 text-white'
                      }`}
                    >
                      {hub.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Search, Theme Toggle & Auth */}
          <div className="flex shrink-0 items-center gap-2">
            {onOpenGlobalSearch && (
              <button
                type="button"
                onClick={onOpenGlobalSearch}
                aria-label="جست‌وجوی سراسری"
                title="جست‌وجوی سراسری (Ctrl+K)"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-cyan-100 transition hover:bg-white/20 cursor-pointer"
              >
                <Search className="h-4 w-4 text-cyan-200" />
                <span className="hidden lg:inline">جست‌وجو</span>
                <kbd className="hidden rounded border border-white/20 bg-slate-950/30 px-1 py-0.5 font-mono text-[9px] text-cyan-200 xl:inline">
                  Ctrl+K
                </kbd>
              </button>
            )}

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDarkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
                title={isDarkMode ? 'حالت روشن' : 'حالت تاریک'}
                className="rounded-2xl border border-white/15 bg-white/10 p-2 text-cyan-200 transition-colors hover:bg-white/20 cursor-pointer"
              >
                {isDarkMode ? (
                  <Sun className="h-4 w-4 text-amber-300" />
                ) : (
                  <Moon className="h-4 w-4 text-cyan-200" />
                )}
              </button>
            )}

            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.email || 'Account'}`}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-teal-100 shadow-sm transition-colors hover:bg-white/20 cursor-pointer"
              >
                <span className="hidden max-w-[100px] truncate md:inline">
                  {user.email || 'حساب کاربری'}
                </span>
                <LogOut className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md transition-colors hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
              >
                <Anchor className="h-3.5 w-3.5 text-slate-950" />
                <span className="hidden sm:inline">
                  {authLoading ? 'در حال بررسی...' : 'ورود با گوگل'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contextual Sub-Navigation Strip for Active Hub */}
      <div className="border-b border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="no-scrollbar mx-auto flex max-w-[1520px] items-center gap-1.5 overflow-x-auto px-4 py-2 text-xs">
          <span className="ml-2 shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {activeHub.label}:
          </span>
          {activeHub.tabs.map((tab) => {
            const isTabActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 font-bold transition cursor-pointer ${
                  isTabActive
                    ? 'border-teal-700 bg-teal-700 text-white shadow-xs dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                      isTabActive
                        ? 'bg-white/25 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
