import { pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const leadTypeEnum = pgEnum('lead_type', ['enquiry', 'appointment', 'contact']);
export const leadStatusEnum = pgEnum('lead_status', ['new', 'contacted', 'confirmed']);

export const leads = pgTable('leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: leadTypeEnum('type').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }),
  occasion: varchar('occasion', { length: 100 }),
  date: varchar('date', { length: 10 }),
  time: varchar('time', { length: 5 }),
  service: varchar('service', { length: 100 }),
  lookingFor: text('looking_for'),
  message: text('message'),
  status: leadStatusEnum('status').default('new').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;