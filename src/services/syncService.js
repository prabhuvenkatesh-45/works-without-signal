import { visitRepository } from '../database/visitRepository';

export const MAX_AUTO_RETRIES = 3;

export const SYNC_STATUS = {
  PENDING: 'pending',
  SYNCED: 'synced',
  FAILED: 'failed',
};

let isSyncRunning = false;
const activeVisitIds = new Set();

export function isSyncLocked() {
  return isSyncRunning;
}

export function isVisitLocked(visitId) {
  return activeVisitIds.has(visitId);
}

/**
 * Simulates an async backend upload.
 * Fails deterministically if notes contain the word "fail" (case-insensitive),
 * or randomly ~30% of the time otherwise.
 */
export function mockUploadVisit(
  visit,
  { delayMs = 350, randomFn = Math.random } = {},
) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const notes = typeof visit?.notes === 'string' ? visit.notes : '';
      const hasFailKeyword = /\bfail\b/i.test(notes) || notes.toLowerCase().includes('fail');

      if (hasFailKeyword) {
        reject(new Error('Simulated server error (note contained "fail").'));
        return;
      }

      if (randomFn() < 0.3) {
        reject(new Error('Simulated transient network failure.'));
        return;
      }

      resolve({
        ok: true,
        id: visit.id,
        syncedAt: new Date().toISOString(),
      });
    }, delayMs);
  });
}

/**
 * Syncs pending and eligible failed visits using an in-memory concurrency lock.
 * - Never updates synced visits.
 * - Each visit receives at most ONE attempt per sync run.
 * - Automatic runs skip failed visits that have reached MAX_AUTO_RETRIES.
 * - Manual runs (manual: true) reset the retry counter on capped failed visits.
 */
export async function syncVisits({
  repository = visitRepository,
  manual = false,
  apiClient = mockUploadVisit,
  now = () => new Date().toISOString(),
} = {}) {
  if (isSyncRunning) {
    return {
      skipped: true,
      reason: 'sync_in_progress',
      attempted: 0,
      synced: 0,
      failed: 0,
      error: null,
    };
  }

  isSyncRunning = true;
  let attempted = 0;
  let synced = 0;
  let failed = 0;

  try {
    const candidates = await repository.getPendingOrFailedVisits();
    const attemptedInRun = new Set();

    for (const visit of candidates) {
      if (!visit || !visit.id) {
        continue;
      }

      if (
        visit.syncStatus !== SYNC_STATUS.PENDING &&
        visit.syncStatus !== SYNC_STATUS.FAILED
      ) {
        continue;
      }

      if (attemptedInRun.has(visit.id) || activeVisitIds.has(visit.id)) {
        continue;
      }

      const priorRetries = Number(visit.retryCount || 0);
      const isFailedAtCap =
        visit.syncStatus === SYNC_STATUS.FAILED && priorRetries >= MAX_AUTO_RETRIES;

      if (!manual && isFailedAtCap) {
        continue;
      }

      const baseRetryCount = manual && isFailedAtCap ? 0 : priorRetries;

      attemptedInRun.add(visit.id);
      activeVisitIds.add(visit.id);
      attempted += 1;

      const attemptTimestamp = now();

      try {
        await apiClient(visit);
        await repository.updateVisitSyncStatus({
          id: visit.id,
          syncStatus: SYNC_STATUS.SYNCED,
          retryCount: baseRetryCount,
          lastSyncAttempt: attemptTimestamp,
        });
        synced += 1;
      } catch (err) {
        console.warn(`[syncService] Visit ${visit.id} sync failed:`, err?.message || err);
        try {
          await repository.updateVisitSyncStatus({
            id: visit.id,
            syncStatus: SYNC_STATUS.FAILED,
            retryCount: baseRetryCount + 1,
            lastSyncAttempt: attemptTimestamp,
          });
        } catch (dbErr) {
          console.error('[syncService] Failed to persist failed sync metadata:', dbErr);
        }
        failed += 1;
      } finally {
        activeVisitIds.delete(visit.id);
      }
    }

    return {
      skipped: false,
      reason: null,
      attempted,
      synced,
      failed,
      error: null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected sync error';
    console.error('[syncService] Sync run error:', err);
    return {
      skipped: false,
      reason: 'error',
      attempted,
      synced,
      failed,
      error: message,
    };
  } finally {
    isSyncRunning = false;
  }
}
