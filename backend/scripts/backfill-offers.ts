import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const terms =
  'Offer valid on selected products only. Cannot be combined with other promotions. Store reserves the right to withdraw the offer without prior notice.';

await pool.query(
  `UPDATE offers SET terms = $1 WHERE terms IS NULL OR terms = ''`,
  [terms],
);
await pool.query(`
UPDATE offers SET expires_at = '2026-03-31' WHERE code = 'WEDDING20' AND expires_at IS NULL;
UPDATE offers SET expires_at = '2026-04-30' WHERE code = 'FESTIVE15' AND expires_at IS NULL;
UPDATE offers SET expires_at = '2026-03-31' WHERE code = 'NEWSEASON' AND expires_at IS NULL;
`);
const r = await pool.query('SELECT code, expires_at, left(terms,40) AS terms FROM offers ORDER BY sort_order');
console.log(r.rows);
await pool.end();
