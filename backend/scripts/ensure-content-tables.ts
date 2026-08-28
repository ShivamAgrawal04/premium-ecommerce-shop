import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

await pool.query(`
CREATE TABLE IF NOT EXISTS collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(100) NOT NULL UNIQUE,
  name varchar(255) NOT NULL,
  description text NOT NULL,
  tagline varchar(255) NOT NULL,
  hero_image text NOT NULL,
  image text NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  published boolean DEFAULT true NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text NOT NULL,
  discount varchar(100) NOT NULL,
  collection varchar(100),
  code varchar(50),
  valid_until varchar(100) NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  published boolean DEFAULT true NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);
`);

const c = await pool.query('SELECT COUNT(*)::int AS count FROM collections');
const o = await pool.query('SELECT COUNT(*)::int AS count FROM offers');
console.log('collections', c.rows[0].count, 'offers', o.rows[0].count);
await pool.end();
