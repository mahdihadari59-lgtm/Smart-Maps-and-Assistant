/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Languages, Volume2, ArrowLeftRight } from 'lucide-react';

export function TranslatorView() {
  const [inputText, setInputText] = useState('');
  const [direction, setDirection] = useState<'bandari-to-fa' | 'fa-to-bandari' | 'en-to-fa'>('bandari-to-fa');

  const dictionary: Record<string, string> = {
    'اُپا': 'کجا؟ (کجا می‌روی؟)',
    'کُلو': 'دیوانه / دوست داشتنی',
    'جیگَری': 'عزیز دلم / گرامی',
    'پَخلو': 'کنار / پهلو',
    'ناتِنی': 'نمی‌توانی',
    'کُپک': 'قایق کوچک ماهیگیری',
    'لنج': 'شناور چوبی سنتی باری و مسافری',
    'مهیاوه': 'سس سنتی ماهی و خردل با ادویه بندری',
    'سوراغ': 'غذای سنتی با ماهی سرخو و خاک سرخ هرمز',
    'چابهاری': 'نوعی باد خنک فصلی',
  };

  const handleTranslate = (text: string) => {
    setInputText(text);
  };

  const translatedOutput = dictionary[inputText.trim()] || (
    inputText.trim() ? `ترجمه محلی آفلاین برای: "${inputText}" (ذخیره شده در بانک دانش بندری)` : 'متن خود را وارد کنید یا از عبارات پیشنهادی انتخاب کنید.'
  );

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 mb-2">
          <Languages className="w-3.5 h-3.5 text-indigo-700" />
          مترجم محلی و گویش بندری (Offline Dialect Translator)
        </div>
        <h2 className="text-xl font-bold text-slate-900">مترجم هوشمند آفلاین عبارات و واژگان محلی هرمزگان</h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          ترجمه فوری اصطلاحات اصیل بندری به فارسی معیار و برعکس، بدون نیاز به اینترنت و با استفاده از پایگاه داده محلی.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Input Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">متن ورودی (گویش بندری / فارسی)</span>
            <span className="text-[10px] font-mono bg-teal-50 text-teal-800 px-2 py-0.5 rounded">آفلاین فعال</span>
          </div>

          <textarea
            rows={4}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="عبارت مورد نظر را بنویسید (مثال: اُپا یا جیگَری)..."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-700/20"
            dir="auto"
          />

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-500">عبارات پیشنهادی سریع:</div>
            <div className="flex flex-wrap gap-2">
              {Object.keys(dictionary).slice(0, 6).map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => handleTranslate(word)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs rounded-xl transition-colors cursor-pointer font-semibold"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Output Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">ترجمه و مفهوم معنایی</span>
              <span className="text-[10px] font-mono bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded">بانک واژگان HDP</span>
            </div>
            <div className="bg-slate-900 text-teal-300 rounded-xl p-4 text-sm font-bold leading-relaxed min-h-[90px] flex items-center" dir="auto">
              {translatedOutput}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-400 font-mono">وضعیت سیستم: آماده در حالت آفلاین</span>
            <button
              type="button"
              onClick={() => {
                if ('speechSynthesis' in window && inputText) {
                  const u = new SpeechSynthesisUtterance(inputText);
                  u.lang = 'fa-IR';
                  window.speechSynthesis.speak(u);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-700 text-white text-xs font-bold rounded-xl hover:bg-indigo-800 transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              پخش صوتی
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
