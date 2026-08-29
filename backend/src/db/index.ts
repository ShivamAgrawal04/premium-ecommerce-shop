// src/db/index.ts

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { env } from '@/config/env.js';
import { Logger } from '@/config/logger.js';
import * as schema from '@/db/schema/index.js';

const { Pool } = pg;

function parseDatabaseUrl(connectionString: string): URL | null {
  try {
    return new URL(connectionString);
  } catch {
    return null;
  }
}

/** Supabase / other hosted Postgres usually requires TLS. */
function isCloudDatabaseHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host.includes('supabase.co') ||
    host.includes('supabase.com') ||
    host.endsWith('.neon.tech') ||
    host.includes('amazonaws.com') ||
    host.includes('azure.com') ||
    host.includes('rds.amazonaws.com')
  );
}

function buildPoolConfig(connectionString: string): pg.PoolConfig {
  const parsed = parseDatabaseUrl(connectionString);
  const hostname = parsed?.hostname ?? '';
  const cloud = isCloudDatabaseHost(hostname);

  // Avoid sslmode in URL fighting with explicit ssl options (node-postgres).
  let cleanUrl = connectionString;
  if (parsed && cloud) {
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('sslcert');
    parsed.searchParams.delete('sslkey');
    parsed.searchParams.delete('sslrootcert');
    cleanUrl = parsed.toString();
  }

  return {
    connectionString: cleanUrl,
    ...(cloud
      ? {
          ssl: {
            // Encrypts traffic to Supabase. For stricter verify-full, add project CA via DATABASE_SSL_CA.
            rejectUnauthorized: false,
          },
        }
      : {}),
  };
}

export const pool = new Pool(buildPoolConfig(env.DATABASE_URL));

pool.on('error', (err) => {
  Logger.error('Unexpected database pool error', err);
});

export const db = drizzle(pool, { schema });

function describeDatabaseTarget(connectionString: string): {
  label: string;
  target: string;
  cloud: boolean;
} {
  const parsed = parseDatabaseUrl(connectionString);
  if (!parsed) {
    return { label: 'database', target: 'configured DATABASE_URL', cloud: false };
  }

  const host = parsed.hostname;
  const port = parsed.port;
  const database = parsed.pathname.replace(/^\//, '');
  const cloud = isCloudDatabaseHost(host);
  const label = cloud
    ? host.includes('supabase')
      ? 'Supabase cloud'
      : 'cloud database'
    : 'local database';

  return {
    label,
    target: `${host}:${port}/${database}`,
    cloud,
  };
}

/** Verifies Postgres is reachable. Logs success or failure (cloud vs local). */
export async function checkDatabaseConnection(): Promise<boolean> {
  const { label, target, cloud } = describeDatabaseTarget(env.DATABASE_URL);
  try {
    const client = await pool.connect();
    try {
      const result = await client.query<{ ok: number }>('SELECT 1 AS ok');
      if (result.rows[0]?.ok !== 1) {
        throw new Error('Unexpected response from database');
      }
      Logger.info(`Database connected: ${label} (${target})`, {
        provider: cloud ? 'cloud' : 'local',
      });
      return true;
    } finally {
      client.release();
    }
  } catch (error) {
    Logger.error(`Database connection failed: ${label} (${target})`, error, {
      tip: cloud
        ? 'Check DATABASE_URL from Supabase → Project Settings → Database (use Session pooler if IPv4-only).'
        : 'Check local Postgres is running and DATABASE_URL in backend/.env',
    });
    return false;
  }
}
