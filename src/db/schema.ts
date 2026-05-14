import {
  char,
  index,
  int,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

export const discover = mysqlTable(
  'discover',
  {
    id: int().autoincrement().primaryKey(),
    source: varchar({ length: 512 }).notNull(),
    sourceUrl: varchar('source_url', { length: 2048 }).notNull(),
    itemUrl: varchar('item_url', { length: 2048 }).notNull(),
    itemUrlHash: char('item_url_hash', { length: 64 }).notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    thumbnail: text('thumbnail'),
    publishedAt: varchar('published_at', { length: 64 }),
    category: text('category').notNull(),
    scrapedAt: varchar('scraped_at', { length: 64 }).notNull(),
    fullContent: text('full_content'),
  },
  (table) => [
    uniqueIndex('uniq_idx_item_url_hash').on(table.itemUrlHash),
    index('idx_discover_dates').on(table.publishedAt, table.scrapedAt),
    index('idx_discover_source').on(table.source),
  ],
);

export type DiscoverRow = typeof discover.$inferSelect;
