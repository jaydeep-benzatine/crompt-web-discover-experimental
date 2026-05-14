import type { StoryQueryOptions } from '../domain/discover.js';
import { getStories, getUniqueCategories } from '../repositories/discover.repository.js';
import { runScraperCycle } from './scraper.service.js';

export function listCategories() {
  return getUniqueCategories();
}

export function listStories(options: StoryQueryOptions = {}) {
  return getStories(options);
}

export async function scrapeNow() {
  const items = await runScraperCycle();
  return { saved: items.length };
}
