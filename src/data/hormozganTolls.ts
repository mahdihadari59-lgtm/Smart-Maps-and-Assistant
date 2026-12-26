/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TollVehicleClass =
  | 'sedan'
  | 'pickup_van'
  | 'minibus_light_truck'
  | 'bus_truck_2axle'
  | 'heavy_trailer';

export interface VehicleClassMeta {
  id: TollVehicleClass;
  labelFa: string;
  shortFa: string;
  multiplier: number;
}

export interface HormozganTollCorridor {
  id: string;
  code: string;
  nameFa: string;
  type: 'freeway' | 'transit_gate' | 'port_ring' | 'maritime_terminal';
  typeLabelFa: string;
  lengthKm: number;
  electronicSystem: 'آنی‌رو / ETC' | 'سپندار' | 'قبض الکترونیکی بندر' | 'رزرو و پرداخت آنلاین';
  baseSedanFeeToman: number; // Indicative reference tariff in Toman
  plateCameraCount: number;
  exemptionsFa: string;
  noteFa: string;
}

export interface ElectronicPaymentChannel {
  id: string;
  nameFa: string;
  methodFa: string;
  codeOrHint: string;
  benefitFa: string;
}

export const TOLL_VEHICLE_CLASSES: VehicleClassMeta[] = [
  { id: 'sedan', labelFa: 'سواری شخصی و تاکسی', shortFa: 'سواری', multiplier: 1 },
  { id: 'pickup_van', labelFa: 'وانت و ون مسافربری', shortFa: 'وانت / ون', multiplier: 1.5 },
  { id: 'minibus_light_truck', labelFa: 'مینی‌بوس و کامیونت', shortFa: 'کامیونت', multiplier: 2.1 },
  { id: 'bus_truck_2axle', labelFa: 'اتوبوس و کامیون ۲ محور', shortFa: 'اتوبوس / ۲ محور', multiplier: 2.8 },
  { id: 'heavy_trailer', labelFa: 'تریلی و کامیون سنگین ترانزیتی', shortFa: 'تریلی سنگین', multiplier: 3.9 },
];

