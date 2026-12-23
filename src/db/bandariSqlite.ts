/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  BANDARI_LEXICON,
  BANDARI_LEXICON_STATS,
  normalizePersianText,
  type BandariDialectCode,
  type BandariLexiconEntry,
} from '../data/bandariLexicon.ts';

const DB_FILE_RELATIVE = 'local_knowledge/hormozgan_offline_rag.db';
const DB_FILE_PATH = path.resolve(process.cwd(), DB_FILE_RELATIVE);

export interface DialectInfoRecord {
  code: string;
  nameFa: string;
  nameEn: string;
  region: string;
  populationEstimate: number;
  isVerified: boolean;
  wordCount: number;
  notes: string;
}

export interface BandariPhraseRecord {
  id: number;
  phraseBandari: string;
  phrasePersian: string;
  phraseEnglish: string;
  category: string;
  context: string;
  dialectCode: string;
  confidenceScore: number;
  sourceReference: string;
}

export interface BandariFtsRecord {
  chunkId: string;
  bandariRaw: string;
  bandariNormalized: string;
  persianMeaning: string;
  keywords: string;
}

export interface DialectQuizCard {
  id: string;
  word: string;
  pronunciation: string;
  category: string;
  dialect: string;
  correctMeaning: string;
  options: string[];
  description: string;
  source: string;
}

export interface DialectDbTableSummary {
  table: string;
  titleFa: string;
  rowCount: number;
}

export interface DialectLearningBundle {
  database: {
    engine: string;
    file: string;
    schemaReference: string;
    totalRows: number;
    tables: DialectDbTableSummary[];
  };
  dialects: DialectInfoRecord[];
  categories: Array<{ category: string; count: number }>;
  vocabularyTotal: number;
  vocabulary: BandariLexiconEntry[];
  phrases: BandariPhraseRecord[];
  poeticAndMaritime: BandariFtsRecord[];
  quizCards: DialectQuizCard[];
}

interface RawKnowledgeDoc {
  id: string;
  title?: string;
  content?: string;
  category?: string;
}

const VERIFIED_DIALECT_INFO: Array<{
  code: string;
  name_fa: string;
  name_en: string;
  region: string;
  population_estimate: number;
  is_verified: number;
  word_count: number;
  notes: string;
}> = [
  {
    code: 'bandar',
    name_fa: 'بندری (بندرعباسی)',
    name_en: 'Bandari (Bandar Abbas)',
    region: 'بندرعباس و نوار ساحلی مرکزی هرمزگان',
    population_estimate: 680000,
    is_verified: 1,
    word_count: BANDARI_LEXICON.filter((e) => e.dialectCode === 'bandar').length,
    notes: 'واژگان اصیل دریایی، روزمره و مسیریابی شهری مستند در واژه‌نامه سیرگپ و پایگاه دانش محلی',
  },
  {
    code: 'parsian',
    name_fa: 'پارسیانی (گاوبندی)',
    name_en: 'Parsiani',
    region: 'غرب استان هرمزگان — شهرستان پارسیان',
    population_estimate: 52000,
    is_verified: 1,
    word_count: BANDARI_LEXICON.filter((e) => e.dialectCode === 'parsian').length,
    notes: 'مدخل‌های ثبت‌شده گویش غرب هرمزگان در واژه‌نامه سیرگپ',
  },
  {
    code: 'qeshm',
    name_fa: 'قشمی',
    name_en: 'Qeshmi',
    region: 'جزیره قشم و سواحل تنگه هرمز',
    population_estimate: 150000,
    is_verified: 1,
    word_count: BANDARI_LEXICON.filter((e) => e.dialectCode === 'qeshm').length,
    notes: 'گویش ساحلی و دریانوردی جزیره قشم در پایگاه دانش هرمزگان',
  },
  {
    code: 'minabi',
    name_fa: 'مینابی',
    name_en: 'Minabi',
    region: 'شرق هرمزگان — شهرستان میناب',
    population_estimate: 260000,
    is_verified: 1,
    word_count: 1,
    notes: 'زیرشاخه گویش بندری در شرق هرمزگان (ثبت‌شده در پایگاه اطلاعات شهرستان میناب)',
  },
  {
    code: 'rudani',
    name_fa: 'رودانی',
    name_en: 'Rudani',
    region: 'کوهپایه‌های شرق هرمزگان — شهرستان رودان',
    population_estimate: 125000,
    is_verified: 1,
    word_count: 1,
    notes: 'گویش بومی منطقه رودان و دهبارز (ثبت‌شده در پایگاه اطلاعات شهرستان رودان)',
  },
];

