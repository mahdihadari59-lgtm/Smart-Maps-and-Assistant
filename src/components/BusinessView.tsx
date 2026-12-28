/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  Building2,
  Check,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { HORMOZGAN_COASTLINE_POLYS, HORMOZGAN_MAP_CITIES } from '../data/hormozganGeo';
import {
  BUSINESS_CATEGORY_META,
  buildBusinessesCsv,
  filterBusinesses,
  loadUserBusinesses,
  mergeAllBusinesses,
  saveUserBusinesses,
  type BusinessCategory,
  type RegisteredBusiness,
} from '../utils/businessGeoRegistry';
import { HORMOZGAN_BOUNDS, projectHormozgan, validateCoordinates } from '../utils/geoRules';
import { toPersianDigits } from '../utils/shamsiCalendar';
import type { BusinessMapFocus, GpsTarget } from '../utils/globalSearch';
import { TransitPortsIndustryPanel } from './TransitPortsIndustryPanel';

interface BusinessViewProps {
  initialFocus?: BusinessMapFocus | null;
  onNavigateGps?: (target: Omit<GpsTarget, 'nonce'>) => void;
}

const MAP_WIDTH = 860;
const MAP_HEIGHT = 440;

const CATEGORY_KEYS = Object.keys(BUSINESS_CATEGORY_META) as BusinessCategory[];

const DEFAULT_CITY_OPTIONS = [
  'بندرعباس',
  'جزیره کیش',
  'قشم',
  'بندرلنگه',
  'بندر کنگ',
  'بستک',
  'جناح',
  'میناب',
  'جزیره هرمز',
  'جاسک',
  'پارسیان',
  'بندر خمیر',
  'رودان',
  'حاجی‌آباد',
  'سیریک',
];

