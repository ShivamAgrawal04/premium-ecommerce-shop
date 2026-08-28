import { boolean, date, integer, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const offers = pgTable('offers', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  discount: varchar('discount', { length: 100 }).notNull(),
  collection: varchar('collection', { length: 100 }),
  code: varchar('code', { length: 50 }),
  /** Display label (optional). Prefer expiresAt for hard cutoff. */
  validUntil: varchar('valid_until', { length: 100 }).notNull().default(''),
  /** After this calendar date (inclusive end), offer is inactive. */
  expiresAt: date('expires_at'),
  terms: text('terms').notNull().default(''),
  sortOrder: integer('sort_order').default(0).notNull(),
  published: boolean('published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Offer = typeof offers.$inferSelect;
export type NewOffer = typeof offers.$inferInsert;
