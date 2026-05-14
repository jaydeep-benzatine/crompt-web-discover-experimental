import type { RequestHandler } from 'express';
import { asyncHandler } from '../middleware/async-handler.js';
import { listCategories, listStories } from '../service/discover.service.js';
import { runScraperCycle } from '../service/scraper.service.js';

function parseNumber(value: unknown, fallback: number) {
  if (typeof value !== 'string') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const healthHandler: RequestHandler = (_request, response) => {
  response.json({ ok: true, timestamp: new Date().toISOString() });
};

export const categoriesHandler: RequestHandler = (_request, response) => {
  response.json({ categories: listCategories() });
};

export const storiesHandler: RequestHandler = (request, response) => {
  response.json(
    listStories({
      category: String(request.query.category ?? 'all'),
      search: String(request.query.q ?? ''),
      limit: parseNumber(request.query.limit, 10),
      offset: parseNumber(request.query.offset, 0),
    }),
  );
};

export const scrapeHandler = asyncHandler(async (_request, response) => {
  const items = await runScraperCycle();
  response.json({ saved: items.length });
});
