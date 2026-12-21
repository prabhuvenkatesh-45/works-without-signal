import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '../components/AppLogo';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { VisitCard } from '../components/VisitCard';
import { VisitCardSkeleton } from '../components/VisitCardSkeleton';
import { COLORS } from '../constants/colors';
import { FONT_STYLES } from '../constants/fonts';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useVisits } from '../hooks/useVisits';
import { formatHeaderDate } from '../utils/dateUtils';
import { FONT_SCALE_CAPS, getContainerDimensions } from '../utils/responsive';

const FILTER_LABELS = {
  all: 'All',
  synced: 'Synced',
  pending: 'Pending',
  failed: 'Failed',
};

const STATUS_CARDS_CONFIG = [
  {
    key: 'all',
    label: 'Total',
    countKey: 'total',
    accentColor: COLORS.totalCircle,
    tintBg: COLORS.totalCircleBg,
    borderColor: COLORS.totalBorder,
    textColor: COLORS.totalText,
  },
  {
    key: 'synced',
    label: 'Synced',
    countKey: 'synced',
    accentColor: COLORS.syncedCircle,
    tintBg: COLORS.syncedCircleBg,
    borderColor: COLORS.syncedBorder,
    textColor: COLORS.syncedText,
  },
  {
    key: 'pending',
    label: 'Pending',
    countKey: 'pending',
    accentColor: COLORS.pendingCircle,
    tintBg: COLORS.pendingCircleBg,
    borderColor: COLORS.pendingBorder,
    textColor: COLORS.pendingText,
  },
  {
    key: 'failed',
    label: 'Failed',
    countKey: 'failed',
    accentColor: COLORS.failedCircle,
    tintBg: COLORS.failedCircleBg,
    borderColor: COLORS.failedBorder,
    textColor: COLORS.failedText,
  },
];

const SYNC_BANNER_TONES = {
  success: {
    container: {
      backgroundColor: COLORS.syncedBg,
      borderColor: COLORS.syncedBorder,
    },
    dot: { backgroundColor: COLORS.syncedCircle },
    text: { color: COLORS.syncedText },
    dismissBg: { backgroundColor: COLORS.surface },
    dismissText: { color: COLORS.syncedText },
  },
  warning: {
    container: {
      backgroundColor: COLORS.pendingBg,
      borderColor: COLORS.pendingBorder,
    },
    dot: { backgroundColor: COLORS.pendingCircle },
    text: { color: COLORS.pendingText },
    dismissBg: { backgroundColor: COLORS.surface },
    dismissText: { color: COLORS.pendingText },
  },
  error: {
    container: {
      backgroundColor: COLORS.errorBg,
      borderColor: COLORS.failedBorder,
    },
    dot: { backgroundColor: COLORS.failedCircle },
    text: { color: COLORS.errorText },
    dismissBg: { backgroundColor: COLORS.surface },
    dismissText: { color: COLORS.errorText },
  },
};

function getSyncBannerTone(message) {
  if (!message) {
    return SYNC_BANNER_TONES.success;
  }
  const lower = message.toLowerCase();
  if (lower.includes('error')) {
    return SYNC_BANNER_TONES.error;
  }
  if (lower.includes('offline') || lower.includes('failed')) {
    return SYNC_BANNER_TONES.warning;
  }
  return SYNC_BANNER_TONES.success;
}

function MenuIcon() {
  return (
    <View style={styles.menuIconWrap} accessible={false}>
      <View style={styles.menuBarWide} />
      <View style={styles.menuBarMedium} />
      <View style={styles.menuBarWide} />
    </View>
  );
}

function SearchIcon() {
  return (
    <View style={styles.searchIconWrap} accessible={false}>
      <View style={styles.searchLens} />
      <View style={styles.searchHandle} />
    </View>
  );
}

