/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SpeedCameraType = 'fixed' | 'average_speed' | 'mobile_zone' | 'red_light';

export interface HormozganSpeedCamera {
  id: string;
  nameFa: string;
  highwayFa: string;
  lat: number;
  lon: number;
  speedLimitKmh: number;
  cameraType: SpeedCameraType;
  directionFa: string;
  warningRadiusM: number;
}

export const SPEED_CAMERA_TYPE_META: Record<
  SpeedCameraType,
  { labelFa: string; shortFa: string; color: string }
> = {
  fixed: {
    labelFa: 'دوربین ثابت کنترل سرعت',
    shortFa: 'ثابت',
    color: '#dc2626',
  },
  average_speed: {
    labelFa: 'دوربین ثبت تخلف سرعت متوسط',
    shortFa: 'میانگین',
    color: '#ea580c',
  },
  mobile_zone: {
    labelFa: 'ناحیه استقرار دوربین سیار پلیس راه',
    shortFa: 'سیار',
    color: '#ca8a04',
  },
  red_light: {
    labelFa: 'دوربین تقاطع و چراغ قرمز',
    shortFa: 'تقاطع',
    color: '#7c3aed',
  },
};

export const HORMOZGAN_SPEED_CAMERAS: HormozganSpeedCamera[] = [
  {
    id: 'cam-bnd-boulevard',
    nameFa: 'بلوار ساحلی بندرعباس - سه‌راه هتل هما',
    highwayFa: 'معابر شهری بندرعباس',
    lat: 27.1815,
    lon: 56.2862,
    speedLimitKmh: 60,
    cameraType: 'fixed',
    directionFa: 'دو طرفه (شرق و غرب)',
    warningRadiusM: 600,
  },
  {
    id: 'cam-bnd-payambar',
    nameFa: 'بزرگراه پیامبر اعظم - پل شهید رجایی',
    highwayFa: 'اسکله شهید رجایی - پیامبر اعظم',
    lat: 27.1628,
    lon: 56.1785,
    speedLimitKmh: 80,
    cameraType: 'fixed',
    directionFa: 'به سمت اسکله شهید رجایی',
    warningRadiusM: 900,
  },
  {
    id: 'cam-bnd-airport',
    nameFa: 'میدان فرودگاه تا سه‌راه جهانبار',
    highwayFa: 'معابر شهری بندرعباس',
    lat: 27.2098,
    lon: 56.3425,
    speedLimitKmh: 70,
    cameraType: 'red_light',
    directionFa: 'تقاطع ورودی فرودگاه',
    warningRadiusM: 700,
  },
  {
    id: 'cam-bnd-sirjan-1',
    nameFa: 'خروجی بندرعباس - پلیس راه گهکم',
    highwayFa: 'بندرعباس - سیرجان',
    lat: 27.3620,
    lon: 56.2180,
    speedLimitKmh: 110,
    cameraType: 'average_speed',
    directionFa: 'شمال‌غربی (ترانزیتی)',
    warningRadiusM: 1200,
  },
  {
    id: 'cam-bnd-sirjan-2',
    nameFa: 'گردنه تنگ زاغ - محور سیرجان',
    highwayFa: 'بندرعباس - سیرجان',
    lat: 27.8450,
    lon: 56.0120,
    speedLimitKmh: 80,
    cameraType: 'fixed',
    directionFa: 'دو طرفه (کوهستانی)',
    warningRadiusM: 1100,
  },
  {
    id: 'cam-bnd-hajiabad',
    nameFa: 'ورودی حاجی‌آباد - دوراهی طارم',
    highwayFa: 'بندرعباس - حاجی‌آباد',
    lat: 28.2680,
    lon: 55.9180,
    speedLimitKmh: 90,
    cameraType: 'mobile_zone',
    directionFa: 'شمال استان',
    warningRadiusM: 1000,
  },
  {
    id: 'cam-bnd-minab-1',
    nameFa: 'محور بندرعباس - میناب، دوراهی تخت',
    highwayFa: 'بندرعباس - میناب',
    lat: 27.1750,
    lon: 56.5920,
    speedLimitKmh: 100,
    cameraType: 'average_speed',
    directionFa: 'شرق (بندر به میناب)',
    warningRadiusM: 1200,
  },
  {
    id: 'cam-bnd-minab-2',
    nameFa: 'پلیس راه میناب - پل تیاب',
    highwayFa: 'بندرعباس - میناب',
    lat: 27.1310,
    lon: 56.9980,
    speedLimitKmh: 85,
    cameraType: 'fixed',
    directionFa: 'ورودی شهر میناب',
    warningRadiusM: 900,
  },
  {
    id: 'cam-minab-jask',
    nameFa: 'محور سیریک - بندر جاسک (دشت مکران)',
    highwayFa: 'میناب - سیریک - جاسک',
    lat: 26.5120,
    lon: 57.1450,
    speedLimitKmh: 95,
    cameraType: 'mobile_zone',
    directionFa: 'دو طرفه ساحلی',
    warningRadiusM: 1100,
  },
  {
    id: 'cam-bnd-khamir',
    nameFa: 'محور بندرعباس - بندرخمیر (سه‌راه گچین)',
    highwayFa: 'بندرعباس - بندرخمیر - بندرلنگه',
    lat: 27.0810,
    lon: 55.9120,
    speedLimitKmh: 95,
    cameraType: 'fixed',
    directionFa: 'غرب ساحلی',
    warningRadiusM: 1100,
  },
  {
    id: 'cam-khamir-lengeh',
    nameFa: 'بندرلنگه - ورودی شرقی و بلوار دریا',
    highwayFa: 'بندرعباس - بندرخمیر - بندرلنگه',
    lat: 26.5960,
    lon: 54.9280,
    speedLimitKmh: 65,
    cameraType: 'fixed',
    directionFa: 'محور کنگ - لنگه',
    warningRadiusM: 800,
  },
  {
    id: 'cam-bnd-lar',
    nameFa: 'محور کهورستان - لار (دوراهی بستک)',
    highwayFa: 'بندرعباس - لار - شیراز',
    lat: 27.2740,
    lon: 55.7680,
    speedLimitKmh: 100,
    cameraType: 'average_speed',
    directionFa: 'دو طرفه بین‌شهری',
    warningRadiusM: 1200,
  },
  {
    id: 'cam-bastak-lengeh',
    nameFa: 'محور بستک - بندرلنگه (سه‌راه کوخرد)',
    highwayFa: 'بستک - بندرلنگه',
    lat: 27.0980,
    lon: 54.5210,
    speedLimitKmh: 90,
    cameraType: 'mobile_zone',
    directionFa: 'پیچ‌های کوهستانی',
    warningRadiusM: 1000,
  },
  {
    id: 'cam-qeshm-dargahan',
    nameFa: 'بزرگراه قشم - درگهان (تقاطع هلر)',
    highwayFa: 'قشم - درگهان - لافت',
    lat: 26.9420,
    lon: 56.1120,
    speedLimitKmh: 80,
    cameraType: 'fixed',
    directionFa: 'دو طرفه جزیره قشم',
    warningRadiusM: 850,
  },
  {
    id: 'cam-qeshm-laft',
    nameFa: 'ورودی اسکله پهل - بندر لافت',
    highwayFa: 'قشم - درگهان - لافت',
    lat: 26.9240,
    lon: 55.7740,
    speedLimitKmh: 60,
    cameraType: 'fixed',
    directionFa: 'دسترسی به لندینگ‌کرافت',
    warningRadiusM: 750,
  },
  {
    id: 'cam-parsian-lengeh',
    nameFa: 'محور پارسیان - بندر مقام',
    highwayFa: 'پارسیان - مقام - بندرلنگه',
    lat: 27.0820,
    lon: 53.3950,
    speedLimitKmh: 90,
    cameraType: 'fixed',
    directionFa: 'محور غربی ساحلی',
    warningRadiusM: 1000,
  },
];

