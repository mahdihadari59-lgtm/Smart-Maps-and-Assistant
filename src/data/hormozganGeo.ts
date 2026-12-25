/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Shared Hormozgan Province coastline polygons (mainland + Qeshm, Kish, Hormuz, Larak, Hengam, Lavan)
 * in WGS84 [lat, lon] order for accurate projection via projectHormozgan().
 */
export interface GeoPolygon {
  id: string;
  labelFa: string;
  kind: 'mainland' | 'island';
  coords: Array<[number, number]>;
}

export const HORMOZGAN_COASTLINE_POLYS: GeoPolygon[] = [
  {
    id: 'mainland',
    labelFa: 'سرزمین اصلی هرمزگان',
    kind: 'mainland',
    coords: [
      [28.6, 52.5],
      [28.6, 59.5],
      [25.35, 59.5],
      [25.62, 58.65],
      [25.64, 57.77],
      [25.95, 57.32],
      [26.55, 57.08],
      [27.08, 56.92],
      [27.18, 56.27],
      [26.98, 55.75],
      [26.62, 55.22],
      [26.55, 54.88],
      [26.68, 54.22],
      [26.98, 53.45],
      [27.22, 52.85],
      [27.45, 52.5],
    ],
  },
  {
    id: 'qeshm',
    labelFa: 'قشم',
    kind: 'island',
    coords: [
      [26.96, 56.28],
      [26.86, 56.14],
      [26.69, 55.72],
      [26.56, 55.28],
      [26.74, 55.34],
      [26.89, 55.66],
      [26.99, 56.02],
    ],
  },
  {
    id: 'kish',
    labelFa: 'کیش',
    kind: 'island',
    coords: [
      [26.56, 53.94],
      [26.57, 54.02],
      [26.52, 54.05],
      [26.50, 53.96],
    ],
  },
  {
    id: 'hormuz',
    labelFa: 'هرمز',
    kind: 'island',
    coords: [
      [27.09, 56.45],
      [27.07, 56.49],
      [27.04, 56.47],
      [27.06, 56.43],
    ],
  },
  {
    id: 'larak',
    labelFa: 'لارک',
    kind: 'island',
    coords: [
      [26.88, 56.34],
      [26.87, 56.39],
      [26.83, 56.37],
      [26.84, 56.32],
    ],
  },
  {
    id: 'hengam',
    labelFa: 'هنگام',
    kind: 'island',
    coords: [
      [26.67, 55.86],
      [26.66, 55.92],
      [26.62, 55.91],
      [26.63, 55.85],
    ],
  },
  {
    id: 'lavan',
    labelFa: 'لاوان',
    kind: 'island',
    coords: [
      [26.82, 53.26],
      [26.82, 53.39],
      [26.78, 53.38],
      [26.79, 53.27],
    ],
  },
];

export interface HighwayCorridor {
  id: string;
  nameFa: string;
  kind: 'highway' | 'ferry';
  points: Array<[number, number]>;
}

