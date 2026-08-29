import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';
import { users } from './users.js';

/** Store bills that staff can send to customers via WhatsApp/SMS. */
export const bills = pgTable('bills', {
  id: uuid('id').primaryKey().defaultRandom(),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 20 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }),
  amount: integer('amount').notNull(),
  currency: varchar('currency', { length: 10 }).default('INR').notNull(),
  description: text('description').default('').notNull(),
  itemsJson: text('items_json').default('[]').notNull(),
  notes: text('notes').default('').notNull(),
  status: varchar('status', { length: 30 }).default('draft').notNull(),
  whatsappUrl: text('whatsapp_url'),
  pdfUrl: text('pdf_url'),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
