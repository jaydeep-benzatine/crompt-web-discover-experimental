import Database from 'better-sqlite3';
import path from 'node:path';
import { getEnv } from '../config/env.js';

let connection: Database.Database | undefined;

function initializeSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS discover (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      sourceUrl TEXT NOT NULL,
      itemUrl TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      thumbnail TEXT,
      publishedAt TEXT,
      category TEXT NOT NULL,
      scrapedAt TEXT NOT NULL,
      full_content TEXT,
      UNIQUE(source, itemUrl)
    );

    CREATE INDEX IF NOT EXISTS idx_discover_dates
      ON discover(publishedAt DESC, scrapedAt DESC);

    CREATE INDEX IF NOT EXISTS idx_discover_source
      ON discover(source);
  `);
}

function createConnection() {
  const databasePath = path.resolve(process.cwd(), getEnv().databasePath);
  const db = new Database(databasePath);

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  initializeSchema(db);
  return db;
}

export function getDatabase(): Database.Database {
  connection ??= createConnection();
  return connection;
}

export function closeDatabase() {
  if (!connection) return;
  connection.close();
  connection = undefined;
}
