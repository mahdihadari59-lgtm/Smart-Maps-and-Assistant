import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { enrichmentLogs, geoRecords } from './schema.ts';
import { INITIAL_HORMOZGAN_RECORDS } from '../data/hormozganSeed.ts';
import type { GeoRecord, GeoStatus, GeoTable, EnrichmentLogEntry } from '../types/geo.ts';

function toGeoRecord(row: typeof geoRecords.$inferSelect): GeoRecord {
  return {
    id: row.id,
    sourceId: row.sourceId,
    tableName: row.tableName as GeoTable,
    name: row.name,
    address: row.address,
    description: row.description,
    lat: row.lat,
    lon: row.lon,
    city: row.city,
    status: row.status as GeoStatus,
    mapsUri: row.mapsUri,
    updatedAt: row.updatedAt?.toISOString(),
  };
}

export async function listGeoRecordsForUser(userId: number): Promise<GeoRecord[]> {
  try {
    const existing = await db
      .select()
      .from(geoRecords)
      .where(eq(geoRecords.userId, userId))
      .orderBy(desc(geoRecords.id));

    if (existing.length > 0) {
      return existing.map(toGeoRecord);
    }

    return await seedDefaultRecordsForUser(userId);
  } catch (error) {
    console.error('Database query failed in listGeoRecordsForUser:', error);
    throw new Error('Failed to load geospatial records.', { cause: error });
  }
}

export async function seedDefaultRecordsForUser(userId: number): Promise<GeoRecord[]> {
  try {
    const inserted = await db
      .insert(geoRecords)
      .values(
        INITIAL_HORMOZGAN_RECORDS.map((item) => ({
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
      )
      .returning();

    return inserted.map(toGeoRecord).sort((a, b) => b.id - a.id);
  } catch (error) {
    console.error('Database seed failed in seedDefaultRecordsForUser:', error);
    throw new Error('Failed to seed initial geospatial records.', { cause: error });
  }
}

export async function resetUserRecordsToSeed(userId: number): Promise<GeoRecord[]> {
  try {
    await db.delete(enrichmentLogs).where(eq(enrichmentLogs.userId, userId));
    await db.delete(geoRecords).where(eq(geoRecords.userId, userId));
    return await seedDefaultRecordsForUser(userId);
  } catch (error) {
    console.error('Database reset failed:', error);
    throw new Error('Failed to reset geospatial records.', { cause: error });
  }
}

export async function getGeoRecordById(userId: number, recordId: number): Promise<GeoRecord | null> {
  try {
    const rows = await db
      .select()
      .from(geoRecords)
      .where(and(eq(geoRecords.id, recordId), eq(geoRecords.userId, userId)));
    return rows[0] ? toGeoRecord(rows[0]) : null;
  } catch (error) {
    console.error('Database query failed in getGeoRecordById:', error);
    throw new Error('Failed to retrieve geospatial record.', { cause: error });
  }
}

export async function createGeoRecordForUser(
  userId: number,
  input: {
    tableName: GeoTable;
    name: string;
    address: string;
    description: string;
    lat: number;
    lon: number;
    city: string;
    status: GeoStatus;
  }
): Promise<GeoRecord> {
  try {
    const prefix = input.tableName === 'markets' ? 'MKT' : input.tableName === 'schools' ? 'SCH' : 'POI';
    const sourceId = `${prefix}-${Math.floor(400 + Math.random() * 599)}`;

    const inserted = await db
      .insert(geoRecords)
      .values({
        userId,
        tableName: input.tableName,
        sourceId,
        name: input.name,
        address: input.address,
        description: input.description,
        lat: input.lat,
        lon: input.lon,
        city: input.city,
        status: input.status,
        mapsUri: '',
      })
      .returning();

    return toGeoRecord(inserted[0]);
  } catch (error) {
    console.error('Database insert failed in createGeoRecordForUser:', error);
    throw new Error('Failed to save geospatial record.', { cause: error });
  }
}

export async function updateGeoRecordForUser(
  userId: number,
  recordId: number,
  updates: {
    name?: string;
    address?: string;
    description?: string;
    city?: string;
    status?: GeoStatus;
    mapsUri?: string;
  }
): Promise<GeoRecord | null> {
  try {
    const updated = await db
      .update(geoRecords)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(geoRecords.id, recordId), eq(geoRecords.userId, userId)))
      .returning();

    return updated[0] ? toGeoRecord(updated[0]) : null;
  } catch (error) {
    console.error('Database update failed in updateGeoRecordForUser:', error);
    throw new Error('Failed to update geospatial record.', { cause: error });
  }
}

export async function deleteGeoRecordForUser(userId: number, recordId: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(geoRecords)
      .where(and(eq(geoRecords.id, recordId), eq(geoRecords.userId, userId)))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Database delete failed in deleteGeoRecordForUser:', error);
    throw new Error('Failed to delete geospatial record.', { cause: error });
  }
}

export async function logEnrichmentForUser(
  userId: number,
  entry: {
    recordId: number;
    tableName: GeoTable;
    previousName: string;
    resolvedName: string;
    resolvedAddress: string;
    mapsUri: string;
    outcome: 'updated' | 'skipped' | 'error';
  }
): Promise<EnrichmentLogEntry> {
  try {
    const inserted = await db
      .insert(enrichmentLogs)
      .values({
        userId,
        recordId: entry.recordId,
        tableName: entry.tableName,
        previousName: entry.previousName,
        resolvedName: entry.resolvedName,
        resolvedAddress: entry.resolvedAddress,
        mapsUri: entry.mapsUri,
        outcome: entry.outcome,
      })
      .returning();

    const row = inserted[0];
    return {
      id: row.id,
      recordId: row.recordId,
      tableName: row.tableName as GeoTable,
      previousName: row.previousName,
      resolvedName: row.resolvedName,
      resolvedAddress: row.resolvedAddress,
      mapsUri: row.mapsUri,
      outcome: row.outcome as 'updated' | 'skipped' | 'error',
      createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
    };
  } catch (error) {
    console.error('Database insert failed in logEnrichmentForUser:', error);
    throw new Error('Failed to record enrichment log.', { cause: error });
  }
}

export async function listEnrichmentLogsForUser(userId: number): Promise<EnrichmentLogEntry[]> {
  try {
    const rows = await db
      .select()
      .from(enrichmentLogs)
      .where(eq(enrichmentLogs.userId, userId))
      .orderBy(desc(enrichmentLogs.id))
      .limit(50);

    return rows.map((row) => ({
      id: row.id,
      recordId: row.recordId,
      tableName: row.tableName as GeoTable,
      previousName: row.previousName,
      resolvedName: row.resolvedName,
      resolvedAddress: row.resolvedAddress,
      mapsUri: row.mapsUri,
      outcome: row.outcome as 'updated' | 'skipped' | 'error',
      createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed in listEnrichmentLogsForUser:', error);
    throw new Error('Failed to load enrichment logs.', { cause: error });
  }
}
