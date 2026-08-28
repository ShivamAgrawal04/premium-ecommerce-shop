import { boolean, jsonb, pgTable, text, timestamp, uuid, varchar, integer } from 'drizzle-orm/pg-core';

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description').notNull(),
  price: integer('price').notNull(),
  compareAtPrice: integer('compare_at_price'),
  currency: varchar('currency', { length: 3 }).default('INR').notNull(),
  category: varchar('category', { length: 100 }).notNull(),
  collection: varchar('collection', { length: 100 }).notNull(),
  images: jsonb('images').$type<string[]>().default([]).notNull(),
  sizes: jsonb('sizes').$type<string[]>().default([]).notNull(),
  colors: jsonb('colors').$type<{ name: string; hex: string; images?: string[] }[]>().default([]).notNull(),
  material: varchar('material', { length: 100 }).notNull(),
  occasion: varchar('occasion', { length: 100 }).notNull(),
  badge: varchar('badge', { length: 30 }),
  featured: boolean('featured').default(false).notNull(),
  newArrival: boolean('new_arrival').default(false).notNull(),
  bestseller: boolean('bestseller').default(false).notNull(),
  availability: varchar('availability', { length: 30 }).default('in-stock').notNull(),
  published: boolean('published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;