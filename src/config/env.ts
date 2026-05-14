import 'dotenv/config';
import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('127.0.0.1'),
  ENABLE_SCRAPER: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  SCRAPE_INTERVAL_MINUTES: z.coerce.number().int().positive().default(15),
  DATABASE_URL: z
    .string()
    .min(
      1,
      'DATABASE_URL is required (e.g. mysql://user:pass@127.0.0.1:3306/discover)',
    ),
  SCRAPER_CONCURRENCY: z.coerce.number().int().positive().default(3),
  SCRAPER_FETCH_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  SCRAPER_MAX_ITEMS_PER_SOURCE: z.coerce.number().int().positive().default(10),
  SCRAPER_CONTENT_FETCH_CONCURRENCY: z.coerce.number().int().positive().default(2),
});

export type AppConfig = z.infer<typeof configSchema>;

export function getEnv(): AppConfig {
  return configSchema.parse(process.env);
}
