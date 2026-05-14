# web-intrest-scraper

A small news discovery app with a React/Vite client, an Express API, a feed scraper, and a SQLite database.

The project uses Bun for package management and script running during development. Production runs on Node.js.

## Backend Structure

The backend now follows a layered `src/` layout:

- `src/config` for environment and source configuration
- `src/db` for database initialization
- `src/repositories` for persistence and queries
- `src/services` for scraping and business logic
- `src/http` for controllers, routes, and middleware
- `src/server.ts` for the HTTP bootstrap
- `src/cli/scrape.ts` for the standalone scraper entrypoint

The old root files remain as thin compatibility wrappers so existing scripts keep working.

## Requirements

- Bun 1.3+
- Node.js 24+

Node 24+ is required for the modern ESM toolchain, built-in `fetch`, and `AbortSignal.timeout()`.

## Setup

```bash
bun install
```

## Development

Start the API:

```bash
bun run dev
```

Start the client from the `client` folder:

```bash
bun run dev
```

The Vite dev server proxies `/categories`, `/stories`, and `/search` to the API on port `3000`.

## Scraping

Run one scraper cycle:

```bash
bun run scrape
```

The scraper:

- Fetches RSS first and falls back to page metadata.
- Uses per-request timeouts so one slow source cannot block the run.
- Scrapes sources in small concurrent batches.
- Upserts stories into `discover.db`.

## Production

Build the API and client:

```bash
bun run build
```

Start the compiled Express server with Node:

```bash
bun run start
```

Useful environment variables:

- `PORT`: API port, default `3000`.
- `HOST`: API host, default `127.0.0.1`.
- `ENABLE_SCRAPER`: set to `true` to run scraper cycles inside the API process.
- `SCRAPE_INTERVAL_MINUTES`: scraper interval when `ENABLE_SCRAPER=true`, default `15`.
- `DATABASE_PATH`: SQLite database file path, default `discover.db`.

## API

- `GET /health`
- `GET /categories`
- `GET /stories?category=all&limit=10&offset=0`
- `GET /search?q=<term>&category=all&limit=10&offset=0`
- `POST /scrape`
