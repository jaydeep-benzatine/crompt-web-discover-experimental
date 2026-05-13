import { sites, type SiteConfig } from "./config.ts";
import { type DiscoverItem, saveItems } from "./db.ts";
import { XMLParser } from "fast-xml-parser";
import { parse as parseHtmlDocument } from "node-html-parser";

const MAX_ITEMS_PER_SOURCE = 5;
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  ignoreDeclaration: true,
  parseTagValue: false,
  trimValues: true,
});

function normalizeText(value: string | null | undefined) {
  return value?.trim().replace(/\s+/g, " ") ?? "";
}

function stripHtmlTags(value: string | null | undefined) {
  if (!value) return "";
  const doc = parseHtmlDocument(`<div>${value}</div>`);
  return normalizeText(doc.textContent ?? "");
}

function resolveUrl(raw: string | null, base: string): string | null {
  if (!raw) return null;
  try {
    return new URL(raw.trim(), base).toString();
  } catch {
    return null;
  }
}

function ensureArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "User-Agent": "BunWebScraper/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  return {
    text: await response.text(),
    contentType: response.headers.get("content-type") ?? "",
  };
}

function parseRss(xmlText: string, baseUrl: string, defaultSource: string, categories: string[]): DiscoverItem[] {
  const feed = xmlParser.parse(xmlText);
  const items =
    (feed?.rss?.channel?.item && ensureArray(feed.rss.channel.item)) ||
    (feed?.feed?.entry && ensureArray(feed.feed.entry)) ||
    [];

  const results: DiscoverItem[] = [];

  for (const item of items) {
    if (results.length >= MAX_ITEMS_PER_SOURCE) break;

    const title = stripHtmlTags(item.title?.["#text"] ?? item.title ?? "");
    const link = resolveUrl(
      item.link?.["@_href"] ?? item.link?.["#text"] ?? item.link?.href ?? item.guid?.["#text"] ?? item.guid ?? item.link,
      baseUrl,
    );
    const description = stripHtmlTags(
      item.description?.["#text"] ?? item.description ?? item.summary?.["#text"] ?? item.summary ?? item["content:encoded"]?.["#text"] ?? item["content:encoded"] ?? "",
    );
    const rawThumbnail =
      item.enclosure?.["@_url"] ??
      item["media:content"]?.["@_url"] ??
      item["media:thumbnail"]?.["@_url"] ??
      item.image?.url?.["#text"] ??
      item.image?.url;
    const thumbnail = resolveUrl(rawThumbnail, baseUrl);
    const publishedAt = normalizeText(item.pubDate?.["#text"] ?? item.pubDate ?? item.published?.["#text"] ?? item.published ?? item.updated?.["#text"] ?? item.updated ?? "") || null;

    if (!title || !link) {
      continue;
    }

    results.push({
      source: defaultSource,
      sourceUrl: baseUrl,
      itemUrl: link,
      title,
      description,
      thumbnail,
      publishedAt,
      category: categories,
      scrapedAt: new Date().toISOString(),
    });
  }

  return results;
}

function parseHtml(htmlText: string, site: SiteConfig): DiscoverItem[] {
  const doc = parseHtmlDocument(htmlText);

  const title = stripHtmlTags(
    doc.querySelector("meta[property='og:title']")?.getAttribute("content") ||
      doc.querySelector("meta[name='twitter:title']")?.getAttribute("content") ||
      doc.querySelector("title")?.text ||
      site.name,
  );

  const description = stripHtmlTags(
    doc.querySelector("meta[property='og:description']")?.getAttribute("content") ||
      doc.querySelector("meta[name='description']")?.getAttribute("content") ||
      doc.querySelector("meta[name='twitter:description']")?.getAttribute("content") ||
      "",
  );

  const rawThumbnail =
    doc.querySelector("meta[property='og:image']")?.getAttribute("content") ||
    doc.querySelector("meta[name='twitter:image']")?.getAttribute("content") ||
    doc.querySelector("img[src]")?.getAttribute("src") ||
    null;

  const thumbnail = resolveUrl(rawThumbnail, site.url);

  return [
    {
      source: site.name,
      sourceUrl: site.url,
      itemUrl: site.url,
      title,
      description,
      thumbnail,
      publishedAt: null,
      category: site.categories,
      scrapedAt: new Date().toISOString(),
    },
  ];
}

export async function scrapeSite(site: SiteConfig) {
  const urlToFetch = site.rss ?? site.url;

  try {
    const { text, contentType } = await fetchText(urlToFetch);
    const isXml = contentType.includes("xml") || urlToFetch.endsWith(".xml") || text.trim().startsWith("<?xml");

    if (isXml) {
      const rssItems = parseRss(text, site.url, site.name, site.categories);
      if (rssItems.length > 0) {
        return rssItems;
      }
    }
  } catch (error) {
    console.warn(`RSS fetch failed for ${site.name} (${urlToFetch}):`, error instanceof Error ? error.message : error);
  }

  try {
    const { text } = await fetchText(site.url);
    const htmlItems = parseHtml(text, site);
    return htmlItems;
  } catch (error) {
    console.error(`HTML fallback failed for ${site.name} (${site.url}):`, error instanceof Error ? error.message : error);
    return [];
  }
}

export async function scrapeAll() {
  const allItems: DiscoverItem[] = [];

  for (const site of sites) {
    console.log(`Scraping ${site.name}...`);
    const items = await scrapeSite(site);
    console.log(`  → Found ${items.length} item(s) for ${site.name}`);
    allItems.push(...items);
  }

  const count = saveItems(allItems);
  console.log(`Saved ${count} items into discover.db`);
  return allItems;
}


scrapeAll()