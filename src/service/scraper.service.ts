import { XMLParser } from 'fast-xml-parser';
import { parse as parseHtmlDocument } from 'node-html-parser';
import type { SiteConfig } from '../config/sites.js';
import { sites } from '../config/sites.js';
import { getDatabase } from '../db/database.js';
import type { DiscoverItem } from './discover.service.js';
import { saveDiscoverItems } from './discover.service.js';
import { getEnv } from '../config/env.js';
import { jitterDelay } from '../utils/delay.js';

const env = getEnv();

const MAX_ITEMS_PER_SOURCE = env.scraperMaxItemsPerSource;
const FETCH_TIMEOUT_MS = env.scraperFetchTimeoutMs;
const SCRAPER_CONCURRENCY = env.scraperConcurrency;

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  ignoreDeclaration: true,
  parseTagValue: false,
  trimValues: true,
});

function normalizeText(value: string | null | undefined) {
  return value?.trim().replace(/\s+/g, ' ') ?? '';
}

function stripHtmlTags(value: string | null | undefined) {
  if (!value) return '';
  const doc = parseHtmlDocument(`<div>${value}</div>`);
  return normalizeText(doc.textContent ?? '');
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

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Cache-Control': 'no-cache',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Upgrade-Insecure-Requests': '1',
};

