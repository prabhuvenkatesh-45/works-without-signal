import { open } from '@op-engineering/op-sqlite';
import { migrateAndSeedDatabase } from './seedData';

const DB_NAME = 'works_without_signal.db';

let dbInstance = null;
let initPromise = null;

const CREATE_VISITS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY NOT NULL,
    shopName TEXT NOT NULL,
    outcome TEXT NOT NULL,
    notes TEXT,
    createdAt TEXT NOT NULL,
    syncStatus TEXT NOT NULL CHECK (syncStatus IN ('pending', 'synced', 'failed')),
    retryCount INTEGER NOT NULL DEFAULT 0,
    lastSyncAttempt TEXT
  );
`;

const CREATE_VISITS_CREATED_INDEX_SQL = `
  CREATE INDEX IF NOT EXISTS idx_visits_createdAt ON visits (createdAt DESC);
`;

const CREATE_META_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
`;

/**
 * Opens SQLite and ensures the visits table exists.
 * Never throws; returns { ok, db, error } so the UI can recover gracefully.
 */
export async function initDatabase() {
  if (dbInstance) {
    return { ok: true, db: dbInstance, error: null };
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      const db = open({ name: DB_NAME });
      await db.execute(CREATE_VISITS_TABLE_SQL);
      await db.execute(CREATE_VISITS_CREATED_INDEX_SQL);
      await db.execute(CREATE_META_TABLE_SQL);
      await migrateAndSeedDatabase(db);
      dbInstance = db;
      return { ok: true, db, error: null };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initialize SQLite database';
      console.error('[database] Initialization error:', err);
      initPromise = null;
      return { ok: false, db: null, error: message };
    }
  })();

  return initPromise;
}

export async function getDatabase() {
  const result = await initDatabase();
  if (!result.ok || !result.db) {
    throw new Error(result.error || 'Database unavailable');
  }
  return result.db;
}
