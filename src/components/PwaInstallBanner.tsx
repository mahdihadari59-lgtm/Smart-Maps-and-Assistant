/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState<boolean>(false);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    if (isIOSDevice && !standalone) {
      setShowBanner(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!standalone) {
        setShowBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowBanner(false);
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowBanner(false);
    }
  };

  return (
    <>
      {!isInstalled && showBanner && (
        <aside
          aria-label="PWA Installation Prompt"
          className="bg-gradient-to-l from-teal-900 via-teal-800 to-slate-900 text-white px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 sticky top-18 z-20 border-b border-teal-700"
          dir="rtl"
        >
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="هرمزگان HDP"
              className="w-10 h-10 rounded-xl border border-white/20 shrink-0"
            />
            <div>
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-cyan-300" />
                نصب نسخه اپلیکیشن اندروید و موبایل هرمزگان هوشمند (HDP)
              </div>
              <div className="text-[11px] text-teal-200">
                {isIOS
                  ? 'برای نصب روی آیفون، دکمه Share مرورگر را زده و گزینه Add to Home Screen را انتخاب کنید.'
                  : 'اجرای تمام‌صفحه، پشتیبانی آفلاین و میان‌برهای سریع مسیریابی GPS و امداد ۱۱۵.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isIOS && deferredPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-teal-900 hover:bg-teal-50 font-bold text-xs rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                <Download className="w-4 h-4" />
                نصب اپلیکیشن
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              className="p-1.5 text-teal-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="بستن"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {!isOnline && (
        <div
          role="status"
          dir="rtl"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-amber-400/50"
        >
          <WifiOff className="w-3.5 h-3.5" />
          حالت آفلاین فعال است — از داده‌های ذخیره‌شده دستگاه استفاده می‌شود.
        </div>
      )}
    </>
  );
}
