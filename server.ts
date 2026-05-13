import cors from 'cors';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStories, getUniqueCategories } from './db.js';
import { scrapeAll } from './scraper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const scrapeIntervalMinutes = Number(process.env.SCRAPE_INTERVAL_MINUTES ?? 15);
const enableScraper = process.env.ENABLE_SCRAPER === 'true';
const clientDist = path.resolve(__dirname, '../client/dist');

function asNumber(value: unknown, fallback: number) {
  if (typeof value !== 'string') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const asyncHandler =
  (handler: RequestHandler): RequestHandler =>
  (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };

async function runScraperCycle() {
  const startedAt = Date.now();
  console.info(`[scraper] cycle started at ${new Date().toISOString()}`);

  try {
    const items = await scrapeAll();
    console.info(
      `[scraper] cycle finished with ${items.length} item(s) in ${Date.now() - startedAt}ms`,
    );
  } catch (error) {
    console.error(
      '[scraper] cycle failed:',
      error instanceof Error ? error.message : error,
    );
  }
}

const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json());

app.use((request, response, next) => {
  const startedAt = Date.now();
  response.on('finish', () => {
    console.info(
      `[http] ${request.method} ${request.originalUrl} ${response.statusCode} ${Date.now() - startedAt}ms`,
    );
  });
  next();
});

app.get('/health', (_request, response) => {
  response.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get('/categories', (_request, response) => {
  response.json({ categories: getUniqueCategories() });
});

app.get('/stories', (request, response) => {
  response.json(
    getStories({
      category: String(request.query.category ?? 'all'),
      search: String(request.query.q ?? ''),
      limit: asNumber(request.query.limit, 10),
      offset: asNumber(request.query.offset, 0),
    }),
  );
});

app.get('/search', (request, response) => {
  response.json(
    getStories({
      category: String(request.query.category ?? 'all'),
      search: String(request.query.q ?? ''),
      limit: asNumber(request.query.limit, 10),
      offset: asNumber(request.query.offset, 0),
    }),
  );
});

app.post(
  '/scrape',
  asyncHandler(async (_request, response) => {
    const items = await scrapeAll();
    response.json({ saved: items.length });
  }),
);

if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/.*/, (_request, response) => {
    response.sendFile(path.join(clientDist, 'index.html'));
  });
}

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error('[http] request failed:', error);
  response.status(500).json({ error: 'Internal server error' });
};

app.use(errorHandler);

const server = app.listen(port, host, () => {
  console.info(`API listening on http://${host}:${port}`);

  if (enableScraper) {
    void runScraperCycle();
    setInterval(runScraperCycle, scrapeIntervalMinutes * 60 * 1000);
  }
});

function shutdown(signal: NodeJS.Signals) {
  console.info(`[process] received ${signal}, shutting down`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
