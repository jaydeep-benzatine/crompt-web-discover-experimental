import { z } from 'zod';

const configSchema = z.object({
  port: z.coerce.number().int().positive().default(3000),
  host: z.string().default('127.0.0.1'),
  enableScraper: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  scrapeIntervalMinutes: z.coerce.number().int().positive().default(15),
  databasePath: z.string().default('discover.db'),
  scraperConcurrency: z.coerce.number().int().positive().default(3),
  scraperFetchTimeoutMs: z.coerce.number().int().positive().default(15_000),
  scraperMaxItemsPerSource: z.coerce.number().int().positive().default(10),
  scraperContentFetchConcurrency: z.coerce.number().int().positive().default(2),
});

export type AppConfig = z.infer<typeof configSchema>;

export function getEnv(): AppConfig {
  return configSchema.parse(process.env);
}
