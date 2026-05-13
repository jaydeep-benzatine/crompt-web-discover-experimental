import Database from "bun:sqlite";

const db = new Database("discover.db");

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
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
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
    category: JSON.parse(row.category ?? "[]"),
    scrapedAt: row.scrapedAt,
  };
}

function getAllStories(): DiscoverItem[] {
  const rows = db.query("SELECT id, source, sourceUrl, itemUrl, title, description, thumbnail, publishedAt, category, scrapedAt FROM discover ORDER BY publishedAt DESC, scrapedAt DESC").all();
  return rows.map(parseRow);
}

function getUniqueCategories(): string[] {
  const rows = db.query("SELECT category FROM discover").all();
  const categorySet = new Set<string>();

  for (const row of rows) {
    const categories = JSON.parse(row.category ?? "[]");
    if (Array.isArray(categories)) {
      for (const category of categories) {
        categorySet.add(String(category).toLowerCase());
      }
    }
  }

  return ["all", ...Array.from(categorySet).sort()];
}

function filterStories(category?: string): DiscoverItem[] {
  const stories = getAllStories();
  if (!category || category === "all") return stories;
  const normalized = category.toLowerCase();
  return stories.filter((story) => story.category.some((value) => String(value).toLowerCase() === normalized));
}

async function handleRequest(request: Request) {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: jsonHeaders });
  }

  const url = new URL(request.url);

  if (url.pathname === "/categories" && request.method === "GET") {
    return new Response(JSON.stringify({ categories: getUniqueCategories() }), { headers: jsonHeaders });
  }

  if (url.pathname === "/stories" && request.method === "GET") {
    const category = url.searchParams.get("category") ?? "all";
    return new Response(JSON.stringify({ stories: filterStories(category) }), {
      headers: jsonHeaders,
    });
  }

  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: jsonHeaders,
  });
}

console.log("Starting Bun API at http://localhost:3000");

Bun.serve({
  port: 3000,
  fetch: handleRequest,
});
