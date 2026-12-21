import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutAnimation } from 'react-native';
import { initDatabase } from '../database/database';
import { deleteVisit, getTodayVisits } from '../services/visitService';
import { SYNC_STATUS, syncVisits } from '../services/syncService';

const MIN_MANUAL_SYNC_FEEDBACK_MS = 420;
const AUTO_DISMISS_SYNC_BANNER_MS = 4000;

export function useVisits(isOnline, isNetworkReady) {
  const [visits, setVisits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [syncMessage, setSyncMessage] = useState(null);

  const isDbReadyRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const wasOnlineRef = useRef(null);
  const didInitialAutoSyncRef = useRef(false);
  const isMountedRef = useRef(true);
  const syncDelayTimerRef = useRef(null);
  const syncMsgTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (syncDelayTimerRef.current) {
        clearTimeout(syncDelayTimerRef.current);
      }
      if (syncMsgTimerRef.current) {
        clearTimeout(syncMsgTimerRef.current);
      }
    };
  }, []);

  const setSmoothSyncMessage = useCallback((message, { autoClearMs = 0 } = {}) => {
    if (syncMsgTimerRef.current) {
      clearTimeout(syncMsgTimerRef.current);
      syncMsgTimerRef.current = null;
    }

    LayoutAnimation.configureNext?.(LayoutAnimation.Presets.easeInEaseOut);
    setSyncMessage(message);

    if (message && autoClearMs > 0) {
      syncMsgTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) {
          return;
        }
        LayoutAnimation.configureNext?.(LayoutAnimation.Presets.easeInEaseOut);
        setSyncMessage(null);
        syncMsgTimerRef.current = null;
      }, autoClearMs);
    }
  }, []);

  const clearSyncMessage = useCallback(() => {
    setSmoothSyncMessage(null);
  }, [setSmoothSyncMessage]);

  const latestLoadResultRef = useRef({ ok: false, visits: [] });

  const loadVisits = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) {
      setIsLoading(true);
    }

    const dbInit = await initDatabase();
    if (!isMountedRef.current) {
      return false;
    }
    if (!dbInit.ok) {
      setError(dbInit.error || 'Could not open local SQLite database.');
      setIsLoading(false);
      latestLoadResultRef.current = { ok: false, visits: [] };
      return false;
    }

    isDbReadyRef.current = true;
    const result = await getTodayVisits(new Date());
    if (!isMountedRef.current) {
      return result.ok;
    }
    if (result.ok) {
      if (hasLoadedOnceRef.current) {
        LayoutAnimation.configureNext?.(LayoutAnimation.Presets.easeInEaseOut);
      }
      hasLoadedOnceRef.current = true;
      setVisits(result.visits);
      setError(null);
      latestLoadResultRef.current = { ok: true, visits: result.visits };
    } else {
      setError(result.error);
      latestLoadResultRef.current = { ok: false, visits: [] };
    }
    setIsLoading(false);
    return result.ok;
  }, []);

  const runSync = useCallback(
    async ({ manual = false } = {}) => {
      if (!isOnline) {
        if (manual) {
          setSmoothSyncMessage(
            'Offline — visits are saved locally and will sync when signal returns.',
            { autoClearMs: AUTO_DISMISS_SYNC_BANNER_MS },
          );
        }
        return null;
      }

      if (!isDbReadyRef.current) {
        const dbInit = await initDatabase();
        if (!isMountedRef.current) {
          return null;
        }
        if (!dbInit.ok) {
          setError(dbInit.error || 'Database unavailable for sync.');
          return null;
        }
        isDbReadyRef.current = true;
      }

      setIsSyncing(true);
      if (manual) {
        setSmoothSyncMessage(null);
      }

      let summary;
      if (manual) {
        const minFeedbackDelay = new Promise(resolve => {
          if (syncDelayTimerRef.current) {
            clearTimeout(syncDelayTimerRef.current);
          }
          syncDelayTimerRef.current = setTimeout(() => {
            syncDelayTimerRef.current = null;
            resolve();
          }, MIN_MANUAL_SYNC_FEEDBACK_MS);
        });
        [summary] = await Promise.all([syncVisits({ manual }), minFeedbackDelay]);
      } else {
        summary = await syncVisits({ manual: false });
      }

      if (!isMountedRef.current) {
        return summary;
      }

      await loadVisits({ showLoading: false });
      if (!isMountedRef.current) {
        return summary;
      }

      setIsSyncing(false);

      if (summary.skipped) {
        return summary;
      }

      if (summary.error) {
        setSmoothSyncMessage(`Sync encountered an error: ${summary.error}`);
      } else if (manual && summary.attempted === 0) {
        setSmoothSyncMessage('All visits are already synced. Everything is up to date.', {
          autoClearMs: AUTO_DISMISS_SYNC_BANNER_MS,
        });
      } else if (summary.attempted > 0) {
        if (summary.failed === 0) {
          setSmoothSyncMessage(
            `Synced ${summary.synced} visit${summary.synced === 1 ? '' : 's'} successfully.`,
            { autoClearMs: AUTO_DISMISS_SYNC_BANNER_MS },
          );
        } else {
          setSmoothSyncMessage(
            `Synced ${summary.synced}, failed ${summary.failed}. Tap Retry on failed cards.`,
          );
        }
      }

      return summary;
    },
    [isOnline, loadVisits, setSmoothSyncMessage],
  );

  const removeVisit = useCallback(
    async id => {
      if (!isDbReadyRef.current) {
        const dbInit = await initDatabase();
        if (!dbInit.ok) {
          setError(dbInit.error || 'Database unavailable.');
          return { success: false, error: dbInit.error || 'Database unavailable.' };
        }
        isDbReadyRef.current = true;
      }

      LayoutAnimation.configureNext?.(LayoutAnimation.Presets.easeInEaseOut);
      setVisits(prev => prev.filter(visit => visit.id !== id));

      const result = await deleteVisit(id);
      if (!result.success) {
        setError(result.error || 'Unable to delete visit.');
        await loadVisits({ showLoading: false });
      }
      return result;
    },
    [loadVisits],
  );

  // Initial database setup and load on mount
  useEffect(() => {
    loadVisits({ showLoading: true });
  }, [loadVisits]);

  // Auto-sync on app start if online, and whenever connectivity transitions offline -> online
  useEffect(() => {
    if (!isNetworkReady) {
      return;
    }

    const previousOnline = wasOnlineRef.current;
    wasOnlineRef.current = isOnline;

    if (!isOnline) {
      return;
    }

    if (!didInitialAutoSyncRef.current) {
      didInitialAutoSyncRef.current = true;
      runSync({ manual: false });
      return;
    }

    if (previousOnline === false && isOnline) {
      runSync({ manual: false });
    }
  }, [isOnline, isNetworkReady, runSync]);

  const counts = useMemo(() => {
    let synced = 0;
    let pending = 0;
    let failed = 0;

    for (const visit of visits) {
      if (visit.syncStatus === SYNC_STATUS.SYNCED) {
        synced += 1;
      } else if (visit.syncStatus === SYNC_STATUS.FAILED) {
        failed += 1;
      } else {
        pending += 1;
      }
    }

    return {
      total: visits.length,
      synced,
      pending,
      failed,
    };
  }, [visits]);

  const refreshVisits = useCallback(async () => {
    const ok = await loadVisits({ showLoading: false });
    if (!ok || !isMountedRef.current) {
      return false;
    }

    const loadedVisits = latestLoadResultRef.current.visits || [];
    const hasPendingVisits = loadedVisits.some(
      visit => visit.syncStatus === SYNC_STATUS.PENDING,
    );

    if (isOnline && isNetworkReady && hasPendingVisits) {
      await runSync({ manual: false });
    }

    return true;
  }, [isOnline, isNetworkReady, loadVisits, runSync]);

  return {
    visits,
    counts,
    isLoading,
    isSyncing,
    error,
    syncMessage,
    clearSyncMessage,
    refreshVisits,
    syncNow: () => runSync({ manual: true }),
    removeVisit,
  };
}
