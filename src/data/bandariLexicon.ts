/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import rawData from './bandariLexicon.json' with { type: 'json' };

export type BandariDialectCode = 'bandar' | 'parsian' | 'qeshm';

export interface BandariLexiconEntry {
  id: string;
  word: string;
  pronunciation: string;
  shortMeaning: string;
  description: string;
  dialect: string;
  dialectCode: BandariDialectCode;
  category: string;
  authenticity: string;
  page: number;
  source: string;
}

export interface BandariCategoryCount {
  category: string;
  count: number;
}

export interface BandariDialectCount {
  dialect: string;
  dialectCode: BandariDialectCode;
  count: number;
}

export interface BandariLexiconStats {
  sourceFile: string;
  sourcePath: string;
  sourcePages: number;
  rawEntriesCount: number;
  duplicatesRemoved: number;
  uniqueEntriesCount: number;
  categoriesCount: number;
  dialectsCount: number;
  contentScope: string;
  categoryCounts: BandariCategoryCount[];
  dialectCounts: BandariDialectCount[];
}

interface RawLexiconPayload {
  sourceFile: string;
  sourcePath: string;
  sourcePages: number;
  rawEntriesCount: number;
  duplicatesRemoved: number;
  uniqueEntriesCount: number;
  entries: BandariLexiconEntry[];
}

const payload = rawData as RawLexiconPayload;

export const BANDARI_LEXICON: BandariLexiconEntry[] = payload.entries;

const categoryMap = new Map<string, number>();
const dialectMap = new Map<BandariDialectCode, { dialect: string; count: number }>();

for (const entry of BANDARI_LEXICON) {
  categoryMap.set(entry.category, (categoryMap.get(entry.category) ?? 0) + 1);
  const existingDialect = dialectMap.get(entry.dialectCode);
  if (existingDialect) {
    existingDialect.count += 1;
  } else {
    dialectMap.set(entry.dialectCode, { dialect: entry.dialect, count: 1 });
  }
}

export const BANDARI_CATEGORIES: BandariCategoryCount[] = Array.from(categoryMap.entries())
  .map(([category, count]) => ({ category, count }))
  .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, 'fa'));

export const BANDARI_DIALECTS: BandariDialectCount[] = Array.from(dialectMap.entries())
  .map(([dialectCode, info]) => ({
    dialectCode,
    dialect: info.dialect,
    count: info.count,
  }))
  .sort((a, b) => b.count - a.count);

export const BANDARI_LEXICON_STATS: BandariLexiconStats = {
  sourceFile: payload.sourceFile,
  sourcePath: payload.sourcePath,
  sourcePages: payload.sourcePages,
  rawEntriesCount: payload.rawEntriesCount,
  duplicatesRemoved: payload.duplicatesRemoved,
  uniqueEntriesCount: BANDARI_LEXICON.length,
  categoriesCount: BANDARI_CATEGORIES.length,
  dialectsCount: BANDARI_DIALECTS.length,
  contentScope: 'واژه‌نامه بومی (بدون بخش جداگانه ضرب‌المثل، شعر، خواننده یا نویسنده)',
  categoryCounts: BANDARI_CATEGORIES,
  dialectCounts: BANDARI_DIALECTS,
};

const STOP_TOKENS = new Set([
  'و',
  'در',
  'به',
  'از',
  'که',
  'را',
  'این',
  'آن',
  'با',
  'برای',
  'است',
  'هست',
  'شود',
  'می',
  'یا',
  'تا',
  'چه',
  'چی',
  'چیه',
  'معنی',
  'بندری',
  'گویش',
  'لهجه',
  'فارسی',
  'ترجمه',
  'کن',
  'بگو',
  'the',
  'and',
  'is',
  'in',
  'of',
  'to',
  'a',
  'for',
  'what',
  'how',
]);

