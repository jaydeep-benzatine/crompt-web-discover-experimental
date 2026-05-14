import {
  selectAllCategoryJson,
  selectStoriesPage,
  selectStoryByItemUrl,
  upsertDiscoverItems,
} from '../db/queries/discover.js';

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
  fullContent?: string | null;
};

export type StoredDiscoverItem = DiscoverItem & {
  id: number;
};

export type StoryQueryOptions = {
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

type DiscoverRow = Omit<StoredDiscoverItem, 'category'> & {
  category: string;
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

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

export async function saveDiscoverItems(items: DiscoverItem[]) {
  return upsertDiscoverItems(items);
}

export async function getUniqueCategories(): Promise<string[]> {
  const rows = await selectAllCategoryJson();
  const categorySet = new Set<string>();

  for (const row of rows) {
    for (const category of parseCategory(row.category)) {
      categorySet.add(category.toLowerCase());
    }
  }

  return ['all', ...Array.from(categorySet).sort()];
}

export async function getStories(options: StoryQueryOptions = {}): Promise<StoryPage> {
  const category = options.category?.trim().toLowerCase();
  const search = options.search?.trim().toLowerCase();
  const limit = normalizeLimit(options.limit);
  const offset = normalizeOffset(options.offset);
  const categoryFilter = category && category !== 'all' ? category : undefined;
  const searchLower = search && search.length > 0 ? search : undefined;

  const rows = (await selectStoriesPage(limit, offset, categoryFilter, searchLower)) as DiscoverRow[];

  const stories = rows.slice(0, limit).map(parseRow);
  return {
    stories,
    hasMore: rows.length > limit,
    nextOffset: offset + stories.length,
  };
}

export async function getAllItems() {
  return (await getStories({ limit: MAX_LIMIT, offset: 0 })).stories;
}

export async function listCategories() {
  return getUniqueCategories();
}

export async function listStories(options: StoryQueryOptions = {}) {
  return getStories(options);
}

export async function getStoryByUrl(
  itemUrl: string,
): Promise<(StoredDiscoverItem & { full_content: string | null }) | null> {
  const row = (await selectStoryByItemUrl(itemUrl)) as
    | (DiscoverRow & { full_content: string | null })
    | undefined;

  if (!row) return null;
  return {
    ...parseRow(row),
    full_content: row.full_content ?? null,
  };
}
