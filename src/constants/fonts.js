/**
 * Global typography and font family configuration.
 *
 * - Headings: Cormorant Garamond
 * - Body text: Outfit
 * - Monospace / text accents: JetBrains Mono
 *
 * Note: Static font asset files encode their own weight, so `fontWeight` is
 * intentionally omitted on `FONT_STYLES` to ensure Android's ReactFontManager
 * resolves the exact `.ttf` asset without falling back to system fonts.
 */
export const FONTS = {
  heading: {
    semiBold: 'CormorantGaramond-SemiBold',
    bold: 'CormorantGaramond-Bold',
  },
  body: {
    regular: 'Outfit-Regular',
    medium: 'Outfit-Medium',
    semiBold: 'Outfit-SemiBold',
    bold: 'Outfit-Bold',
  },
  mono: {
    regular: 'JetBrainsMono-Regular',
    medium: 'JetBrainsMono-Medium',
    bold: 'JetBrainsMono-Bold',
  },
};

export const FONT_STYLES = {
  headingSemiBold: {
    fontFamily: FONTS.heading.semiBold,
  },
  headingBold: {
    fontFamily: FONTS.heading.bold,
  },
  bodyRegular: {
    fontFamily: FONTS.body.regular,
  },
  bodyMedium: {
    fontFamily: FONTS.body.medium,
  },
  bodySemiBold: {
    fontFamily: FONTS.body.semiBold,
  },
  bodyBold: {
    fontFamily: FONTS.body.bold,
  },
  monoRegular: {
    fontFamily: FONTS.mono.regular,
  },
  monoMedium: {
    fontFamily: FONTS.mono.medium,
  },
  monoBold: {
    fontFamily: FONTS.mono.bold,
  },
};
