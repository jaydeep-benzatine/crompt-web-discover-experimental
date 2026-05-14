import { closeDatabase } from '../db/database.js';
import { scrapeAllSites } from '../service/scraper.service.js';

export async function runScrapeCli() {
  console.log('Starting discover scraper...');
  try {
    const items = await scrapeAllSites();
    console.log(`Scraper completed. ${items.length} total items processed.`);
  } catch (error) {
    console.error('Scraper failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
