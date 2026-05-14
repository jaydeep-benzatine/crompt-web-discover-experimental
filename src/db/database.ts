import { drizzle } from 'drizzle-orm/mysql2';
import type { MySql2Database } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { getEnv } from '../config/env.js';
import * as schema from './schema.js';

let pool: mysql.Pool | undefined;
let db: MySql2Database<typeof schema> | undefined;

export function getPool(): mysql.Pool {
  pool ??= mysql.createPool(getEnv().DATABASE_URL);
  return pool;
}

export function getDb() {
  db ??= drizzle(getPool(), { schema, mode: 'default' });
  return db;
}

export async function closeDatabase() {
  if (!pool) return;
  await pool.end();
  pool = undefined;
  db = undefined;
}
