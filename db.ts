import Database from "bun:sqlite";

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

const db = new Database("discover.db");

db.run(
  `CREATE TABLE IF NOT EXISTS discover (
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
  )`
);

export function saveItems(items: DiscoverItem[]) {
  const now = new Date().toISOString();

  for (const item of items) {
    db.run(
      "INSERT OR REPLACE INTO discover (source, sourceUrl, itemUrl, title, description, thumbnail, publishedAt, category, scrapedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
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

  return items.length;
}

export function getAllItems() {
  return db.query("SELECT * FROM discover ORDER BY publishedAt DESC, scrapedAt DESC").all();
}
