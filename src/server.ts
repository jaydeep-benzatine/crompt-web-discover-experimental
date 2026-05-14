import type { Server } from 'node:http';
import path from 'node:path';
import { getEnv } from './config/env.js';
import { closeDatabase } from './db/database.js';
import { createApp } from './http/app.js';
import { startScraperScheduler } from './services/scraper.service.js';

let server: Server | undefined;
let stopScraperScheduler: (() => void) | undefined;
let shuttingDown = false;

function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.info(`[process] received ${signal}, shutting down`);
  stopScraperScheduler?.();

  server?.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

export function startServer() {
  const env = getEnv();
  const clientDistDir = path.resolve(process.cwd(), 'client/dist');
  const app = createApp({ clientDistDir });

  server = app.listen(env.port, env.host, () => {
    console.info(`API listening on http://${env.host}:${env.port}`);

    if (env.enableScraper) {
      stopScraperScheduler = startScraperScheduler(env.scrapeIntervalMinutes);
    }
  });

  server.once('error', (error) => {
    console.error('[http] failed to start server:', error);
    closeDatabase();
    process.exit(1);
  });

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}
