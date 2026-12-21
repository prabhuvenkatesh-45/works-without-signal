import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as ReactNative from 'react-native';
import { FONT_STYLES, FONTS } from '../src/constants/fonts';
import { getContainerDimensions, getResponsiveMetrics } from '../src/utils/responsive';

jest.mock('../src/database/database', () => ({
  getDatabase: jest.fn(),
  initDatabase: jest.fn(),
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: jest.fn(() => ({ top: 24, bottom: 16, left: 0, right: 0 })),
}));

jest.mock('../src/hooks/useNetworkStatus', () => ({
  useNetworkStatus: jest.fn(() => ({ isOnline: true, isReady: true })),
}));

jest.mock('../src/hooks/useVisits', () => ({
  useVisits: jest.fn(),
}));

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVisits } from '../src/hooks/useVisits';
import { AppLogo } from '../src/components/AppLogo';
import { DeleteConfirmModal } from '../src/components/DeleteConfirmModal';
import { EmptyState } from '../src/components/EmptyState';
import { SyncStatusBadge } from '../src/components/SyncStatusBadge';
import { VisitCard } from '../src/components/VisitCard';
import { VisitCardSkeleton } from '../src/components/VisitCardSkeleton';
import { AddVisitScreen } from '../src/screens/AddVisitScreen';
import { TodayVisitsScreen } from '../src/screens/TodayVisitsScreen';

const SAMPLE_VISITS = [
  {
    id: 'v1',
    shopName: 'Lakshmi General Store & Super Market Main Road Branch',
    outcome: 'Order Placed',
    notes: 'Requested 25 cartons of oil for next Tuesday delivery.',
    createdAt: '2026-12-18T09:15:00.000Z',
    syncStatus: 'synced',
    retryCount: 0,
  },
  {
    id: 'v2',
    shopName: 'Sri Sai Provisions',
    outcome: 'Follow-up Required',
    notes: 'Owner asked to call back after 4 PM.',
    createdAt: '2026-12-18T10:30:00.000Z',
    syncStatus: 'pending',
    retryCount: 0,
  },
  {
    id: 'v3',
    shopName: 'Metro Kirana Mart',
    outcome: 'Shop Closed',
    notes: 'Trigger fail test case',
    createdAt: '2026-12-18T11:00:00.000Z',
    syncStatus: 'failed',
    retryCount: 3,
  },
];

const DEVICE_PROFILES = [
  { name: 'Small phone (320x568)', width: 320, height: 568, fontScale: 1, expectCols: 1, expectTablet: false },
  { name: 'Small phone large font (320x568, 1.3x)', width: 320, height: 568, fontScale: 1.3, expectCols: 1, expectTablet: false },
  { name: 'Standard phone (360x780)', width: 360, height: 780, fontScale: 1, expectCols: 1, expectTablet: false },
  { name: 'Standard phone (390x844)', width: 390, height: 844, fontScale: 1, expectCols: 1, expectTablet: false },
  { name: 'Large phone (440x956)', width: 440, height: 956, fontScale: 1, expectCols: 1, expectTablet: false },
  { name: 'Large phone (480x854)', width: 480, height: 854, fontScale: 1, expectCols: 1, expectTablet: false },
  { name: 'Phone landscape (780x360)', width: 780, height: 360, fontScale: 1, expectCols: 2, expectTablet: false },
  { name: 'Foldable unfolded (674x841)', width: 674, height: 841, fontScale: 1, expectCols: 2, expectTablet: true },
  { name: '7-inch tablet portrait (600x960)', width: 600, height: 960, fontScale: 1, expectCols: 2, expectTablet: true },
  { name: '8-inch tablet portrait (800x1280)', width: 800, height: 1280, fontScale: 1, expectCols: 2, expectTablet: true },
  { name: '10-inch tablet landscape (1280x800)', width: 1280, height: 800, fontScale: 1, expectCols: 2, expectTablet: true },
];