function coordsToSvgPath(coords: Array<[number, number]>): string {
  if (coords.length === 0) return '';
  return (
    coords
      .map(([lat, lon], idx) => {
        const { x, y } = projectHormozgan(lat, lon, MAP_WIDTH, MAP_HEIGHT);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

export function BusinessView({ initialFocus, onNavigateGps }: BusinessViewProps = {}) {
  const [userItems, setUserItems] = useState<RegisteredBusiness[]>(() => loadUserBusinesses());
  const [categoryFilter, setCategoryFilter] = useState<BusinessCategory | 'all'>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRegisterForm, setShowRegisterForm] = useState(true);
  const [pickMode, setPickMode] = useState(false);

  useEffect(() => {
    if (!initialFocus) return;
    if (initialFocus.businessId) {
      setCategoryFilter('all');
      setCityFilter('all');
      setSearchQuery('');
      setSelectedId(initialFocus.businessId);
    } else if (initialFocus.city) {
      setCategoryFilter('all');
      setSearchQuery('');
      setCityFilter(initialFocus.city);
    }
  }, [initialFocus]);

  // Registration form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('hotel');
  const [city, setCity] = useState('بندرلنگه');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [latInput, setLatInput] = useState('26.5579');
  const [lonInput, setLonInput] = useState('54.8807');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const allBusinesses = useMemo(() => mergeAllBusinesses(userItems), [userItems]);

  const availableCities = useMemo(() => {
    const set = new Set<string>(DEFAULT_CITY_OPTIONS);
    for (const b of allBusinesses) set.add(b.city);
    return Array.from(set);
  }, [allBusinesses]);

  const filteredBusinesses = useMemo(
    () => filterBusinesses(allBusinesses, categoryFilter, cityFilter, searchQuery),
    [allBusinesses, categoryFilter, cityFilter, searchQuery]
  );

  const selectedBusiness = useMemo(
    () => allBusinesses.find((b) => b.id === selectedId) ?? filteredBusinesses[0] ?? null,
    [allBusinesses, filteredBusinesses, selectedId]
  );

  const pendingCoords = useMemo(() => {
    const lat = Number(latInput);
    const lon = Number(lonInput);
    const res = validateCoordinates(lat, lon);
    if (!res.valid || !res.inHormozgan) return null;
    return { lat, lon, ...projectHormozgan(lat, lon, MAP_WIDTH, MAP_HEIGHT) };
  }, [latInput, lonInput]);

  const handleMapClick = (event: MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const svgX = ((event.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const svgY = ((event.clientY - rect.top) / rect.height) * MAP_HEIGHT;

    const lon =
      HORMOZGAN_BOUNDS.minLon +
      (svgX / MAP_WIDTH) * (HORMOZGAN_BOUNDS.maxLon - HORMOZGAN_BOUNDS.minLon);
    const lat =
      HORMOZGAN_BOUNDS.maxLat -
      (svgY / MAP_HEIGHT) * (HORMOZGAN_BOUNDS.maxLat - HORMOZGAN_BOUNDS.minLat);

    const clampedLat = Math.min(Math.max(lat, HORMOZGAN_BOUNDS.minLat), HORMOZGAN_BOUNDS.maxLat);
    const clampedLon = Math.min(Math.max(lon, HORMOZGAN_BOUNDS.minLon), HORMOZGAN_BOUNDS.maxLon);

    setLatInput(clampedLat.toFixed(5));
    setLonInput(clampedLon.toFixed(5));
    setPickMode(false);
    setShowRegisterForm(true);
    setFormError(null);
    setFormSuccess(null);
    setGpsStatus(`مختصات انتخاب شد: ${clampedLat.toFixed(4)}, ${clampedLon.toFixed(4)}`);
  };

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('مرورگر از موقعیت‌یابی GPS پشتیبانی نمی‌کند.');
      return;
    }
    setGpsStatus('در حال دریافت موقعیت GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const check = validateCoordinates(latitude, longitude);
        if (!check.valid || !check.inHormozgan) {
          setGpsStatus(
            `موقعیت فعلی خارج از محدوده استان هرمزگان است (${latitude.toFixed(3)}, ${longitude.toFixed(3)}). می‌توانید روی نقشه کلیک کنید.`
          );
          return;
        }
        setLatInput(latitude.toFixed(5));
        setLonInput(longitude.toFixed(5));
        setFormError(null);
        setGpsStatus(`موقعیت GPS شما ثبت شد: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      },
      () => {
        setGpsStatus('دسترسی به GPS تأیید نشد؛ می‌توانید نقطه را مستقیم روی نقشه انتخاب کنید.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setFormError('نام کسب‌وکار، هتل یا بوم‌گردی باید حداقل ۲ حرف باشد.');
      return;
    }

    const lat = Number(latInput);
    const lon = Number(lonInput);
    const validation = validateCoordinates(lat, lon);
    if (!validation.valid) {
      setFormError('مختصات جغرافیایی واردشده معتبر نیست.');
      return;
    }
    if (!validation.inHormozgan) {
      setFormError('مختصات باید در محدوده استان هرمزگان (عرض ۲۵ تا ۲۸.۶ و طول ۵۲.۵ تا ۵۹.۵) باشد.');
      return;
    }

    const meta = BUSINESS_CATEGORY_META[category];
    const newItem: RegisteredBusiness = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      category,
      categoryLabelFa: meta.labelFa,
      city: city.trim() || 'بندرعباس',
      description: description.trim() || `ثبت‌شده در دسته ${meta.labelFa}`,
      address: address.trim() || undefined,
      phone: phone.trim() || undefined,
      lat,
      lon,
      source: 'user',
    };

    const nextUserItems = [newItem, ...userItems];
    setUserItems(nextUserItems);
    saveUserBusinesses(nextUserItems);
    setSelectedId(newItem.id);
    setName('');
    setAddress('');
    setPhone('');
    setDescription('');
    setFormSuccess(`«${newItem.name}» با موفقیت روی نقشه استان ثبت شد.`);
  };

  const handleDeleteUserItem = (id: string) => {
    const nextUserItems = userItems.filter((item) => item.id !== id);
    setUserItems(nextUserItems);
    saveUserBusinesses(nextUserItems);
    if (selectedId === id) {
      setSelectedId(null);
    }
  };

  const handleCopyCoords = async (id: string, lat: number, lon: number) => {
    try {
      await navigator.clipboard.writeText(`${lat.toFixed(5)}, ${lon.toFixed(5)}`);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard may be blocked
    }
  };

  const handleExportCsv = () => {
    const csv = buildBusinessesCsv(filteredBusinesses);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hormozgan-businesses-geo.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              <Building2 className="h-3.5 w-3.5 text-sky-700" />
              سامانه موقعیت‌یابی و ثبت جغرافیایی کسب‌وکارها و اقامتگاه‌های هرمزگان
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              نقشه تعاملی کسب‌وکارها، هتل‌ها و بوم‌گردی‌های استان
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              مجموعاً {toPersianDigits(allBusinesses.length)} مرکز ثبت‌شده (شامل{' '}
              {toPersianDigits(userItems.length)} مورد ثبت‌شده توسط شما). برای ثبت مکان جدید روی
              نقشه کلیک کنید یا از موقعیت فعلی GPS استفاده نمایید.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRegisterForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {showRegisterForm ? 'بستن فرم ثبت' : 'ثبت مکان جدید'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 cursor-pointer"
            >
              <Download className="h-4 w-4 text-sky-700" />
              خروجی CSV ({toPersianDigits(filteredBusinesses.length)})
            </button>
          </div>
        </div>
      </div>

      {/* Map + Selected Card / Form Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive Hormozgan SVG Geo Map */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <MapPin className="h-4 w-4 text-sky-600" />
              نقشه جغرافیایی استان هرمزگان و جزایر
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPickMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  pickMode
                    ? 'border-rose-500 bg-rose-500 text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                {pickMode ? 'روی نقشه کلیک کنید...' : 'انتخاب نقطه روی نقشه'}
              </button>

              <button
                type="button"
                onClick={handleUseCurrentGps}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 transition hover:bg-sky-100 cursor-pointer"
              >
                <Crosshair className="h-3.5 w-3.5" />
                موقعیت فعلی من (GPS)
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-sky-900/20 bg-slate-900">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              onClick={handleMapClick}
              className={`block h-auto w-full select-none ${
                pickMode ? 'cursor-crosshair' : 'cursor-pointer'
              }`}
              role="img"
              aria-label="نقشه جغرافیایی استان هرمزگان و موقعیت کسب‌وکارها"
            >
              {/* Sea gradient */}
              <defs>
                <linearGradient id="bizSeaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f2f46" />
                  <stop offset="100%" stopColor="#082032" />
                </linearGradient>
              </defs>
              <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#bizSeaGrad)" />

              {/* Subtle lat/lon grid */}
              {[26, 27, 28].map((lat) => {
                const { y } = projectHormozgan(lat, HORMOZGAN_BOUNDS.minLon, MAP_WIDTH, MAP_HEIGHT);
                return (
                  <g key={`lat-${lat}`}>
                    <line
                      x1={0}
                      y1={y}
                      x2={MAP_WIDTH}
                      y2={y}
                      stroke="rgba(148,163,184,0.16)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={10}
                      y={y - 4}
                      fill="rgba(148,163,184,0.55)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {lat}°N
                    </text>
                  </g>
                );
              })}
              {[54, 55, 56, 57, 58].map((lon) => {
                const { x } = projectHormozgan(HORMOZGAN_BOUNDS.minLat, lon, MAP_WIDTH, MAP_HEIGHT);
                return (
                  <g key={`lon-${lon}`}>
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={MAP_HEIGHT}
                      stroke="rgba(148,163,184,0.16)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={x + 4}
                      y={MAP_HEIGHT - 8}
                      fill="rgba(148,163,184,0.55)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {lon}°E
                    </text>
                  </g>
                );
              })}

              {/* Mainland & Islands */}
              {HORMOZGAN_COASTLINE_POLYS.map((poly) => (
                <path
                  key={poly.id}
                  d={coordsToSvgPath(poly.coords)}
                  fill={poly.kind === 'mainland' ? '#1e3a3a' : '#254e4b'}
                  stroke="#5eead4"
                  strokeOpacity={poly.kind === 'mainland' ? 0.5 : 0.75}
                  strokeWidth={poly.kind === 'mainland' ? 1.5 : 1.2}
                />
              ))}

              {/* Reference Cities */}
              {HORMOZGAN_MAP_CITIES.map((c) => {
                const { x, y } = projectHormozgan(c.lat, c.lon, MAP_WIDTH, MAP_HEIGHT);
                return (
                  <g key={c.id} className="pointer-events-none">
                    <circle cx={x} cy={y} r={c.major ? 3.2 : 2.2} fill="#e2e8f0" opacity={0.8} />
                    <text
                      x={x}
                      y={y - 7}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize={c.major ? '11' : '9.5'}
                      fontWeight={c.major ? '700' : '500'}
                    >
                      {c.nameFa}
                    </text>
                  </g>
                );
              })}

              {/* Filtered Business Pins */}
              {filteredBusinesses.map((biz) => {
                const { x, y } = projectHormozgan(biz.lat, biz.lon, MAP_WIDTH, MAP_HEIGHT);
                const meta = BUSINESS_CATEGORY_META[biz.category];
                const isSelected = selectedBusiness?.id === biz.id;
                return (
                  <g
                    key={biz.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(biz.id);
                    }}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={x}
                        cy={y}
                        r={13}
                        fill={meta.colorHex}
                        fillOpacity={0.28}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? 7.5 : biz.source === 'user' ? 6.5 : 5.5}
                      fill={meta.colorHex}
                      stroke={biz.source === 'user' ? '#fde047' : '#ffffff'}
                      strokeWidth={biz.source === 'user' ? 2 : 1.5}
                    />
                  </g>
                );
              })}

              {/* Pending New Location Pin */}
              {pendingCoords && showRegisterForm && (
                <g className="pointer-events-none">
                  <circle
                    cx={pendingCoords.x}
                    cy={pendingCoords.y}
                    r={11}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    strokeDasharray="3 2"
                  />
                  <circle
                    cx={pendingCoords.x}
                    cy={pendingCoords.y}
                    r={4}
                    fill="#f43f5e"
                    stroke="#fff"
                    strokeWidth={1.5}
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <span className="font-bold text-slate-800">راهنمای رنگ‌ها:</span>
            {CATEGORY_KEYS.map((key) => (
              <span key={key} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: BUSINESS_CATEGORY_META[key].colorHex }}
                />
                {BUSINESS_CATEGORY_META[key].labelFa}
              </span>
            ))}
          </div>

          {gpsStatus && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900">
              {gpsStatus}
            </div>
          )}

          {/* Selected Business Inspector */}
          {selectedBusiness && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${BUSINESS_CATEGORY_META[selectedBusiness.category].badgeClass}`}
                    >
                      {selectedBusiness.categoryLabelFa}
                    </span>
                    <span className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 border border-slate-200">
                      {selectedBusiness.city}
                    </span>
                    {selectedBusiness.source === 'user' && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        ثبت‌شده توسط شما
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {selectedBusiness.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {selectedBusiness.description}
                  </p>
                  {selectedBusiness.address && (
                    <div className="text-xs text-slate-600">
                      <strong className="font-bold text-slate-800">نشانی:</strong>{' '}
                      {selectedBusiness.address}
                    </div>
                  )}
                  {selectedBusiness.phone && (
                    <div className="flex items-center gap-1 text-xs text-slate-700">
                      <Phone className="h-3.5 w-3.5 text-emerald-700" />
                      <span dir="ltr" className="font-mono">
                        {selectedBusiness.phone}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyCoords(
                        selectedBusiness.id,
                        selectedBusiness.lat,
                        selectedBusiness.lon
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {copiedId === selectedBusiness.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        کپی شد
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span dir="ltr" className="font-mono text-[11px]">
                          {selectedBusiness.lat.toFixed(4)}, {selectedBusiness.lon.toFixed(4)}
                        </span>
                      </>
                    )}
                  </button>

                  {onNavigateGps && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateGps({
                          id: selectedBusiness.id,
                          label: selectedBusiness.name,
                          city: selectedBusiness.city,
                          lat: selectedBusiness.lat,
                          lon: selectedBusiness.lon,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      مسیریابی GPS
                    </button>
                  )}

                  <a
                    href={`https://www.openstreetmap.org/?mlat=${selectedBusiness.lat}&mlon=${selectedBusiness.lon}#map=14/${selectedBusiness.lat}/${selectedBusiness.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    نقشه بیرونی
                  </a>

                  {selectedBusiness.source === 'user' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteUserItem(selectedBusiness.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Register Business / Hotel / Eco-lodge Form */}
        <div className="xl:col-span-4">
          {showRegisterForm ? (
            <form
              onSubmit={handleSubmit}
              className="space-y-3.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Plus className="h-4 w-4 text-emerald-600" />
                  ثبت کسب‌وکار / هتل / بوم‌گردی جدید
                </h3>
                <button
                  type="button"
                  onClick={() => setShowRegisterForm(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label="بستن فرم"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">نام مکان یا کسب‌وکار *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: بوم‌گردی نخل و دریا بندر کنگ"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">دسته‌بندی</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  >
                    {CATEGORY_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {BUSINESS_CATEGORY_META[key].labelFa}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">شهر / جزیره</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  >
                    {availableCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">عرض جغرافیایی (Lat)</label>
                  <input
                    type="number"
                    step="0.00001"
                    dir="ltr"
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">طول جغرافیایی (Lon)</label>
                  <input
                    type="number"
                    step="0.00001"
                    dir="ltr"
                    value={lonInput}
                    onChange={(e) => setLonInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500">
                نکته: می‌توانید روی هر نقطه از نقشه استان کلیک کنید تا مختصات به‌صورت خودکار پر
                شود.
              </p>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">نشانی دقیق</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="بلوار ساحلی، کوچه ..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">شماره تماس (اختیاری)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="076-4422..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">توضیحات و امکانات</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="امکانات اقامتگاه یا خدمات اصلی کسب‌وکار..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              {formSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                  {formSuccess}
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 cursor-pointer sm:text-sm"
              >
                ثبت موقعیت روی نقشه هرمزگان
              </button>
            </form>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
              <MapPin className="mx-auto h-8 w-8 text-sky-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                ثبت کسب‌وکار یا اقامتگاه جدید
              </h3>
              <p className="text-xs text-slate-600">
                برای افزودن موقعیت مکانی کسب‌وکار، هتل یا بوم‌گردی خود روی نقشه استان دکمه زیر را
                بزنید.
              </p>
              <button
                type="button"
                onClick={() => setShowRegisterForm(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                باز کردن فرم ثبت
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filters & Directory List */}
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جست‌وجوی نام، شهر، دسته یا نشانی..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="all">همه شهرها و جزایر</option>
            {availableCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              categoryFilter === 'all'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            همه ({toPersianDigits(allBusinesses.length)})
          </button>
          {CATEGORY_KEYS.map((key) => {
            const meta = BUSINESS_CATEGORY_META[key];
            const isActive = categoryFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  isActive
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: isActive ? '#ffffff' : meta.colorHex }}
                />
                {meta.labelFa}
              </button>
            );
          })}
        </div>

        {filteredBusinesses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">
            هیچ کسب‌وکار یا اقامتگاهی با این فیلتر یافت نشد.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredBusinesses.map((biz) => {
              const meta = BUSINESS_CATEGORY_META[biz.category];
              const isSelected = selectedBusiness?.id === biz.id;
              return (
                <article
                  key={biz.id}
                  onClick={() => setSelectedId(biz.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/40 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-sky-300 hover:shadow-xs'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {biz.categoryLabelFa}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {biz.city}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-extrabold text-slate-900">{biz.name}</h4>
                      {biz.source === 'user' && (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          کاربر
                        </span>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600">{biz.description}</p>

                    {biz.address && (
                      <div className="text-[11px] text-slate-500">{biz.address}</div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[11px]">
                    <span dir="ltr" className="font-mono text-slate-500">
                      {biz.lat.toFixed(4)}, {biz.lon.toFixed(4)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${biz.lat}&mlon=${biz.lon}#map=14/${biz.lat}/${biz.lon}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
                      >
                        نقشه
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {biz.source === 'user' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteUserItem(biz.id);
                          }}
                          className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="حذف کسب‌وکار"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Commercial Ports, Strategic Factories, Transport Companies & Transit Research */}
      <TransitPortsIndustryPanel onNavigateGps={onNavigateGps} />
    </div>
  );
}
