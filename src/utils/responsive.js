export const BREAKPOINTS = {
  compactPhoneMax: 359,
  standardPhoneMax: 399,
  tabletMinShortestSide: 600,
  largeTabletMinShortestSide: 720,
  wideWidthMin: 600,
  largeWidthMin: 960,
  shortViewportMaxHeight: 520,
};

export const FONT_SCALE_CAPS = {
  badge: 1.3,
  stat: 1.35,
  button: 1.4,
  body: 1.5,
  title: 1.4,
};

/**
 * Computes responsive layout, spacing, grid, and typography metrics
 * from raw window dimensions without third-party dependencies.
 */
export function getResponsiveMetrics({ width, height, fontScale = 1 }) {
  const safeWidth = Math.max(Number(width) || 360, 240);
  const safeHeight = Math.max(Number(height) || 640, 240);
  const safeFontScale = Math.max(Number(fontScale) || 1, 0.85);

  const isLandscape = safeWidth > safeHeight;
  const shortestSide = Math.min(safeWidth, safeHeight);
  const longestSide = Math.max(safeWidth, safeHeight);

  const isCompactWidth = safeWidth <= BREAKPOINTS.compactPhoneMax;
  const isTablet = shortestSide >= BREAKPOINTS.tabletMinShortestSide;
  const isLargeTablet =
    shortestSide >= BREAKPOINTS.largeTabletMinShortestSide ||
    (isTablet && safeWidth >= BREAKPOINTS.largeWidthMin);
  const isShortViewport =
    isLandscape && safeHeight < BREAKPOINTS.shortViewportMaxHeight;

  let deviceSize = 'standardPhone';
  if (isLargeTablet) {
    deviceSize = 'largeTablet';
  } else if (isTablet) {
    deviceSize = 'tablet';
  } else if (isCompactWidth) {
    deviceSize = 'compactPhone';
  } else if (safeWidth > BREAKPOINTS.standardPhoneMax) {
    deviceSize = 'largePhone';
  }

  const horizontalPadding = isLargeTablet
    ? 32
    : isTablet
      ? 24
      : isCompactWidth
        ? 12
        : safeWidth >= 420 && !isShortViewport
          ? 20
          : 16;

  const maxContentWidth = isTablet
    ? safeWidth >= 1000
      ? 960
      : 780
    : isLandscape && safeWidth > 640
      ? 680
      : safeWidth;

  const formMaxWidth = isTablet ? 620 : isLandscape && safeWidth > 560 ? 560 : safeWidth;
  const emptyStateMaxWidth = isTablet ? 460 : 420;

  const listColumns = safeWidth >= BREAKPOINTS.wideWidthMin ? 2 : 1;
  const gridGap = isLargeTablet ? 16 : isTablet ? 14 : 12;

  const statsPerRow =
    (safeWidth < 340 && safeFontScale > 1.15) || safeWidth < 300 ? 2 : 4;

  const spacing = {
    xs: isCompactWidth ? 4 : 6,
    sm: isCompactWidth ? 8 : 10,
    md: isCompactWidth ? 12 : isTablet ? 18 : 16,
    lg: isCompactWidth ? 14 : isTablet ? 24 : 18,
    cardPadding: isCompactWidth ? 12 : isTablet ? 18 : 16,
    cardMarginBottom: isCompactWidth ? 10 : 12,
    cardHeaderGap: isCompactWidth ? 8 : 10,
    cardMetaGap: isCompactWidth ? 6 : 8,
    cardMetaMarginTop: isCompactWidth ? 8 : 10,
    pillPadX: isCompactWidth ? 8 : 10,
    badgePadX: isCompactWidth ? 8 : isTablet ? 12 : 10,
    badgePadY: isTablet ? 5 : 4,
    badgeDotGap: isCompactWidth ? 5 : 6,
    networkPadY: isTablet ? 6 : 5,
    formCardPadding: isCompactWidth ? 14 : isTablet ? 24 : 18,
    formTopPadding: isShortViewport ? 12 : isTablet ? 24 : 16,
    formSectionGap: isShortViewport ? 14 : isTablet ? 22 : 18,
    inputPadX: isCompactWidth ? 12 : 14,
    chipGap: isCompactWidth ? 6 : isTablet ? 10 : 8,
    chipPadX: isCompactWidth ? 12 : isTablet ? 16 : 14,
    headerPadBottom: isShortViewport ? 10 : isTablet ? 20 : 16,
    headerTopGap: isCompactWidth ? 8 : 12,
    dateMarginTop: isShortViewport ? 2 : 4,
    statsGap: isCompactWidth ? 6 : isTablet ? 12 : 8,
    statsMarginTop: isShortViewport ? 0 : isTablet ? 18 : 14,
    statsMarginBottom: isShortViewport ? 8 : 0,
    statPadY: isCompactWidth || isShortViewport ? 8 : 10,
    statPadX: isCompactWidth || isShortViewport ? 4 : 8,
    actionsGap: isCompactWidth ? 8 : isTablet ? 12 : 10,
    actionsMarginTop: isShortViewport ? 4 : 12,
    emptyPadding: isCompactWidth ? 20 : isShortViewport ? 18 : isTablet ? 34 : 28,
    emptyMarginTop: isShortViewport ? 8 : isTablet ? 24 : 16,
    emptyIconMarginBottom: isShortViewport ? 10 : 14,
    loadingPadY: isShortViewport ? 20 : 40,
    headerRadius: isShortViewport ? 14 : isTablet ? 24 : 20,
    cardRadius: isTablet ? 16 : 14,
  };

  const typography = {
    appTitle: isLargeTablet
      ? 30
      : isTablet
        ? 28
        : isShortViewport
          ? 21
          : isCompactWidth
            ? 22
            : 25,
    screenHeaderTitle: isTablet ? 23 : isCompactWidth ? 20 : 22,
    sectionTitle: isTablet ? 13.5 : isCompactWidth ? 11.5 : 12.5,
    cardTitle: isTablet ? 20 : isCompactWidth ? 17.5 : 19,
    body: isTablet ? 15 : isCompactWidth ? 13.5 : 14,
    input: isTablet ? 16 : isCompactWidth ? 14 : 15,
    button: isTablet ? 16 : isCompactWidth ? 14 : 15,
    statValue: isLargeTablet ? 22 : isTablet ? 20 : isCompactWidth ? 16 : 18,
    statLabel: isTablet ? 11.5 : isCompactWidth ? 10 : 10.5,
    badge: isTablet ? 12 : isCompactWidth ? 10.5 : 11,
    caption: isTablet ? 12.5 : isCompactWidth ? 11 : 11.5,
    emptyIcon: isTablet ? 28 : isCompactWidth ? 22 : 24,
  };

  const sizes = {
    touchMinHeight: isTablet ? 48 : 44,
    buttonMinHeight: isShortViewport ? 44 : isTablet ? 50 : 46,
    inputMinHeight: isShortViewport ? 44 : isTablet ? 50 : 46,
    notesMinHeight: isShortViewport ? 76 : isTablet ? 128 : 104,
    notesMaxHeight: isShortViewport ? 140 : isTablet ? 220 : 180,
    emptyIconCircle: isTablet ? 60 : isCompactWidth ? 46 : 52,
    statusDot: isTablet ? 8 : isCompactWidth ? 6 : 7,
    networkDot: isTablet ? 9 : isCompactWidth ? 7 : 8,
  };

  return {
    width: safeWidth,
    height: safeHeight,
    fontScale: safeFontScale,
    shortestSide,
    longestSide,
    deviceSize,
    isLandscape,
    isCompactWidth,
    isTablet,
    isLargeTablet,
    isShortViewport,
    horizontalPadding,
    maxContentWidth,
    formMaxWidth,
    emptyStateMaxWidth,
    listColumns,
    gridGap,
    statsPerRow,
    spacing,
    typography,
    sizes,
  };
}

/**
 * Computes the available inner width for a centered container and the exact
 * column item width when rendering multi-column grids.
 */
export function getContainerDimensions({
  windowWidth,
  horizontalPadding,
  maxContentWidth,
  insetLeft = 0,
  insetRight = 0,
  columns = 1,
  gridGap = 12,
}) {
  const leftPad = Math.max(horizontalPadding, insetLeft);
  const rightPad = Math.max(horizontalPadding, insetRight);
  const paddedWidth = Math.max(windowWidth - leftPad - rightPad, 200);
  const contentWidth = Math.min(paddedWidth, maxContentWidth);
  const columnWidth =
    columns > 1
      ? Math.floor((contentWidth - gridGap * (columns - 1)) / columns)
      : contentWidth;

  return {
    leftPad,
    rightPad,
    contentWidth,
    columnWidth,
  };
}
