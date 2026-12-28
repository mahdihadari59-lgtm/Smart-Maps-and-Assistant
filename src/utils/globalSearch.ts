/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HORMOZGAN_HIGHWAYS } from '../data/hormozganHighways.ts';
import { HORMOZGAN_ISLANDS_CAPACITY } from '../data/hormozganIslandsCapacity.ts';
import {
  HORMOZGAN_STAYS_CATALOG,
  WESTERN_AND_KISH_GUIDES,
} from '../data/hormozganWestAndStays.ts';
import { ALL_WORKSPACE_TABS, type WorkspaceTab } from '../data/workspaceNavigation.ts';
import type { RegisteredBusiness } from './businessGeoRegistry.ts';

export type SearchResultKind =
  | 'section'
  | 'destination'
  | 'stay'
  | 'island'
  | 'business'
  | 'highway';

export interface GpsTarget {
  id: string;
  label: string;
  city: string;
  lat: number;
  lon: number;
  nonce: number;
}

export interface BusinessMapFocus {
  city?: string;
  businessId?: string;
  nonce: number;
}

export interface GlobalSearchItem {
  id: string;
  kind: SearchResultKind;
  kindLabelFa: string;
  title: string;
  subtitle: string;
  tab: WorkspaceTab;
  searchText: string;
  lat?: number;
  lon?: number;
  city?: string;
  businessId?: string;
}

export const SEARCH_KIND_LABELS_FA: Record<'all' | SearchResultKind, string> = {
  all: 'همه نتایج',
  section: 'بخش‌های سامانه',
  destination: 'شهرهای منتخب',
  stay: 'هتل و بوم‌گردی',
  island: 'جزایر خلیج فارس',
  business: 'کسب‌وکارها',
  highway: 'محورهای جاده‌ای',
};

export function buildGlobalSearchIndex(
  businesses: RegisteredBusiness[]
): GlobalSearchItem[] {
  const stayIds = new Set(HORMOZGAN_STAYS_CATALOG.map((s) => s.id));

  const sectionItems: GlobalSearchItem[] = ALL_WORKSPACE_TABS.map((t) => ({
    id: `sec-${t.id}`,
    kind: 'section',
    kindLabelFa: 'بخش سامانه',
    title: t.label,
    subtitle: 'پرش سریع به این بخش',
    tab: t.id,
    searchText: `${t.label} ${t.id} ${t.keywords ?? ''}`.toLowerCase(),
  }));

  const destinationItems: GlobalSearchItem[] = WESTERN_AND_KISH_GUIDES.map((g) => ({
    id: `dest-${g.id}`,
    kind: 'destination',
    kindLabelFa: 'شهر منتخب',
    title: g.cityFa,
    subtitle: g.subtitleFa,
    tab: 'counties',
    lat: g.lat,
    lon: g.lon,
    city: g.cityFa,
    searchText: `${g.cityFa} ${g.countyFa} ${g.subtitleFa} ${g.topSitesFa.join(' ')}`.toLowerCase(),
  }));

  const stayItems: GlobalSearchItem[] = HORMOZGAN_STAYS_CATALOG.map((s) => ({
    id: `stay-${s.id}`,
    kind: 'stay',
    kindLabelFa: s.kind === 'hotel' ? 'هتل' : 'بوم‌گردی',
    title: s.nameFa,
    subtitle: `${s.cityFa} — ${s.ratingLabelFa}`,
    tab: 'business',
    lat: s.lat,
    lon: s.lon,
    city: s.cityFa,
    businessId: s.id,
    searchText: `${s.nameFa} ${s.cityFa} ${s.districtFa} ${s.summaryFa} ${s.amenitiesFa.join(' ')}`.toLowerCase(),
  }));

  const islandItems: GlobalSearchItem[] = HORMOZGAN_ISLANDS_CAPACITY.map((i) => ({
    id: `isl-${i.id}`,
    kind: 'island',
    kindLabelFa: 'جزیره',
    title: i.nameFa,
    subtitle: i.capacityTierFa,
    tab: 'counties',
    lat: i.lat,
    lon: i.lon,
    city: i.nameFa,
    searchText: `${i.nameFa} ${i.subtitleFa} ${i.countyFa} ${i.marineTourismFa.join(' ')} ${i.heritageAndNatureFa.join(' ')}`.toLowerCase(),
  }));

  const businessItems: GlobalSearchItem[] = businesses
    .filter((b) => !stayIds.has(b.id))
    .map((b) => ({
      id: `biz-${b.id}`,
      kind: 'business',
      kindLabelFa: b.categoryLabelFa,
      title: b.name,
      subtitle: `${b.city}${b.address ? ` — ${b.address}` : ''}`,
      tab: 'business',
      lat: b.lat,
      lon: b.lon,
      city: b.city,
      businessId: b.id,
      searchText: `${b.name} ${b.city} ${b.categoryLabelFa} ${b.description} ${b.address ?? ''}`.toLowerCase(),
    }));

  const highwayItems: GlobalSearchItem[] = HORMOZGAN_HIGHWAYS.map((hw) => ({
    id: `hw-${hw.id}`,
    kind: 'highway',
    kindLabelFa: 'محور مواصلاتی',
    title: hw.nameFa,
    subtitle: `${hw.sectorLabelFa} — ${hw.lengthKm} کیلومتر`,
    tab: 'traffic',
    lat: hw.lat,
    lon: hw.lon,
    city: hw.nameFa,
    searchText: `${hw.nameFa} ${hw.shortNameFa} ${hw.sectorLabelFa} ${hw.typicalHazardFa}`.toLowerCase(),
  }));

  return [
    ...sectionItems,
    ...destinationItems,
    ...islandItems,
    ...stayItems,
    ...businessItems,
    ...highwayItems,
  ];
}

export function searchGlobalIndex(
  items: GlobalSearchItem[],
  query: string,
  kind: 'all' | SearchResultKind = 'all',
  limit = 24
): GlobalSearchItem[] {
  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    if (!q) return true;
    return item.searchText.includes(q);
  });

  if (!q) {
    // Prioritize quick sections and destinations when query is empty
    return filtered.slice(0, limit);
  }

  return filtered
    .sort((a, b) => {
      const aTitle = a.title.toLowerCase().includes(q) ? 0 : 1;
      const bTitle = b.title.toLowerCase().includes(q) ? 0 : 1;
      return aTitle - bTitle;
    })
    .slice(0, limit);
}
