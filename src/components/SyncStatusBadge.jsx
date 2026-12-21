import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/colors';
import { FONT_STYLES } from '../constants/fonts';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { FONT_SCALE_CAPS } from '../utils/responsive';

const STATUS_CONFIG = {
  synced: {
    label: 'Synced',
    dot: COLORS.syncedCircle,
    text: COLORS.syncedText,
    bg: COLORS.syncedCircleBg,
  },
  pending: {
    label: 'Pending',
    dot: COLORS.pendingCircle,
    text: COLORS.pendingText,
    bg: COLORS.pendingCircleBg,
  },
  failed: {
    label: 'Failed',
    dot: COLORS.failedCircle,
    text: COLORS.failedText,
    bg: COLORS.failedCircleBg,
  },
};

export function SyncStatusBadge({ status }) {
  const { spacing, typography, sizes } = useResponsiveLayout();
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const dotSize = sizes.statusDot;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bg,
          paddingHorizontal: spacing.badgePadX,
          paddingVertical: spacing.badgePadY,
        },
      ]}>
      <View
        style={[
          styles.dot,
          {
            backgroundColor: config.dot,
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
            marginRight: spacing.badgeDotGap,
          },
        ]}
      />
      <Text
        style={[styles.label, { color: config.text, fontSize: typography.badge - 0.5 }]}
        numberOfLines={1}
        ellipsizeMode="tail"
        maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    maxWidth: '100%',
    borderRadius: 999,
  },
  dot: {
    flexShrink: 0,
  },
  label: {
    ...FONT_STYLES.monoBold,
    letterSpacing: 0.2,
  },
});
