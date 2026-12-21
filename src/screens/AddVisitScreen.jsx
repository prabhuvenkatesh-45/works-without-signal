import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { COLORS } from '../constants/colors';
import { FONT_STYLES } from '../constants/fonts';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import {
  createVisit,
  deleteVisit,
  updateVisit,
  VISIT_OUTCOMES,
} from '../services/visitService';
import { FONT_SCALE_CAPS, getContainerDimensions } from '../utils/responsive';

export function AddVisitScreen({ navigation, route }) {
  const editingVisit = route?.params?.visit || null;
  const isEditing = Boolean(editingVisit);
  const insets = useSafeAreaInsets();
  const { isOnline } = useNetworkStatus();
  const {
    width,
    isTablet,
    isShortViewport,
    horizontalPadding,
    formMaxWidth,
    spacing,
    typography,
    sizes,
  } = useResponsiveLayout();

  const { leftPad, rightPad } = getContainerDimensions({
    windowWidth: width,
    horizontalPadding,
    maxContentWidth: formMaxWidth,
    insetLeft: insets.left,
    insetRight: insets.right,
  });

  const [shopName, setShopName] = useState(editingVisit?.shopName || '');
  const [outcome, setOutcome] = useState(editingVisit?.outcome || '');
  const [notes, setNotes] = useState(editingVisit?.notes || '');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  const scrollTimerRef = useRef(null);
  const scrollViewRef = useRef(null);
  const notesInputRef = useRef(null);

  useLayoutEffect(() => {
    navigation?.setOptions?.({
      title: isEditing ? 'Edit Shop Visit' : 'Add Shop Visit',
    });
  }, [navigation, isEditing]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const handleNotesFocus = () => {
    setFocusedField('notes');
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 120);
  };

  const handleSave = async () => {
    if (isSaving || savedBanner) {
      return;
    }

    Keyboard.dismiss();
    setSubmitError(null);
    setIsSaving(true);

    const result = isEditing
      ? await updateVisit(editingVisit.id, { shopName, outcome, notes })
      : await createVisit({ shopName, outcome, notes });
    setIsSaving(false);

    if (!result.success) {
      setFieldErrors(result.errors || {});
      if (result.error) {
        setSubmitError(result.error);
      }
      return;
    }

    setFieldErrors({});
    setSavedBanner(true);
    navigation.goBack();
  };

  const handleDelete = () => {
    if (!isEditing || isSaving || savedBanner) {
      return;
    }
    Keyboard.dismiss();
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!isEditing || isSaving) {
      return;
    }
    setIsSaving(true);
    const res = await deleteVisit(editingVisit.id);
    setIsSaving(false);
    setShowDeleteModal(false);
    if (res.success) {
      navigation.goBack();
    } else {
      setSubmitError(res.error || 'Unable to delete visit.');
    }
  };

  const keyboardVerticalOffset =
    insets.top + (Platform.OS === 'ios' ? 44 : isTablet ? 64 : 56);
  const isLocked = isSaving || savedBanner;
  const statusBadgeBg = isOnline ? COLORS.onlineBg : COLORS.offlineBg;
  const statusDotColor = isOnline ? COLORS.onlineDot : COLORS.offlineDot;
  const statusTextColor = isOnline ? COLORS.onlineText : COLORS.offlineText;
  const statusBadgeLabel = isOnline
    ? isEditing
      ? 'Online · Updates locally & syncs automatically'
      : 'Online · Saves locally & syncs automatically'
    : isEditing
      ? 'Offline · Updates safely on phone until signal'
      : 'Offline · Saves safely on phone until signal';
  const saveButtonLabel = savedBanner
    ? isEditing
      ? 'Updated!'
      : 'Saved!'
    : isOnline
      ? isEditing
        ? 'Update & Sync Visit'
        : 'Save & Sync Visit'
      : isEditing
        ? 'Update Visit Offline'
        : 'Save Visit Offline';

  const shopInputPaddingX = spacing.inputPadX;
  const formRadius = spacing.cardRadius;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="padding"
      keyboardVerticalOffset={keyboardVerticalOffset}>
      <DeleteConfirmModal
        visible={showDeleteModal}
        shopName={editingVisit?.shopName}
        isDeleting={isSaving}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
      />
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: leftPad,
            paddingRight: rightPad,
            paddingTop: spacing.formTopPadding,
            paddingBottom: Math.max(insets.bottom, 24) + 18,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.formContainer, { maxWidth: formMaxWidth }]}>
          <View style={styles.headerBlock}>
            <View
              style={[styles.offlineBadge, { backgroundColor: statusBadgeBg }]}
              accessibilityLabel={`Network status: ${isOnline ? 'Online' : 'Offline'}`}>
              <View style={[styles.offlineBadgeDot, { backgroundColor: statusDotColor }]} />
              <Text
                style={[
                  styles.offlineBadgeText,
                  { color: statusTextColor, fontSize: typography.badge - 0.5 },
                ]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                {statusBadgeLabel}
              </Text>
            </View>

            <Text
              style={[
                styles.helperSubtitle,
                {
                  fontSize: typography.body - 1,
                  lineHeight: Math.round((typography.body - 1) * 1.4),
                },
              ]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              {isEditing
                ? 'Update shop details below. Changes re-queue automatically for sync.'
                : 'Capture visit details below — saved safely to your phone even without signal.'}
            </Text>
          </View>

          <View style={[styles.formSheet, { borderRadius: formRadius }]}>
            <View style={[styles.sectionBlock, { padding: spacing.formCardPadding }]}>
              <Text
                style={[styles.label, { fontSize: typography.body }]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                Shop Name <Text style={styles.required}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputShell,
                  {
                    minHeight: sizes.inputMinHeight,
                    paddingHorizontal: shopInputPaddingX,
                  },
                  focusedField === 'shopName' && styles.inputFocused,
                  fieldErrors.shopName && styles.inputError,
                ]}>
                <TextInput
                  style={[styles.inputInner, { fontSize: typography.input }]}
                  placeholder="e.g., Lakshmi General Store"
                  placeholderTextColor={COLORS.textMuted}
                  value={shopName}
                  onChangeText={text => {
                    setShopName(text);
                    if (fieldErrors.shopName) {
                      setFieldErrors(prev => ({ ...prev, shopName: undefined }));
                    }
                  }}
                  onFocus={() => setFocusedField('shopName')}
                  onBlur={() => setFocusedField(prev => (prev === 'shopName' ? null : prev))}
                  maxLength={120}
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => notesInputRef.current?.focus()}
                  editable={!isLocked}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.body}
                />
                {shopName.length > 0 && !isLocked ? (
                  <Pressable
                    style={styles.clearFieldBtn}
                    onPress={() => setShopName('')}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Clear shop name">
                    <Text
                      style={[styles.clearFieldText, { fontSize: typography.badge - 0.5 }]}
                      maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                      Clear
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              {fieldErrors.shopName ? (
                <Text
                  style={[styles.fieldErrorText, { fontSize: typography.caption }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                  {fieldErrors.shopName}
                </Text>
              ) : null}
            </View>

            <View style={styles.sectionDivider} />

            <View style={[styles.sectionBlock, { padding: spacing.formCardPadding }]}>
              <Text
                style={[styles.label, { fontSize: typography.body }]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                Visit Outcome <Text style={styles.required}>*</Text>
              </Text>
              <View
                style={styles.radioGroupCard}
                accessibilityRole="radiogroup">
                {VISIT_OUTCOMES.map((option, index) => {
                  const selected = outcome === option;
                  const isLast = index === VISIT_OUTCOMES.length - 1;
                  return (
                    <Pressable
                      key={option}
                      style={({ pressed }) => [
                        styles.radioOption,
                        {
                          minHeight: sizes.touchMinHeight,
                          paddingHorizontal: shopInputPaddingX,
                        },
                        !isLast && styles.radioOptionDivider,
                        selected && styles.radioOptionSelected,
                        pressed && !isLocked && styles.chipPressed,
                      ]}
                      onPress={() => {
                        setOutcome(option);
                        if (fieldErrors.outcome) {
                          setFieldErrors(prev => ({ ...prev, outcome: undefined }));
                        }
                      }}
                      disabled={isLocked}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}>
                      <View
                        style={[
                          styles.radioCircle,
                          selected && styles.radioCircleSelected,
                        ]}>
                        {selected ? <View style={styles.radioInnerDot} /> : null}
                      </View>
                      <Text
                        style={[
                          styles.radioLabel,
                          { fontSize: typography.body - 0.5 },
                          selected && styles.radioLabelSelected,
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {fieldErrors.outcome ? (
                <Text
                  style={[styles.fieldErrorText, { fontSize: typography.caption }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                  {fieldErrors.outcome}
                </Text>
              ) : null}
            </View>

            <View style={styles.sectionDivider} />

            <View style={[styles.sectionBlock, { padding: spacing.formCardPadding }]}>
              <View style={styles.notesLabelRow}>
                <Text
                  style={[styles.labelNoMargin, { fontSize: typography.body }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                  Notes (Optional)
                </Text>
                <View style={styles.notesMetaRight}>
                  {notes.length > 0 && !isLocked ? (
                    <Pressable
                      onPress={() => setNotes('')}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel="Clear notes">
                      <Text
                        style={[styles.clearNotesLink, { fontSize: typography.badge - 0.5 }]}
                        maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                        Clear
                      </Text>
                    </Pressable>
                  ) : null}
                  <Text
                    style={[styles.charCounter, { fontSize: typography.badge - 1 }]}
                    maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                    {notes.length}/500
                  </Text>
                </View>
              </View>
              <TextInput
                ref={notesInputRef}
                style={[
                  styles.input,
                  styles.notesInput,
                  {
                    minHeight: sizes.notesMinHeight,
                    maxHeight: sizes.notesMaxHeight,
                    fontSize: typography.input,
                    paddingHorizontal: shopInputPaddingX,
                  },
                  focusedField === 'notes' && styles.inputFocused,
                ]}
                placeholder="Owner feedback, next stock date... (include 'fail' to simulate sync failure)"
                placeholderTextColor={COLORS.textMuted}
                value={notes}
                onChangeText={setNotes}
                onFocus={handleNotesFocus}
                onBlur={() => setFocusedField(prev => (prev === 'notes' ? null : prev))}
                multiline
                numberOfLines={isShortViewport ? 3 : 4}
                textAlignVertical="top"
                maxLength={500}
                editable={!isLocked}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.body}
              />
            </View>
          </View>

          {submitError ? (
            <View style={styles.errorBox}>
              <Text
                style={[styles.errorBoxText, { fontSize: typography.body - 1 }]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                {submitError}
              </Text>
            </View>
          ) : null}

          {savedBanner ? (
            <View style={styles.successBox}>
              <Text
                style={[styles.successBoxText, { fontSize: typography.body - 1 }]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
                {isEditing
                  ? 'Visit updated locally. Returning to today\'s list...'
                  : 'Visit saved locally. Returning to today\'s list...'}
              </Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              {
                minHeight: sizes.buttonMinHeight + 2,
                marginTop: spacing.formSectionGap,
              },
              isLocked && styles.saveButtonDisabled,
              pressed && !isLocked && styles.buttonPressed,
            ]}
            onPress={handleSave}
            disabled={isLocked}
            accessibilityRole="button"
            accessibilityLabel={isEditing ? 'Update Visit' : 'Save Visit'}>
            {isSaving ? (
              <ActivityIndicator size="small" color={COLORS.textInverse} />
            ) : (
              <Text
                style={[styles.saveButtonText, { fontSize: typography.button + 1 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
                {saveButtonLabel}
              </Text>
            )}
          </Pressable>

          {isEditing ? (
            <Pressable
              style={({ pressed }) => [
                styles.deleteVisitBtn,
                { minHeight: sizes.touchMinHeight },
                isLocked && styles.saveButtonDisabled,
                pressed && !isLocked && styles.buttonPressed,
              ]}
              onPress={handleDelete}
              disabled={isLocked}
              accessibilityRole="button"
              accessibilityLabel="Delete Visit">
              <Text
                style={[styles.deleteVisitText, { fontSize: typography.badge + 0.5 }]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
                Delete Visit
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
  },
  formContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    marginBottom: 14,
    gap: 8,
    alignItems: 'flex-start',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  offlineBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  offlineBadgeText: {
    ...FONT_STYLES.monoBold,
  },
  helperSubtitle: {
    ...FONT_STYLES.bodyRegular,
    color: COLORS.textSecondary,
  },
  formSheet: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  sectionBlock: {
    width: '100%',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  label: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  labelNoMargin: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.textPrimary,
  },
  notesLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  notesMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearNotesLink: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  charCounter: {
    ...FONT_STYLES.monoRegular,
    color: COLORS.textMuted,
  },
  required: {
    color: COLORS.errorText,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    gap: 8,
  },
  inputFocused: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.accent,
  },
  inputInner: {
    ...FONT_STYLES.bodyRegular,
    flex: 1,
    paddingVertical: 10,
    color: COLORS.textPrimary,
  },
  clearFieldBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
  },
  clearFieldText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  input: {
    ...FONT_STYLES.bodyRegular,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.errorText,
    backgroundColor: COLORS.errorBg,
  },
  notesInput: {
    paddingTop: 12,
  },
  fieldErrorText: {
    ...FONT_STYLES.bodySemiBold,
    marginTop: 6,
    color: COLORS.errorText,
  },
  radioGroupCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
  },
  radioOptionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  radioOptionSelected: {
    backgroundColor: COLORS.accentSoft,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioCircleSelected: {
    borderColor: COLORS.accent,
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
  },
  chipPressed: {
    opacity: 0.8,
  },
  radioLabel: {
    ...FONT_STYLES.bodyMedium,
    color: COLORS.textPrimary,
    flex: 1,
    flexShrink: 1,
  },
  radioLabelSelected: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.accentDark,
  },
  errorBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.failedBorder,
  },
  errorBoxText: {
    ...FONT_STYLES.bodySemiBold,
    color: COLORS.errorText,
  },
  successBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.syncedBorder,
  },
  successBoxText: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.successText,
  },
  saveButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.75,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  saveButtonText: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.textInverse,
  },
  deleteVisitBtn: {
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: COLORS.failedBg,
    borderWidth: 1,
    borderColor: COLORS.failedBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  deleteVisitText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.failedText,
  },
});
