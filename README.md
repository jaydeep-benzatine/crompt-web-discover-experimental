# web-intrest-scraper

A Bun-based web scraper that reads a hardcoded source list, extracts feed or HTML metadata, and stores results in `discover.db` using `bun:sqlite`.

To install dependencies:

```bash
bun install
```

To run the scraper:

```bash
bun run index.ts
```

To start the API server:

```bash
bun run start
```

The API exposes:
- `GET /categories` — returns all available story categories
- `GET /stories?category=all` — returns all stories
- `GET /stories?category=<category>` — returns stories filtered by category

The scraper writes a SQLite database file named `discover.db` in the project root.

This project was created using `bun init`. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
