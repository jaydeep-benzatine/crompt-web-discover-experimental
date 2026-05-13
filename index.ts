import { scrapeAll } from "./scraper.ts";

(async () => {
  console.log("Starting discover scraper...");
  try {
    const items = await scrapeAll();
    console.log(`Scraper completed. ${items.length} total items processed.`);
  } catch (error) {
    console.error("Scraper failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  }
})();
