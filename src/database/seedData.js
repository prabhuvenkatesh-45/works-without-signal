import { getTodayDateRange } from '../utils/dateUtils';

function clampTimestampToToday(referenceDate, minutesAgo, fallbackMinutesAfterMidnight) {
  const { startIso } = getTodayDateRange(referenceDate);
  const startMs = new Date(startIso).getTime();
  const nowMs = referenceDate.getTime();
  const candidateMs = nowMs - minutesAgo * 60 * 1000;
  const clampedMs = Math.max(startMs + fallbackMinutesAfterMidnight * 60 * 1000, candidateMs);
  return new Date(Math.min(clampedMs, nowMs)).toISOString();
}

export const CURRENT_SEED_VERSION = '2';

/**
 * Builds one fresh sample shop visit for each sync status (synced, pending, failed)
 * with timestamps guaranteed to fall within the current local calendar day.
 */
export function buildSampleVisits(referenceDate = new Date()) {
  const syncedCreatedAt = clampTimestampToToday(referenceDate, 90, 1);
  const syncedAttemptAt = clampTimestampToToday(referenceDate, 85, 2);
  const failedCreatedAt = clampTimestampToToday(referenceDate, 45, 3);
  const failedAttemptAt = clampTimestampToToday(referenceDate, 40, 4);
  const pendingCreatedAt = clampTimestampToToday(referenceDate, 15, 5);

  return [
    {
      id: 'visit_sample_synced_v2',
      shopName: 'Annapurna Super Mart',
      outcome: 'Order Placed',
      notes: 'Ordered 30 boxes of biscuit packs and tea pouches for Friday delivery.',
      createdAt: syncedCreatedAt,
      syncStatus: 'synced',
      retryCount: 0,
      lastSyncAttempt: syncedAttemptAt,
    },
    {
      id: 'visit_sample_failed_v2',
      shopName: 'Vignesh Traders & Stores',
      outcome: 'Follow-up Required',
      notes: 'Weak signal timeout during upload. Tap Retry or Sync to upload.',
      createdAt: failedCreatedAt,
      syncStatus: 'failed',
      retryCount: 3,
      lastSyncAttempt: failedAttemptAt,
    },
    {
      id: 'visit_sample_pending_v2',
      shopName: 'Kaveri Agro & Kirana',
      outcome: 'Interested',
      notes: 'Owner asked to share wholesale margin sheet for new beverage line.',
      createdAt: pendingCreatedAt,
      syncStatus: 'pending',
      retryCount: 0,
      lastSyncAttempt: null,
    },
  ];
}

async function insertSampleVisits(db, referenceDate = new Date()) {
  const samples = buildSampleVisits(referenceDate);
  for (const visit of samples) {
    await db.execute(
      `INSERT OR IGNORE INTO visits (
        id, shopName, outcome, notes, createdAt, syncStatus, retryCount, lastSyncAttempt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        visit.id,
        visit.shopName,
        visit.outcome,
        visit.notes,
        visit.createdAt,
        visit.syncStatus,
        visit.retryCount,
        visit.lastSyncAttempt,
      ],
    );
  }
}

/**
 * Seeds one sample visit per sync status when the visits table is empty.
 * Leaves existing user data untouched.
 */
export async function seedInitialVisitsIfEmpty(db, referenceDate = new Date()) {
  const countResult = await db.execute('SELECT COUNT(*) AS count FROM visits');
  const firstRow = Array.isArray(countResult?.rows) ? countResult.rows[0] : null;
  const existingCount = Number(firstRow?.count ?? 0);

  if (existingCount > 0) {
    return false;
  }

  await insertSampleVisits(db, referenceDate);
  return true;
}

/**
 * Runs a one-time dataset reset for CURRENT_SEED_VERSION: clears any previous
 * rows once, seeds fresh sample data for all statuses, and records the version
 * in app_meta so subsequent restarts preserve user-added visits.
 */
export async function migrateAndSeedDatabase(db, referenceDate = new Date()) {
  const metaResult = await db.execute(
    "SELECT value FROM app_meta WHERE key = 'seed_version'",
  );
  const firstRow = Array.isArray(metaResult?.rows) ? metaResult.rows[0] : null;
  const currentVersion = firstRow?.value != null ? String(firstRow.value) : null;

  if (currentVersion === CURRENT_SEED_VERSION) {
    return false;
  }

  await db.execute('DELETE FROM visits');
  await insertSampleVisits(db, referenceDate);
  await db.execute(
    "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', ?)",
    [CURRENT_SEED_VERSION],
  );
  return true;
}
