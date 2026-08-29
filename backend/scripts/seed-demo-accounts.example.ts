/**
 * EXAMPLE seed script — copy to seed-demo-accounts.ts (gitignored) and set env vars.
 *
 *   cp scripts/seed-demo-accounts.example.ts scripts/seed-demo-accounts.ts
 *
 * Required in backend/.env (never commit real values):
 *   SEED_SUPER_ADMIN_EMAIL=
 *   SEED_SUPER_ADMIN_PASSWORD=
 *   SEED_ADMIN_EMAIL=
 *   SEED_ADMIN_PASSWORD=
 *   SEED_USER_EMAIL=
 *   SEED_USER_PASSWORD=
 *
 * Usage:
 *   npm run db:seed:demo
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pg from 'pg';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Missing ${name}. Set it in backend/.env (see .env.example).`);
    process.exit(1);
  }
  return value;
}

const DEMO = [
  {
    email: requiredEnv('SEED_SUPER_ADMIN_EMAIL'),
    name: process.env.SEED_SUPER_ADMIN_NAME?.trim() || 'Super Admin',
    password: requiredEnv('SEED_SUPER_ADMIN_PASSWORD'),
    role: 'super_admin',
    phone: process.env.SEED_SUPER_ADMIN_PHONE?.trim() || null,
  },
  {
    email: requiredEnv('SEED_ADMIN_EMAIL'),
    name: process.env.SEED_ADMIN_NAME?.trim() || 'Store Admin',
    password: requiredEnv('SEED_ADMIN_PASSWORD'),
    role: 'admin',
    phone: process.env.SEED_ADMIN_PHONE?.trim() || null,
  },
  {
    email: requiredEnv('SEED_USER_EMAIL'),
    name: process.env.SEED_USER_NAME?.trim() || 'Demo Customer',
    password: requiredEnv('SEED_USER_PASSWORD'),
    role: 'user',
    phone: process.env.SEED_USER_PHONE?.trim() || null,
  },
] as const;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Copy backend/.env.example to backend/.env first.');
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS bills (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_name varchar(255) NOT NULL,
      customer_phone varchar(20) NOT NULL,
      customer_email varchar(255),
      amount integer NOT NULL,
      currency varchar(10) NOT NULL DEFAULT 'INR',
      description text NOT NULL DEFAULT '',
      items_json text NOT NULL DEFAULT '[]',
      notes text NOT NULL DEFAULT '',
      status varchar(30) NOT NULL DEFAULT 'draft',
      whatsapp_url text,
      pdf_url text,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      sent_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT NOW(),
      updated_at timestamptz NOT NULL DEFAULT NOW()
    );
  `);

  for (const account of DEMO) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    const existing = await client.query(`SELECT id, role FROM users WHERE email = $1`, [
      account.email,
    ]);

    if (existing.rowCount && existing.rows[0]) {
      await client.query(
        `UPDATE users
         SET name = $2,
             phone = $3,
             password_hash = $4,
             role = $5,
             email_verified = true,
             phone_verified = true,
             updated_at = NOW()
         WHERE email = $1`,
        [account.email, account.name, account.phone, passwordHash, account.role],
      );
      console.log(`Updated: ${account.email} (${account.role})`);
    } else {
      await client.query(
        `INSERT INTO users (email, name, phone, password_hash, role, email_verified, phone_verified)
         VALUES ($1, $2, $3, $4, $5, true, true)`,
        [account.email, account.name, account.phone, passwordHash, account.role],
      );
      console.log(`Created: ${account.email} (${account.role})`);
    }
  }

  const supers = await client.query(
    `SELECT id, email, created_at FROM users WHERE role = 'super_admin' ORDER BY created_at ASC`,
  );
  if ((supers.rowCount ?? 0) > 1) {
    const keepId = supers.rows[0].id;
    await client.query(
      `UPDATE users SET role = 'admin', updated_at = NOW()
       WHERE role = 'super_admin' AND id <> $1`,
      [keepId],
    );
    console.log(`Kept single super_admin: ${supers.rows[0].email}`);
  }

  console.log('\nDemo accounts ready. Passwords are not printed — use the values from your .env.');
  for (const account of DEMO) {
    console.log(`  ${account.role.padEnd(12)} ${account.email}`);
  }
} finally {
  await client.end();
}
