export type AppConfig = {
  port: number;
  host: string;
  enableScraper: boolean;
  scrapeIntervalMinutes: number;
  databasePath: string;
};

function parseNumber(value: string | undefined, fallback: number) {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseBoolean(value: string | undefined, fallback = false) {
  if (value === undefined) return fallback;
  return value.trim().toLowerCase() === 'true';
}

export function getEnv(): AppConfig {
  return {
    port: parseNumber(process.env.PORT, 3000),
    host: process.env.HOST ?? '127.0.0.1',
    enableScraper: parseBoolean(process.env.ENABLE_SCRAPER),
    scrapeIntervalMinutes: parseNumber(process.env.SCRAPE_INTERVAL_MINUTES, 15),
    databasePath: process.env.DATABASE_PATH ?? 'discover.db',
  };
}