export interface RoadSpeedLimitRule {
  id: string;
  roadTypeFa: string;
  dayLimitKmh: number;
  nightLimitKmh: number;
  noteFa: string;
}

export const IRAN_ROAD_SPEED_RULES: RoadSpeedLimitRule[] = [
  {
    id: 'urban-secondary',
    roadTypeFa: 'خیابان‌های شهری فرعی و مسکونی',
    dayLimitKmh: 50,
    nightLimitKmh: 50,
    noteFa: 'در نزدیکی مدارس و بافت تاریخی ۳۰ تا ۴۰ کیلومتر بر ساعت',
  },
  {
    id: 'urban-boulevard',
    roadTypeFa: 'بلوارها و معابر اصلی بندرعباس و شهرستان‌ها',
    dayLimitKmh: 60,
    nightLimitKmh: 60,
    noteFa: 'تحت پوشش دوربین‌های چراغ قرمز و کنترل سرعت ثابت',
  },
  {
    id: 'urban-expressway',
    roadTypeFa: 'بزرگراه‌های شهری (مانند پیامبر اعظم و ساحلی)',
    dayLimitKmh: 80,
    nightLimitKmh: 80,
    noteFa: 'رعایت فاصله طولی برای تردد کامیون‌های بندری ضروری است',
  },
  {
    id: 'rural-main',
    roadTypeFa: 'جاده‌های اصلی دوطرفه بین‌شهری هرمزگان',
    dayLimitKmh: 95,
    nightLimitKmh: 85,
    noteFa: 'در شب و شرایط مه ساحلی سرعت مجاز کاهش می‌یابد',
  },
  {
    id: 'highway-separated',
    roadTypeFa: 'بزرگراه‌های جداشده (مانند محورهای ترانزیتی)',
    dayLimitKmh: 110,
    nightLimitKmh: 100,
    noteFa: 'دوربین‌های سرعت متوسط فاصله بین ایستگاه‌ها را محاسبه می‌کنند',
  },
];
