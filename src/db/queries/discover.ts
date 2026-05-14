import { and, desc, eq, sql } from 'drizzle-orm';
import { getDb } from '../database.js';
import { discover } from '../schema.js';
import type { DiscoverItem } from '../../service/discover.service.js';
import { generateSha256Hash } from '../../utils/generate-hash.js';

export async function upsertDiscoverItems(items: DiscoverItem[]) {
  if (items.length === 0) return 0;

  const db = getDb();
  const now = new Date().toISOString();
  const rows = items.map((item) => ({
    source: item.source,
    sourceUrl: item.sourceUrl,
    itemUrl: item.itemUrl,
    itemUrlHash: generateSha256Hash(item.itemUrl),
    title: item.title,
    description: item.description,
    thumbnail: item.thumbnail,
    publishedAt: item.publishedAt,
    category: JSON.stringify(item.category),
    scrapedAt: item.scrapedAt ?? now,
    fullContent: item.fullContent ?? null,
  }));

  await db
    .insert(discover)
    .values(rows)
    .onDuplicateKeyUpdate({
      set: {
        sourceUrl: sql`VALUES(${discover.sourceUrl})`,
        title: sql`VALUES(${discover.title})`,
        description: sql`VALUES(${discover.description})`,
        thumbnail: sql`VALUES(${discover.thumbnail})`,
        publishedAt: sql`VALUES(${discover.publishedAt})`,
        category: sql`VALUES(${discover.category})`,
        scrapedAt: sql`VALUES(${discover.scrapedAt})`,
        fullContent: sql`VALUES(${discover.fullContent})`,
      },
    });

  return items.length;
}

export async function selectAllCategoryJson(): Promise<
  Array<{ category: string }>
> {
  const db = getDb();
  return db.select({ category: discover.category }).from(discover);
}

export async function selectStoriesPage(
  limit: number,
  offset: number,
  categoryFilter: string | undefined,
  searchLower: string | undefined,
) {
  const db = getDb();

  const conditions = [];

  if (categoryFilter) {
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM JSON_TABLE(
          CAST(${discover.category} AS JSON),
          '$[*]' COLUMNS (jt_val VARCHAR(512) CHARACTER SET utf8mb4 PATH '$')
        ) AS jt
        WHERE LOWER(jt.jt_val) = ${categoryFilter}
      )`,
    );
  }

  if (searchLower) {
    const term = `%${searchLower}%`;
    conditions.push(
      sql`(LOWER(${discover.title}) LIKE ${term} OR LOWER(COALESCE(${discover.description}, '')) LIKE ${term} OR LOWER(${discover.source}) LIKE ${term})`,
    );
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const base = db
    .select({
      id: discover.id,
      source: discover.source,
      sourceUrl: discover.sourceUrl,
      itemUrl: discover.itemUrl,
      title: discover.title,
      description: discover.description,
      thumbnail: discover.thumbnail,
      publishedAt: discover.publishedAt,
      category: discover.category,
      scrapedAt: discover.scrapedAt,
    })
    .from(discover)
    .$dynamic();

  const rows = await base
    .where(whereClause)
    .orderBy(desc(discover.publishedAt), desc(discover.scrapedAt))
    .limit(limit + 1)
    .offset(offset);

  return rows;
}

export async function selectStoryByItemUrl(itemUrl: string) {
  const db = getDb();
  const rows = await db
    .select({
      id: discover.id,
      source: discover.source,
      sourceUrl: discover.sourceUrl,
      itemUrl: discover.itemUrl,
      title: discover.title,
      description: discover.description,
      thumbnail: discover.thumbnail,
      publishedAt: discover.publishedAt,
      category: discover.category,
      scrapedAt: discover.scrapedAt,
      fullContent: discover.fullContent,
    })
    .from(discover)
    .where(eq(discover.itemUrl, itemUrl))
    .limit(1);

  return rows[0];
}

export async function updateFullContentByItemUrl(
  itemUrl: string,
  fullContent: string,
) {
  console.log("item url full content", itemUrl, fullContent);
  const db = getDb();
  await db
    .update(discover)
    .set({ fullContent: fullContent })
    .where(eq(discover.itemUrl, itemUrl));
}
