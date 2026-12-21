jest.mock('../src/database/visitRepository', () => ({
  visitRepository: {
    insertVisit: jest.fn(),
    getTodayVisits: jest.fn(),
    getPendingOrFailedVisits: jest.fn(),
    updateVisitSyncStatus: jest.fn(),
  },
}));

import {
  MAX_AUTO_RETRIES,
  mockUploadVisit,
  SYNC_STATUS,
  syncVisits,
} from '../src/services/syncService';

function createMockRepo(initialVisits) {
  const store = initialVisits.map(v => ({ ...v }));

  return {
    store,
    getPendingOrFailedVisits: jest.fn(async () =>
      store
        .filter(v => v.syncStatus === 'pending' || v.syncStatus === 'failed')
        .map(v => ({ ...v })),
    ),
    updateVisitSyncStatus: jest.fn(
      async ({ id, syncStatus, retryCount, lastSyncAttempt }) => {
        const target = store.find(v => v.id === id);
        if (target) {
          target.syncStatus = syncStatus;
          target.retryCount = retryCount;
          target.lastSyncAttempt = lastSyncAttempt;
        }
      },
    ),
  };
}

describe('syncService', () => {
  test('syncs pending visits to synced and never re-syncs already synced visits', async () => {
    const repo = createMockRepo([
      {
        id: 'v-pending',
        shopName: 'Surya Traders',
        outcome: 'Order Placed',
        notes: 'All good',
        createdAt: '2026-12-18T09:00:00.000Z',
        syncStatus: SYNC_STATUS.PENDING,
        retryCount: 0,
        lastSyncAttempt: null,
      },
      {
        id: 'v-synced',
        shopName: 'Already Done Shop',
        outcome: 'Interested',
        notes: '',
        createdAt: '2026-12-18T08:00:00.000Z',
        syncStatus: SYNC_STATUS.SYNCED,
        retryCount: 0,
        lastSyncAttempt: '2026-12-18T08:05:00.000Z',
      },
    ]);

    const apiClient = jest.fn(async () => ({ ok: true }));
    const result = await syncVisits({
      repository: repo,
      apiClient,
      now: () => '2026-12-18T10:00:00.000Z',
    });

    expect(result).toEqual({
      skipped: false,
      reason: null,
      attempted: 1,
      synced: 1,
      failed: 0,
      error: null,
    });
    expect(apiClient).toHaveBeenCalledTimes(1);
    expect(apiClient).toHaveBeenCalledWith(expect.objectContaining({ id: 'v-pending' }));
    expect(repo.store.find(v => v.id === 'v-pending')).toMatchObject({
      syncStatus: SYNC_STATUS.SYNCED,
      retryCount: 0,
      lastSyncAttempt: '2026-12-18T10:00:00.000Z',
    });
  });

  test('marks visit failed when note contains "fail", attempts at most once per run, and never uses syncing status', async () => {
    const repo = createMockRepo([
      {
        id: 'v-fail',
        shopName: 'Corner Mart',
        outcome: 'Follow-up Required',
        notes: 'Trigger fail in mock sync',
        createdAt: '2026-12-18T09:10:00.000Z',
        syncStatus: SYNC_STATUS.PENDING,
        retryCount: 0,
        lastSyncAttempt: null,
      },
    ]);

    const apiClient = jest.fn(visit =>
      mockUploadVisit(visit, { delayMs: 5, randomFn: () => 0.99 }),
    );

    const result = await syncVisits({
      repository: repo,
      apiClient,
      now: () => '2026-12-18T10:01:00.000Z',
    });

    expect(result).toMatchObject({
      skipped: false,
      attempted: 1,
      synced: 0,
      failed: 1,
    });
    expect(apiClient).toHaveBeenCalledTimes(1);
    expect(repo.store[0]).toMatchObject({
      syncStatus: SYNC_STATUS.FAILED,
      retryCount: 1,
      lastSyncAttempt: '2026-12-18T10:01:00.000Z',
    });
    for (const call of repo.updateVisitSyncStatus.mock.calls) {
      expect(['pending', 'synced', 'failed']).toContain(call[0].syncStatus);
    }
  });

  test('caps automatic retries at MAX_AUTO_RETRIES and resets attempt on manual Sync Now', async () => {
    const repo = createMockRepo([
      {
        id: 'v-capped',
        shopName: 'Metro Provisions',
        outcome: 'Shop Closed',
        notes: 'No signal earlier',
        createdAt: '2026-12-18T07:00:00.000Z',
        syncStatus: SYNC_STATUS.FAILED,
        retryCount: MAX_AUTO_RETRIES,
        lastSyncAttempt: '2026-12-18T07:30:00.000Z',
      },
    ]);

    const apiClient = jest.fn(async () => ({ ok: true }));

    // Automatic sync must skip the capped failed visit
    const autoResult = await syncVisits({
      repository: repo,
      manual: false,
      apiClient,
      now: () => '2026-12-18T10:05:00.000Z',
    });

    expect(autoResult.attempted).toBe(0);
    expect(apiClient).not.toHaveBeenCalled();
    expect(repo.store[0].syncStatus).toBe(SYNC_STATUS.FAILED);

    // Manual sync resets retry cap and uploads
    const manualResult = await syncVisits({
      repository: repo,
      manual: true,
      apiClient,
      now: () => '2026-12-18T10:06:00.000Z',
    });

    expect(manualResult).toMatchObject({
      skipped: false,
      attempted: 1,
      synced: 1,
      failed: 0,
    });
    expect(apiClient).toHaveBeenCalledTimes(1);
    expect(repo.store[0]).toMatchObject({
      syncStatus: SYNC_STATUS.SYNCED,
      retryCount: 0,
      lastSyncAttempt: '2026-12-18T10:06:00.000Z',
    });
  });

  test('prevents duplicate concurrent sync runs with in-memory lock', async () => {
    const repo = createMockRepo([
      {
        id: 'v-concurrent',
        shopName: 'Ganga Stores',
        outcome: 'Interested',
        notes: '',
        createdAt: '2026-12-18T09:20:00.000Z',
        syncStatus: SYNC_STATUS.PENDING,
        retryCount: 0,
        lastSyncAttempt: null,
      },
    ]);

    let resolveUpload;
    const apiClient = jest.fn(
      () =>
        new Promise(resolve => {
          resolveUpload = resolve;
        }),
    );

    const firstRunPromise = syncVisits({ repository: repo, apiClient });
    // Yield microtask so first run acquires lock and enters apiClient
    await Promise.resolve();

    const secondRunResult = await syncVisits({ repository: repo, apiClient });
    expect(secondRunResult).toMatchObject({
      skipped: true,
      reason: 'sync_in_progress',
      attempted: 0,
    });

    resolveUpload({ ok: true });
    const firstRunResult = await firstRunPromise;

    expect(firstRunResult).toMatchObject({
      skipped: false,
      attempted: 1,
      synced: 1,
      failed: 0,
    });
    expect(apiClient).toHaveBeenCalledTimes(1);
  });
});
