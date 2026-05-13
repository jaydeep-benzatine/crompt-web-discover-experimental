import { DatabaseSync } from 'node:sqlite';

export type DiscoverItem = {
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

export type StoredDiscoverItem = DiscoverItem & {
  id: number;
};

type DiscoverRow = Omit<StoredDiscoverItem, 'category'> & {
  category: string;
};

type StoryQueryOptions = {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export type StoryPage = {
  stories: StoredDiscoverItem[];
  hasMore: boolean;
  nextOffset: number;
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const db = new DatabaseSync('discover.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS discover (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    sourceUrl TEXT NOT NULL,
    itemUrl TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    thumbnail TEXT,
    publishedAt TEXT,
    category TEXT NOT NULL,
    scrapedAt TEXT NOT NULL,
    UNIQUE(source, itemUrl)
  );

  CREATE INDEX IF NOT EXISTS idx_discover_dates
    ON discover(publishedAt DESC, scrapedAt DESC);

  CREATE INDEX IF NOT EXISTS idx_discover_source
    ON discover(source);
`);

function parseCategory(value: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(value ?? '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function parseRow(row: DiscoverRow): StoredDiscoverItem {
  return {
    ...row,
    category: parseCategory(row.category),
  };
}

function normalizeLimit(value: number | undefined) {
  if (!Number.isFinite(value)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(value ?? DEFAULT_LIMIT)));
}

function normalizeOffset(value: number | undefined) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value ?? 0));
}

export function saveItems(items: DiscoverItem[]) {
  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO discover
      (source, sourceUrl, itemUrl, title, description, thumbnail, publishedAt, category, scrapedAt)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(source, itemUrl) DO UPDATE SET
      sourceUrl = excluded.sourceUrl,
      title = excluded.title,
      description = excluded.description,
      thumbnail = excluded.thumbnail,
      publishedAt = excluded.publishedAt,
      category = excluded.category,
      scrapedAt = excluded.scrapedAt
  `);

  db.exec('BEGIN');
  try {
    for (const item of items) {
      insert.run(
        item.source,
        item.sourceUrl,
        item.itemUrl,
        item.title,
        item.description,
        item.thumbnail,
        item.publishedAt,
        JSON.stringify(item.category),
        item.scrapedAt ?? now,
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return items.length;
}

export function getUniqueCategories(): string[] {
  const rows = db.prepare('SELECT category FROM discover').all() as Array<{
    category: string;
  }>;
  const categorySet = new Set<string>();

  for (const row of rows) {
    for (const category of parseCategory(row.category)) {
      categorySet.add(category.toLowerCase());
    }
  }

  return ['all', ...Array.from(categorySet).sort()];
}

export function getStories(options: StoryQueryOptions = {}): StoryPage {
  const category = options.category?.trim().toLowerCase();
  const search = options.search?.trim().toLowerCase();
  const limit = normalizeLimit(options.limit);
  const offset = normalizeOffset(options.offset);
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
  const rows = db
    .prepare(`
      SELECT d.id, d.source, d.sourceUrl, d.itemUrl, d.title, d.description, d.thumbnail, d.publishedAt, d.category, d.scrapedAt
      FROM discover d
      ${whereClause}
      ORDER BY d.publishedAt DESC, d.scrapedAt DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit + 1, offset) as DiscoverRow[];

  const stories = rows.slice(0, limit).map(parseRow);
  return {
    stories,
    hasMore: rows.length > limit,
    nextOffset: offset + stories.length,
  };
}

export function getAllItems() {
  return getStories({ limit: MAX_LIMIT, offset: 0 }).stories;
}