export const HORMOZGAN_TOLL_CORRIDORS: HormozganTollCorridor[] = [
  {
    id: 'toll-bnd-sirjan',
    code: 'HZ-ETC-01',
    nameFa: 'بندرعباس - سیرجان (دروازه آزادراهی و ترانزیتی شمال)',
    type: 'freeway',
    typeLabelFa: 'آزادراهی / ترانزیتی',
    lengthKm: 285,
    electronicSystem: 'آنی‌رو / ETC',
    baseSedanFeeToman: 35000,
    plateCameraCount: 6,
    exemptionsFa: 'خودروهای امدادی، اورژانس، آتش‌نشانی و پلاک‌های معاف قانونی',
    noteFa: 'عبور الکترونیکی بدون توقف با ثبت پلاک و ارسال پیامک بدهی ظرف ۲۴ ساعت.',
  },
  {
    id: 'toll-rajaee-belt',
    code: 'HZ-PRT-02',
    nameFa: 'کمربندی و دروازه ترانزیتی اسکله شهید رجایی - پیامبر اعظم',
    type: 'port_ring',
    typeLabelFa: 'دروازه بندری',
    lengthKm: 28,
    electronicSystem: 'قبض الکترونیکی بندر',
    baseSedanFeeToman: 18000,
    plateCameraCount: 4,
    exemptionsFa: 'خودروهای سازمانی بندر و ناوگان دارای مجوز تردد شبانه',
    noteFa: 'محاسبه ویژه ناوگان کانتینری و کامیون‌های ترانزیتی ورودی به پایانه شهید رجایی.',
  },
  {
    id: 'toll-bnd-minab',
    code: 'HZ-ETC-03',
    nameFa: 'محور بندرعباس - میناب (ایستگاه الکترونیکی تخت)',
    type: 'transit_gate',
    typeLabelFa: 'محور بین‌شهری',
    lengthKm: 98,
    electronicSystem: 'آنی‌رو / ETC',
    baseSedanFeeToman: 22000,
    plateCameraCount: 3,
    exemptionsFa: 'ساکنان دارای برچسب بومی مصوب و خودروهای حمل‌ونقل عمومی',
    noteFa: 'کاهش صف تردد ایام پیک و تعطیلات شرق استان هرمزگان.',
  },
  {
    id: 'toll-bnd-lar',
    code: 'HZ-ETC-04',
    nameFa: 'محور بندرعباس - کهورستان - لار - شیراز',
    type: 'freeway',
    typeLabelFa: 'آزادراهی / برون‌استانی',
    lengthKm: 230,
    electronicSystem: 'سپندار',
    baseSedanFeeToman: 32000,
    plateCameraCount: 4,
    exemptionsFa: 'خودروهای امداد جاده‌ای و هلال احمر',
    noteFa: 'پوشش مشترک عوارض الکترونیکی بین استان‌های هرمزگان و فارس.',
  },
  {
    id: 'toll-bnd-khamir-lengeh',
    code: 'HZ-ETC-05',
    nameFa: 'محور ساحلی بندرعباس - بندرخمیر - بندرلنگه',
    type: 'transit_gate',
    typeLabelFa: 'محور ساحلی',
    lengthKm: 192,
    electronicSystem: 'آنی‌رو / ETC',
    baseSedanFeeToman: 26000,
    plateCameraCount: 4,
    exemptionsFa: 'ناوگان عمومی بین‌شهری دارای کارت هوشمند فعال',
    noteFa: 'شامل پوشش گیت‌های الکترونیکی خروجی غرب بندرعباس و ورودی شرق بندرلنگه.',
  },
  {
    id: 'toll-bnd-hajiabad',
    code: 'HZ-ETC-06',
    nameFa: 'محور بندرعباس - حاجی‌آباد (تونل و گردنه شمالی)',
    type: 'freeway',
    typeLabelFa: 'آزادراهی / کوهستانی',
    lengthKm: 168,
    electronicSystem: 'سپندار',
    baseSedanFeeToman: 28000,
    plateCameraCount: 3,
    exemptionsFa: 'خودروهای امدادی و پلیس راه',
    noteFa: 'تأمین هزینه نگهداری روشنایی تونل‌ها و ایمن‌سازی محور کوهستانی.',
  },
  {
    id: 'toll-pohl-laft',
    code: 'HZ-MRN-07',
    nameFa: 'پایانه خودروبر بندر پهل به بندر لافت (قشم)',
    type: 'maritime_terminal',
    typeLabelFa: 'عوارض بندری دریایی',
    lengthKm: 4.2,
    electronicSystem: 'رزرو و پرداخت آنلاین',
    baseSedanFeeToman: 120000,
    plateCameraCount: 2,
    exemptionsFa: 'خودروهای پلاک منطقه آزاد قشم طبق سهمیه بومی مصوب',
    noteFa: 'شامل نوبت‌دهی الکترونیکی لندینگ‌کرافت و عوارض ترمینال خودروبر.',
  },
];

export const ELECTRONIC_PAYMENT_CHANNELS: ElectronicPaymentChannel[] = [
  {
    id: 'ch-aaniro',
    nameFa: 'سامانه آنی‌رو (Aaniro)',
    methodFa: 'پرداخت خودکار پلاک و تگ RFID',
    codeOrHint: 'aaniro.ir',
    benefitFa: 'استعلام و تسویه تجمیعی تمام عوارض آزادراهی با پلاک خودرو',
  },
  {
    id: 'ch-sepandar',
    nameFa: 'سامانه سپندار',
    methodFa: 'کیف پول الکترونیکی و پیامک',
    codeOrHint: 'epayment / پلاک',
    benefitFa: 'پشتیبانی از شارژ خودکار برای رانندگان پررفت‌وآمد محور شمال',
  },
  {
    id: 'ch-ussd',
    nameFa: 'کد دستوری آفلاین USSD',
    methodFa: 'پرداخت سریع بدون نیاز به اینترنت',
    codeOrHint: '*724# یا *780#',
    benefitFa: 'مناسب برای محورهای با آنتن‌دهی ضعیف اینترنت بین‌شهری هرمزگان',
  },
  {
    id: 'ch-bank',
    nameFa: 'اپلیکیشن‌های بانکی و آپ / تاپ',
    methodFa: 'کارت‌بانکی عضو شتاب',
    codeOrHint: 'بخش خودرو و عوارض',
    benefitFa: 'دریافت رسید دیجیتال آنی و امکان ثبت چند پلاک خانوادگی',
  },
];
