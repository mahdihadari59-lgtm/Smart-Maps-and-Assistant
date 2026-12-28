/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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

export type HubId =
  | 'home'
  | 'mobility'
  | 'explore'
  | 'language'
  | 'data'
  | 'account';

export interface WorkspaceTabMeta {
  id: WorkspaceTab;
  label: string;
  hubId: HubId;
  badge?: string;
  keywords?: string;
}

export interface WorkspaceHub {
  id: HubId;
  label: string;
  defaultTab: WorkspaceTab;
  badge?: string;
  tabs: WorkspaceTabMeta[];
}

export const WORKSPACE_HUBS: WorkspaceHub[] = [
  {
    id: 'home',
    label: 'خانه و خدمات',
    defaultTab: 'dashboard',
    tabs: [
      { id: 'dashboard', label: 'داشبورد هوشمند', hubId: 'home', keywords: 'خلاصه وضعیت اصلی home' },
      { id: 'emergency', label: 'تماس اضطراری', hubId: 'home', badge: '115', keywords: 'اورژانس امداد پلیس آتش‌نشانی emergency' },
      { id: 'weather', label: 'هواشناسی خلیج فارس', hubId: 'home', keywords: 'آب و هوا دریا باد رطوبت weather' },
      { id: 'neighborhoods', label: 'پایش محله‌محور', hubId: 'home', keywords: 'محله منطقه بندرعباس neighborhood' },
    ],
  },
  {
    id: 'mobility',
    label: 'رانندگی و ترافیک',
    defaultTab: 'gps-route',
    badge: 'LIVE',
    tabs: [
      { id: 'gps-route', label: 'مسیریابی GPS زنده', hubId: 'mobility', badge: 'LIVE', keywords: 'ناوبری نقشه سرعت دوربین مسیر gps' },
      { id: 'driving', label: 'دستیار راننده و خودرو', hubId: 'mobility', keywords: 'عیب یابی تعویض روغن سرویس قطعات driving' },
      { id: 'traffic', label: 'ترافیک آنلاین جاده‌ها', hubId: 'mobility', keywords: 'تراکم تصادف محور مواصلاتی گزارش traffic' },
      { id: 'voice-reports', label: 'گزارش صوتی جاده', hubId: 'mobility', badge: 'REC', keywords: 'ضبط صدا گفتار به متن حادثه voice' },
      { id: 'roads', label: 'راه‌ها و عوارض جاده‌ای', hubId: 'mobility', keywords: 'عوارض آزادراه نرخ الکترونیکی خیابان roads' },
    ],
  },
  {
    id: 'explore',
    label: 'گردشگری و استان',
    defaultTab: 'tourism',
    tabs: [
      { id: 'tourism', label: 'گردشگری و اقامتگاه‌ها', hubId: 'explore', keywords: 'تور ۳۶۰ جاذبه هتل بوم‌گردی کیش قشم کنگ tourism' },
      { id: 'counties', label: 'شهرستان‌ها و جزایر', hubId: 'explore', badge: '13', keywords: 'بندرلنگه بستک جناح کنگ لاوان لارک قشم کیش counties' },
      { id: 'business', label: 'نقشه کسب‌وکارها', hubId: 'explore', keywords: 'اصناف ثبت مکان رستوران کافه هتل business' },
      { id: 'culture', label: 'فرهنگ و تاریخ', hubId: 'explore', keywords: 'تقویم آیین موسیقی گویش میراث culture' },
    ],
  },
  {
    id: 'language',
    label: 'زبان و صوت',
    defaultTab: 'translator',
    tabs: [
      { id: 'translator', label: 'مترجم بندری', hubId: 'language', keywords: 'ترجمه گویش لهجه آموزش زبان بندرعباسی translator' },
      { id: 'voice', label: 'استودیو صوتی و چت', hubId: 'language', keywords: 'گفتگو دستیار صوتی tts voice' },
    ],
  },
  {
    id: 'data',
    label: 'داده و هوش مصنوعی',
    defaultTab: 'workbench',
    tabs: [
      { id: 'workbench', label: 'نقشه و ژئواینتلیجنس', hubId: 'data', keywords: 'مکان یابی نقاط نقشه اصلاح مختصات map poi' },
      { id: 'ai', label: 'هوش مصنوعی و RAG', hubId: 'data', keywords: 'چت هوشمند مسیریاب تحلیل ai rag' },
      { id: 'graph', label: 'گراف دانش', hubId: 'data', keywords: 'موجودیت روابط شبکه دانش graph' },
      { id: 'pipeline', label: 'جمع‌آوری خودکار', hubId: 'data', keywords: 'پایپ لاین استخراج داده pipeline' },
      { id: 'analytics', label: 'تحلیل داده‌ها', hubId: 'data', keywords: 'آمار نمودار پوشش analytics' },
      { id: 'database', label: 'پایگاه داده', hubId: 'data', keywords: 'دیتابیس ذخیره بازیابی database' },
      { id: 'batch', label: 'صف پردازش', hubId: 'data', keywords: 'دسته‌ای پردازش انبوه batch' },
    ],
  },
  {
    id: 'account',
    label: 'تنظیمات و حساب',
    defaultTab: 'settings',
    tabs: [
      { id: 'settings', label: 'تنظیمات و وضعیت', hubId: 'account', keywords: 'تنظیمات حساب خروجی پشتیبان settings' },
      { id: 'premium', label: 'اشتراک پرمیوم', hubId: 'account', badge: 'PRO', keywords: 'نسخه حرفه‌ای امکانات ویژه premium' },
    ],
  },
];

export const ALL_WORKSPACE_TABS: WorkspaceTabMeta[] = WORKSPACE_HUBS.flatMap((h) => h.tabs);

export function getHubForTab(tab: WorkspaceTab): WorkspaceHub {
  return WORKSPACE_HUBS.find((h) => h.tabs.some((t) => t.id === tab)) ?? WORKSPACE_HUBS[0];
}
