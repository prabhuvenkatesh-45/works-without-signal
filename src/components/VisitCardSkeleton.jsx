import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { COLORS } from '../constants/colors';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

function ShimmerBar({ shimmerTranslate, style }) {
  return (
    <View style={[styles.skeletonBlock, style]}>
      <Animated.View
        style={[
          styles.shimmerBeam,
          { transform: [{ translateX: shimmerTranslate }] },
        ]}
      />
    </View>
  );
}

/**
 * Responsive shimmer placeholder matching VisitCard proportions across
 * compact phones, standard phones, landscape viewports, and tablets.
 */
export function VisitCardSkeleton({ stretchHeight = false, cardWidth }) {
  const { width, isCompactWidth, maxContentWidth, listColumns, spacing, typography } =
    useResponsiveLayout();
  const cardPad = isCompactWidth ? 12 : spacing.cardPadding;
  const approxCardWidth =
    cardWidth ||
    Math.round(Math.min(width, maxContentWidth) / (listColumns > 1 ? listColumns : 1));
  const sweepEnd = Math.max(260, approxCardWidth + 80);
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [shimmerAnim]);

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-140, sweepEnd],
  });

  const titleHeight = Math.round(typography.cardTitle + 2);
  const badgeWidth = isCompactWidth ? 60 : 68;
  const noteHeight = Math.max(11, Math.round((typography.body - 0.5) * 0.8));

  return (
    <View
      style={[
        styles.card,
        stretchHeight ? styles.cardStretch : { marginBottom: spacing.cardMarginBottom },
        {
          borderRadius: spacing.cardRadius,
          padding: cardPad,
        },
      ]}
      accessibilityLabel="Loading visit card">
      <View style={stretchHeight ? styles.cardBodyStretch : null}>
        <View style={[styles.headerRow, { gap: spacing.cardHeaderGap }]}>
          <ShimmerBar
            shimmerTranslate={shimmerTranslate}
            style={[styles.titleSkeleton, { height: titleHeight }]}
          />
          <ShimmerBar
            shimmerTranslate={shimmerTranslate}
            style={[styles.badgeSkeleton, { width: badgeWidth }]}
          />
        </View>

        <View style={styles.outcomeRow}>
          <ShimmerBar shimmerTranslate={shimmerTranslate} style={styles.outcomeSkeleton} />
        </View>

        <View style={styles.notesWrap}>
          <ShimmerBar
            shimmerTranslate={shimmerTranslate}
            style={[styles.noteLineLong, { height: noteHeight }]}
          />
          <ShimmerBar
            shimmerTranslate={shimmerTranslate}
            style={[styles.noteLineShort, { height: noteHeight }]}
          />
        </View>
      </View>

      <View style={styles.footerWrap}>
        <View style={styles.footerDivider} />
        <View style={styles.footerRow}>
          <ShimmerBar shimmerTranslate={shimmerTranslate} style={styles.timeSkeleton} />
          <View style={styles.actionsRow}>
            <ShimmerBar shimmerTranslate={shimmerTranslate} style={styles.actionSkeleton} />
            <View style={styles.actionDivider} />
            <ShimmerBar shimmerTranslate={shimmerTranslate} style={styles.actionSkeletonWide} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  cardStretch: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardBodyStretch: {
    flex: 1,
  },
  skeletonBlock: {
    backgroundColor: COLORS.skeletonBase,
    overflow: 'hidden',
    borderRadius: 6,
  },
  shimmerBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 96,
    backgroundColor: COLORS.shimmerHighlight,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleSkeleton: {
    flex: 1,
    maxWidth: '64%',
    borderRadius: 6,
  },
  badgeSkeleton: {
    height: 22,
    borderRadius: 999,
  },
  outcomeRow: {
    marginTop: 5,
  },
  outcomeSkeleton: {
    width: '38%',
    minWidth: 96,
    height: 22,
    borderRadius: 6,
  },
  notesWrap: {
    marginTop: 7,
    gap: 6,
  },
  noteLineLong: {
    width: '94%',
  },
  noteLineShort: {
    width: '68%',
  },
  footerWrap: {
    marginTop: 2,
  },
  footerDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 10,
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timeSkeleton: {
    width: 96,
    height: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionSkeleton: {
    width: 34,
    height: 14,
  },
  actionDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.borderStrong,
  },
  actionSkeletonWide: {
    width: 44,
    height: 14,
  },
});
