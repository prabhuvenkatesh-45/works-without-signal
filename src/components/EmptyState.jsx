import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/colors';
import { FONT_STYLES } from '../constants/fonts';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { FONT_SCALE_CAPS } from '../utils/responsive';

export function EmptyState({
  title = 'No visits logged today',
  subtitle = 'Tap "+ Add Visit" to record your first shop visit — even without signal.',
  icon = '📋',
  actionLabel,
  onAction,
}) {
  const {
    emptyStateMaxWidth,
    spacing,
    typography,
    sizes,
  } = useResponsiveLayout();

  const iconCircleSize = sizes.emptyIconCircle;

  return (
    <View
      style={[
        styles.container,
        {
          maxWidth: emptyStateMaxWidth,
          padding: spacing.emptyPadding,
          marginTop: spacing.emptyMarginTop,
        },
      ]}>
      <View
        style={[
          styles.iconCircle,
          {
            width: iconCircleSize,
            height: iconCircleSize,
            borderRadius: iconCircleSize / 2,
            marginBottom: spacing.emptyIconMarginBottom,
          },
        ]}>
        <Text
          style={{ fontSize: typography.emptyIcon }}
          maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
          {icon}
        </Text>
      </View>
      <Text
        style={[
          styles.title,
          { fontSize: typography.cardTitle + 2 },
        ]}
        maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
        {title}
      </Text>
      <Text
        style={[
          styles.subtitle,
          {
            fontSize: typography.body,
            lineHeight: Math.round(typography.body * 1.45),
          },
        ]}
        maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
        {subtitle}
      </Text>

      {actionLabel && onAction ? (
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            { minHeight: sizes.touchMinHeight },
            pressed && styles.actionPressed,
          ]}
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}>
          <Text
            style={[styles.actionButtonText, { fontSize: typography.badge + 1 }]}
            numberOfLines={1}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  iconCircle: {
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...FONT_STYLES.headingBold,
    color: COLORS.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    ...FONT_STYLES.bodyRegular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  actionButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    opacity: 0.8,
  },
  actionButtonText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
});
