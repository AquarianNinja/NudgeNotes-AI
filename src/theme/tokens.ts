export const lightColors = {
  bgBase: '#F4F5F7',
  bgElevated: '#FFFFFF',
  bgGlass: 'rgba(255,255,255,0.72)',
  textPrimary: '#171A21',
  textSecondary: '#565D6D',
  textDisabled: '#9AA1B0',
  accentDefault: '#4F46E5',
  accentPressed: '#4338CA',
  accentOnAccent: '#FFFFFF',
  recordActive: '#E11D48',
  feedbackError: '#B42318',
  feedbackSuccess: '#067647',
  feedbackWarning: '#B54708',
  borderSubtle: 'rgba(23,26,33,0.12)',
  focusRing: '#4F46E5',
  bgBackdrop: 'rgba(0,0,0,0.4)',
} as const;

export const darkColors = {
  bgBase: '#0B0D12',
  bgElevated: '#161923',
  bgGlass: 'rgba(22,25,35,0.66)',
  textPrimary: '#F2F3F7',
  textSecondary: '#A7ADBD',
  textDisabled: '#5A6070',
  accentDefault: '#818CF8',
  accentPressed: '#6366F1',
  accentOnAccent: '#0B0D12',
  recordActive: '#FB7185',
  feedbackError: '#F97066',
  feedbackSuccess: '#47CD89',
  feedbackWarning: '#FDB022',
  borderSubtle: 'rgba(242,243,247,0.14)',
  focusRing: '#818CF8',
  bgBackdrop: 'rgba(0,0,0,0.55)',
} as const;

export type SemanticColors = { [K in keyof typeof lightColors]: string };

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
  7: 48,
  8: 64,
} as const;

export const radii = {
  s: 8,
  m: 12,
  l: 20,
  full: 9999,
} as const;

export const typeScale = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
} as const;

export type TextStyleVariant = keyof typeof typeScale;

export const motion = {
  quick: { duration: 150 },
  standard: { duration: 250 },
  sheet: { duration: 350 },
} as const;

export const fontFamily = {
  ios: undefined,
  android: 'Inter',
} as const;

export const speakerPalette = [
  '#4F46E5',
  '#0E7490',
  '#B45309',
  '#047857',
  '#B91C1C',
  '#7C3AED',
] as const;

export const shadows = {
  fab: {
    shadowColor: '#0B0D12',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
} as const;
