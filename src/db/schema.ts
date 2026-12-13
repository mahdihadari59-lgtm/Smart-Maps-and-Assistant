import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const geoRecords = pgTable('geo_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  tableName: text('table_name').notNull(), // 'pois' | 'markets' | 'schools'
  sourceId: text('source_id').notNull(),
  name: text('name').notNull().default('بدون نام'),
  address: text('address').notNull().default(''),
  description: text('description').notNull().default(''),
  lat: doublePrecision('lat').notNull(),
  lon: doublePrecision('lon').notNull(),
  city: text('city').notNull().default('بندرعباس'),
  status: text('status').notNull().default('unnamed'), // 'unnamed' | 'enriched' | 'manual'
  mapsUri: text('maps_uri').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const enrichmentLogs = pgTable('enrichment_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  recordId: integer('record_id')
    .references(() => geoRecords.id, { onDelete: 'cascade' })
    .notNull(),
  tableName: text('table_name').notNull(),
  previousName: text('previous_name').notNull(),
  resolvedName: text('resolved_name').notNull(),
  resolvedAddress: text('resolved_address').notNull(),
  mapsUri: text('maps_uri').notNull().default(''),
  outcome: text('outcome').notNull(), // 'updated' | 'skipped' | 'error'
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  geoRecords: many(geoRecords),
  enrichmentLogs: many(enrichmentLogs),
}));

export const geoRecordsRelations = relations(geoRecords, ({ one, many }) => ({
  owner: one(users, {
    fields: [geoRecords.userId],
    references: [users.id],
  }),
  logs: many(enrichmentLogs),
}));

export const enrichmentLogsRelations = relations(enrichmentLogs, ({ one }) => ({
  owner: one(users, {
    fields: [enrichmentLogs.userId],
    references: [users.id],
  }),
  record: one(geoRecords, {
    fields: [enrichmentLogs.recordId],
    references: [geoRecords.id],
  }),
}));
