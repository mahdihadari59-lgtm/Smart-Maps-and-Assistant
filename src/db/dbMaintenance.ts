/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { and, eq, inArray, sql } from 'drizzle-orm';
import { createPool, db } from './index.ts';
import { geoRecords } from './schema.ts';
import { BANDAR_LENGEH_SEED_POIS } from '../data/bandarLengehTrafficPlan.ts';
import { BANDAR_ABBAS_SEED_POIS } from '../data/bandarAbbasTrafficPlan.ts';

export interface PostgresDiagnostics {
  connected: boolean;
  engine: string;
  tables: Array<{ name: string; titleFa: string; rowCount: number }>;
  totalRows: number;
  indexCount: number;
  indexes: string[];
  bandarLengehPoiCount: number;
  bandarAbbasPoiCount: number;
  lastError: string | null;
}

const PG_TABLE_LABELS: Record<string, string> = {
  geo_records: 'نقاط جغرافیایی و مکان‌های هرمزگان',
  enrichment_logs: 'تاریخچه غنی‌سازی داده‌های مکانی',
  users: 'حساب‌های کاربری احراز هویت‌شده',
};

export async function getPostgresDiagnostics(): Promise<PostgresDiagnostics> {
  if (!process.env.SQL_HOST || !process.env.SQL_DB_NAME) {
    return {
      connected: false,
      engine: 'PostgreSQL (Drizzle ORM)',
      tables: [],
      totalRows: 0,
      indexCount: 0,
      indexes: [],
      bandarLengehPoiCount: 0,
      bandarAbbasPoiCount: 0,
      lastError: null,
    };
  }

  const pool = createPool();
  try {
    const geoCntRes = await pool.query<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM geo_records'
    );
    const logCntRes = await pool.query<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM enrichment_logs'
    );
    const userCntRes = await pool.query<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM users'
    );
    const blCntRes = await pool.query<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM geo_records WHERE city = $1',
      ['بندر لنگه']
    );
    const baCntRes = await pool.query<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM geo_records WHERE city = $1',
      ['بندرعباس']
    );
    const idxRes = await pool.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public' ORDER BY indexname"
    );

    const tables = [
      {
        name: 'geo_records',
        titleFa: PG_TABLE_LABELS.geo_records,
        rowCount: geoCntRes.rows[0]?.cnt ?? 0,
      },
      {
        name: 'enrichment_logs',
        titleFa: PG_TABLE_LABELS.enrichment_logs,
        rowCount: logCntRes.rows[0]?.cnt ?? 0,
      },
      {
        name: 'users',
        titleFa: PG_TABLE_LABELS.users,
        rowCount: userCntRes.rows[0]?.cnt ?? 0,
      },
    ];

    const indexes = idxRes.rows.map((r) => r.indexname);

    return {
      connected: true,
      engine: 'PostgreSQL (Drizzle ORM)',
      tables,
      totalRows: tables.reduce((acc, t) => acc + t.rowCount, 0),
      indexCount: indexes.length,
      indexes,
      bandarLengehPoiCount: blCntRes.rows[0]?.cnt ?? 0,
      bandarAbbasPoiCount: baCntRes.rows[0]?.cnt ?? 0,
      lastError: null,
    };
  } catch (error) {
    return {
      connected: false,
      engine: 'PostgreSQL (Drizzle ORM)',
      tables: [],
      totalRows: 0,
      indexCount: 0,
      indexes: [],
      bandarLengehPoiCount: 0,
      bandarAbbasPoiCount: 0,
      lastError: error instanceof Error ? 'ارتباط موقتاً با PostgreSQL برقرار نشد.' : null,
    };
  }
}

/**
 * Safe idempotent PostgreSQL optimization & Bandar Lengeh POI synchronization.
 * Creates secondary lookup indexes if missing, updates planner statistics via ANALYZE,
 * and adds missing Bandar Lengeh traffic/landmark POIs for the signed-in user without
 * modifying or deleting existing user rows.
 */
