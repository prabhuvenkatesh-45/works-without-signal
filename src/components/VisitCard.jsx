import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/colors';
import { FONT_STYLES } from '../constants/fonts';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { MAX_AUTO_RETRIES } from '../services/syncService';
import { formatVisitDateTime } from '../utils/dateUtils';
import { FONT_SCALE_CAPS } from '../utils/responsive';
import { SyncStatusBadge } from './SyncStatusBadge';

export function VisitCard({ visit, stretchHeight = false, onEdit, onDelete, onRetry }) {
  const { isCompactWidth, spacing, typography } = useResponsiveLayout();
  const [notesExpanded, setNotesExpanded] = useState(false);

  const formattedTime = formatVisitDateTime(visit.createdAt);
  const retryCount = Number(visit.retryCount || 0);
  const isFailed = visit.syncStatus === 'failed';
  const isAtRetryCap = isFailed && retryCount >= MAX_AUTO_RETRIES;
  const hasActions = Boolean(onEdit || onDelete);
  const showFooter = Boolean(formattedTime || hasActions);
  const cardPad = isCompactWidth ? 12 : spacing.cardPadding;
  const hasLongNotes = typeof visit.notes === 'string' && visit.notes.length > 95;

  return (
    <View
      style={[
        styles.card,
        stretchHeight ? styles.cardStretch : { marginBottom: spacing.cardMarginBottom },
        {
          borderRadius: spacing.cardRadius,
          padding: cardPad,
        },
      ]}>
      <Pressable
        style={({ pressed }) => [
          styles.cardBody,
          stretchHeight && styles.cardBodyStretch,
          onEdit && pressed && styles.cardBodyPressed,
        ]}
        onPress={onEdit ? () => onEdit(visit) : undefined}
        disabled={!onEdit}>
        <View style={[styles.headerRow, { gap: spacing.cardHeaderGap }]}>
          <Text
            style={[
              styles.shopName,
              {
                fontSize: typography.cardTitle + 1,
                lineHeight: Math.round((typography.cardTitle + 1) * 1.2),
              },
            ]}
            numberOfLines={2}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
            {visit.shopName}
          </Text>
          <SyncStatusBadge status={visit.syncStatus} />
        </View>

        <View style={styles.outcomeRow}>
          <View style={styles.outcomePill}>
            <Text
              style={[styles.outcomeText, { fontSize: typography.badge - 0.5 }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              {visit.outcome}
            </Text>
          </View>
        </View>

        {visit.notes ? (
          <View style={styles.notesWrap}>
            <Text
              style={[
                styles.notes,
                {
                  fontSize: typography.body - 0.5,
                  lineHeight: Math.round((typography.body - 0.5) * 1.42),
                },
              ]}
              numberOfLines={notesExpanded ? undefined : 2}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              {visit.notes}
            </Text>
            {hasLongNotes ? (
              <Pressable
                onPress={() => setNotesExpanded(prev => !prev)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={notesExpanded ? 'Show less notes' : 'Show full notes'}>
                <Text
                  style={[styles.expandNotesText, { fontSize: typography.badge - 1 }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                  {notesExpanded ? 'Show less' : 'Read more'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Pressable>

      {isFailed ? (
        <View style={styles.retryAlert}>
          <Text
            style={[styles.retryHint, { fontSize: typography.caption - 0.5 }]}
            numberOfLines={2}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
            {isAtRetryCap
              ? `Auto-retry limit (${retryCount}/${MAX_AUTO_RETRIES}) reached`
              : `Attempt ${retryCount}/${MAX_AUTO_RETRIES} failed · Auto-retrying`}
          </Text>
          {onRetry ? (
            <Pressable
              style={({ pressed }) => [
                styles.retryBtn,
                pressed && styles.actionPressed,
              ]}
              onPress={() => onRetry(visit)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Retry sync for ${visit.shopName}`}>
              <Text
                style={[styles.retryBtnText, { fontSize: typography.badge - 1 }]}
                numberOfLines={1}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                Retry
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {showFooter ? (
        <>
          <View style={styles.footerDivider} />
          <View style={styles.footerRow}>
            <Text
              style={[styles.timeText, { fontSize: typography.caption - 0.5 }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              {formattedTime || ''}
            </Text>

            {hasActions ? (
              <View style={styles.actionsRow}>
                {onEdit ? (
                  <Pressable
                    style={({ pressed }) => [
                      styles.footerActionBtn,
                      pressed && styles.actionPressed,
                    ]}
                    onPress={() => onEdit(visit)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${visit.shopName}`}>
                    <Text
                      style={[styles.editActionText, { fontSize: typography.badge - 0.5 }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                      Edit
                    </Text>
                  </Pressable>
                ) : null}

                {onEdit && onDelete ? <View style={styles.actionDivider} /> : null}

                {onDelete ? (
                  <Pressable
                    style={({ pressed }) => [
                      styles.footerActionBtn,
                      pressed && styles.actionPressed,
                    ]}
                    onPress={() => onDelete(visit)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${visit.shopName}`}>
                    <Text
                      style={[styles.deleteActionText, { fontSize: typography.badge - 0.5 }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                      Delete
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        </>
      ) : null}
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
  cardBody: {
    flexShrink: 1,
  },
  cardBodyStretch: {
    flex: 1,
  },
  cardBodyPressed: {
    opacity: 0.78,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  shopName: {
    ...FONT_STYLES.headingBold,
    flex: 1,
    flexShrink: 1,
    color: COLORS.textPrimary,
  },
  outcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  outcomePill: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    maxWidth: '100%',
    flexShrink: 1,
  },
  outcomeText: {
    ...FONT_STYLES.monoMedium,
    color: COLORS.textSecondary,
  },
  notesWrap: {
    marginTop: 8,
  },
  notes: {
    ...FONT_STYLES.bodyRegular,
    color: COLORS.textSecondary,
  },
  expandNotesText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accent,
    marginTop: 3,
  },
  retryAlert: {
    marginTop: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.failedBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  retryHint: {
    ...FONT_STYLES.monoMedium,
    color: COLORS.failedText,
    flex: 1,
    flexShrink: 1,
  },
  retryBtn: {
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexShrink: 0,
  },
  retryBtnText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textInverse,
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
  timeText: {
    ...FONT_STYLES.monoRegular,
    color: COLORS.textMuted,
    flex: 1,
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 10,
  },
  footerActionBtn: {
    paddingVertical: 2,
    minHeight: 26,
    justifyContent: 'center',
  },
  actionDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.borderStrong,
  },
  actionPressed: {
    opacity: 0.65,
  },
  editActionText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  deleteActionText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.failedText,
  },
});