export const HORMOZGAN_CORRIDORS: HighwayCorridor[] = [
  {
    id: 'bandar-minab-jask',
    nameFa: 'محور ساحلی بندرعباس – میناب – جاسک',
    kind: 'highway',
    points: [
      [27.1832, 56.2666],
      [27.25, 56.55],
      [27.1311, 57.0872],
      [26.58, 57.16],
      [26.05, 57.42],
      [25.6438, 57.7744],
    ],
  },
  {
    id: 'bandar-lengeh-parsian',
    nameFa: 'محور غربی بندرعباس – بندرخمیر – بندرلنگه – پارسیان',
    kind: 'highway',
    points: [
      [27.1832, 56.2666],
      [27.14, 55.96],
      [26.95, 55.58],
      [26.68, 55.18],
      [26.5579, 54.8807],
      [26.76, 54.25],
      [27.2, 53.04],
    ],
  },
  {
    id: 'bandar-hajiabad',
    nameFa: 'محور ترانزیتی بندرعباس – حاجی‌آباد',
    kind: 'highway',
    points: [
      [27.1832, 56.2666],
      [27.55, 56.18],
      [27.95, 56.02],
      [28.31, 55.90],
    ],
  },
  {
    id: 'bandar-rudan',
    nameFa: 'محور بندرعباس – رودان',
    kind: 'highway',
    points: [
      [27.1311, 57.0872],
      [27.44, 57.19],
    ],
  },
  {
    id: 'qeshm-main',
    nameFa: 'محور اصلی جزیره قشم',
    kind: 'highway',
    points: [
      [26.9581, 56.2718],
      [26.88, 56.0],
      [26.75, 55.7],
      [26.68, 55.44],
    ],
  },
  {
    id: 'ferry-bandar-qeshm',
    nameFa: 'خط دریایی شهید حقانی – قشم',
    kind: 'ferry',
    points: [
      [27.175, 56.275],
      [26.9581, 56.2718],
    ],
  },
  {
    id: 'ferry-bandar-hormuz',
    nameFa: 'خط دریایی شهید حقانی – هرمز',
    kind: 'ferry',
    points: [
      [27.175, 56.275],
      [27.0642, 56.4622],
    ],
  },
  {
    id: 'ferry-charak-kish',
    nameFa: 'خط دریایی بندر چارک – کیش',
    kind: 'ferry',
    points: [
      [26.73, 54.27],
      [26.5326, 53.9869],
    ],
  },
  {
    id: 'lengeh-kong-corridor',
    nameFa: 'محور بندرلنگه – بندر تاریخی کنگ',
    kind: 'highway',
    points: [
      [26.5579, 54.8807],
      [26.5785, 54.9182],
      [26.5889, 54.9362],
    ],
  },
  {
    id: 'ferry-lengeh-kish',
    nameFa: 'خط دریایی اسکله شهید مدنی بندرلنگه – کیش',
    kind: 'ferry',
    points: [
      [26.5515, 54.8842],
      [26.5326, 53.9869],
    ],
  },
];

export const HORMOZGAN_MAP_CITIES: Array<{
  id: string;
  nameFa: string;
  lat: number;
  lon: number;
  major?: boolean;
}> = [
  { id: 'bandar-abbas', nameFa: 'بندرعباس', lat: 27.1832, lon: 56.2666, major: true },
  { id: 'qeshm', nameFa: 'قشم', lat: 26.9581, lon: 56.2718, major: true },
  { id: 'kish', nameFa: 'کیش', lat: 26.5326, lon: 53.9869, major: true },
  { id: 'minab', nameFa: 'میناب', lat: 27.1311, lon: 57.0872, major: true },
  { id: 'bandar-lengeh', nameFa: 'بندر لنگه', lat: 26.5579, lon: 54.8807, major: true },
  { id: 'bandar-kong', nameFa: 'بندر کنگ', lat: 26.5889, lon: 54.9362 },
  { id: 'bandar-charak', nameFa: 'بندر چارک', lat: 26.731, lon: 54.274 },
  { id: 'hormuz', nameFa: 'هرمز', lat: 27.0642, lon: 56.4622 },
  { id: 'jask', nameFa: 'جاسک', lat: 25.6438, lon: 57.7744, major: true },
  { id: 'parsian', nameFa: 'پارسیان', lat: 27.2064, lon: 53.035 },
  { id: 'hajiabad', nameFa: 'حاجی‌آباد', lat: 28.3095, lon: 55.9016 },
  { id: 'rudan', nameFa: 'رودان', lat: 27.4419, lon: 57.1919 },
  { id: 'khamir', nameFa: 'بندر خمیر', lat: 26.9519, lon: 55.585 },
  { id: 'sirik', nameFa: 'سیریک', lat: 26.5161, lon: 57.1014 },
  { id: 'bastak', nameFa: 'بستک', lat: 27.1992, lon: 54.3667 },
];
