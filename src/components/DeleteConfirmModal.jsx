import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { FONT_STYLES } from '../constants/fonts';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { FONT_SCALE_CAPS } from '../utils/responsive';

function TrashGlyph() {
  return (
    <View style={styles.trashIcon} accessible={false}>
      <View style={styles.trashHandle} />
      <View style={styles.trashLid} />
      <View style={styles.trashBody}>
        <View style={styles.trashSlot} />
        <View style={styles.trashSlot} />
      </View>
    </View>
  );
}

export function DeleteConfirmModal({
  visible,
  shopName,
  isDeleting = false,
  onCancel,
  onConfirm,
}) {
  const { isCompactWidth, isTablet, horizontalPadding, spacing, typography, sizes } =
    useResponsiveLayout();
  const dialogMaxWidth = isTablet ? 400 : 340;
  const dialogPadding = isCompactWidth ? 18 : 22;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={isDeleting ? undefined : onCancel}>
      <View
        style={[
          styles.backdrop,
          { paddingHorizontal: horizontalPadding },
        ]}>
        <Pressable
          style={styles.backdropDismiss}
          onPress={isDeleting ? undefined : onCancel}
          accessibilityLabel="Dismiss delete dialog"
        />

        <View
          style={[
            styles.dialogCard,
            {
              maxWidth: dialogMaxWidth,
              padding: dialogPadding,
              borderRadius: spacing.cardRadius + 6,
            },
          ]}>
          <View style={styles.iconCircle}>
            <TrashGlyph />
          </View>

          <Text
            style={[styles.title, { fontSize: typography.cardTitle + 3 }]}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
            Delete Shop Visit?
          </Text>

          <Text
            style={[
              styles.message,
              {
                fontSize: typography.body,
                lineHeight: Math.round(typography.body * 1.45),
              },
            ]}
            numberOfLines={3}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
            {shopName
              ? `Remove "${shopName}" from your saved visits? This action cannot be undone.`
              : 'Remove this visit from your saved visits? This action cannot be undone.'}
          </Text>

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                { minHeight: sizes.touchMinHeight },
                isDeleting && styles.buttonDisabled,
                pressed && !isDeleting && styles.buttonPressed,
              ]}
              onPress={onCancel}
              disabled={isDeleting}
              accessibilityRole="button"
              accessibilityLabel="Cancel delete">
              <Text
                style={[styles.cancelText, { fontSize: typography.badge + 1 }]}
                numberOfLines={1}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.deleteButton,
                { minHeight: sizes.touchMinHeight },
                isDeleting && styles.buttonDisabled,
                pressed && !isDeleting && styles.buttonPressed,
              ]}
              onPress={onConfirm}
              disabled={isDeleting}
              accessibilityRole="button"
              accessibilityLabel="Confirm delete">
              {isDeleting ? (
                <ActivityIndicator size="small" color={COLORS.textInverse} />
              ) : (
                <Text
                  style={[styles.deleteText, { fontSize: typography.badge + 1 }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
                  Delete
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.modalBackdrop,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdropDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  dialogCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.failedCircleBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  trashIcon: {
    width: 18,
    alignItems: 'center',
  },
  trashHandle: {
    width: 6,
    height: 2,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    backgroundColor: COLORS.failedText,
    marginBottom: 1,
  },
  trashLid: {
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: COLORS.failedText,
    marginBottom: 2,
  },
  trashBody: {
    width: 12,
    height: 12,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: COLORS.failedText,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingVertical: 2,
  },
  trashSlot: {
    width: 1.5,
    height: 6,
    borderRadius: 1,
    backgroundColor: COLORS.failedText,
  },
  title: {
    ...FONT_STYLES.headingBold,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    ...FONT_STYLES.bodyRegular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 20,
  },
  button: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  cancelButton: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  deleteButton: {
    backgroundColor: COLORS.failedCircle,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonPressed: {
    opacity: 0.82,
  },
  cancelText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textPrimary,
  },
  deleteText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textInverse,
  },
});
