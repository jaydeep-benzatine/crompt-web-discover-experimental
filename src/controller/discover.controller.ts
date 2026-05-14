import type { RequestHandler } from 'express';
import { asyncHandler } from '../middleware/async-handler.js';
import { getStoryByUrl, listCategories, listStories } from '../service/discover.service.js';
import { runScraperCycle } from '../service/scraper.service.js';

function parseNumber(value: unknown, fallback: number) {
  if (typeof value !== 'string') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const healthHandler: RequestHandler = (_request, response) => {
  response.json({ ok: true, timestamp: new Date().toISOString() });
};

export const categoriesHandler = asyncHandler(async (_request, response) => {
  response.json({ categories: await listCategories() });
});

export const storiesHandler = asyncHandler(async (request, response) => {
  response.json(
    await listStories({
      category: String(request.query.category ?? 'all'),
      search: String(request.query.q ?? ''),
      limit: parseNumber(request.query.limit, 10),
      offset: parseNumber(request.query.offset, 0),
    }),
  );
});

export const storyHandler = asyncHandler(async (request, response) => {
  const itemUrl = String(request.query.url ?? '');
  if (!itemUrl) {
    response.status(400).json({ error: 'Missing url parameter' });
    return;
  }

  const story = await getStoryByUrl(itemUrl);
  if (!story) {
    response.status(404).json({ error: 'Story not found' });
    return;
  }

  response.json(story);
});

export const scrapeHandler = asyncHandler(async (_request, response) => {
  const items = await runScraperCycle();
  response.json({ saved: items.length });
});
