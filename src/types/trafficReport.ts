export type TrafficReportType =
  | 'congestion'
  | 'accident'
  | 'crisis'
  | 'road_closure'
  | 'hazard'
  | 'speed_trap';

export type TrafficReportSeverity = 'low' | 'medium' | 'high' | 'critical';

export type TrafficReportStatus = 'active' | 'resolved';

export interface TrafficReport {
  id: string;
  type: TrafficReportType;
  severity: TrafficReportSeverity;
  title: string;
  description: string;
  city: string;
  lat: number;
  lon: number;
  reporterId: string;
  reporterName: string;
  status: TrafficReportStatus;
  visibility: 'public';
  confirmations: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CreateTrafficReportInput {
  type: TrafficReportType;
  severity: TrafficReportSeverity;
  title: string;
  description: string;
  city: string;
  lat: number;
  lon: number;
}

export const TRAFFIC_REPORT_BOUNDS = {
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 500,
  cityMin: 2,
  cityMax: 60,
  reporterNameMax: 60,
  minLat: 25.0,
  maxLat: 28.6,
  minLon: 52.5,
  maxLon: 59.5,
} as const;

export const TRAFFIC_REPORT_TYPE_META: Record<
  TrafficReportType,
  { labelFa: string; shortFa: string; color: string; bgClass: string; borderClass: string }
> = {
  congestion: {
    labelFa: 'تراکم ترافیک',
    shortFa: 'تراکم',
    color: '#ea580c',
    bgClass: 'bg-orange-100 text-orange-800',
    borderClass: 'border-orange-200',
  },
  accident: {
    labelFa: 'تصادف جاده‌ای',
    shortFa: 'تصادف',
    color: '#dc2626',
    bgClass: 'bg-red-100 text-red-800',
    borderClass: 'border-red-200',
  },
  crisis: {
    labelFa: 'بحران جاده‌ای',
    shortFa: 'بحران',
    color: '#991b1b',
    bgClass: 'bg-rose-100 text-rose-900',
    borderClass: 'border-rose-300',
  },
  road_closure: {
    labelFa: 'مسدودی مسیر',
    shortFa: 'مسدودی',
    color: '#7c2d12',
    bgClass: 'bg-amber-100 text-amber-900',
    borderClass: 'border-amber-300',
  },
  hazard: {
    labelFa: 'خطر و حادثه‌ساز',
    shortFa: 'هشدار',
    color: '#ca8a04',
    bgClass: 'bg-yellow-100 text-yellow-900',
    borderClass: 'border-yellow-200',
  },
  speed_trap: {
    labelFa: 'کنترل سرعت / دوربین',
    shortFa: 'دوربین',
    color: '#0284c7',
    bgClass: 'bg-sky-100 text-sky-800',
    borderClass: 'border-sky-200',
  },
};

export const TRAFFIC_SEVERITY_META: Record<
  TrafficReportSeverity,
  { labelFa: string; color: string; badgeClass: string }
> = {
  low: {
    labelFa: 'خفیف',
    color: '#059669',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  medium: {
    labelFa: 'متوسط',
    color: '#ca8a04',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  high: {
    labelFa: 'سنگین',
    color: '#ea580c',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  critical: {
    labelFa: 'بحرانی',
    color: '#dc2626',
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
  },
};
