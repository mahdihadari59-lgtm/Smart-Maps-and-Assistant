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
import {
  BANDAR_LENGEH_CAMERAS,
  BANDAR_LENGEH_CENTER,
  BANDAR_LENGEH_CORRIDORS,
  BANDAR_LENGEH_TRAFFIC_BILL,
  type BandarLengehBillArticle,
  type BandarLengehCamera,
  type BandarLengehCorridor,
  type LengehCongestionLevel,
  type LengehZoneType,
} from '../data/bandarLengehTrafficPlan.ts';
import {
  BANDAR_ABBAS_CAMERAS,
  BANDAR_ABBAS_CENTER,
  BANDAR_ABBAS_CORRIDORS,
  BANDAR_ABBAS_TRAFFIC_BILL,
} from '../data/bandarAbbasTrafficPlan.ts';
import {
  BANDAR_ABBAS_DIRECTORY_ENTRIES,
  type BandarAbbasDirectoryCategory,
  type BandarAbbasDirectoryEntry,
} from '../data/bandarAbbasDirectory.ts';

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

  // Bandar Lengeh Traffic Bill, Corridors, Cameras & Maintenance Metadata tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS traffic_corridors_master (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      city TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      zone_type TEXT NOT NULL,
      zone_label_fa TEXT NOT NULL,
      lanes INT NOT NULL,
      one_way INT NOT NULL,
      speed_limit_kmh INT NOT NULL,
      length_km REAL NOT NULL,
      peak_window_fa TEXT NOT NULL,
      heavy_vehicle_allowed INT NOT NULL,
      congestion_level TEXT NOT NULL,
      coords_json TEXT NOT NULL,
      regulation_note_fa TEXT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bandar_lengeh_traffic_bill (
      id TEXT PRIMARY KEY,
      article_number INT NOT NULL,
      title_fa TEXT NOT NULL,
      category_fa TEXT NOT NULL,
      summary_fa TEXT NOT NULL,
      enforcement_hours_fa TEXT NOT NULL,
      scope_fa TEXT NOT NULL,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bandar_lengeh_cameras (
      id TEXT PRIMARY KEY,
      name_fa TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      camera_type_fa TEXT NOT NULL,
      speed_limit_kmh INT NOT NULL,
      status TEXT NOT NULL,
      axis_code TEXT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bandar_abbas_traffic_bill (
      id TEXT PRIMARY KEY,
      article_number INT NOT NULL,
      title_fa TEXT NOT NULL,
      category_fa TEXT NOT NULL,
      summary_fa TEXT NOT NULL,
      enforcement_hours_fa TEXT NOT NULL,
      scope_fa TEXT NOT NULL,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bandar_abbas_cameras (
      id TEXT PRIMARY KEY,
      name_fa TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      camera_type_fa TEXT NOT NULL,
      speed_limit_kmh INT NOT NULL,
      status TEXT NOT NULL,
      axis_code TEXT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bandar_abbas_directory (
      id TEXT PRIMARY KEY,
      name_fa TEXT NOT NULL,
      category TEXT NOT NULL,
      category_label_fa TEXT NOT NULL,
      specialty_fa TEXT NOT NULL,
      district_fa TEXT NOT NULL,
      address_fa TEXT NOT NULL,
      phone TEXT NOT NULL,
      hours_fa TEXT NOT NULL,
      scale_fa TEXT NOT NULL,
      amenities_json TEXT NOT NULL,
      description_fa TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      city TEXT NOT NULL,
      verified INT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE TABLE IF NOT EXISTS db_maintenance_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at NUM NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_vocab_dialect ON bandari_vocabulary_master (dialect_code);
    CREATE INDEX IF NOT EXISTS idx_vocab_category ON bandari_vocabulary_master (category_fa);
    CREATE INDEX IF NOT EXISTS idx_vocab_word ON bandari_vocabulary_master (word_bandari);
    CREATE INDEX IF NOT EXISTS idx_phrases_dialect ON bandari_phrases_master (dialect_code);
    CREATE INDEX IF NOT EXISTS idx_phrases_category ON bandari_phrases_master (category);
    CREATE INDEX IF NOT EXISTS idx_corridors_city ON traffic_corridors_master (city);
    CREATE INDEX IF NOT EXISTS idx_corridors_zone ON traffic_corridors_master (zone_type);
    CREATE INDEX IF NOT EXISTS idx_bl_bill_article ON bandar_lengeh_traffic_bill (article_number);
    CREATE INDEX IF NOT EXISTS idx_bl_cams_axis ON bandar_lengeh_cameras (axis_code);
    CREATE INDEX IF NOT EXISTS idx_ba_bill_article ON bandar_abbas_traffic_bill (article_number);
    CREATE INDEX IF NOT EXISTS idx_ba_cams_axis ON bandar_abbas_cameras (axis_code);
    CREATE INDEX IF NOT EXISTS idx_ba_dir_category ON bandar_abbas_directory (category);
    CREATE INDEX IF NOT EXISTS idx_ba_dir_specialty ON bandar_abbas_directory (specialty_fa);
    CREATE INDEX IF NOT EXISTS idx_ba_dir_city ON bandar_abbas_directory (city);
  `);

  seedBandarLengehTrafficTables(db, nowTs);
  seedBandarAbbasCountyTables(db, nowTs);
}

function seedBandarLengehTrafficTables(db: DatabaseSync, nowTs: number) {
  const corCount = (
    db
      .prepare('SELECT COUNT(*) AS cnt FROM traffic_corridors_master WHERE city = ?')
      .get('بندر لنگه') as { cnt: number }
  ).cnt;
  if (corCount < BANDAR_LENGEH_CORRIDORS.length) {
    const upsertCorridor = db.prepare(`
      INSERT INTO traffic_corridors_master (
        id, code, city, name_fa, zone_type, zone_label_fa, lanes, one_way,
        speed_limit_kmh, length_km, peak_window_fa, heavy_vehicle_allowed,
        congestion_level, coords_json, regulation_note_fa, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name_fa = excluded.name_fa,
        zone_type = excluded.zone_type,
        zone_label_fa = excluded.zone_label_fa,
        lanes = excluded.lanes,
        one_way = excluded.one_way,
        speed_limit_kmh = excluded.speed_limit_kmh,
        length_km = excluded.length_km,
        peak_window_fa = excluded.peak_window_fa,
        heavy_vehicle_allowed = excluded.heavy_vehicle_allowed,
        congestion_level = excluded.congestion_level,
        coords_json = excluded.coords_json,
        regulation_note_fa = excluded.regulation_note_fa,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const c of BANDAR_LENGEH_CORRIDORS) {
        upsertCorridor.run(
          c.id,
          c.code,
          'بندر لنگه',
          c.nameFa,
          c.zoneType,
          c.zoneLabelFa,
          c.lanes,
          c.oneWay ? 1 : 0,
          c.speedLimitKmh,
          c.lengthKm,
          c.peakWindowFa,
          c.heavyVehicleAllowed ? 1 : 0,
          c.congestionLevel,
          JSON.stringify(c.coords),
          c.regulationNoteFa,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const billCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM bandar_lengeh_traffic_bill').get() as { cnt: number }
  ).cnt;
  if (billCount < BANDAR_LENGEH_TRAFFIC_BILL.length) {
    const upsertBill = db.prepare(`
      INSERT INTO bandar_lengeh_traffic_bill (
        id, article_number, title_fa, category_fa, summary_fa,
        enforcement_hours_fa, scope_fa, priority, status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        article_number = excluded.article_number,
        title_fa = excluded.title_fa,
        category_fa = excluded.category_fa,
        summary_fa = excluded.summary_fa,
        enforcement_hours_fa = excluded.enforcement_hours_fa,
        scope_fa = excluded.scope_fa,
        priority = excluded.priority,
        status = excluded.status,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const art of BANDAR_LENGEH_TRAFFIC_BILL) {
        upsertBill.run(
          art.id,
          art.articleNumber,
          art.titleFa,
          art.categoryFa,
          art.summaryFa,
          art.enforcementHoursFa,
          art.scopeFa,
          art.priority,
          art.status,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const camCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM bandar_lengeh_cameras').get() as { cnt: number }
  ).cnt;
  if (camCount < BANDAR_LENGEH_CAMERAS.length) {
    const upsertCam = db.prepare(`
      INSERT INTO bandar_lengeh_cameras (
        id, name_fa, lat, lon, camera_type_fa, speed_limit_kmh, status, axis_code, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name_fa = excluded.name_fa,
        lat = excluded.lat,
        lon = excluded.lon,
        camera_type_fa = excluded.camera_type_fa,
        speed_limit_kmh = excluded.speed_limit_kmh,
        status = excluded.status,
        axis_code = excluded.axis_code,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const cam of BANDAR_LENGEH_CAMERAS) {
        upsertCam.run(
          cam.id,
          cam.nameFa,
          cam.lat,
          cam.lon,
          cam.cameraTypeFa,
          cam.speedLimitKmh,
          cam.status,
          cam.axisCode,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // Index Bandar Lengeh traffic bill articles into FTS5 once so local RAG retrieves them
  const ftsBillCnt = (
    db.prepare("SELECT COUNT(*) AS cnt FROM bandari_rag_fts WHERE chunk_id LIKE 'bl_bill_%'").get() as {
      cnt: number;
    }
  ).cnt;
  if (ftsBillCnt < BANDAR_LENGEH_TRAFFIC_BILL.length) {
    db.prepare("DELETE FROM bandari_rag_fts WHERE chunk_id LIKE 'bl_bill_%'").run();
    const insertFts = db.prepare(`
      INSERT INTO bandari_rag_fts (chunk_id, bandari_raw, bandari_normalized, persian_meaning, keywords)
      VALUES (?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const art of BANDAR_LENGEH_TRAFFIC_BILL) {
        insertFts.run(
          `bl_bill_${art.id}`,
          `ماده ${art.articleNumber} لایحه ترافیکی بندرلنگه — ${art.titleFa}`,
          normalizePersianText(`بندرلنگه ترافیک ${art.titleFa} ${art.scopeFa}`),
          art.summaryFa,
          normalizePersianText(`بندرلنگه لایحه ترافیک ${art.categoryFa} ${art.scopeFa} ${art.enforcementHoursFa}`)
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}

function seedBandarAbbasCountyTables(db: DatabaseSync, nowTs: number) {
  const corCount = (
    db
      .prepare('SELECT COUNT(*) AS cnt FROM traffic_corridors_master WHERE city = ?')
      .get('بندرعباس') as { cnt: number }
  ).cnt;
  if (corCount < BANDAR_ABBAS_CORRIDORS.length) {
    const upsertCorridor = db.prepare(`
      INSERT INTO traffic_corridors_master (
        id, code, city, name_fa, zone_type, zone_label_fa, lanes, one_way,
        speed_limit_kmh, length_km, peak_window_fa, heavy_vehicle_allowed,
        congestion_level, coords_json, regulation_note_fa, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name_fa = excluded.name_fa,
        zone_type = excluded.zone_type,
        zone_label_fa = excluded.zone_label_fa,
        lanes = excluded.lanes,
        one_way = excluded.one_way,
        speed_limit_kmh = excluded.speed_limit_kmh,
        length_km = excluded.length_km,
        peak_window_fa = excluded.peak_window_fa,
        heavy_vehicle_allowed = excluded.heavy_vehicle_allowed,
        congestion_level = excluded.congestion_level,
        coords_json = excluded.coords_json,
        regulation_note_fa = excluded.regulation_note_fa,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const c of BANDAR_ABBAS_CORRIDORS) {
        upsertCorridor.run(
          c.id,
          c.code,
          'بندرعباس',
          c.nameFa,
          c.zoneType,
          c.zoneLabelFa,
          c.lanes,
          c.oneWay ? 1 : 0,
          c.speedLimitKmh,
          c.lengthKm,
          c.peakWindowFa,
          c.heavyVehicleAllowed ? 1 : 0,
          c.congestionLevel,
          JSON.stringify(c.coords),
          c.regulationNoteFa,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const billCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM bandar_abbas_traffic_bill').get() as { cnt: number }
  ).cnt;
  if (billCount < BANDAR_ABBAS_TRAFFIC_BILL.length) {
    const upsertBill = db.prepare(`
      INSERT INTO bandar_abbas_traffic_bill (
        id, article_number, title_fa, category_fa, summary_fa,
        enforcement_hours_fa, scope_fa, priority, status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        article_number = excluded.article_number,
        title_fa = excluded.title_fa,
        category_fa = excluded.category_fa,
        summary_fa = excluded.summary_fa,
        enforcement_hours_fa = excluded.enforcement_hours_fa,
        scope_fa = excluded.scope_fa,
        priority = excluded.priority,
        status = excluded.status,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const art of BANDAR_ABBAS_TRAFFIC_BILL) {
        upsertBill.run(
          art.id,
          art.articleNumber,
          art.titleFa,
          art.categoryFa,
          art.summaryFa,
          art.enforcementHoursFa,
          art.scopeFa,
          art.priority,
          art.status,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const camCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM bandar_abbas_cameras').get() as { cnt: number }
  ).cnt;
  if (camCount < BANDAR_ABBAS_CAMERAS.length) {
    const upsertCam = db.prepare(`
      INSERT INTO bandar_abbas_cameras (
        id, name_fa, lat, lon, camera_type_fa, speed_limit_kmh, status, axis_code, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name_fa = excluded.name_fa,
        lat = excluded.lat,
        lon = excluded.lon,
        camera_type_fa = excluded.camera_type_fa,
        speed_limit_kmh = excluded.speed_limit_kmh,
        status = excluded.status,
        axis_code = excluded.axis_code,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const cam of BANDAR_ABBAS_CAMERAS) {
        upsertCam.run(
          cam.id,
          cam.nameFa,
          cam.lat,
          cam.lon,
          cam.cameraTypeFa,
          cam.speedLimitKmh,
          cam.status,
          cam.axisCode,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const dirCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM bandar_abbas_directory').get() as { cnt: number }
  ).cnt;
  if (dirCount < BANDAR_ABBAS_DIRECTORY_ENTRIES.length) {
    const upsertDir = db.prepare(`
      INSERT INTO bandar_abbas_directory (
        id, name_fa, category, category_label_fa, specialty_fa, district_fa,
        address_fa, phone, hours_fa, scale_fa, amenities_json, description_fa,
        lat, lon, city, verified, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name_fa = excluded.name_fa,
        category = excluded.category,
        category_label_fa = excluded.category_label_fa,
        specialty_fa = excluded.specialty_fa,
        district_fa = excluded.district_fa,
        address_fa = excluded.address_fa,
        phone = excluded.phone,
        hours_fa = excluded.hours_fa,
        scale_fa = excluded.scale_fa,
        amenities_json = excluded.amenities_json,
        description_fa = excluded.description_fa,
        lat = excluded.lat,
        lon = excluded.lon,
        city = excluded.city,
        verified = excluded.verified,
        updated_at = excluded.updated_at
    `);
    db.exec('BEGIN');
    try {
      for (const item of BANDAR_ABBAS_DIRECTORY_ENTRIES) {
        upsertDir.run(
          item.id,
          item.nameFa,
          item.category,
          item.categoryLabelFa,
          item.specialtyFa,
          item.districtFa,
          item.addressFa,
          item.phone,
          item.hoursFa,
          item.scaleFa,
          JSON.stringify(item.amenitiesFa),
          item.descriptionFa,
          item.lat,
          item.lon,
          item.city,
          item.verified ? 1 : 0,
          nowTs
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // Index Bandar Abbas traffic bill articles into FTS5
  const ftsBillCnt = (
    db.prepare("SELECT COUNT(*) AS cnt FROM bandari_rag_fts WHERE chunk_id LIKE 'ba_bill_%'").get() as {
      cnt: number;
    }
  ).cnt;
  if (ftsBillCnt < BANDAR_ABBAS_TRAFFIC_BILL.length) {
    db.prepare("DELETE FROM bandari_rag_fts WHERE chunk_id LIKE 'ba_bill_%'").run();
    const insertFts = db.prepare(`
      INSERT INTO bandari_rag_fts (chunk_id, bandari_raw, bandari_normalized, persian_meaning, keywords)
      VALUES (?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const art of BANDAR_ABBAS_TRAFFIC_BILL) {
        insertFts.run(
          `ba_bill_${art.id}`,
          `ماده ${art.articleNumber} لایحه ترافیکی بندرعباس — ${art.titleFa}`,
          normalizePersianText(`بندرعباس ترافیک ${art.titleFa} ${art.scopeFa}`),
          art.summaryFa,
          normalizePersianText(`بندرعباس لایحه ترافیک ${art.categoryFa} ${art.scopeFa} ${art.enforcementHoursFa}`)
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // Index Bandar Abbas directory entries (hospitals, doctors, stores, businesses) into FTS5
  const ftsDirCnt = (
    db.prepare("SELECT COUNT(*) AS cnt FROM bandari_rag_fts WHERE chunk_id LIKE 'ba_dir_%'").get() as {
      cnt: number;
    }
  ).cnt;
  if (ftsDirCnt < BANDAR_ABBAS_DIRECTORY_ENTRIES.length) {
    db.prepare("DELETE FROM bandari_rag_fts WHERE chunk_id LIKE 'ba_dir_%'").run();
    const insertFts = db.prepare(`
      INSERT INTO bandari_rag_fts (chunk_id, bandari_raw, bandari_normalized, persian_meaning, keywords)
      VALUES (?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const item of BANDAR_ABBAS_DIRECTORY_ENTRIES) {
        insertFts.run(
          `ba_dir_${item.id}`,
          `${item.nameFa} — ${item.categoryLabelFa} (بندرعباس)`,
          normalizePersianText(`بندرعباس ${item.nameFa} ${item.specialtyFa} ${item.districtFa} ${item.addressFa}`),
          `${item.descriptionFa} | نشانی: ${item.addressFa}${item.phone ? ` | تماس: ${item.phone}` : ''}`,
          normalizePersianText(
            `بندرعباس ${item.categoryLabelFa} ${item.specialtyFa} ${item.amenitiesFa.join(' ')}`
          )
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

export interface BandarLengehTrafficDbPayload {
  source: 'sqlite';
  schemaTable: string;
  center: typeof BANDAR_LENGEH_CENTER;
  corridors: BandarLengehCorridor[];
  billArticles: BandarLengehBillArticle[];
  cameras: BandarLengehCamera[];
  summary: {
    corridorCount: number;
    articleCount: number;
    cameraCount: number;
    totalLengthKm: number;
    restrictedCount: number;
    lastUpdatedAt: string;
  };
}

export function getBandarLengehTrafficFromDb(): BandarLengehTrafficDbPayload {
  const db = getDialectDb();
  const corRows = db
    .prepare(
      `SELECT id, code, name_fa, zone_type, zone_label_fa, lanes, one_way,
              speed_limit_kmh, length_km, peak_window_fa, heavy_vehicle_allowed,
              congestion_level, coords_json, regulation_note_fa, updated_at
       FROM traffic_corridors_master
       WHERE city = ?
       ORDER BY code ASC`
    )
    .all('بندر لنگه') as Array<{
    id: string;
    code: string;
    name_fa: string;
    zone_type: string;
    zone_label_fa: string;
    lanes: number;
    one_way: number;
    speed_limit_kmh: number;
    length_km: number;
    peak_window_fa: string;
    heavy_vehicle_allowed: number;
    congestion_level: string;
    coords_json: string;
    regulation_note_fa: string;
    updated_at: number;
  }>;

  const billRows = db
    .prepare(
      `SELECT id, article_number, title_fa, category_fa, summary_fa,
              enforcement_hours_fa, scope_fa, priority, status, updated_at
       FROM bandar_lengeh_traffic_bill
       ORDER BY article_number ASC`
    )
    .all() as Array<{
    id: string;
    article_number: number;
    title_fa: string;
    category_fa: string;
    summary_fa: string;
    enforcement_hours_fa: string;
    scope_fa: string;
    priority: string;
    status: string;
    updated_at: number;
  }>;

  const camRows = db
    .prepare(
      `SELECT id, name_fa, lat, lon, camera_type_fa, speed_limit_kmh, status, axis_code, updated_at
       FROM bandar_lengeh_cameras
       ORDER BY id ASC`
    )
    .all() as Array<{
    id: string;
    name_fa: string;
    lat: number;
    lon: number;
    camera_type_fa: string;
    speed_limit_kmh: number;
    status: string;
    axis_code: string;
    updated_at: number;
  }>;

  const corridors: BandarLengehCorridor[] = corRows.map((r) => {
    let parsedCoords: Array<[number, number]> = [];
    try {
      const raw = JSON.parse(r.coords_json);
      if (Array.isArray(raw)) {
        parsedCoords = raw.filter(
          (p): p is [number, number] =>
            Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number'
        );
      }
    } catch {
      parsedCoords = [];
    }
    return {
      id: r.id,
      code: r.code,
      nameFa: r.name_fa,
      zoneType: r.zone_type as LengehZoneType,
      zoneLabelFa: r.zone_label_fa,
      lanes: r.lanes,
      oneWay: Boolean(r.one_way),
      speedLimitKmh: r.speed_limit_kmh,
      lengthKm: r.length_km,
      peakWindowFa: r.peak_window_fa,
      heavyVehicleAllowed: Boolean(r.heavy_vehicle_allowed),
      congestionLevel: r.congestion_level as LengehCongestionLevel,
      coords: parsedCoords,
      regulationNoteFa: r.regulation_note_fa,
    };
  });

  const billArticles: BandarLengehBillArticle[] = billRows.map((r) => ({
    id: r.id,
    articleNumber: r.article_number,
    titleFa: r.title_fa,
    categoryFa: r.category_fa,
    summaryFa: r.summary_fa,
    enforcementHoursFa: r.enforcement_hours_fa,
    scopeFa: r.scope_fa,
    priority: r.priority as BandarLengehBillArticle['priority'],
    status: r.status as BandarLengehBillArticle['status'],
  }));

  const cameras: BandarLengehCamera[] = camRows.map((r) => ({
    id: r.id,
    nameFa: r.name_fa,
    lat: r.lat,
    lon: r.lon,
    cameraTypeFa: r.camera_type_fa,
    speedLimitKmh: r.speed_limit_kmh,
    status: r.status === 'caution' ? 'caution' : 'online',
    axisCode: r.axis_code,
  }));

  const maxUpdated = Math.max(
    0,
    ...corRows.map((r) => r.updated_at || 0),
    ...billRows.map((r) => r.updated_at || 0),
    ...camRows.map((r) => r.updated_at || 0)
  );

  return {
    source: 'sqlite',
    schemaTable: 'bandar_lengeh_traffic_bill + traffic_corridors_master',
    center: BANDAR_LENGEH_CENTER,
    corridors,
    billArticles,
    cameras,
    summary: {
      corridorCount: corridors.length,
      articleCount: billArticles.length,
      cameraCount: cameras.length,
      totalLengthKm: Number(corridors.reduce((acc, c) => acc + c.lengthKm, 0).toFixed(1)),
      restrictedCount: corridors.filter((c) => !c.heavyVehicleAllowed || c.oneWay).length,
      lastUpdatedAt: maxUpdated ? new Date(maxUpdated).toISOString() : new Date().toISOString(),
    },
  };
}

export interface BandarAbbasTrafficDbPayload {
  source: 'sqlite';
  schemaTable: string;
  center: typeof BANDAR_ABBAS_CENTER;
  corridors: BandarLengehCorridor[];
  billArticles: BandarLengehBillArticle[];
  cameras: BandarLengehCamera[];
  summary: {
    corridorCount: number;
    articleCount: number;
    cameraCount: number;
    totalLengthKm: number;
    restrictedCount: number;
    lastUpdatedAt: string;
  };
}

export function getBandarAbbasTrafficFromDb(): BandarAbbasTrafficDbPayload {
  const db = getDialectDb();
  const corRows = db
    .prepare(
      `SELECT id, code, name_fa, zone_type, zone_label_fa, lanes, one_way,
              speed_limit_kmh, length_km, peak_window_fa, heavy_vehicle_allowed,
              congestion_level, coords_json, regulation_note_fa, updated_at
       FROM traffic_corridors_master
       WHERE city = ?
       ORDER BY code ASC`
    )
    .all('بندرعباس') as Array<{
    id: string;
    code: string;
    name_fa: string;
    zone_type: string;
    zone_label_fa: string;
    lanes: number;
    one_way: number;
    speed_limit_kmh: number;
    length_km: number;
    peak_window_fa: string;
    heavy_vehicle_allowed: number;
    congestion_level: string;
    coords_json: string;
    regulation_note_fa: string;
    updated_at: number;
  }>;

  const billRows = db
    .prepare(
      `SELECT id, article_number, title_fa, category_fa, summary_fa,
              enforcement_hours_fa, scope_fa, priority, status, updated_at
       FROM bandar_abbas_traffic_bill
       ORDER BY article_number ASC`
    )
    .all() as Array<{
    id: string;
    article_number: number;
    title_fa: string;
    category_fa: string;
    summary_fa: string;
    enforcement_hours_fa: string;
    scope_fa: string;
    priority: string;
    status: string;
    updated_at: number;
  }>;

  const camRows = db
    .prepare(
      `SELECT id, name_fa, lat, lon, camera_type_fa, speed_limit_kmh, status, axis_code, updated_at
       FROM bandar_abbas_cameras
       ORDER BY id ASC`
    )
    .all() as Array<{
    id: string;
    name_fa: string;
    lat: number;
    lon: number;
    camera_type_fa: string;
    speed_limit_kmh: number;
    status: string;
    axis_code: string;
    updated_at: number;
  }>;

  const corridors: BandarLengehCorridor[] = corRows.map((r) => {
    let parsedCoords: Array<[number, number]> = [];
    try {
      const raw = JSON.parse(r.coords_json);
      if (Array.isArray(raw)) {
        parsedCoords = raw.filter(
          (p): p is [number, number] =>
            Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number'
        );
      }
    } catch {
      parsedCoords = [];
    }
    return {
      id: r.id,
      code: r.code,
      nameFa: r.name_fa,
      zoneType: r.zone_type as LengehZoneType,
      zoneLabelFa: r.zone_label_fa,
      lanes: r.lanes,
      oneWay: Boolean(r.one_way),
      speedLimitKmh: r.speed_limit_kmh,
      lengthKm: r.length_km,
      peakWindowFa: r.peak_window_fa,
      heavyVehicleAllowed: Boolean(r.heavy_vehicle_allowed),
      congestionLevel: r.congestion_level as LengehCongestionLevel,
      coords: parsedCoords,
      regulationNoteFa: r.regulation_note_fa,
    };
  });

  const billArticles: BandarLengehBillArticle[] = billRows.map((r) => ({
    id: r.id,
    articleNumber: r.article_number,
    titleFa: r.title_fa,
    categoryFa: r.category_fa,
    summaryFa: r.summary_fa,
    enforcementHoursFa: r.enforcement_hours_fa,
    scopeFa: r.scope_fa,
    priority: r.priority as BandarLengehBillArticle['priority'],
    status: r.status as BandarLengehBillArticle['status'],
  }));

  const cameras: BandarLengehCamera[] = camRows.map((r) => ({
    id: r.id,
    nameFa: r.name_fa,
    lat: r.lat,
    lon: r.lon,
    cameraTypeFa: r.camera_type_fa,
    speedLimitKmh: r.speed_limit_kmh,
    status: r.status === 'caution' ? 'caution' : 'online',
    axisCode: r.axis_code,
  }));

  const maxUpdated = Math.max(
    0,
    ...corRows.map((r) => r.updated_at || 0),
    ...billRows.map((r) => r.updated_at || 0),
    ...camRows.map((r) => r.updated_at || 0)
  );

  return {
    source: 'sqlite',
    schemaTable: 'bandar_abbas_traffic_bill + traffic_corridors_master',
    center: BANDAR_ABBAS_CENTER,
    corridors,
    billArticles,
    cameras,
    summary: {
      corridorCount: corridors.length,
      articleCount: billArticles.length,
      cameraCount: cameras.length,
      totalLengthKm: Number(corridors.reduce((acc, c) => acc + c.lengthKm, 0).toFixed(1)),
      restrictedCount: corridors.filter((c) => !c.heavyVehicleAllowed || c.oneWay).length,
      lastUpdatedAt: maxUpdated ? new Date(maxUpdated).toISOString() : new Date().toISOString(),
    },
  };
}

export interface BandarAbbasDirectorySummary {
  totalEntries: number;
  hospitalsCount: number;
  clinicsCount: number;
  doctorsCount: number;
  pharmaciesCount: number;
  dentalCount: number;
  medicalBuildingsCount: number;
  storesCount: number;
  bazaarsCount: number;
  hotelsCount: number;
  restaurantsCount: number;
  businessesCount: number;
  lastUpdatedAt: string;
}

export interface BandarAbbasDirectoryDbPayload {
  source: 'sqlite';
  schemaTable: 'bandar_abbas_directory';
  entries: BandarAbbasDirectoryEntry[];
  specialties: string[];
  summary: BandarAbbasDirectorySummary;
}

export function getBandarAbbasDirectoryFromDb(filters?: {
  category?: string;
  specialty?: string;
  q?: string;
}): BandarAbbasDirectoryDbPayload {
  const db = getDialectDb();
  const rows = db
    .prepare(
      `SELECT id, name_fa, category, category_label_fa, specialty_fa, district_fa,
              address_fa, phone, hours_fa, scale_fa, amenities_json, description_fa,
              lat, lon, city, verified, updated_at
       FROM bandar_abbas_directory
       ORDER BY category ASC, name_fa ASC`
    )
    .all() as Array<{
    id: string;
    name_fa: string;
    category: string;
    category_label_fa: string;
    specialty_fa: string;
    district_fa: string;
    address_fa: string;
    phone: string;
    hours_fa: string;
    scale_fa: string;
    amenities_json: string;
    description_fa: string;
    lat: number;
    lon: number;
    city: string;
    verified: number;
    updated_at: number;
  }>;

  const allEntries: BandarAbbasDirectoryEntry[] = rows.map((r) => {
    let amenitiesFa: string[] = [];
    try {
      const parsed = JSON.parse(r.amenities_json);
      if (Array.isArray(parsed)) {
        amenitiesFa = parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      amenitiesFa = [];
    }
    return {
      id: r.id,
      nameFa: r.name_fa,
      category: r.category as BandarAbbasDirectoryCategory,
      categoryLabelFa: r.category_label_fa,
      specialtyFa: r.specialty_fa,
      districtFa: r.district_fa,
      addressFa: r.address_fa,
      phone: r.phone,
      hoursFa: r.hours_fa,
      scaleFa: r.scale_fa,
      amenitiesFa,
      descriptionFa: r.description_fa,
      lat: r.lat,
      lon: r.lon,
      city: 'بندرعباس',
      verified: Boolean(r.verified),
    };
  });

  const maxUpdated = Math.max(0, ...rows.map((r) => r.updated_at || 0));
  const summary: BandarAbbasDirectorySummary = {
    totalEntries: allEntries.length,
    hospitalsCount: allEntries.filter((e) => e.category === 'hospital').length,
    clinicsCount: allEntries.filter((e) => e.category === 'clinic').length,
    doctorsCount: allEntries.filter((e) => e.category === 'doctor').length,
    pharmaciesCount: allEntries.filter((e) => e.category === 'pharmacy').length,
    dentalCount: allEntries.filter((e) => e.category === 'dental').length,
    medicalBuildingsCount: allEntries.filter((e) => e.category === 'medical_building').length,
    storesCount: allEntries.filter((e) => e.category === 'store').length,
    bazaarsCount: allEntries.filter((e) => e.category === 'bazaar').length,
    hotelsCount: allEntries.filter((e) => e.category === 'hotel').length,
    restaurantsCount: allEntries.filter((e) => e.category === 'restaurant').length,
    businessesCount: allEntries.filter((e) => e.category === 'business').length,
    lastUpdatedAt: maxUpdated ? new Date(maxUpdated).toISOString() : new Date().toISOString(),
  };

  const specialties = Array.from(
    new Set(allEntries.filter((e) => e.category === 'doctor').map((e) => e.specialtyFa))
  );

  const catFilter = (filters?.category ?? '').trim();
  const specFilter = (filters?.specialty ?? '').trim();
  const qNorm = normalizePersianText((filters?.q ?? '').trim());

  const filtered = allEntries.filter((item) => {
    if (catFilter && catFilter !== 'all' && item.category !== catFilter) return false;
    if (specFilter && specFilter !== 'all' && item.specialtyFa !== specFilter) return false;
    if (!qNorm) return true;
    const hay = normalizePersianText(
      `${item.nameFa} ${item.categoryLabelFa} ${item.specialtyFa} ${item.districtFa} ${item.addressFa} ${item.descriptionFa} ${item.amenitiesFa.join(' ')}`
    );
    return hay.includes(qNorm);
  });

  return {
    source: 'sqlite',
    schemaTable: 'bandar_abbas_directory',
    entries: filtered,
    specialties,
    summary,
  };
}

export interface SqliteDiagnostics {
  engine: string;
  file: string;
  fileSizeBytes: number;
  journalMode: string;
  integrityCheck: string;
  lastOptimizedAt: string | null;
  indexCount: number;
  indexes: string[];
  tables: Array<{ name: string; titleFa: string; rowCount: number; indexed: boolean }>;
  totalRows: number;
}

export function getSqliteDiagnostics(): SqliteDiagnostics {
  const db = getDialectDb();
  const journalRow = db.prepare('PRAGMA journal_mode').get() as { journal_mode?: string } | undefined;
  const checkRow = db.prepare('PRAGMA quick_check').get() as { quick_check?: string } | undefined;
  const indexRows = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name"
    )
    .all() as Array<{ name: string }>;
  const lastOptRow = db
    .prepare("SELECT value FROM db_maintenance_meta WHERE key = 'last_optimized_at'")
    .get() as { value?: string } | undefined;

  const tableSpecs = [
    { name: 'bandari_vocabulary_master', titleFa: 'واژگان جامع گویش بندری', indexed: true },
    { name: 'bandari_phrases_master', titleFa: 'عبارات کاربردی و مسیریابی رانندگان', indexed: true },
    { name: 'bandari_rag_fts', titleFa: 'شاخص جستجوی تمام‌متن FTS5 (بندرلنگه و بندرعباس)', indexed: true },
    { name: 'dialect_info_master', titleFa: 'شناسنامه گویش‌های هرمزگان', indexed: false },
    { name: 'traffic_corridors_master', titleFa: 'محورها و لایه ترافیکی بندرلنگه و بندرعباس', indexed: true },
    { name: 'bandar_lengeh_traffic_bill', titleFa: 'مواد لایحه ترافیکی بندرلنگه', indexed: true },
    { name: 'bandar_lengeh_cameras', titleFa: 'دوربین‌های هوشمند بندرلنگه', indexed: true },
    { name: 'bandar_abbas_directory', titleFa: 'دایرکتوری جامع شهرستان بندرعباس (پزشکان، بیمارستان‌ها، فروشگاه‌ها و کسب‌وکارها)', indexed: true },
    { name: 'bandar_abbas_traffic_bill', titleFa: 'مواد لایحه ترافیکی بندرعباس', indexed: true },
    { name: 'bandar_abbas_cameras', titleFa: 'دوربین‌های هوشمند بندرعباس', indexed: true },
  ];

  const tables = tableSpecs.map((spec) => {
    const cnt = (
      db.prepare(`SELECT COUNT(*) AS c FROM "${spec.name}"`).get() as { c: number }
    ).c;
    return {
      name: spec.name,
      titleFa: spec.titleFa,
      rowCount: cnt,
      indexed: spec.indexed,
    };
  });

  let fileSizeBytes = 0;
  try {
    fileSizeBytes = fs.statSync(DB_FILE_PATH).size;
  } catch {
    fileSizeBytes = 0;
  }

  return {
    engine: 'SQLite + FTS5 (node:sqlite)',
    file: DB_FILE_RELATIVE,
    fileSizeBytes,
    journalMode: (journalRow?.journal_mode || 'wal').toUpperCase(),
    integrityCheck: checkRow?.quick_check || 'ok',
    lastOptimizedAt: lastOptRow?.value ?? null,
    indexCount: indexRows.length,
    indexes: indexRows.map((r) => r.name),
    tables,
    totalRows: tables.reduce((acc, t) => acc + t.rowCount, 0),
  };
}

export function syncAndOptimizeSqliteDb(): {
  diagnostics: SqliteDiagnostics;
  optimizedAt: string;
} {
  const db = getDialectDb();
  const nowTs = Date.now();
  const nowIso = new Date(nowTs).toISOString();

  // Re-sync Bandar Lengeh and Bandar Abbas county tables & FTS entries idempotently
  seedBandarLengehTrafficTables(db, nowTs);
  seedBandarAbbasCountyTables(db, nowTs);

  // Optimize FTS5 index, gather planner statistics, and run passive WAL checkpoint
  try {
    db.exec("INSERT INTO bandari_rag_fts(bandari_rag_fts) VALUES('optimize')");
  } catch {
    // Non-fatal if FTS table is empty or read-only
  }
  db.exec('ANALYZE');
  db.exec('PRAGMA optimize');
  try {
    db.exec('PRAGMA wal_checkpoint(PASSIVE)');
  } catch {
    // Non-fatal
  }

  db.prepare(`
    INSERT INTO db_maintenance_meta (key, value, updated_at)
    VALUES ('last_optimized_at', ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `).run(nowIso, nowTs);

  return {
    diagnostics: getSqliteDiagnostics(),
    optimizedAt: nowIso,
  };
}

