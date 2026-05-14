import type { Server } from 'node:http';
import path from 'node:path';
import { getEnv } from './config/env.js';
import { closeDatabase } from './db/database.js';
import { createApp } from './app.js';
import { startScraperScheduler } from './service/scraper.service.js';

let server: Server | undefined;
let stopScraperScheduler: (() => void) | undefined;
let shuttingDown = false;

function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.info(`[process] received ${signal}, shutting down`);
  stopScraperScheduler?.();

  server?.close(() => {
    void closeDatabase().finally(() => {
      process.exit(0);
    });
  });
}

const env = getEnv();
export function startServer() {
  const clientDistDir = path.resolve(process.cwd(), 'client/dist');
  const app = createApp({ clientDistDir });

  server = app.listen(env.PORT, env.HOST, () => {
    console.info(`API listening on http://${env.HOST}:${env.PORT}`);

    if (env.ENABLE_SCRAPER) {
      stopScraperScheduler = startScraperScheduler(env.SCRAPE_INTERVAL_MINUTES);
    }
  });

  server.once('error', (error) => {
    console.error('[http] failed to start server:', error);
    void closeDatabase().finally(() => {
      process.exit(1);
    });
  });

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}
