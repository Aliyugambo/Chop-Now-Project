export const palette = {
  primary: '#6EAA2E',
  warmNeutral: '#A8B69D',
  background: '#F4F6EE',
  sand: '#C4D7A5',
  deepPlum: '#294314',
  nearBlack: '#140F0C',
  blueAccent: '#31629B',
} as const;

export const colors = {
  primary: palette.primary,
  secondary: palette.deepPlum,
  background: palette.background,
  surface: '#FFFFFF',
  textPrimary: palette.nearBlack,
  textSecondary: '#6F6762',
  border: '#E8E1DC',
  divider: '#EEE9E5',
  success: '#286548',
  successTint: '#E8F2EC',
  warning: '#8B5B19',
  warningTint: '#F7F0E4',
  error: '#A63D35',
  errorTint: '#F7EAE8',
  information: palette.blueAccent,
  informationTint: '#EAF0F7',
  disabledBackground: '#E6E1DD',
  disabledText: '#8A817C',
  pressed: '#A94324',
  primaryTint: '#EDF5E1',
  plumTint: '#F0F3EA',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 48,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const typography = {
  sizes: {
    display: 32,
    h1: 28,
    h2: 21,
    h3: 17,
    body: 15,
    small: 13,
    caption: 11,
  },
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
} as const;

export const iconSizes = {
  xs: 14,
  sm: 18,
  md: 22,
  lg: 28,
  xl: 36,
} as const;

export const touchTargets = {
  minimum: 44,
  comfortable: 48,
} as const;

export const elevation = {
  card: {
    shadowColor: palette.deepPlum,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  floating: {
    shadowColor: palette.nearBlack,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },
} as const;
