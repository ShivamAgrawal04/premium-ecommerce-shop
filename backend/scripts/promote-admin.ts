import 'dotenv/config';
import pg from 'pg';

const email = process.argv[2];
if (!email) {
  console.error('Usage: npx tsx scripts/promote-admin.ts <email>');
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const result = await client.query(
  `UPDATE users SET role = 'admin', email_verified = true, updated_at = NOW()
   WHERE email = $1
   RETURNING email, name, role, email_verified`,
  [email],
);

if (result.rowCount === 0) {
  console.log(`No user found with email: ${email}`);
  console.log('Register at http://localhost:3000/register first, then run this script again.');
} else {
  console.log('Admin promoted successfully:');
  console.log(result.rows[0]);
}

await client.end();