const SEEDED_DRIVER_AND_CONVERSATION_PHRASES: Array<{
  id: number;
  phrase_bandari: string;
  phrase_persian: string;
  phrase_english: string;
  category: string;
  context: string;
  dialect_code: string;
  confidence_score: number;
  source_reference: string;
}> = [
  {
    id: 1,
    phrase_bandari: 'راست بِش توو خودِ خیابون ابراهیمی، همه مغازه‌ئون همو کَپَن.',
    phrase_persian: 'مستقیم برو داخل خودِ خیابان ابراهیمی، همه مغازه‌ها همان سمت هستند.',
    phrase_english: 'Go straight into Ebrahimi Street, all the shops are on that side.',
    category: 'مسیریابی رانندگان',
    context: 'آدرس‌دهی در شهرک پیامبر اعظم (ص) بندرعباس',
    dialect_code: 'bandar',
    confidence_score: 98,
    source_reference: 'public/assets/aistudio/________________________6896e146',
  },
  {
    id: 2,
    phrase_bandari: 'بِش سمت بلوار هرمز، از فَلَکه واگِرد بَ راست بِی سایت لاوان.',
    phrase_persian: 'برو سمت بلوار هرمز، از میدان بپیچ به راست برای سایت لاوان.',
    phrase_english: 'Head toward Hormuz Boulevard and turn right at the roundabout for Lavan site.',
    category: 'مسیریابی رانندگان',
    context: 'هدایت راننده به سمت سایت‌های لاوان، هنگام و هرمز',
    dialect_code: 'bandar',
    confidence_score: 98,
    source_reference: 'public/assets/aistudio/________________________6896e146',
  },
  {
    id: 3,
    phrase_bandari: 'کاکا، چِطور بَرَم بَ سایت سپاه؟ اِی‌کَد شلوغن که مَسیرُم گُم کِرد.',
    phrase_persian: 'داداش، چطور بروم به سایت سپاه؟ این‌قدر شلوغ است که مسیرم را گم کردم.',
    phrase_english: 'Brother, how do I get to Sepah site? It is so crowded that I lost my way.',
    category: 'مسیریابی رانندگان',
    context: 'پرسیدن مسیر از رانندگان یا رهگذران در ترافیک',
    dialect_code: 'bandar',
    confidence_score: 98,
    source_reference: 'public/assets/aistudio/________________________6896e146',
  },
  {
    id: 4,
    phrase_bandari: 'دستِت درد نَکُنت، جلو مجتمع گامبرون دار کُن، هَمیکَه اَنوُزُم.',
    phrase_persian: 'دستت درد نکند، جلو مجتمع گامبرون نگه دار، همین‌جا پیاده می‌شوم.',
    phrase_english: 'Thank you, stop in front of Gamberon complex, I will get off right here.',
    category: 'تاکسی و مسافر',
    context: 'توقف و پیاده شدن مسافر در بندرعباس',
    dialect_code: 'bandar',
    confidence_score: 99,
    source_reference: 'public/assets/aistudio/________________________6896e146',
  },
  {
    id: 5,
    phrase_bandari: 'بلوار غیبی خیلی غُلغُلَن، از توو فرعی‌ئون واگِرد که زوتِر بَرسی.',
    phrase_persian: 'بلوار غیبی خیلی شلوغ و پر از ترافیک است، از داخل فرعی‌ها بپیچ که زودتر برسی.',
    phrase_english: 'Gheybi Boulevard is very congested, turn through the side streets to arrive sooner.',
    category: 'هشدار ترافیک',
    context: 'پیشنهاد مسیر جایگزین خلوت برای رانندگان',
    dialect_code: 'bandar',
    confidence_score: 98,
    source_reference: 'public/assets/aistudio/________________________6896e146',
  },
  {
    id: 6,
    phrase_bandari: 'اگر بَندِیرِ کسی هستی یا اَوا آدرس دقیق پیدا کنی، بِی مُن بُگو کُدُوم سایت یا بلوک اَری تا راستِ راست آدرسِت بَدَم.',
    phrase_persian: 'اگر منتظر کسی هستی یا می‌خواهی آدرس دقیق را پیدا کنی، به من بگو کدام سایت یا بلوک می‌روی تا مستقیم آدرست را بدهم.',
    phrase_english: 'If you are waiting for someone or need an exact address, tell me which block you are heading to.',
    category: 'تاکسی و مسافر',
    context: 'مکالمه راهنمای مسیر بین راننده و مسافر',
    dialect_code: 'bandar',
    confidence_score: 97,
    source_reference: 'public/assets/aistudio/________________________6896e146',
  },
  {
    id: 7,
    phrase_bandari: 'سَلام خَری! چطوری مِردُم؟',
    phrase_persian: 'سلام رفیق! چطوری؟ حال شما چطور است؟',
    phrase_english: 'Hello friend! How are you doing?',
    category: 'احوال‌پرسی روزمره',
    context: 'شروع مکالمه صمیمی در بندرعباس',
    dialect_code: 'bandar',
    confidence_score: 95,
    source_reference: 'knowledge_base_289393fb.json (kb_2426)',
  },
  {
    id: 8,
    phrase_bandari: 'شو بخیر، خدا نگهدار، سَفَرَت خَیر باشِه.',
    phrase_persian: 'شب بخیر، خدانگهدار، سفرت به خیر و سلامت باشد.',
    phrase_english: 'Good night, take care, have a safe trip.',
    category: 'احوال‌پرسی روزمره',
    context: 'خداحافظی و بدرقه مسافر در فرهنگ بندری',
    dialect_code: 'bandar',
    confidence_score: 96,
    source_reference: 'knowledge_base_289393fb.json (kb_2428, kb_2452)',
  },
  {
    id: 9,
    phrase_bandari: 'واچیزها خَری! الان از نَخِل ناخدا تا چارراه پِگاه، بلوار امام خمینی ترافیک سنگینه؛ از خیابان رسالت شمالی بِری بیرون.',
    phrase_persian: 'عجب اوضاعی رفیق! اکنون از نخل ناخدا تا چهارراه پگاه در بلوار امام خمینی ترافیک سنگین است؛ از خیابان رسالت شمالی خارج شو.',
    phrase_english: 'Heavy traffic from Nakhl-e Nakhoda to Pegah intersection; take Resalat Shomali instead.',
    category: 'هشدار ترافیک',
    context: 'گزارش ترافیک محورهای بندرعباس به گویش بندری',
    dialect_code: 'bandar',
    confidence_score: 95,
    source_reference: 'knowledge_base_289393fb.json (kb_2446)',
  },
  {
    id: 10,
    phrase_bandari: 'سَلام، خوبُم دِلِمی! از بلوار پاسداران بِرو بِرسِه به بلوار سرباز، بِپیچ به چپ به سمت بلوار امام خمینی تا فرودگاه.',
    phrase_persian: 'سلام، خوبم عزیزم! از بلوار پاسداران به بلوار سرباز برو، سپس به چپ به سمت بلوار امام خمینی و فرودگاه بپیچ.',
    phrase_english: 'Use Pasdaran Blvd to Sarbaz Blvd and turn left onto Imam Khomeini Blvd toward the airport.',
    category: 'مسیریابی رانندگان',
    context: 'مسیر جایگزین فرودگاه بندرعباس بدون ترافیک چهارراه غزی',
    dialect_code: 'bandar',
    confidence_score: 95,
    source_reference: 'knowledge_base_289393fb.json (kb_2449)',
  },
  {
    id: 11,
    phrase_bandari: 'پمپ بنزین نخل ۲ کیلومتر جلوتر سمت راسته؛ اگه گاز CNG می‌خوای برو جایگاه بندر تو بلوار شهید رجایی.',
    phrase_persian: 'پمپ بنزین نخل ۲ کیلومتر جلوتر در سمت راست است؛ برای گاز CNG به جایگاه بندر در بلوار شهید رجایی بروید.',
    phrase_english: 'Nakhl gas station is 2 km ahead on the right; for CNG go to Bandar station on Shahid Rajaei Blvd.',
    category: 'سوخت و خدمات جاده‌ای',
    context: 'راهنمای صوتی سوخت‌گیری بنزین و CNG برای رانندگان',
    dialect_code: 'bandar',
    confidence_score: 96,
    source_reference: 'knowledge_base_289393fb.json (kb_2736)',
  },
  {
    id: 12,
    phrase_bandari: 'وا سار خو بَش!',
    phrase_persian: 'مواظب خودت باش!',
    phrase_english: 'Take care of yourself!',
    category: 'اصطلاحات کاربردی',
    context: 'اصطلاح اصیل بندری ثبت‌شده در سیرگپ برای مراقبت و خداحافظی',
    dialect_code: 'bandar',
    confidence_score: 99,
    source_reference: 'سیرگپ.pdf (مدخل سار)',
  },
];

