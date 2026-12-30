/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HormozganPortId = 'shahid_rajaee' | 'shahid_bahonar';
export type PortOperationType = 'import' | 'export' | 'transit_external' | 'transshipment';
export type ContainerUnitType =
  | '20ft_dry'
  | '40ft_dry'
  | '40ft_hc'
  | '20ft_reefer'
  | '40ft_reefer'
  | 'general_ton';

export interface PortTariffProfile {
  id: HormozganPortId;
  nameFa: string;
  shortFa: string;
  code: string;
  specialtyFa: string;
  basePortDueFactor: number;
  thcFactor: number;
  freeStorageDays: number;
  storageDailyBaseToman: number;
  docAndXrayToman: number;
  railDiscountRate: number;
  supportsRail: boolean;
  notesFa: string;
}

export interface ContainerUnitMeta {
  id: ContainerUnitType;
  labelFa: string;
  shortFa: string;
  basePortDueToman: number;
  baseThcToman: number;
  reeferDailyToman: number;
  storageMultiplier: number;
}

export interface CustomsTariffGroup {
  id: string;
  labelFa: string;
  hsPrefix: string;
  dutyRatePercent: number;
  vatRatePercent: number;
  noteFa: string;
}

export const PORT_OPERATION_LABELS: Record<
  PortOperationType,
  { labelFa: string; dutyApplies: boolean; discountFactor: number; noteFa: string }
> = {
  import: {
    labelFa: 'واردات قطعی',
    dutyApplies: true,
    discountFactor: 1.0,
    noteFa: 'شامل عوارض بندری، عملیات THC، انبارداری و برآورد حقوق ورودی گمرک.',
  },
  export: {
    labelFa: 'صادرات غیرنفتی',
    dutyApplies: false,
    discountFactor: 0.78,
    noteFa: 'معاف از حقوق ورودی گمرک و مشمول تخفیف تشویقی عوارض بندری صادراتی.',
  },
  transit_external: {
    labelFa: 'ترانزیت خارجی (INSTC)',
    dutyApplies: false,
    discountFactor: 0.7,
    noteFa: 'معاف از حقوق ورودی؛ محاسبه ویژه کریدور شمال–جنوب با تعرفه ترجیحی ترانزیت.',
  },
  transshipment: {
    labelFa: 'ترانشیپ (تخلیه و بارگیری مجدد)',
    dutyApplies: false,
    discountFactor: 0.62,
    noteFa: 'انتقال کانتینر بین دو شناور در اسکله با تعرفه تخفیف‌دار هاب منطقه‌ای.',
  },
};

export const HORMOZGAN_PORT_TARIFFS: PortTariffProfile[] = [
  {
    id: 'shahid_rajaee',
    nameFa: 'بندر شهید رجایی (بندرعباس)',
    shortFa: 'شهید رجایی',
    code: 'BND-SRPC',
    specialtyFa: 'هاب اول کانتینری، فله و ترانزیت شمال–جنوب (متصل به شبکه ریلی)',
    basePortDueFactor: 1.0,
    thcFactor: 1.0,
    freeStorageDays: 5,
    storageDailyBaseToman: 480_000,
    docAndXrayToman: 1_850_000,
    railDiscountRate: 0.12,
    supportsRail: true,
    notesFa: 'مناسب کانتینرهای ۲۰ و ۴۰ فوت، محموله‌های سنگین معدنی، پتروشیمی و اتصال ریلی مستقیم.',
  },
  {
    id: 'shahid_bahonar',
    nameFa: 'بندر شهید باهنر (بندرعباس)',
    shortFa: 'شهید باهنر',
    code: 'BND-SBPC',
    specialtyFa: 'کالای عمومی، یخچالی، محصولات کشاورزی و رو-رو (Ro-Ro)',
    basePortDueFactor: 0.88,
    thcFactor: 0.9,
    freeStorageDays: 4,
    storageDailyBaseToman: 390_000,
    docAndXrayToman: 1_450_000,
    railDiscountRate: 0,
    supportsRail: false,
    notesFa: 'انتخاب سریع برای صادرات تره‌بار، کالای یخچالی، محموله‌های خرد و خطوط منظم خلیج فارس.',
  },
];