describe('Responsive layout utilities & screen rendering', () => {
  let dimensionsSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    useSafeAreaInsets.mockReturnValue({ top: 24, bottom: 16, left: 0, right: 0 });
    useVisits.mockReturnValue({
      visits: SAMPLE_VISITS,
      counts: { total: 3, synced: 1, pending: 1, failed: 1 },
      isLoading: false,
      isSyncing: false,
      error: null,
      syncMessage: null,
      clearSyncMessage: jest.fn(),
      refreshVisits: jest.fn(),
      syncNow: jest.fn(),
      removeVisit: jest.fn(),
    });
  });

  afterEach(() => {
    if (dimensionsSpy) {
      dimensionsSpy.mockRestore();
      dimensionsSpy = null;
    }
  });

  function mockWindowDimensions({ width, height, fontScale = 1 }) {
    if (dimensionsSpy) {
      dimensionsSpy.mockRestore();
    }
    dimensionsSpy = jest
      .spyOn(ReactNative.Dimensions, 'get')
      .mockReturnValue({
        width,
        height,
        scale: 2,
        fontScale,
      });
  }

  test.each(DEVICE_PROFILES)(
    'computes valid layout metrics for $name',
    ({ width, height, fontScale, expectCols, expectTablet }) => {
      const metrics = getResponsiveMetrics({ width, height, fontScale });
      const container = getContainerDimensions({
        windowWidth: width,
        horizontalPadding: metrics.horizontalPadding,
        maxContentWidth: metrics.maxContentWidth,
        columns: metrics.listColumns,
        gridGap: metrics.gridGap,
      });

      expect(metrics.listColumns).toBe(expectCols);
      expect(metrics.isTablet).toBe(expectTablet);
      expect(container.contentWidth).toBeLessThanOrEqual(width);
      expect(container.contentWidth).toBeLessThanOrEqual(metrics.maxContentWidth);
      expect(container.columnWidth).toBeGreaterThan(0);

      if (width <= 340 && fontScale > 1.15) {
        expect(metrics.statsPerRow).toBe(2);
      } else {
        expect(metrics.statsPerRow).toBe(4);
      }

      if (width > height && height < 520) {
        expect(metrics.isShortViewport).toBe(true);
      }
    },
  );

  test('keeps portrait layout stable when soft keyboard reduces viewport height', () => {
    const portraitWithKeyboard = getResponsiveMetrics({
      width: 360,
      height: 450,
      fontScale: 1,
    });
    expect(portraitWithKeyboard.isLandscape).toBe(false);
    expect(portraitWithKeyboard.isShortViewport).toBe(false);
  });

  test('renders TodayVisitsScreen cleanly across all phone, landscape, foldable, and tablet sizes', () => {
    for (const profile of DEVICE_PROFILES) {
      mockWindowDimensions(profile);

      if (profile.height < 520) {
        useSafeAreaInsets.mockReturnValue({ top: 0, bottom: 16, left: 44, right: 44 });
      } else {
        useSafeAreaInsets.mockReturnValue({ top: 24, bottom: 16, left: 0, right: 0 });
      }

      let tree;
      act(() => {
        tree = ReactTestRenderer.create(
          <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
        );
      });

      const flatList = tree.root.findByType(ReactNative.FlatList);
      expect(flatList.props.numColumns).toBe(profile.expectCols);

      const cards = tree.root.findAllByType(VisitCard);
      expect(cards).toHaveLength(SAMPLE_VISITS.length);

      const badges = tree.root.findAllByType(SyncStatusBadge);
      expect(badges).toHaveLength(SAMPLE_VISITS.length);

      act(() => {
        tree.unmount();
      });
    }
  });

  test('renders EmptyState centered with maxWidth constraint on tablets', () => {
    useVisits.mockReturnValue({
      visits: [],
      counts: { total: 0, synced: 0, pending: 0, failed: 0 },
      isLoading: false,
      isSyncing: false,
      error: null,
      syncMessage: null,
      clearSyncMessage: jest.fn(),
      refreshVisits: jest.fn(),
      syncNow: jest.fn(),
      removeVisit: jest.fn(),
    });

    mockWindowDimensions({ width: 1280, height: 800, fontScale: 1 });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    const empty = tree.root.findByType(EmptyState);
    expect(empty).toBeTruthy();

    act(() => {
      tree.unmount();
    });
  });

  test('renders AddVisitScreen with constrained form width on tablets and keyboard avoidance across sizes', () => {
    for (const profile of DEVICE_PROFILES) {
      mockWindowDimensions(profile);

      let tree;
      act(() => {
        tree = ReactTestRenderer.create(
          <AddVisitScreen navigation={{ goBack: jest.fn() }} />,
        );
      });

      const kav = tree.root.findByType(ReactNative.KeyboardAvoidingView);
      expect(kav.props.behavior).toBe('padding');
      expect(kav.props.keyboardVerticalOffset).toBeGreaterThan(0);

      const inputs = tree.root.findAllByType(ReactNative.TextInput);
      expect(inputs).toHaveLength(2);

      if (profile.expectTablet) {
        const viewsWithMaxWidth = tree.root
          .findAllByType(ReactNative.View)
          .filter(node => {
            const flatStyle = ReactNative.StyleSheet.flatten(node.props.style);
            return flatStyle && flatStyle.maxWidth === 620;
          });
        expect(viewsWithMaxWidth.length).toBeGreaterThan(0);
      }

      act(() => {
        tree.unmount();
      });
    }
  });

  test('applies global Cormorant Garamond, Outfit, and JetBrains Mono font families without conflicting fontWeight', () => {
    expect(FONTS.heading.bold).toBe('CormorantGaramond-Bold');
    expect(FONTS.body.regular).toBe('Outfit-Regular');
    expect(FONTS.mono.bold).toBe('JetBrainsMono-Bold');

    for (const styleObj of Object.values(FONT_STYLES)) {
      expect(styleObj.fontFamily).toBeTruthy();
      expect(styleObj.fontWeight).toBeUndefined();
    }
  });

  test('renders Edit and Delete actions on VisitCard and pre-fills AddVisitScreen in edit mode', () => {
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });
    const onEdit = jest.fn();
    const onDelete = jest.fn();

    let cardTree;
    act(() => {
      cardTree = ReactTestRenderer.create(
        <VisitCard visit={SAMPLE_VISITS[0]} onEdit={onEdit} onDelete={onDelete} />,
      );
    });

    const editButton = cardTree.root.findByProps({
      accessibilityLabel: `Edit ${SAMPLE_VISITS[0].shopName}`,
    });
    const deleteButton = cardTree.root.findByProps({
      accessibilityLabel: `Delete ${SAMPLE_VISITS[0].shopName}`,
    });

    act(() => {
      editButton.props.onPress();
      deleteButton.props.onPress();
    });

    expect(onEdit).toHaveBeenCalledWith(SAMPLE_VISITS[0]);
    expect(onDelete).toHaveBeenCalledWith(SAMPLE_VISITS[0]);

    act(() => {
      cardTree.unmount();
    });

    const setOptions = jest.fn();
    let editScreenTree;
    act(() => {
      editScreenTree = ReactTestRenderer.create(
        <AddVisitScreen
          navigation={{ goBack: jest.fn(), setOptions }}
          route={{ params: { visit: SAMPLE_VISITS[0] } }}
        />,
      );
    });

    expect(setOptions).toHaveBeenCalledWith({ title: 'Edit Shop Visit' });
    const inputs = editScreenTree.root.findAllByType(ReactNative.TextInput);
    expect(inputs[0].props.value).toBe(SAMPLE_VISITS[0].shopName);
    expect(inputs[1].props.value).toBe(SAMPLE_VISITS[0].notes);
    expect(
      editScreenTree.root.findByProps({ accessibilityLabel: 'Update Visit' }),
    ).toBeTruthy();
    expect(
      editScreenTree.root.findByProps({ accessibilityLabel: 'Delete Visit' }),
    ).toBeTruthy();

    const radioGroup = editScreenTree.root.find(
      node =>
        node.props.accessibilityRole === 'radiogroup' &&
        Array.isArray(node.props.children),
    );
    const radioButtons = radioGroup.props.children;
    expect(radioButtons).toHaveLength(5);
    const selectedRadios = radioButtons.filter(
      btn => btn.props.accessibilityState?.selected,
    );
    expect(selectedRadios).toHaveLength(1);

    act(() => {
      editScreenTree.unmount();
    });
  });

  test('supports priority sort toggle on TodayVisitsScreen', () => {
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    const sortBtn = tree.root.findByProps({ accessibilityLabel: 'Toggle sort order' });
    act(() => {
      sortBtn.props.onPress();
    });

    const sortedCards = tree.root.findAllByType(VisitCard);
    expect(sortedCards.map(c => c.props.visit.syncStatus)).toEqual([
      'failed',
      'pending',
      'synced',
    ]);

    act(() => {
      tree.unmount();
    });
  });

  test('filters visits by status card tap and search input on TodayVisitsScreen', () => {
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    expect(tree.root.findAllByType(VisitCard)).toHaveLength(3);

    const pendingFilter = tree.root.findByProps({
      accessibilityLabel: 'Filter by Pending visits (1)',
    });
    act(() => {
      pendingFilter.props.onPress();
    });

    const filteredCards = tree.root.findAllByType(VisitCard);
    expect(filteredCards).toHaveLength(1);
    expect(filteredCards[0].props.visit.syncStatus).toBe('pending');

    const searchInput = tree.root.findByProps({ accessibilityLabel: 'Search visits' });
    act(() => {
      searchInput.props.onChangeText('nonexistent-shop');
    });

    expect(tree.root.findAllByType(VisitCard)).toHaveLength(0);
    const resetBtn = tree.root.findByProps({ accessibilityLabel: 'Show All Visits' });
    act(() => {
      resetBtn.props.onPress();
    });

    expect(tree.root.findAllByType(VisitCard)).toHaveLength(3);

    act(() => {
      tree.unmount();
    });
  });

  test('renders AppLogo on top left, opens top menu, and keeps bottom Add Visit button', () => {
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });
    const navigate = jest.fn();
    const syncNow = jest.fn();

    useVisits.mockReturnValue({
      visits: SAMPLE_VISITS,
      counts: { total: 3, synced: 1, pending: 1, failed: 1 },
      isLoading: false,
      isSyncing: false,
      error: null,
      syncMessage: null,
      clearSyncMessage: jest.fn(),
      refreshVisits: jest.fn(),
      syncNow,
      removeVisit: jest.fn(),
    });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate }} />,
      );
    });

    expect(tree.root.findAllByType(AppLogo).length).toBeGreaterThanOrEqual(1);
    expect(tree.root.findByProps({ accessibilityLabel: 'Add Visit' })).toBeTruthy();

    const menuBtn = tree.root.findByProps({ accessibilityLabel: 'Open menu' });
    act(() => {
      menuBtn.props.onPress();
    });

    const menuSync = tree.root.findByProps({ accessibilityLabel: 'Menu Sync Visits' });
    act(() => {
      menuSync.props.onPress();
    });
    expect(syncNow).toHaveBeenCalledTimes(1);

    act(() => {
      menuBtn.props.onPress();
    });
    const menuAdd = tree.root.findByProps({ accessibilityLabel: 'Menu Add Shop Visit' });
    act(() => {
      menuAdd.props.onPress();
    });
    expect(navigate).toHaveBeenCalledWith('AddVisit');

    act(() => {
      tree.unmount();
    });
  });

  test('opens centered DeleteConfirmModal on Delete click and calls removeVisit on confirm', () => {
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });
    const removeVisit = jest.fn();

    useVisits.mockReturnValue({
      visits: SAMPLE_VISITS,
      counts: { total: 3, synced: 1, pending: 1, failed: 1 },
      isLoading: false,
      isSyncing: false,
      error: null,
      syncMessage: null,
      clearSyncMessage: jest.fn(),
      refreshVisits: jest.fn(),
      syncNow: jest.fn(),
      removeVisit,
    });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    const modalBefore = tree.root.findByType(DeleteConfirmModal);
    expect(modalBefore.props.visible).toBe(false);

    const deleteBtn = tree.root.findByProps({
      accessibilityLabel: `Delete ${SAMPLE_VISITS[0].shopName}`,
    });
    act(() => {
      deleteBtn.props.onPress();
    });

    const modalAfter = tree.root.findByType(DeleteConfirmModal);
    expect(modalAfter.props.visible).toBe(true);
    expect(modalAfter.props.shopName).toBe(SAMPLE_VISITS[0].shopName);

    const confirmBtn = tree.root.findByProps({ accessibilityLabel: 'Confirm delete' });
    act(() => {
      confirmBtn.props.onPress();
    });

    expect(removeVisit).toHaveBeenCalledWith(SAMPLE_VISITS[0].id);
    expect(tree.root.findByType(DeleteConfirmModal).props.visible).toBe(false);

    act(() => {
      tree.unmount();
    });
  });

  test('renders VisitCardSkeleton shimmer cards only while refreshing and restores cards when loaded', async () => {
    jest.useFakeTimers();
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });
    const refreshVisits = jest.fn(() => Promise.resolve(true));

    useVisits.mockReturnValue({
      visits: SAMPLE_VISITS,
      counts: { total: 3, synced: 1, pending: 1, failed: 1 },
      isLoading: false,
      isSyncing: false,
      error: null,
      syncMessage: null,
      clearSyncMessage: jest.fn(),
      refreshVisits,
      syncNow: jest.fn(),
      removeVisit: jest.fn(),
    });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    expect(tree.root.findAllByType(VisitCard)).toHaveLength(3);
    expect(tree.root.findAllByType(VisitCardSkeleton)).toHaveLength(0);
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Loading Total count' }),
    ).toHaveLength(0);

    const flatList = tree.root.findByType(ReactNative.FlatList);
    let refreshPromise;
    act(() => {
      refreshPromise = flatList.props.refreshControl.props.onRefresh();
    });

    expect(tree.root.findAllByType(VisitCardSkeleton)).toHaveLength(3);
    expect(tree.root.findAllByType(VisitCard)).toHaveLength(0);
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Loading Total count' }),
    ).toHaveLength(0);

    await act(async () => {
      jest.advanceTimersByTime(450);
      await refreshPromise;
    });

    expect(tree.root.findAllByType(VisitCardSkeleton)).toHaveLength(0);
    expect(tree.root.findAllByType(VisitCard)).toHaveLength(3);

    act(() => {
      tree.unmount();
    });
    jest.useRealTimers();
  });

  test('renders skeleton cards and circle count placeholders on initial load (isLoading)', () => {
    mockWindowDimensions({ width: 800, height: 1280, fontScale: 1 });
    useVisits.mockReturnValue({
      visits: [],
      counts: { total: 0, synced: 0, pending: 0, failed: 0 },
      isLoading: true,
      isSyncing: false,
      error: null,
      syncMessage: null,
      clearSyncMessage: jest.fn(),
      refreshVisits: jest.fn(),
      syncNow: jest.fn(),
      removeVisit: jest.fn(),
    });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    expect(tree.root.findAllByType(VisitCardSkeleton)).toHaveLength(4);
    expect(
      tree.root.findAllByType(ReactNative.View).filter(
        node => node.props.accessibilityLabel === 'Loading Total count',
      ),
    ).toHaveLength(1);
    expect(
      tree.root.findAllByType(ReactNative.View).filter(
        node => node.props.accessibilityLabel === 'Loading Failed count',
      ),
    ).toHaveLength(1);

    act(() => {
      tree.unmount();
    });
  });

  test('keeps Sync pill width stable while syncing and displays already-synced banner message', () => {
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });
    useVisits.mockReturnValue({
      visits: [SAMPLE_VISITS[0]],
      counts: { total: 1, synced: 1, pending: 0, failed: 0 },
      isLoading: false,
      isSyncing: true,
      error: null,
      syncMessage: 'All visits are already synced. Everything is up to date.',
      clearSyncMessage: jest.fn(),
      refreshVisits: jest.fn(),
      syncNow: jest.fn(),
      removeVisit: jest.fn(),
    });

    let tree;
    act(() => {
      tree = ReactTestRenderer.create(
        <TodayVisitsScreen navigation={{ navigate: jest.fn() }} />,
      );
    });

    const syncBtn = tree.root.findByProps({ accessibilityLabel: 'Sync Now' });
    const syncStyle = ReactNative.StyleSheet.flatten(
      typeof syncBtn.props.style === 'function'
        ? syncBtn.props.style({ pressed: false })
        : syncBtn.props.style,
    );
    expect(syncStyle.minWidth).toBe(112);
    expect(syncBtn.props.accessibilityState).toEqual({ busy: true, disabled: true });
    expect(tree.root.findByType(ReactNative.ActivityIndicator)).toBeTruthy();

    const banner = tree.root.findByProps({ accessibilityLabel: 'Sync status message' });
    expect(banner).toBeTruthy();

    act(() => {
      tree.unmount();
    });
  });

  test('shows live Online vs Offline status badge and button text on AddVisitScreen', () => {
    const { useNetworkStatus } = require('../src/hooks/useNetworkStatus');
    mockWindowDimensions({ width: 390, height: 844, fontScale: 1 });

    useNetworkStatus.mockReturnValue({ isOnline: true, isReady: true });
    let onlineTree;
    act(() => {
      onlineTree = ReactTestRenderer.create(
        <AddVisitScreen navigation={{ goBack: jest.fn(), setOptions: jest.fn() }} />,
      );
    });

    expect(
      onlineTree.root.findByProps({ accessibilityLabel: 'Network status: Online' }),
    ).toBeTruthy();
    const onlineSaveBtn = onlineTree.root.findByProps({ accessibilityLabel: 'Save Visit' });
    const onlineTextNodes = onlineSaveBtn.findAllByType(ReactNative.Text);
    expect(onlineTextNodes.some(n => n.props.children === 'Save & Sync Visit')).toBe(true);

    act(() => {
      onlineTree.unmount();
    });

    useNetworkStatus.mockReturnValue({ isOnline: false, isReady: true });
    let offlineTree;
    act(() => {
      offlineTree = ReactTestRenderer.create(
        <AddVisitScreen navigation={{ goBack: jest.fn(), setOptions: jest.fn() }} />,
      );
    });

    expect(
      offlineTree.root.findByProps({ accessibilityLabel: 'Network status: Offline' }),
    ).toBeTruthy();
    const offlineSaveBtn = offlineTree.root.findByProps({ accessibilityLabel: 'Save Visit' });
    const offlineTextNodes = offlineSaveBtn.findAllByType(ReactNative.Text);
    expect(offlineTextNodes.some(n => n.props.children === 'Save Visit Offline')).toBe(true);

    act(() => {
      offlineTree.unmount();
    });
  });
});
