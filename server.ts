import Database from 'bun:sqlite';
import { scrapeAll } from './scraper.ts';

const db = new Database('discover.db');

export type DiscoverItem = {
  id: number;
  source: string;
  sourceUrl: string;
  itemUrl: string;
  title: string;
  description: string;
  thumbnail: string | null;
  publishedAt: string | null;
  category: string[];
  scrapedAt: string;
};

const jsonHeaders = new Headers({
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
});

function parseRow(row: any): DiscoverItem {
  return {
    id: row.id,
    source: row.source,
    sourceUrl: row.sourceUrl,
    itemUrl: row.itemUrl,
    title: row.title,
    description: row.description,
    thumbnail: row.thumbnail,
    publishedAt: row.publishedAt,
    category: JSON.parse(row.category ?? '[]'),
    scrapedAt: row.scrapedAt,
  };
}

function getUniqueCategories(): string[] {
  const rows = db.query('SELECT category FROM discover').all() as Array<{
    category: string;
  }>;
  const categorySet = new Set<string>();

  for (const row of rows) {
    const categories = JSON.parse(row.category ?? '[]');
    if (Array.isArray(categories)) {
      for (const category of categories) {
        categorySet.add(String(category).toLowerCase());
      }
    }
  }

  return ['all', ...Array.from(categorySet).sort()];
}

type StoryQueryOptions = {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

function getStories(options: StoryQueryOptions = {}) {
  const category = options.category?.trim().toLowerCase();
  const search = options.search?.trim().toLowerCase();
  const limit = Number.isFinite(options.limit)
    ? Math.max(1, Math.min(50, Math.floor(options.limit ?? 10)))
    : 10;
  const offset = Number.isFinite(options.offset)
    ? Math.max(0, Math.floor(options.offset ?? 0))
    : 0;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (category && category !== 'all') {
    conditions.push(
      'EXISTS (SELECT 1 FROM json_each(d.category) WHERE lower(value) = ?)',
    );
    params.push(category);
  }

  if (search) {
    conditions.push(
      "(lower(d.title) LIKE ? OR lower(COALESCE(d.description, '')) LIKE ? OR lower(d.source) LIKE ?)",
    );
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';
  const query = `
    SELECT d.id, d.source, d.sourceUrl, d.itemUrl, d.title, d.description, d.thumbnail, d.publishedAt, d.category, d.scrapedAt
    FROM discover d
    ${whereClause}
    ORDER BY d.publishedAt DESC, d.scrapedAt DESC
    LIMIT ? OFFSET ?
  `;

  const rows = db.query(query).all(...params, limit + 1, offset);
  const stories = rows.slice(0, limit).map(parseRow);
  return {
    stories,
    hasMore: rows.length > limit,
    nextOffset: offset + stories.length,
  };
}

const SCRAPE_INTERVAL_MINUTES = 15;

async function runScraperCycle() {
  try {
    console.log(`Running scraper cycle at ${new Date().toISOString()}`);
    // await scrapeAll();
  } catch (error) {
    console.error(
      'Periodic scraper failed:',
      error instanceof Error ? error.message : error,
    );
  }
}

async function handleRequest(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: jsonHeaders });
  }

  const url = new URL(request.url);

  if (url.pathname === '/categories' && request.method === 'GET') {
    return new Response(JSON.stringify({ categories: getUniqueCategories() }), {
      headers: jsonHeaders,
    });
  }

  if (url.pathname === '/stories' && request.method === 'GET') {
    const category = url.searchParams.get('category') ?? 'all';
    const search = url.searchParams.get('q') ?? '';
    const limit = Number(url.searchParams.get('limit') ?? '10');
    const offset = Number(url.searchParams.get('offset') ?? '0');
    return new Response(
      JSON.stringify(getStories({ category, search, limit, offset })),
      {
        headers: jsonHeaders,
      },
    );
  }

  if (url.pathname === '/search' && request.method === 'GET') {
    const q = url.searchParams.get('q') ?? '';
    const category = url.searchParams.get('category') ?? 'all';
    const limit = Number(url.searchParams.get('limit') ?? '10');
    const offset = Number(url.searchParams.get('offset') ?? '0');
    return new Response(
      JSON.stringify(getStories({ category, search: q, limit, offset })),
      {
        headers: jsonHeaders,
      },
    );
  }

  return new Response(JSON.stringify({ error: 'Not found' }), {
    status: 404,
    headers: jsonHeaders,
  });
}

console.log('Starting Bun API at http://localhost:3000');

// runScraperCycle();
// setInterval(runScraperCycle, SCRAPE_INTERVAL_MINUTES * 60 * 1000);

Bun.serve({
  port: 3000,
  fetch: handleRequest,
});