export const CONTAINER_UNIT_TYPES: ContainerUnitMeta[] = [
  {
    id: '20ft_dry',
    labelFa: 'کانتینر ۲۰ فوت خشک (TEU)',
    shortFa: '۲۰ فوت خشک',
    basePortDueToman: 6_200_000,
    baseThcToman: 9_800_000,
    reeferDailyToman: 0,
    storageMultiplier: 1.0,
  },
  {
    id: '40ft_dry',
    labelFa: 'کانتینر ۴۰ فوت خشک (FEU)',
    shortFa: '۴۰ فوت خشک',
    basePortDueToman: 10_400_000,
    baseThcToman: 16_200_000,
    reeferDailyToman: 0,
    storageMultiplier: 1.75,
  },
  {
    id: '40ft_hc',
    labelFa: 'کانتینر ۴۰ فوت های‌کیوب (HC)',
    shortFa: '۴۰ فوت HC',
    basePortDueToman: 11_200_000,
    baseThcToman: 17_400_000,
    reeferDailyToman: 0,
    storageMultiplier: 1.9,
  },
  {
    id: '20ft_reefer',
    labelFa: 'کانتینر ۲۰ فوت یخچالی (Reefer)',
    shortFa: '۲۰ فوت یخچالی',
    basePortDueToman: 7_400_000,
    baseThcToman: 12_900_000,
    reeferDailyToman: 1_650_000,
    storageMultiplier: 1.45,
  },
  {
    id: '40ft_reefer',
    labelFa: 'کانتینر ۴۰ فوت یخچالی (Reefer)',
    shortFa: '۴۰ فوت یخچالی',
    basePortDueToman: 12_600_000,
    baseThcToman: 20_500_000,
    reeferDailyToman: 2_850_000,
    storageMultiplier: 2.35,
  },
  {
    id: 'general_ton',
    labelFa: 'کالای عمومی / فله (به ازای هر ۱۰ تن)',
    shortFa: 'فله (۱۰ تن)',
    basePortDueToman: 2_900_000,
    baseThcToman: 4_400_000,
    reeferDailyToman: 0,
    storageMultiplier: 0.65,
  },
];

export const CUSTOMS_TARIFF_GROUPS: CustomsTariffGroup[] = [
  {
    id: 'essential_food',
    labelFa: 'مواد غذایی، کشاورزی و نهاده‌های اساسی',
    hsPrefix: '01–24',
    dutyRatePercent: 4,
    vatRatePercent: 1,
    noteFa: 'تعرفه ترجیحی گمرکی برای اقلام اساسی و زنجیره سرد.',
  },
  {
    id: 'industrial_raw',
    labelFa: 'مواد اولیه صنعتی، معدنی و پتروشیمی',
    hsPrefix: '25–39',
    dutyRatePercent: 5,
    vatRatePercent: 10,
    noteFa: 'ورودی کارخانه‌های منطقه ویژه اقتصادی خلیج فارس و صنایع فولادی.',
  },
  {
    id: 'machinery_parts',
    labelFa: 'ماشین‌آلات، تجهیزات خط تولید و قطعات خودرو',
    hsPrefix: '84–87',
    dutyRatePercent: 12,
    vatRatePercent: 10,
    noteFa: 'بسته به ساخت داخل و کد تعرفه دقیق گمرک متغیر است.',
  },
  {
    id: 'electronics_trade',
    labelFa: 'لوازم الکترونیکی، خانگی و کالای تجاری',
    hsPrefix: '85 / 90',
    dutyRatePercent: 20,
    vatRatePercent: 10,
    noteFa: 'شامل نرخ حقوق ورودی بالاتر در واردات تجاری غیرمعاف.',
  },
  {
    id: 'transit_exempt',
    labelFa: 'محموله ترانزیتی / صادراتی (معاف از حقوق ورودی)',
    hsPrefix: 'EX/TR',
    dutyRatePercent: 0,
    vatRatePercent: 0,
    noteFa: 'صرفاً مشمول تضمین ترانزیت، عوارض بندری و خدمات اسنادی.',
  },
];