function StatusRingCard({
  label,
  value,
  accentColor,
  tintBg,
  borderColor,
  textColor,
  isActive,
  isLoading,
  ringSize,
  valueFontSize,
  labelFontSize,
  onPress,
}) {
  const skeletonCountHeight = Math.max(15, Math.round(valueFontSize * 0.78));
  const circleBg = isActive ? accentColor : tintBg;
  const valueTextColor = isActive ? COLORS.textInverse : textColor;
  const labelTextColor = isActive ? textColor : COLORS.textSecondary;
  const skeletonBg = isActive ? COLORS.kpiActiveBar : borderColor;
  const shadowTint = isActive ? accentColor : COLORS.primary;
  const indicatorBg = isActive ? accentColor : COLORS.background;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.ringFilterItem,
        pressed && styles.buttonPressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Filter by ${label} visits (${value})`}
      accessibilityState={{ selected: isActive }}>
      <View
        style={[
          styles.ringDial,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            backgroundColor: circleBg,
            shadowColor: shadowTint,
          },
          isActive ? styles.ringDialActiveShadow : styles.ringDialIdleShadow,
        ]}>
        {isLoading ? (
          <View
            style={[
              styles.ringCountSkeleton,
              {
                height: skeletonCountHeight,
                backgroundColor: skeletonBg,
              },
            ]}
            accessibilityLabel={`Loading ${label} count`}
          />
        ) : (
          <Text
            style={[
              styles.ringValue,
              {
                color: valueTextColor,
                fontSize: valueFontSize,
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.stat}>
            {value}
          </Text>
        )}
      </View>

      <Text
        style={[
          styles.ringLabelText,
          {
            color: labelTextColor,
            fontSize: labelFontSize,
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
        maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
        {label}
      </Text>

      <View
        style={[
          styles.ringActiveIndicator,
          { backgroundColor: indicatorBg },
        ]}
      />
    </Pressable>
  );
}

export function TodayVisitsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const {
    width,
    isCompactWidth,
    isTablet,
    isShortViewport,
    horizontalPadding,
    maxContentWidth,
    listColumns,
    gridGap,
    spacing,
    typography,
    sizes,
  } = layout;

  const { leftPad, rightPad, contentWidth, columnWidth } = getContainerDimensions({
    windowWidth: width,
    horizontalPadding,
    maxContentWidth,
    insetLeft: insets.left,
    insetRight: insets.right,
    columns: listColumns,
    gridGap,
  });

  const { isOnline, isReady: isNetworkReady } = useNetworkStatus();
  const {
    visits,
    counts,
    isLoading,
    isSyncing,
    error,
    syncMessage,
    clearSyncMessage,
    refreshVisits,
    syncNow,
    removeVisit,
  } = useVisits(isOnline, isNetworkReady);

  const [activeFilter, setActiveFilter] = useState('all');
  const [sortPriorityFirst, setSortPriorityFirst] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState(null);

  const flatListRef = useRef(null);
  const prevVisitCountRef = useRef(null);
  const isMountedRef = useRef(true);
  const refreshTimerRef = useRef(null);

  useEffect(() => {
    if (
      Platform.OS === 'android' &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }

    return () => {
      isMountedRef.current = false;
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isLoading) {
      return;
    }
    const prevCount = prevVisitCountRef.current;
    prevVisitCountRef.current = visits.length;

    if (prevCount !== null && visits.length > prevCount) {
      flatListRef.current?.scrollToOffset?.({ offset: 0, animated: true });
    }
  }, [visits.length, isLoading]);

  useFocusEffect(
    useCallback(() => {
      refreshVisits();
    }, [refreshVisits]),
  );

  const handleRefresh = useCallback(async () => {
    if (isRefreshing) {
      return;
    }
    setIsRefreshing(true);
    const minShimmerDelay = new Promise(resolve => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = setTimeout(resolve, 420);
    });

    try {
      await Promise.all([refreshVisits(), minShimmerDelay]);
    } finally {
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [isRefreshing, refreshVisits]);

  const handleSelectFilter = useCallback(filterKey => {
    LayoutAnimation.configureNext?.(LayoutAnimation.Presets.easeInEaseOut);
    setActiveFilter(prev =>
      filterKey === 'all' ? 'all' : prev === filterKey ? 'all' : filterKey,
    );
  }, []);

  const handleEditVisit = useCallback(
    visit => {
      navigation.navigate('AddVisit', { visit });
    },
    [navigation],
  );

  const handleDeleteVisit = useCallback(visit => {
    setVisitToDelete(visit);
  }, []);

  const confirmDeleteVisit = useCallback(() => {
    const target = visitToDelete;
    setVisitToDelete(null);
    if (target) {
      removeVisit(target.id);
    }
  }, [visitToDelete, removeVisit]);

  const filteredVisits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matched = visits.filter(visit => {
      if (activeFilter !== 'all' && visit.syncStatus !== activeFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const shop = (visit.shopName || '').toLowerCase();
      const outcome = (visit.outcome || '').toLowerCase();
      const notes = (visit.notes || '').toLowerCase();
      return shop.includes(query) || outcome.includes(query) || notes.includes(query);
    });

    if (!sortPriorityFirst) {
      return matched;
    }

    const rank = { failed: 0, pending: 1, synced: 2 };
    return [...matched].sort(
      (a, b) => (rank[a.syncStatus] ?? 3) - (rank[b.syncStatus] ?? 3),
    );
  }, [visits, activeFilter, searchQuery, sortPriorityFirst]);

  const todayLabel = formatHeaderDate(new Date());
  const unsyncedCount = counts.pending + counts.failed;
  const hasActiveFilterOrSearch = activeFilter !== 'all' || searchQuery.trim().length > 0;

  const syncButtonLabel = isSyncing
    ? 'Syncing...'
    : unsyncedCount > 0
      ? `Sync (${unsyncedCount})`
      : 'Sync';

  const showCardSkeletons = isLoading || isRefreshing;

  const sectionHeadingText = isLoading
    ? "Today's Visits"
    : activeFilter === 'all'
      ? `Today's Visits (${filteredVisits.length})`
      : `${FILTER_LABELS[activeFilter]} (${filteredVisits.length})`;

  const listData = useMemo(() => {
    if (!showCardSkeletons) {
      return filteredVisits;
    }
    const count =
      filteredVisits.length > 0
        ? Math.min(filteredVisits.length, 4)
        : listColumns > 1
          ? 4
          : 3;
    return Array.from({ length: count }, (_, idx) => ({
      id: `skeleton_${idx}`,
      isSkeleton: true,
    }));
  }, [showCardSkeletons, filteredVisits, listColumns]);

  const logoSize = isShortViewport ? 36 : isCompactWidth ? 38 : isTablet ? 46 : 42;
  const ringSize = isShortViewport
    ? 54
    : isCompactWidth
      ? 56
      : isTablet
        ? 76
        : width >= 400
          ? 68
          : 62;
  const ringLabelSize = isCompactWidth || isShortViewport ? 10 : isTablet ? 12 : 11;
  const fabBottomOffset = Math.max(insets.bottom, 16) + 14;
  const fabRightOffset = Math.max(rightPad, Math.round((width - contentWidth) / 2));

  const syncButtonMinWidth = isCompactWidth ? 98 : 112;

  const renderSearchAndSyncRow = () => (
    <View
      style={[
        styles.searchRow,
        {
          gap: spacing.sm,
          marginTop: spacing.xs,
        },
      ]}>
      <View
        style={[
          styles.searchContainer,
          {
            paddingHorizontal: spacing.inputPadX + 2,
            minHeight: sizes.touchMinHeight,
          },
        ]}>
        <SearchIcon />
        <TextInput
          style={[styles.searchInput, { fontSize: typography.body }]}
          placeholder="Search shop, outcome, or notes..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search visits"
          maxFontSizeMultiplier={FONT_SCALE_CAPS.body}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            style={styles.clearSearchBtn}
            onPress={() => setSearchQuery('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search">
            <Text
              style={[styles.clearSearchText, { fontSize: typography.badge }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.syncPillButton,
          unsyncedCount > 0 || isSyncing ? styles.syncPillActive : styles.syncPillIdle,
          { minHeight: sizes.touchMinHeight, minWidth: syncButtonMinWidth },
          isSyncing && styles.syncButtonSyncing,
          pressed && !isSyncing && styles.buttonPressed,
        ]}
        onPress={syncNow}
        disabled={isSyncing}
        accessibilityRole="button"
        accessibilityLabel="Sync Now"
        accessibilityState={{ busy: isSyncing, disabled: isSyncing }}>
        {isSyncing ? (
          <View style={styles.syncingInline}>
            <ActivityIndicator size="small" color={COLORS.textInverse} />
            <Text
              style={[styles.syncTextActive, { fontSize: typography.badge }]}
              numberOfLines={1}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
              {syncButtonLabel}
            </Text>
          </View>
        ) : (
          <Text
            style={[
              unsyncedCount > 0 ? styles.syncTextActive : styles.syncTextIdle,
              { fontSize: typography.badge },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
            {syncButtonLabel}
          </Text>
        )}
      </Pressable>
    </View>
  );

  const renderStatusCardsRow = () => (
    <View
      style={[
        styles.ringsRow,
        isTablet && styles.ringsRowTablet,
        { marginTop: spacing.sm },
      ]}>
      {STATUS_CARDS_CONFIG.map(card => (
        <StatusRingCard
          key={card.key}
          label={card.label}
          value={counts[card.countKey]}
          accentColor={card.accentColor}
          tintBg={card.tintBg}
          borderColor={card.borderColor}
          textColor={card.textColor}
          isActive={activeFilter === card.key}
          isLoading={isLoading}
          ringSize={ringSize}
          valueFontSize={typography.statValue}
          labelFontSize={ringLabelSize}
          onPress={() => handleSelectFilter(card.key)}
        />
      ))}
    </View>
  );

  const renderBanners = () => {
    const bannerTone = getSyncBannerTone(syncMessage);
    return (
      <View
        style={[
          styles.centeredBlock,
          { maxWidth: maxContentWidth, paddingLeft: leftPad, paddingRight: rightPad },
        ]}>
        {error ? (
          <View style={[styles.errorBanner, { marginTop: spacing.sm }]}>
            <Text
              style={[styles.errorBannerText, { fontSize: typography.body - 1 }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              {error}
            </Text>
          </View>
        ) : null}

        {syncMessage ? (
          <Pressable
            style={({ pressed }) => [
              styles.infoBanner,
              bannerTone.container,
              { marginTop: spacing.sm },
              pressed && styles.buttonPressed,
            ]}
            onPress={clearSyncMessage}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Sync status message">
            <View style={[styles.infoBannerDot, bannerTone.dot]} />
            <Text
              style={[
                styles.infoBannerText,
                bannerTone.text,
                { fontSize: typography.body - 1 },
              ]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              {syncMessage}
            </Text>
            <View style={[styles.dismissPill, bannerTone.dismissBg]}>
              <Text
                style={[
                  styles.dismissText,
                  bannerTone.dismissText,
                  { fontSize: typography.caption },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                Dismiss
              </Text>
            </View>
          </Pressable>
        ) : null}
      </View>
    );
  };

  const renderListHeader = () => (
    <View style={styles.listHeaderWrap}>
      {isShortViewport ? (
        <View
          style={[
            styles.centeredBlock,
            { maxWidth: maxContentWidth, paddingLeft: leftPad, paddingRight: rightPad },
          ]}>
          {renderSearchAndSyncRow()}
          {renderStatusCardsRow()}
        </View>
      ) : null}

      {renderBanners()}

      {visits.length > 0 || showCardSkeletons ? (
        <View
          style={[
            styles.centeredBlock,
            styles.sectionHeaderRow,
            {
              maxWidth: maxContentWidth,
              paddingLeft: leftPad,
              paddingRight: rightPad,
              marginTop: spacing.sm,
              marginBottom: spacing.xs + 2,
            },
          ]}>
          <Text
            style={[styles.sectionTitle, { fontSize: typography.sectionTitle }]}
            numberOfLines={1}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
            {sectionHeadingText}
          </Text>
          <View style={styles.sectionActions}>
            {hasActiveFilterOrSearch ? (
              <Pressable
                onPress={() => {
                  setActiveFilter('all');
                  setSearchQuery('');
                }}
                hitSlop={6}>
                <Text
                  style={[styles.resetLinkText, { fontSize: typography.badge }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                  Show all
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[
                styles.sortPill,
                sortPriorityFirst && styles.sortPillActive,
              ]}
              onPress={() => setSortPriorityFirst(prev => !prev)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Toggle sort order">
              <Text
                style={[
                  styles.sortPillText,
                  sortPriorityFirst && styles.sortPillTextActive,
                  { fontSize: typography.badge - 1 },
                ]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                {sortPriorityFirst ? 'Needs Sync First' : 'Newest'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );

  const renderEmptyComponent = () => (
    <View
      style={[
        styles.centeredBlock,
        {
          maxWidth: maxContentWidth,
          paddingLeft: leftPad,
          paddingRight: rightPad,
        },
      ]}>
      {hasActiveFilterOrSearch && visits.length > 0 ? (
        <EmptyState
          icon="🔍"
          title="No matching visits"
          subtitle="Try clearing your search or switching back to all visit statuses."
          actionLabel="Show All Visits"
          onAction={() => {
            setActiveFilter('all');
            setSearchQuery('');
          }}
        />
      ) : (
        <EmptyState
          actionLabel="+ Log First Visit"
          onAction={() => navigation.navigate('AddVisit')}
        />
      )}
    </View>
  );

  const renderMenuModal = () => (
    <Modal
      visible={menuVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setMenuVisible(false)}>
      <View style={styles.modalBackdrop}>
        <Pressable
          style={styles.modalBackdropDismiss}
          onPress={() => setMenuVisible(false)}
          accessibilityLabel="Close menu backdrop"
        />
        <View
          style={[
            styles.menuCard,
            {
              marginTop: Math.max(insets.top, 12) + 8,
              marginLeft: leftPad,
              marginRight: rightPad,
            },
          ]}>
          <View style={styles.menuCardHeader}>
            <View style={styles.menuBrandRow}>
              <AppLogo size={32} />
              <View style={styles.menuBrandTextWrap}>
                <Text
                  style={[styles.menuTitle, { fontSize: typography.cardTitle }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
                  Field Menu
                </Text>
                <Text
                  style={[styles.menuSubtitle, { fontSize: typography.badge - 0.5 }]}
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                  {isOnline ? 'Connected · Ready to sync' : 'Offline · Saving locally'}
                </Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.menuCloseBtn,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => setMenuVisible(false)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close menu">
              <Text
                style={[styles.menuCloseText, { fontSize: typography.badge }]}
                maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                Close
              </Text>
            </Pressable>
          </View>

          <View style={styles.menuDivider} />

          <Pressable
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
            onPress={() => {
              setMenuVisible(false);
              navigation.navigate('AddVisit');
            }}
            accessibilityRole="button"
            accessibilityLabel="Menu Add Shop Visit">
            <Text
              style={[styles.menuItemTitle, { fontSize: typography.body }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              + Add Shop Visit
            </Text>
            <Text
              style={[styles.menuItemMeta, { fontSize: typography.badge - 0.5 }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              Offline form
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
            onPress={() => {
              setMenuVisible(false);
              syncNow();
            }}
            accessibilityRole="button"
            accessibilityLabel="Menu Sync Visits">
            <Text
              style={[styles.menuItemTitle, { fontSize: typography.body }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              Sync Pending & Failed
            </Text>
            <Text
              style={[styles.menuItemMeta, { fontSize: typography.badge - 0.5 }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              {unsyncedCount > 0 ? `${unsyncedCount} queued` : 'All synced'}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
            onPress={() => {
              setMenuVisible(false);
              handleRefresh();
            }}
            accessibilityRole="button"
            accessibilityLabel="Menu Refresh List">
            <Text
              style={[styles.menuItemTitle, { fontSize: typography.body }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.body}>
              Refresh Local Visits
            </Text>
            <Text
              style={[styles.menuItemMeta, { fontSize: typography.badge - 0.5 }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              SQLite
            </Text>
          </Pressable>

          <View style={styles.menuFooter}>
            <Text
              style={[styles.menuFooterText, { fontSize: typography.badge - 0.5 }]}
              maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
              {todayLabel} · {counts.total} visit{counts.total === 1 ? '' : 's'} logged
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );

  const dotSize = sizes.networkDot;

  return (
    <View style={styles.root}>
      {renderMenuModal()}
      <DeleteConfirmModal
        visible={Boolean(visitToDelete)}
        shopName={visitToDelete?.shopName}
        onCancel={() => setVisitToDelete(null)}
        onConfirm={confirmDeleteVisit}
      />

      <View
        style={[
          styles.topHeaderArea,
          {
            paddingTop: Math.max(insets.top, isShortViewport ? 6 : 10) + 4,
            paddingBottom: spacing.xs,
            paddingLeft: leftPad,
            paddingRight: rightPad,
          },
        ]}>
        <View style={[styles.centeredBlock, { maxWidth: maxContentWidth }]}>
          <View style={[styles.identityRow, { gap: spacing.sm }]}>
            <AppLogo size={logoSize} />

            <View style={styles.identityTextCol}>
              <View style={[styles.identityTopLine, { gap: spacing.sm }]}>
                <Text
                  style={[
                    styles.appTitle,
                    { fontSize: typography.appTitle - (isCompactWidth ? 1 : 0) },
                  ]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.title}>
                  Works Without Signal
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.menuButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={() => setMenuVisible(true)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Open menu">
                  <MenuIcon />
                </Pressable>
              </View>

              <View style={[styles.identitySubLine, { gap: spacing.xs + 2 }]}>
                <Text
                  style={[styles.dateSubText, { fontSize: typography.badge - 0.5 }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                  {todayLabel}
                </Text>

                <View
                  style={[
                    styles.networkPill,
                    {
                      backgroundColor: isOnline ? COLORS.onlineBg : COLORS.offlineBg,
                      paddingHorizontal: spacing.badgePadX - 1,
                      paddingVertical: spacing.networkPadY - 2,
                    },
                  ]}>
                  <View
                    style={[
                      styles.networkDot,
                      {
                        backgroundColor: isOnline ? COLORS.onlineDot : COLORS.offlineDot,
                        width: dotSize,
                        height: dotSize,
                        borderRadius: dotSize / 2,
                        marginRight: spacing.badgeDotGap - 1,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.networkLabel,
                      {
                        color: isOnline ? COLORS.onlineText : COLORS.offlineText,
                        fontSize: typography.badge - 1,
                      },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
                    {isOnline ? 'Online' : 'Offline'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {!isShortViewport ? (
            <View style={{ marginTop: spacing.sm }}>
              {renderSearchAndSyncRow()}
              {renderStatusCardsRow()}
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.listContainer}>
        <FlatList
          ref={flatListRef}
          key={`visits-grid-${listColumns}`}
          data={listData}
          numColumns={listColumns}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View
              style={
                listColumns > 1
                  ? [styles.gridItem, { maxWidth: columnWidth }]
                  : [
                    styles.singleColumnWrap,
                    { paddingLeft: leftPad, paddingRight: rightPad },
                  ]
              }>
              <View style={listColumns > 1 ? styles.fullWidthInner : styles.singleColumnItem}>
                {item.isSkeleton ? (
                  <VisitCardSkeleton
                    stretchHeight={listColumns > 1}
                    cardWidth={listColumns > 1 ? columnWidth : contentWidth}
                  />
                ) : (
                  <VisitCard
                    visit={item}
                    stretchHeight={listColumns > 1}
                    onEdit={handleEditVisit}
                    onDelete={handleDeleteVisit}
                    onRetry={syncNow}
                  />
                )}
              </View>
            </View>
          )}
          columnWrapperStyle={
            listColumns > 1
              ? [
                styles.columnWrapper,
                {
                  gap: gridGap,
                  marginBottom: gridGap,
                  maxWidth: contentWidth,
                },
              ]
              : undefined
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: spacing.xs, paddingBottom: fabBottomOffset + 76 },
          ]}
          ListHeaderComponent={renderListHeader()}
          ListEmptyComponent={renderEmptyComponent()}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.accent}
              colors={[COLORS.accent]}
            />
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.fab,
          {
            bottom: fabBottomOffset,
            right: fabRightOffset,
            minHeight: sizes.buttonMinHeight + 2,
          },
          pressed && styles.buttonPressed,
        ]}
        onPress={() => navigation.navigate('AddVisit')}
        accessibilityRole="button"
        accessibilityLabel="Add Visit">
        <View style={styles.fabPlusBadge}>
          <Text
            style={styles.fabPlusText}
            maxFontSizeMultiplier={FONT_SCALE_CAPS.badge}>
            +
          </Text>
        </View>
        <Text
          style={[styles.fabText, { fontSize: typography.button }]}
          numberOfLines={1}
          maxFontSizeMultiplier={FONT_SCALE_CAPS.button}>
          Add Visit
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centeredBlock: {
    width: '100%',
    alignSelf: 'center',
  },
  topHeaderArea: {
    backgroundColor: COLORS.background,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  identityTextCol: {
    flex: 1,
    flexShrink: 1,
  },
  identityTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appTitle: {
    ...FONT_STYLES.headingBold,
    flex: 1,
    flexShrink: 1,
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  identitySubLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 2,
  },
  dateSubText: {
    ...FONT_STYLES.monoMedium,
    flexShrink: 1,
    color: COLORS.textSecondary,
  },
  networkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    borderRadius: 999,
  },
  networkDot: {
    flexShrink: 0,
  },
  networkLabel: {
    ...FONT_STYLES.monoBold,
  },
  menuButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  menuIconWrap: {
    width: 16,
    gap: 3.5,
    alignItems: 'flex-end',
  },
  menuBarWide: {
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: COLORS.primary,
  },
  menuBarMedium: {
    width: 10,
    height: 2,
    borderRadius: 1,
    backgroundColor: COLORS.accent,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    gap: 8,
  },
  searchIconWrap: {
    width: 15,
    height: 15,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  searchLens: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.75,
    borderColor: COLORS.textMuted,
    position: 'absolute',
    top: 1,
    left: 1,
  },
  searchHandle: {
    width: 5,
    height: 1.75,
    borderRadius: 1,
    backgroundColor: COLORS.textMuted,
    position: 'absolute',
    bottom: 2,
    right: 1,
    transform: [{ rotate: '45deg' }],
  },
  searchInput: {
    ...FONT_STYLES.bodyRegular,
    flex: 1,
    paddingVertical: 8,
    color: COLORS.textPrimary,
  },
  clearSearchBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
  },
  clearSearchText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  syncPillButton: {
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  syncPillActive: {
    backgroundColor: COLORS.accent,
  },
  syncPillIdle: {
    backgroundColor: COLORS.accentSoft,
  },
  syncTextActive: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textInverse,
  },
  syncTextIdle: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  syncButtonSyncing: {
    opacity: 0.92,
  },
  syncingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ringsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  ringsRowTablet: {
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  ringFilterItem: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
  },
  ringDial: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  ringDialActiveShadow: {
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  ringDialIdleShadow: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  ringValue: {
    ...FONT_STYLES.monoBold,
  },
  ringCountSkeleton: {
    width: 24,
    borderRadius: 6,
  },
  ringLabelText: {
    ...FONT_STYLES.monoBold,
    marginTop: 7,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  ringActiveIndicator: {
    width: 16,
    height: 3,
    borderRadius: 999,
    marginTop: 3,
  },
  buttonPressed: {
    opacity: 0.84,
  },
  listHeaderWrap: {
    marginBottom: 2,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.failedBorder,
  },
  errorBannerText: {
    ...FONT_STYLES.bodySemiBold,
    color: COLORS.errorText,
  },
  infoBanner: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  infoBannerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
    flexShrink: 0,
  },
  infoBannerText: {
    ...FONT_STYLES.bodyMedium,
    flex: 1,
    color: COLORS.textPrimary,
  },
  dismissPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.accentSoft,
    flexShrink: 0,
  },
  dismissText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
  },
  singleColumnWrap: {
    width: '100%',
  },
  singleColumnItem: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  fullWidthInner: {
    flex: 1,
  },
  gridItem: {
    flex: 1,
  },
  columnWrapper: {
    width: '100%',
    alignSelf: 'center',
    alignItems: 'stretch',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sortPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
  },
  sortPillActive: {
    backgroundColor: COLORS.accentSoft,
  },
  sortPillText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textSecondary,
  },
  sortPillTextActive: {
    color: COLORS.accentDark,
  },
  resetLinkText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.accentDark,
  },
  fab: {
    position: 'absolute',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.accent,
    borderRadius: 999,
    paddingLeft: 10,
    paddingRight: 18,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.accentDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  fabPlusBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.fabBadgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPlusText: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.textInverse,
    fontSize: 16,
    lineHeight: 18,
  },
  fabText: {
    ...FONT_STYLES.bodyBold,
    color: COLORS.textInverse,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.menuBackdrop,
    alignItems: 'flex-end',
  },
  modalBackdropDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  menuCard: {
    width: '88%',
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
  menuCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  menuBrandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuBrandTextWrap: {
    flex: 1,
  },
  menuTitle: {
    ...FONT_STYLES.headingBold,
    color: COLORS.textPrimary,
  },
  menuSubtitle: {
    ...FONT_STYLES.monoRegular,
    color: COLORS.textMuted,
  },
  menuCloseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
  },
  menuCloseText: {
    ...FONT_STYLES.monoBold,
    color: COLORS.textSecondary,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 8,
  },
  menuItemPressed: {
    backgroundColor: COLORS.surfaceMuted,
  },
  menuItemTitle: {
    ...FONT_STYLES.bodySemiBold,
    color: COLORS.textPrimary,
    flex: 1,
  },
  menuItemMeta: {
    ...FONT_STYLES.monoMedium,
    color: COLORS.accentDark,
  },
  menuFooter: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  menuFooterText: {
    ...FONT_STYLES.monoRegular,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
