import { pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

/** Single-row store profile / about content (seeded once). */
export const siteSettings = pgTable('site_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  tagline: varchar('tagline', { length: 255 }).notNull(),
  description: text('description').notNull(),
  aboutHeadline: varchar('about_headline', { length: 255 }).notNull(),
  aboutIntro: text('about_intro').notNull(),
  aboutStoryTitle: varchar('about_story_title', { length: 255 }).notNull(),
  aboutStory: text('about_story').notNull(),
  address: text('address').notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  whatsappNumber: varchar('whatsapp_number', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  hoursWeekdays: varchar('hours_weekdays', { length: 100 }).notNull(),
  hoursWeekends: varchar('hours_weekends', { length: 100 }).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type SiteSettings = typeof siteSettings.$inferSelect;
export type NewSiteSettings = typeof siteSettings.$inferInsert;
