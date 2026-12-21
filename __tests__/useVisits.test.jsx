import React, { useEffect } from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

jest.mock('../src/database/database', () => ({
  initDatabase: jest.fn(() => Promise.resolve({ ok: true })),
}));

jest.mock('../src/services/visitService', () => ({
  getTodayVisits: jest.fn(),
  deleteVisit: jest.fn(),
}));

jest.mock('../src/services/syncService', () => ({
  SYNC_STATUS: { PENDING: 'pending', SYNCED: 'synced', FAILED: 'failed' },
  syncVisits: jest.fn(),
}));

import { getTodayVisits } from '../src/services/visitService';
import { syncVisits } from '../src/services/syncService';
import { useVisits } from '../src/hooks/useVisits';

function HookHarness({ isOnline = true, isNetworkReady = true, onChange }) {
  const state = useVisits(isOnline, isNetworkReady);
  useEffect(() => {
    onChange(state);
  }, [state, onChange]);
  return null;
}

describe('useVisits manual sync smoothness', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    getTodayVisits.mockResolvedValue({
      ok: true,
      visits: [
        {
          id: 'v1',
          shopName: 'Lakshmi Store',
          outcome: 'Order Placed',
          syncStatus: 'synced',
        },
      ],
    });
    syncVisits.mockResolvedValue({
      skipped: false,
      reason: null,
      attempted: 0,
      synced: 0,
      failed: 0,
      error: null,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('holds smooth loading indicator briefly when already synced, then shows and auto-dismisses status message', async () => {
    let latestState;
    let tree;

    await act(async () => {
      tree = ReactTestRenderer.create(
        <HookHarness onChange={state => { latestState = state; }} />,
      );
      await Promise.resolve();
    });

    expect(latestState.isLoading).toBe(false);
    expect(latestState.isSyncing).toBe(false);

    let syncPromise;
    act(() => {
      syncPromise = latestState.syncNow();
    });

    expect(latestState.isSyncing).toBe(true);
    expect(latestState.syncMessage).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(450);
      await syncPromise;
    });

    expect(latestState.isSyncing).toBe(false);
    expect(latestState.syncMessage).toBe(
      'All visits are already synced. Everything is up to date.',
    );

    await act(async () => {
      jest.advanceTimersByTime(4100);
    });

    expect(latestState.syncMessage).toBeNull();

    act(() => {
      tree.unmount();
    });
  });

  test('saves locally without syncing while offline, and auto-syncs pending visits on focus refresh when online', async () => {
    getTodayVisits.mockResolvedValue({
      ok: true,
      visits: [
        {
          id: 'v-pending',
          shopName: 'Offline Shop',
          outcome: 'Interested',
          syncStatus: 'pending',
        },
      ],
    });

    let latestState;
    let tree;

    await act(async () => {
      tree = ReactTestRenderer.create(
        <HookHarness
          isOnline={false}
          isNetworkReady={true}
          onChange={state => { latestState = state; }}
        />,
      );
      await Promise.resolve();
    });

    await act(async () => {
      await latestState.refreshVisits();
    });

    expect(latestState.visits).toHaveLength(1);
    expect(syncVisits).not.toHaveBeenCalled();

    await act(async () => {
      tree.update(
        <HookHarness
          isOnline={true}
          isNetworkReady={true}
          onChange={state => { latestState = state; }}
        />,
      );
      await Promise.resolve();
    });

    expect(syncVisits).toHaveBeenCalledWith({ manual: false });

    syncVisits.mockClear();

    await act(async () => {
      await latestState.refreshVisits();
    });

    expect(syncVisits).toHaveBeenCalledWith({ manual: false });

    act(() => {
      tree.unmount();
    });
  });
});
