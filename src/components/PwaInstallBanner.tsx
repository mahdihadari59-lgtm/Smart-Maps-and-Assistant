/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);

  useEffect(() => {
    // Check if iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    if (isIOSDevice) {
      // Check if already standalone
      const isStandalone = ('standalone' in window.navigator) && (window.navigator as any).standalone;
      if (!isStandalone) {
        setShowBanner(true);
      }
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowBanner(false);
      }
    }
  };

  if (!showBanner) return null;

  return (
    <aside
      aria-label="PWA Installation Prompt"
      className="bg-gradient-to-l from-teal-900 via-teal-800 to-slate-900 text-white px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 sticky top-16 z-20 border-b border-teal-700"
      dir="rtl"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
          <Smartphone className="w-5 h-5 text-teal-300" />
        </div>
        <div>
          <div className="text-xs font-bold">نصب سامانه هوشمند هرمزگان روی دستگاه همراه (PWA)</div>
          <div className="text-[11px] text-teal-200">
            {isIOS
              ? 'برای نصب روی آیفون، دکمه Share مرورگر را زده و گزینه Add to Home Screen را انتخاب کنید.'
              : 'دسترسی سریع، عملکرد آفلاین و تجربه اپلیکیشن بومی بدون نیاز به فروشگاه اپ.'}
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
            نصب روی دستگاه همراه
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
  );
}