export function normalizePersianText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[يی]/g, 'ی')
    .replace(/[كک]/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\u200c/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

interface IndexedEntry {
  entry: BandariLexiconEntry;
  normWord: string;
  normPron: string;
  normShort: string;
  normDesc: string;
  normCat: string;
  normDialect: string;
}

const INDEXED_ENTRIES: IndexedEntry[] = BANDARI_LEXICON.map((entry) => ({
  entry,
  normWord: normalizePersianText(entry.word),
  normPron: normalizePersianText(entry.pronunciation),
  normShort: normalizePersianText(entry.shortMeaning),
  normDesc: normalizePersianText(entry.description),
  normCat: normalizePersianText(entry.category),
  normDialect: normalizePersianText(entry.dialect),
}));

export function searchBandariLexicon(params: {
  query?: string;
  category?: string;
  dialect?: string;
  limit?: number;
}): BandariLexiconEntry[] {
  const normQuery = normalizePersianText(params.query ?? '');
  const catFilter = (params.category ?? '').trim();
  const dialectFilter = (params.dialect ?? '').trim();
  const limit = Math.max(1, Math.min(params.limit ?? 500, BANDARI_LEXICON.length));

  const queryTokens = normQuery
    .split(' ')
    .filter((tok) => tok.length >= 2);

  const scored: Array<{ entry: BandariLexiconEntry; score: number }> = [];

  for (const item of INDEXED_ENTRIES) {
    if (catFilter && catFilter !== 'all' && item.entry.category !== catFilter) {
      continue;
    }
    if (
      dialectFilter &&
      dialectFilter !== 'all' &&
      item.entry.dialectCode !== dialectFilter &&
      item.entry.dialect !== dialectFilter
    ) {
      continue;
    }

    if (!normQuery) {
      scored.push({ entry: item.entry, score: 1 });
      continue;
    }

    let score = 0;
    if (item.normWord === normQuery) score += 120;
    else if (item.normWord.startsWith(normQuery)) score += 70;
    else if (item.normWord.includes(normQuery)) score += 45;

    if (item.normPron === normQuery) score += 100;
    else if (item.normPron.includes(normQuery)) score += 40;

    if (item.normShort === normQuery) score += 90;
    else if (item.normShort.includes(normQuery)) score += 35;

    if (item.normDesc.includes(normQuery)) score += 15;
    if (item.normCat.includes(normQuery)) score += 12;

    if (queryTokens.length > 1) {
      for (const tok of queryTokens) {
        if (STOP_TOKENS.has(tok)) continue;
        if (item.normWord === tok) score += 40;
        else if (item.normWord.includes(tok)) score += 18;
        if (item.normShort.includes(tok)) score += 14;
        if (item.normPron.includes(tok)) score += 14;
        if (item.normDesc.includes(tok)) score += 5;
        if (item.normCat.includes(tok)) score += 4;
      }
    }

    if (score > 0) {
      scored.push({ entry: item.entry, score });
    }
  }

  if (normQuery) {
    scored.sort((a, b) => b.score - a.score || a.entry.word.localeCompare(b.entry.word, 'fa'));
  }

  return scored.slice(0, limit).map((s) => s.entry);
}

export function retrieveBandariContext(query: string, limit = 12): BandariLexiconEntry[] {
  const normQuery = normalizePersianText(query);
  if (!normQuery) {
    return [];
  }

  const direct = searchBandariLexicon({ query, limit });
  if (direct.length > 0) {
    return direct;
  }

  const tokens = normQuery
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_TOKENS.has(tok));

  const seen = new Set<string>();
  const collected: Array<{ entry: BandariLexiconEntry; score: number }> = [];

  for (const item of INDEXED_ENTRIES) {
    let score = 0;
    for (const tok of tokens) {
      if (item.normWord === tok) score += 60;
      else if (item.normWord.includes(tok) && tok.length >= 3) score += 22;
      if (item.normShort === tok) score += 50;
      else if (item.normShort.includes(tok) && tok.length >= 3) score += 18;
      if (item.normPron === tok) score += 45;
      if (item.normDesc.includes(tok) && tok.length >= 3) score += 8;
      if (item.normCat.includes(tok) && tok.length >= 3) score += 6;
    }

    if (score > 0 && !seen.has(item.entry.id)) {
      seen.add(item.entry.id);
      collected.push({ entry: item.entry, score });
    }
  }

  collected.sort((a, b) => b.score - a.score);
  return collected.slice(0, limit).map((c) => c.entry);
}

export function formatBandariRagPromptBlock(entries: BandariLexiconEntry[]): string {
  if (entries.length === 0) return '';
  return entries
    .map(
      (e) =>
        `- ${e.word} [${e.pronunciation}] (${e.dialect} | ${e.category}): ${e.shortMeaning}. توضیح: ${e.description}`
    )
    .join('\n');
}

export function buildBandariJsonlDataset(
  entries: BandariLexiconEntry[] = BANDARI_LEXICON
): string {
  const systemPrompt =
    'تو مدل زبان و گویش بندرعباس و هرمزگان هستی. پاسخ‌های دقیق، مستند به واژه‌نامه اصیل سیرگپ (بدون جعل ضرب‌المثل یا شعر ناموجود) ارائه بده و تلفظ و دسته واژه را حفظ کن.';

  const lines: string[] = [];

  for (const e of entries) {
    const bandariToFa = {
      id: `${e.id}-b2f`,
      task: 'bandari_to_fa',
      source: payload.sourceFile,
      category: e.category,
      dialect: e.dialect,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `معنی واژه بندری «${e.word}» (${e.pronunciation}) چیست؟`,
        },
        {
          role: 'assistant',
          content: `«${e.word}» [${e.pronunciation}] در گویش ${e.dialect} (دسته: ${e.category}، ${e.authenticity}) به معنی «${e.shortMeaning}» است. ${e.description}`,
        },
      ],
    };

    const faToBandari = {
      id: `${e.id}-f2b`,
      task: 'fa_to_bandari',
      source: payload.sourceFile,
      category: e.category,
      dialect: e.dialect,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `معادل بومی «${e.shortMeaning}» در گویش ${e.dialect} چیست؟`,
        },
        {
          role: 'assistant',
          content: `معادل اصیل «${e.shortMeaning}» در گویش ${e.dialect} واژه «${e.word}» با تلفظ [${e.pronunciation}] است. ${e.description}`,
        },
      ],
    };

    lines.push(JSON.stringify(bandariToFa));
    lines.push(JSON.stringify(faToBandari));
  }

  return lines.join('\n');
}
