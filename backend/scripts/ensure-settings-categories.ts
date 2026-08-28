import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

await pool.query(`
CREATE TABLE IF NOT EXISTS product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL UNIQUE,
  sort_order integer DEFAULT 0 NOT NULL,
  published boolean DEFAULT true NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tagline varchar(255) NOT NULL,
  description text NOT NULL,
  about_headline varchar(255) NOT NULL,
  about_intro text NOT NULL,
  about_story_title varchar(255) NOT NULL,
  about_story text NOT NULL,
  address text NOT NULL,
  phone varchar(40) NOT NULL,
  whatsapp_number varchar(20) NOT NULL,
  email varchar(255) NOT NULL,
  hours_weekdays varchar(100) NOT NULL,
  hours_weekends varchar(100) NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);

ALTER TABLE offers ADD COLUMN IF NOT EXISTS expires_at date;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS terms text NOT NULL DEFAULT '';
ALTER TABLE offers ALTER COLUMN valid_until SET DEFAULT '';
`);

console.log('schema patches applied');
await pool.end();