let dbInstance: DatabaseSync | null = null;
let initialized = false;

function readKbDialectRows(): Array<{
  id: string;
  title: string;
  content: string;
}> {
  try {
    const kbPath = path.resolve(process.cwd(), 'public/assets/aistudio/knowledge_base_289393fb.json');
    if (!fs.existsSync(kbPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(kbPath, 'utf8')) as { documents?: RawKnowledgeDoc[] } | RawKnowledgeDoc[];
    const docs = Array.isArray(parsed) ? parsed : (parsed.documents ?? []);
    return docs
      .filter((d) => ['kb_2728', 'kb_2729', 'kb_2730', 'kb_2731', 'kb_2732', 'kb_2733', 'kb_2734'].includes(d.id))
      .map((d) => ({
        id: d.id,
        title: d.title ?? '',
        content: d.content ?? '',
      }));
  } catch {
    return [];
  }
}

function getDialectDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(path.dirname(DB_FILE_PATH), { recursive: true });
    dbInstance = new DatabaseSync(DB_FILE_PATH);
  }
  if (!initialized) {
    initBandariSchemaAndSeed(dbInstance);
    initialized = true;
  }
  return dbInstance;
}

function initBandariSchemaAndSeed(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS dialect_info_master (
      code TEXT,
      name_fa TEXT,
      name_en TEXT,
      region TEXT,
      population_estimate INT,
      is_verified NUM,
      word_count INT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS bandari_vocabulary_master (
      id INT,
      word_standard TEXT,
      word_bandari TEXT,
      word_english TEXT,
      phonetic_ipa TEXT,
      part_of_speech TEXT,
      category TEXT,
      subcategory TEXT,
      definition TEXT,
      etymology TEXT,
      cultural_note TEXT,
      example_bandari TEXT,
      example_persian TEXT,
      example_english TEXT,
      dialect_code TEXT,
      dialect_variant TEXT,
      confidence_score INT,
      data_quality TEXT,
      is_loanword NUM,
      source_reference TEXT,
      related_poi_id TEXT,
      created_at NUM,
      category_fa TEXT,
      embedding_id TEXT
    );

    CREATE TABLE IF NOT EXISTS bandari_phrases_master (
      id INT,
      phrase_bandari TEXT,
      phrase_persian TEXT,
      phrase_english TEXT,
      category TEXT,
      context TEXT,
      dialect_code TEXT,
      confidence_score INT,
      source_reference TEXT,
      created_at NUM
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS bandari_rag_fts USING fts5(
      chunk_id UNINDEXED,
      bandari_raw,
      bandari_normalized,
      persian_meaning,
      keywords,
      tokenize='unicode61'
    );
  `);

  const nowTs = Date.now();

  const dialectCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM dialect_info_master').get() as { cnt: number };
  if ((dialectCountRow?.cnt ?? 0) === 0) {
    const insertDialect = db.prepare(`
      INSERT INTO dialect_info_master (code, name_fa, name_en, region, population_estimate, is_verified, word_count, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of VERIFIED_DIALECT_INFO) {
      insertDialect.run(
        d.code,
        d.name_fa,
        d.name_en,
        d.region,
        d.population_estimate,
        d.is_verified,
        d.word_count,
        d.notes
      );
    }
  }

  const vocabCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM bandari_vocabulary_master').get() as { cnt: number };
  if ((vocabCountRow?.cnt ?? 0) < BANDARI_LEXICON.length) {
    db.exec('DELETE FROM bandari_vocabulary_master');
    const insertVocab = db.prepare(`
      INSERT INTO bandari_vocabulary_master (
        id, word_standard, word_bandari, word_english, phonetic_ipa, part_of_speech,
        category, subcategory, definition, etymology, cultural_note,
        example_bandari, example_persian, example_english,
        dialect_code, dialect_variant, confidence_score, data_quality,
        is_loanword, source_reference, related_poi_id, created_at,
        category_fa, embedding_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN');
    try {
      BANDARI_LEXICON.forEach((entry, idx) => {
        insertVocab.run(
          idx + 1,
          entry.shortMeaning,
          entry.word,
          '',
          entry.pronunciation,
          entry.category.includes('افعال') ? 'صفت / فعل' : 'اسم / واژه',
          entry.category,
          entry.dialect,
          entry.description,
          '',
          entry.authenticity,
          entry.word,
          entry.shortMeaning,
          '',
          entry.dialectCode,
          entry.dialect,
          99,
          entry.authenticity,
          0,
          `${entry.source} (صفحه ${entry.page})`,
          entry.id,
          nowTs,
          entry.category,
          entry.id
        );
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const phraseCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM bandari_phrases_master').get() as { cnt: number };
  if ((phraseCountRow?.cnt ?? 0) === 0) {
    const kbPhrases = readKbDialectRows();
    const insertPhrase = db.prepare(`
      INSERT INTO bandari_phrases_master (
        id, phrase_bandari, phrase_persian, phrase_english, category, context,
        dialect_code, confidence_score, source_reference, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN');
    try {
      for (const p of SEEDED_DRIVER_AND_CONVERSATION_PHRASES) {
        insertPhrase.run(
          p.id,
          p.phrase_bandari,
          p.phrase_persian,
          p.phrase_english,
          p.category,
          p.context,
          p.dialect_code,
          p.confidence_score,
          p.source_reference,
          nowTs
        );
      }

      let nextId = SEEDED_DRIVER_AND_CONVERSATION_PHRASES.length + 1;
      for (const doc of kbPhrases) {
        const cleaned = doc.content
          .replace(/[🗺️🏖️🛍️✈️🏥🚢⛰️💬🤖⛽]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 320);
        insertPhrase.run(
          nextId++,
          cleaned,
          doc.title,
          '',
          'گفتگوی مسیریابی بندری',
          `برگرفته از ${doc.title}`,
          'bandar',
          94,
          `knowledge_base_289393fb.json (${doc.id})`,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const ftsVocabExists = db
    .prepare("SELECT COUNT(*) AS cnt FROM bandari_rag_fts WHERE chunk_id LIKE 'voc_%'")
    .get() as { cnt: number };

  if ((ftsVocabExists?.cnt ?? 0) === 0) {
    const insertFts = db.prepare(`
      INSERT INTO bandari_rag_fts (chunk_id, bandari_raw, bandari_normalized, persian_meaning, keywords)
      VALUES (?, ?, ?, ?, ?)
    `);

    const vocabRows = db
      .prepare('SELECT related_poi_id, word_bandari, word_standard, definition, category_fa, dialect_variant, phonetic_ipa FROM bandari_vocabulary_master')
      .all() as Array<{
      related_poi_id: string;
      word_bandari: string;
      word_standard: string;
      definition: string;
      category_fa: string;
      dialect_variant: string;
      phonetic_ipa: string;
    }>;

    const phraseRows = db
      .prepare('SELECT id, phrase_bandari, phrase_persian, category, context FROM bandari_phrases_master')
      .all() as Array<{
      id: number;
      phrase_bandari: string;
      phrase_persian: string;
      category: string;
      context: string;
    }>;

    db.exec('BEGIN');
    try {
      for (const v of vocabRows) {
        insertFts.run(
          `voc_${v.related_poi_id}`,
          `${v.word_bandari} [${v.phonetic_ipa}]`,
          normalizePersianText(`${v.word_bandari} ${v.phonetic_ipa}`),
          `${v.word_standard} — ${v.definition}`,
          normalizePersianText(`${v.word_bandari} ${v.word_standard} ${v.category_fa} ${v.dialect_variant}`)
        );
      }
      for (const p of phraseRows) {
        insertFts.run(
          `phr_${p.id}`,
          p.phrase_bandari,
          normalizePersianText(p.phrase_bandari),
          p.phrase_persian,
          normalizePersianText(`${p.category} ${p.context} ${p.phrase_persian}`)
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}

function rowToLexiconEntry(row: {
  id: number;
  related_poi_id: string | null;
  word_bandari: string;
  phonetic_ipa: string;
  word_standard: string;
  definition: string;
  dialect_variant: string;
  dialect_code: string;
  category_fa: string;
  data_quality: string;
  source_reference: string;
}): BandariLexiconEntry {
  const pageMatch = row.source_reference.match(/صفحه\s+(\d+)/);
  return {
    id: row.related_poi_id || `db_${row.id}`,
    word: row.word_bandari,
    pronunciation: row.phonetic_ipa,
    shortMeaning: row.word_standard,
    description: row.definition,
    dialect: row.dialect_variant,
    dialectCode: (row.dialect_code as BandariDialectCode) || 'bandar',
    category: row.category_fa,
    authenticity: row.data_quality || 'اصیل',
    page: pageMatch ? Number(pageMatch[1]) : 1,
    source: row.source_reference || 'SQLite bandari_vocabulary_master',
  };
}

export function getBandariDbStats() {
  const db = getDialectDb();
  const vocabCnt = (db.prepare('SELECT COUNT(*) AS c FROM bandari_vocabulary_master').get() as { c: number }).c;
  const phraseCnt = (db.prepare('SELECT COUNT(*) AS c FROM bandari_phrases_master').get() as { c: number }).c;
  const ftsCnt = (db.prepare('SELECT COUNT(*) AS c FROM bandari_rag_fts').get() as { c: number }).c;
  const dialectInfoCnt = (db.prepare('SELECT COUNT(*) AS c FROM dialect_info_master').get() as { c: number }).c;

  const categoryRows = db
    .prepare('SELECT category_fa AS category, COUNT(*) AS count FROM bandari_vocabulary_master GROUP BY category_fa ORDER BY count DESC, category ASC')
    .all() as Array<{ category: string; count: number }>;

  const dialectRows = db
    .prepare('SELECT dialect_code AS dialectCode, dialect_variant AS dialect, COUNT(*) AS count FROM bandari_vocabulary_master GROUP BY dialect_code, dialect_variant ORDER BY count DESC')
    .all() as Array<{ dialectCode: BandariDialectCode; dialect: string; count: number }>;

  return {
    ...BANDARI_LEXICON_STATS,
    databaseEngine: 'SQLite FTS5 (hormozgan_offline_rag.db)',
    databasePath: DB_FILE_RELATIVE,
    uniqueEntriesCount: vocabCnt,
    phrasesCount: phraseCnt,
    ftsChunksCount: ftsCnt,
    dialectInfoCount: dialectInfoCnt,
    categoriesCount: categoryRows.length,
    categoryCounts: categoryRows,
    dialectCounts: dialectRows,
  };
}

export function searchBandariVocabularyDb(params: {
  query?: string;
  category?: string;
  dialect?: string;
  limit?: number;
}): BandariLexiconEntry[] {
  const db = getDialectDb();
  const limit = Math.max(1, Math.min(params.limit ?? 60, 500));
  const category = (params.category ?? '').trim();
  const dialect = (params.dialect ?? '').trim();
  const rawQuery = (params.query ?? '').trim();
  const normQuery = normalizePersianText(rawQuery);

  const conditions: string[] = [];
  const args: Array<string | number> = [];

  if (category && category !== 'all') {
    conditions.push('category_fa = ?');
    args.push(category);
  }
  if (dialect && dialect !== 'all') {
    conditions.push('(dialect_code = ? OR dialect_variant = ?)');
    args.push(dialect, dialect);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT id, related_poi_id, word_bandari, phonetic_ipa, word_standard, definition, dialect_variant, dialect_code, category_fa, data_quality, source_reference
       FROM bandari_vocabulary_master ${whereClause}`
    )
    .all(...args) as Array<Parameters<typeof rowToLexiconEntry>[0]>;

  const allEntries = rows.map(rowToLexiconEntry);
  if (!normQuery) {
    return allEntries.slice(0, limit);
  }

  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);
  const scored: Array<{ entry: BandariLexiconEntry; score: number }> = [];

  for (const entry of allEntries) {
    const nw = normalizePersianText(entry.word);
    const np = normalizePersianText(entry.pronunciation);
    const ns = normalizePersianText(entry.shortMeaning);
    const nd = normalizePersianText(entry.description);
    const nc = normalizePersianText(entry.category);

    let score = 0;
    if (nw === normQuery) score += 120;
    else if (nw.startsWith(normQuery)) score += 70;
    else if (nw.includes(normQuery)) score += 45;

    if (np === normQuery) score += 100;
    else if (np.includes(normQuery)) score += 40;

    if (ns === normQuery) score += 90;
    else if (ns.includes(normQuery)) score += 35;

    if (nd.includes(normQuery)) score += 15;
    if (nc.includes(normQuery)) score += 12;

    if (tokens.length > 1) {
      for (const tok of tokens) {
        if (nw === tok) score += 40;
        else if (nw.includes(tok)) score += 18;
        if (ns.includes(tok)) score += 14;
        if (np.includes(tok)) score += 14;
        if (nd.includes(tok)) score += 5;
      }
    }

    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.word.localeCompare(b.entry.word, 'fa'));
  return scored.slice(0, limit).map((item) => item.entry);
}

export function retrieveBandariDbContext(query: string, limit = 12): BandariLexiconEntry[] {
  const norm = normalizePersianText(query);
  if (!norm) return [];

  const direct = searchBandariVocabularyDb({ query, limit });
  if (direct.length >= Math.min(4, limit)) {
    return direct;
  }

  // Fallback token-level SQLite lookup
  const db = getDialectDb();
  const tokens = norm.split(' ').filter((tok) => tok.length >= 2);
  if (tokens.length === 0) return direct;

  const seen = new Set(direct.map((d) => d.id));
  const combined = [...direct];

  for (const tok of tokens.slice(0, 6)) {
    const pattern = `%${tok}%`;
    const rows = db
      .prepare(
        `SELECT id, related_poi_id, word_bandari, phonetic_ipa, word_standard, definition, dialect_variant, dialect_code, category_fa, data_quality, source_reference
         FROM bandari_vocabulary_master
         WHERE word_bandari LIKE ? OR word_standard LIKE ? OR definition LIKE ? OR phonetic_ipa LIKE ?
         LIMIT 6`
      )
      .all(pattern, pattern, pattern, pattern) as Array<Parameters<typeof rowToLexiconEntry>[0]>;

    for (const r of rows) {
      const entry = rowToLexiconEntry(r);
      if (!seen.has(entry.id)) {
        seen.add(entry.id);
        combined.push(entry);
        if (combined.length >= limit) return combined;
      }
    }
  }

  return combined;
}

export function searchBandariPhrasesDb(query: string, limit = 8): BandariPhraseRecord[] {
  const db = getDialectDb();
  const clean = query.trim();
  const rows = db
    .prepare(
      `SELECT id, phrase_bandari, phrase_persian, phrase_english, category, context, dialect_code, confidence_score, source_reference
       FROM bandari_phrases_master ORDER BY id ASC`
    )
    .all() as Array<{
    id: number;
    phrase_bandari: string;
    phrase_persian: string;
    phrase_english: string;
    category: string;
    context: string;
    dialect_code: string;
    confidence_score: number;
    source_reference: string;
  }>;

  const mapped: BandariPhraseRecord[] = rows.map((r) => ({
    id: r.id,
    phraseBandari: r.phrase_bandari,
    phrasePersian: r.phrase_persian,
    phraseEnglish: r.phrase_english,
    category: r.category,
    context: r.context,
    dialectCode: r.dialect_code,
    confidenceScore: r.confidence_score,
    sourceReference: r.source_reference,
  }));

  const norm = normalizePersianText(clean);
  if (!norm) return mapped.slice(0, limit);

  const tokens = norm.split(' ').filter((t) => t.length >= 2);
  const scored = mapped
    .map((p) => {
      const hay = normalizePersianText(`${p.phraseBandari} ${p.phrasePersian} ${p.category} ${p.context}`);
      let score = hay.includes(norm) ? 40 : 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 10;
      }
      return { p, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return (scored.length > 0 ? scored.map((s) => s.p) : mapped).slice(0, limit);
}

export function getDialectLearningFromDb(params: {
  query?: string;
  category?: string;
  dialect?: string;
  limit?: number;
}): DialectLearningBundle {
  const db = getDialectDb();
  const limit = Math.max(6, Math.min(params.limit ?? 24, 120));

  const dialectsRows = db
    .prepare(
      `SELECT code, name_fa, name_en, region, population_estimate, is_verified, word_count, notes
       FROM dialect_info_master ORDER BY word_count DESC`
    )
    .all() as Array<{
    code: string;
    name_fa: string;
    name_en: string;
    region: string;
    population_estimate: number;
    is_verified: number;
    word_count: number;
    notes: string;
  }>;

  const vocabCount = (db.prepare('SELECT COUNT(*) AS c FROM bandari_vocabulary_master').get() as { c: number }).c;
  const phraseCount = (db.prepare('SELECT COUNT(*) AS c FROM bandari_phrases_master').get() as { c: number }).c;
  const ftsCount = (db.prepare('SELECT COUNT(*) AS c FROM bandari_rag_fts').get() as { c: number }).c;
  const dialectCount = dialectsRows.length;

  const categories = db
    .prepare(
      `SELECT category_fa AS category, COUNT(*) AS count
       FROM bandari_vocabulary_master
       GROUP BY category_fa
       ORDER BY count DESC, category ASC`
    )
    .all() as Array<{ category: string; count: number }>;

  const vocabulary = searchBandariVocabularyDb({
    query: params.query,
    category: params.category,
    dialect: params.dialect,
    limit,
  });

  const phrases = searchBandariPhrasesDb(params.query ?? '', 20);

  const ftsBaseRows = db
    .prepare(
      `SELECT chunk_id, bandari_raw, bandari_normalized, persian_meaning, keywords
       FROM bandari_rag_fts WHERE chunk_id LIKE 'bnd_%' ORDER BY chunk_id ASC`
    )
    .all() as Array<{
    chunk_id: string;
    bandari_raw: string;
    bandari_normalized: string;
    persian_meaning: string;
    keywords: string;
  }>;

  const poeticAndMaritime: BandariFtsRecord[] = ftsBaseRows.map((r) => ({
    chunkId: r.chunk_id,
    bandariRaw: r.bandari_raw,
    bandariNormalized: r.bandari_normalized,
    persianMeaning: r.persian_meaning,
    keywords: r.keywords,
  }));

  // Build grounded quiz cards from actual SQLite vocabulary rows
  const quizPoolRows = db
    .prepare(
      `SELECT id, related_poi_id, word_bandari, phonetic_ipa, word_standard, definition, dialect_variant, dialect_code, category_fa, data_quality, source_reference
       FROM bandari_vocabulary_master
       WHERE LENGTH(word_standard) >= 2
       ORDER BY id ASC`
    )
    .all() as Array<Parameters<typeof rowToLexiconEntry>[0]>;

  const quizEntries = quizPoolRows.map(rowToLexiconEntry);
  const quizCards: DialectQuizCard[] = [];
  const step = Math.max(1, Math.floor(quizEntries.length / 8));

  for (let i = 0; i < quizEntries.length && quizCards.length < 8; i += step) {
    const target = quizEntries[i];
    const distractors: string[] = [];
    let offset = 13;
    while (distractors.length < 3 && offset < quizEntries.length) {
      const candidate = quizEntries[(i + offset) % quizEntries.length];
      if (
        candidate.shortMeaning !== target.shortMeaning &&
        !distractors.includes(candidate.shortMeaning)
      ) {
        distractors.push(candidate.shortMeaning);
      }
      offset += 17;
    }
    if (distractors.length === 3) {
      const insertPos = i % 4;
      const options = [...distractors];
      options.splice(insertPos, 0, target.shortMeaning);
      quizCards.push({
        id: `quiz_${target.id}`,
        word: target.word,
        pronunciation: target.pronunciation,
        category: target.category,
        dialect: target.dialect,
        correctMeaning: target.shortMeaning,
        options,
        description: target.description,
        source: target.source,
      });
    }
  }

  return {
    database: {
      engine: 'SQLite + FTS5 (node:sqlite)',
      file: DB_FILE_RELATIVE,
      schemaReference: 'hormozgan_master_full_schema',
      totalRows: vocabCount + phraseCount + ftsCount + dialectCount,
      tables: [
        { table: 'bandari_vocabulary_master', titleFa: 'واژگان جامع گویش بندری', rowCount: vocabCount },
        { table: 'bandari_phrases_master', titleFa: 'عبارات کاربردی و مسیریابی رانندگان', rowCount: phraseCount },
        { table: 'bandari_rag_fts', titleFa: 'شاخص جستجوی معنایی FTS5', rowCount: ftsCount },
        { table: 'dialect_info_master', titleFa: 'شناسنامه گویش‌های هرمزگان', rowCount: dialectCount },
      ],
    },
    dialects: dialectsRows.map((r) => ({
      code: r.code,
      nameFa: r.name_fa,
      nameEn: r.name_en,
      region: r.region,
      populationEstimate: r.population_estimate,
      isVerified: Boolean(r.is_verified),
      wordCount: r.word_count,
      notes: r.notes,
    })),
    categories,
    vocabularyTotal: vocabCount,
    vocabulary,
    phrases,
    poeticAndMaritime,
    quizCards,
  };
}
