import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { getResponsiveMetrics } from '../utils/responsive';

export function useResponsiveLayout() {
  const { width, height, fontScale } = useWindowDimensions();

  return useMemo(
    () => getResponsiveMetrics({ width, height, fontScale }),
    [width, height, fontScale],
  );
}
