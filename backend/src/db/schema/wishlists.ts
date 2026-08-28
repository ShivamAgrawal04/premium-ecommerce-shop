import { pgTable, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { products } from './products.js';
import { users } from './users.js';

export const wishlists = pgTable('wishlists', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [unique('wishlist_user_product_unique').on(table.userId, table.productId)]);