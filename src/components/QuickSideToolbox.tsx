/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import {
  CloudSun,
  Compass,
  Languages,
  Map as MapIcon,
  Mic,
  Navigation,
  PhoneCall,
  Route,
  Settings,
  ShieldAlert,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import type { WorkspaceTab } from './TopBar.tsx';

interface QuickSideToolboxProps {
  open: boolean;
  activeTab: WorkspaceTab;
  onToggle: () => void;
  onClose: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
}

const TOOL_SECTIONS: Array<{
  title: string;
  items: Array<{
    id: WorkspaceTab;
    label: string;
    subtitle: string;
    icon: typeof Navigation;
    accent?: 'rose' | 'sky' | 'teal';
  }>;
}> = [
  {
    title: 'ناوبری و نقشه',
    items: [
      {
        id: 'gps-route',
        label: 'مسیریابی زنده GPS',
        subtitle: 'موقعیت من، مبدا و مقصد و خودرو',
        icon: Navigation,
        accent: 'teal',
      },
      {
        id: 'workbench',
        label: 'نقشه کامل هرمزگان',
        subtitle: 'پایش استان، جزایر و محورها',
        icon: MapIcon,
      },
      {
        id: 'driving',
        label: 'دستیار راننده',
        subtitle: 'ایمنی جاده و میانبرهای مسیر',
        icon: Route,
      },
    ],
  },
  {
    title: 'وضعیت جوی و امداد',
    items: [
      {
        id: 'weather',
        label: 'هواشناسی شمسی',
        subtitle: 'پایش زنده و پیش‌بینی ۷ روزه',
        icon: CloudSun,
        accent: 'sky',
      },
      {
        id: 'emergency',
        label: 'اورژانس و امداد',
        subtitle: '۱۱۵، ۱۱۰، ۱۱۲ و ۱۴۱ راهداری',
        icon: PhoneCall,
        accent: 'rose',
      },
      {
        id: 'traffic',
        label: 'ترافیک شهری',
        subtitle: 'گزارش‌های لحظه‌ای محورها',
        icon: ShieldAlert,
      },
      {
        id: 'voice-reports',
        label: 'گزارش صوتی جاده',
        subtitle: 'ضبط، تبدیل گفتار به متن و دیتا',
        icon: Mic,
        accent: 'rose',
      },
    ],
  },
  {
    title: 'زبان، صوت و تنظیمات',
    items: [
      {
        id: 'translator',
        label: 'مترجم گویش بندری',
        subtitle: 'دیتابیس واژه‌نامه بومی',
        icon: Languages,
      },
      {
        id: 'voice',
        label: 'استودیو صوتی و چت',
        subtitle: 'فرمان صوتی فارسی روان',
        icon: Mic,
      },
      {
        id: 'settings',
        label: 'امنیت و تنظیمات',
        subtitle: 'حساب کاربری و وضعیت سرور',
        icon: Settings,
      },
    ],
  },
];

export function QuickSideToolbox({
  open,
  activeTab,
  onToggle,
  onClose,
  onSelectTab,
}: QuickSideToolboxProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleJump = (tab: WorkspaceTab) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <>
      {/* Persistent Slim Edge Handle (Left side for RTL ergonomics) */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={open ? 'بستن جعبه ابزار سریع' : 'باز کردن جعبه ابزار سریع'}
        aria-expanded={open}
        aria-controls="quick-side-toolbox"
        className="fixed left-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5 py-3 px-2 rounded-r-xl bg-teal-900 hover:bg-teal-800 text-white border border-l-0 border-teal-700 transition-colors cursor-pointer"
      >
        <Wrench className="w-4 h-4 text-teal-200" />
        <span className="text-[10px] font-semibold [writing-mode:vertical-rl] rotate-180 tracking-tight">
          ابزار سریع
        </span>
      </button>

      {/* Backdrop on smaller screens */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[1px]"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Collapsible Side Drawer */}
      <aside
        id="quick-side-toolbox"
        dir="rtl"
        aria-label="جعبه ابزار کنار سریع"
        className={`fixed left-0 top-0 bottom-0 z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 motion-reduce:transition-none ${
          open ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-teal-800" />
            <span className="text-sm font-bold text-slate-900">جعبه ابزار سریع</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-200/70 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {TOOL_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1.5">
              <div className="px-2 text-[11px] font-semibold text-slate-500">
                {section.title}
              </div>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const iconColor = isActive
                    ? 'text-teal-200'
                    : item.accent === 'rose'
                      ? 'text-rose-600'
                      : item.accent === 'sky'
                        ? 'text-sky-600'
                        : 'text-teal-700';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleJump(item.id)}
                      className={`w-full text-right flex items-start gap-2.5 px-2.5 py-2 rounded-lg transition cursor-pointer ${
                        isActive
                          ? 'bg-teal-900 text-white'
                          : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-snug">{item.label}</div>
                        <div
                          className={`text-[11px] leading-snug truncate ${
                            isActive ? 'text-teal-100' : 'text-slate-500'
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3.5 border-t border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-teal-700" />
              شماره‌های ضروری
            </span>
            <span className="font-bold text-slate-900 tabular-nums">۱۱۵ · ۱۱۰ · ۱۴۱</span>
          </div>
        </div>
      </aside>
    </>
  );
}