export async function optimizeAndSyncPostgres(userId?: number): Promise<{
  diagnostics: PostgresDiagnostics;
  insertedBandarLengehPois: number;
  insertedBandarAbbasPois: number;
  createdIndexes: number;
}> {
  if (!process.env.SQL_HOST || !process.env.SQL_DB_NAME) {
    return {
      diagnostics: await getPostgresDiagnostics(),
      insertedBandarLengehPois: 0,
      insertedBandarAbbasPois: 0,
      createdIndexes: 0,
    };
  }

  const pool = createPool();
  const ddlStatements = [
    'CREATE INDEX IF NOT EXISTS idx_geo_records_user_id ON geo_records (user_id)',
    'CREATE INDEX IF NOT EXISTS idx_geo_records_user_table ON geo_records (user_id, table_name)',
    'CREATE INDEX IF NOT EXISTS idx_geo_records_user_status ON geo_records (user_id, status)',
    'CREATE INDEX IF NOT EXISTS idx_geo_records_user_source ON geo_records (user_id, source_id)',
    'CREATE INDEX IF NOT EXISTS idx_geo_records_city ON geo_records (city)',
    'CREATE INDEX IF NOT EXISTS idx_enrichment_logs_user_id ON enrichment_logs (user_id)',
    'CREATE INDEX IF NOT EXISTS idx_enrichment_logs_record_id ON enrichment_logs (record_id)',
  ];

  const beforeIdx = await pool.query<{ cnt: number }>(
    "SELECT COUNT(*)::int AS cnt FROM pg_indexes WHERE schemaname = 'public'"
  );
  for (const stmt of ddlStatements) {
    try {
      await pool.query(stmt);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      // App runtime roles may not own tables; schema indexes are managed via migrations.
      if (code !== '42501') {
        throw error;
      }
    }
  }
  const afterIdx = await pool.query<{ cnt: number }>(
    "SELECT COUNT(*)::int AS cnt FROM pg_indexes WHERE schemaname = 'public'"
  );
  const createdIndexes = Math.max(
    0,
    (afterIdx.rows[0]?.cnt ?? 0) - (beforeIdx.rows[0]?.cnt ?? 0)
  );

  let insertedBandarLengehPois = 0;
  let insertedBandarAbbasPois = 0;
  if (typeof userId === 'number' && Number.isInteger(userId) && userId > 0) {
    const sourceIds = BANDAR_LENGEH_SEED_POIS.map((p) => p.sourceId);
    const existingRows = await db
      .select({ sourceId: geoRecords.sourceId })
      .from(geoRecords)
      .where(and(eq(geoRecords.userId, userId), inArray(geoRecords.sourceId, sourceIds)));

    const existingSet = new Set(existingRows.map((r) => r.sourceId));
    const missing = BANDAR_LENGEH_SEED_POIS.filter((p) => !existingSet.has(p.sourceId));

    if (missing.length > 0) {
      await db.insert(geoRecords).values(
        missing.map((item) => ({
          userId,
          tableName: item.tableName,
          sourceId: item.sourceId,
          name: item.name,
          address: item.address,
          description: item.description,
          lat: item.lat,
          lon: item.lon,
          city: item.city,
          status: item.status,
          mapsUri: item.mapsUri,
        }))
      );
      insertedBandarLengehPois = missing.length;
    }

    const baSourceIds = BANDAR_ABBAS_SEED_POIS.map((p) => p.sourceId);
    const existingBaRows = await db
      .select({ sourceId: geoRecords.sourceId })
      .from(geoRecords)
      .where(and(eq(geoRecords.userId, userId), inArray(geoRecords.sourceId, baSourceIds)));

    const existingBaSet = new Set(existingBaRows.map((r) => r.sourceId));
    const missingBa = BANDAR_ABBAS_SEED_POIS.filter((p) => !existingBaSet.has(p.sourceId));

    if (missingBa.length > 0) {
      await db.insert(geoRecords).values(
        missingBa.map((item) => ({
          userId,
          tableName: item.tableName,
          sourceId: item.sourceId,
          name: item.name,
          address: item.address,
          description: item.description,
          lat: item.lat,
          lon: item.lon,
          city: item.city,
          status: item.status,
          mapsUri: item.mapsUri,
        }))
      );
      insertedBandarAbbasPois = missingBa.length;
    }
  }

  try {
    await db.execute(sql`ANALYZE geo_records`);
    await db.execute(sql`ANALYZE enrichment_logs`);
  } catch (error) {
    const code =
      (error as { code?: string; cause?: { code?: string } })?.code ||
      (error as { cause?: { code?: string } })?.cause?.code;
    if (code !== '42501') {
      throw error;
    }
  }

  return {
    diagnostics: await getPostgresDiagnostics(),
    insertedBandarLengehPois,
    insertedBandarAbbasPois,
    createdIndexes,
  };
}