async function fetchText(url: string) {
  const startedAt = Date.now();
  console.log(`[fetch] GET ${url}`);
  const response = await fetch(url, {
    headers: {
      // Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      // 'User-Agent': 'DiscoverScraper/1.0 (+https://localhost)',
      ...BROWSER_HEADERS,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${url}: ${response.status} ${response.statusText}`,
    );
  }

  console.log(`[fetch] ${url} -> ${response.status} in ${Date.now() - startedAt}ms`);
  return {
    text: await response.text(),
    contentType: response.headers.get('content-type') ?? '',
  };
}

function parseRss(
  xmlText: string,
  baseUrl: string,
  defaultSource: string,
  categories: string[],
): DiscoverItem[] {
  console.log(`[parse-rss] ${defaultSource} feed size=${xmlText.length}`);
  const feed = xmlParser.parse(xmlText);
  const items =
    (feed?.rss?.channel?.item && ensureArray(feed.rss.channel.item)) ||
    (feed?.feed?.entry && ensureArray(feed.feed.entry)) ||
    [];

  const results: DiscoverItem[] = [];

  for (const item of items) {
    if (results.length >= MAX_ITEMS_PER_SOURCE) break;

    const title = stripHtmlTags(item.title?.['#text'] ?? item.title ?? '');
    const link = resolveUrl(
      item.link?.['@_href'] ??
        item.link?.['#text'] ??
        item.link?.href ??
        item.guid?.['#text'] ??
        item.guid ??
        item.link,
      baseUrl,
    );
    const description = stripHtmlTags(
      item.description?.['#text'] ??
        item.description ??
        item.summary?.['#text'] ??
        item.summary ??
        item['content:encoded']?.['#text'] ??
        item['content:encoded'] ??
        '',
    );
    const rawThumbnail =
      item.enclosure?.['@_url'] ??
      item['media:content']?.['@_url'] ??
      item['media:thumbnail']?.['@_url'] ??
      item.image?.url?.['#text'] ??
      item.image?.url;
    const thumbnail = resolveUrl(rawThumbnail, baseUrl);
    const publishedAt =
      normalizeText(
        item.pubDate?.['#text'] ??
          item.pubDate ??
          item.published?.['#text'] ??
          item.published ??
          item.updated?.['#text'] ??
          item.updated ??
          '',
      ) || null;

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

  console.log(`[parse-rss] ${defaultSource} parsed ${results.length} item(s)`);
  return results;
}

function parseHtml(htmlText: string, site: SiteConfig): DiscoverItem[] {
  console.log(`[parse-html] ${site.name} page size=${htmlText.length}`);
  const doc = parseHtmlDocument(htmlText);

  const title = stripHtmlTags(
    doc.querySelector("meta[property='og:title']")?.getAttribute('content') ||
      doc.querySelector("meta[name='twitter:title']")?.getAttribute('content') ||
      doc.querySelector('title')?.text ||
      site.name,
  );

  const description = stripHtmlTags(
    doc
      .querySelector("meta[property='og:description']")
      ?.getAttribute('content') ||
      doc.querySelector("meta[name='description']")?.getAttribute('content') ||
      doc
        .querySelector("meta[name='twitter:description']")
        ?.getAttribute('content') ||
      '',
  );

  const rawThumbnail =
    doc.querySelector("meta[property='og:image']")?.getAttribute('content') ||
    doc.querySelector("meta[name='twitter:image']")?.getAttribute('content') ||
    doc.querySelector('img[src]')?.getAttribute('src') ||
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

function extractStoryContent(htmlText: string): string {
  const doc = parseHtmlDocument(htmlText);
  
  // Try common article content selectors
  const contentSelectors = [
    'article',
    '[role="main"]',
    '.post-content',
    '.article-content',
    '.entry-content',
    '.content',
    'main',
  ];
  
  let contentElement = null;
  for (const selector of contentSelectors) {
    contentElement = doc.querySelector(selector);
    if (contentElement) break;
  }
  
  // Fallback to body if no article element found
  if (!contentElement) {
    contentElement = doc.querySelector('body') || doc;
  }
  
  // Extract and normalize text
  const text = contentElement.textContent || '';
  return normalizeText(text);
}

async function enrichItemsWithContent(items: DiscoverItem[]): Promise<DiscoverItem[]> {
  console.log(`[enrich] starting content extraction for ${items.length} item(s)`);
  const CONTENT_FETCH_CONCURRENCY = env.scraperContentFetchConcurrency;
  const enriched: DiscoverItem[] = [];
  
  for (const group of chunk(items, CONTENT_FETCH_CONCURRENCY)) {
    const results = await Promise.all(
      group.map(async (item) => {
        try {
          const { text } = await fetchText(item.itemUrl);
          const fullContent = extractStoryContent(text);
          console.log(`[enrich] extracted content from ${item.itemUrl} (${fullContent.length} chars)`);
          return {
            ...item,
            full_content: fullContent.length > 0 ? fullContent : null,
          };
        } catch (error) {
          console.warn(
            `[enrich] failed to fetch content from ${item.itemUrl}:`,
            error instanceof Error ? error.message : error,
          );
          return item;
        }
      }),
    );
    enriched.push(...results);
  }
  
  console.log(`[enrich] completed content extraction`);
  return enriched;
}

export async function scrapeSite(site: SiteConfig) {
  const urlToFetch = site.rss ?? site.url;
  const startedAt = Date.now();
  console.log(`[site] start ${site.name} (${urlToFetch})`);

  try {
    const { text, contentType } = await fetchText(urlToFetch);
    const isXml =
      contentType.includes('xml') ||
      urlToFetch.endsWith('.xml') ||
      text.trim().startsWith('<?xml');
    console.log(
      `[site] ${site.name} content-type=${contentType || 'unknown'} xml=${isXml}`,
    );

    if (isXml) {
      const rssItems = parseRss(text, site.url, site.name, site.categories);
      if (rssItems.length > 0) {
        console.log(`[site] done ${site.name} via rss in ${Date.now() - startedAt}ms`);
        return rssItems;
      }
      console.log(`[site] ${site.name} rss returned 0 items, falling back to html`);
    }
  } catch (error) {
    console.warn(
      `RSS fetch failed for ${site.name} (${urlToFetch}):`,
      error instanceof Error ? error.message : error,
    );
  }

  try {
    const { text } = await fetchText(site.url);
    const htmlItems = parseHtml(text, site);
    console.log(`[site] done ${site.name} via html in ${Date.now() - startedAt}ms`);
    return htmlItems;
  } catch (error) {
    console.error(
      `HTML fallback failed for ${site.name} (${site.url}):`,
      error instanceof Error ? error.message : error,
    );
    console.log(`[site] failed ${site.name} after ${Date.now() - startedAt}ms`);
    return [];
  }
}

export async function scrapeAllSites() {
  const allItems: DiscoverItem[] = [];
  const startedAt = Date.now();
  console.log(
    `[scrape-all] starting ${sites.length} source(s), concurrency=${SCRAPER_CONCURRENCY}`,
  );

  for (const group of chunk(sites, SCRAPER_CONCURRENCY)) {
    const results = await Promise.all(
      group.map(async (site) => {
        console.log(`Scraping ${site.name}...`);
        const items = await scrapeSite(site);
        console.log(`  -> Found ${items.length} item(s) for ${site.name}`);
        return items;
      }),
    );
    allItems.push(...results.flat());
  }

  const count = saveDiscoverItems(allItems);
  console.log(
    `Saved ${count} items into discover.db in ${Date.now() - startedAt}ms`,
  );

  // Extract full content from story links
  console.log(`[scrape-all] starting content extraction phase`);
  await jitterDelay();
  const enrichedItems = await enrichItemsWithContent(allItems);
  const db = getDatabase();
  const updateStmt = db.prepare('UPDATE discover SET full_content = ? WHERE itemUrl = ?');
  
  for (const item of enrichedItems) {
    if (item.full_content) {
      updateStmt.run(item.full_content, item.itemUrl);
    }
  }
  console.log(`[scrape-all] updated full_content for ${enrichedItems.length} item(s)`);

  return allItems;
}

export async function runScraperCycle() {
  const startedAt = Date.now();
  console.info(`[scraper] cycle started at ${new Date().toISOString()}`);

  try {
    const items = await scrapeAllSites();
    console.info(
      `[scraper] cycle finished with ${items.length} item(s) in ${Date.now() - startedAt}ms`,
    );
    return items;
  } catch (error) {
    console.error(
      '[scraper] cycle failed:',
      error instanceof Error ? error.message : error,
    );
    throw error;
  }
}

export function startScraperScheduler(intervalMinutes: number) {
  const safeIntervalMinutes = Math.max(1, Math.floor(intervalMinutes));
  const intervalMs = safeIntervalMinutes * 60 * 1000;
  console.info(
    `[scraper] scheduler enabled every ${safeIntervalMinutes} minute(s)`,
  );

  let timer: NodeJS.Timeout | undefined;
  const tick = () => {
    void runScraperCycle();
  };

  tick();
  timer = setInterval(tick, intervalMs);
  timer.unref?.();

  return () => {
    if (timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
