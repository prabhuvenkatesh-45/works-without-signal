import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

function resolveIsOnline(state) {
  if (!state) {
    return false;
  }
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    NetInfo.fetch()
      .then(state => {
        if (mounted) {
          setIsOnline(resolveIsOnline(state));
          setIsReady(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setIsOnline(false);
          setIsReady(true);
        }
      });

    const unsubscribe = NetInfo.addEventListener(state => {
      if (mounted) {
        setIsOnline(resolveIsOnline(state));
        setIsReady(true);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return { isOnline, isReady };
}
