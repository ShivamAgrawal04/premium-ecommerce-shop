// src/server.ts

import app from '@/app.js';
import { env } from '@/config/env.js';
import { Logger } from '@/config/logger.js';
import { checkDatabaseConnection } from '@/db/index.js';

async function start() {
  const dbOk = await checkDatabaseConnection();
  if (!dbOk) {
    Logger.warn('Server starting without a working database - API calls that need DB will fail');
  }

  app.listen(env.PORT, () => {
    Logger.info(`Server running on port ${env.PORT}`);
    Logger.info(`Environment: ${env.NODE_ENV}`);
  });
}

start().catch((error) => {
  Logger.error('Failed to start server', error);
  process.exit(1);
});
