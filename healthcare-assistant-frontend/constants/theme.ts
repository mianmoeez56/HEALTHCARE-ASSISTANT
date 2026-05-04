import { Platform } from 'react-native';

export const colors = {
  primary: '#1565C0',
  primaryDark: '#0D47A1',
  primaryLight: '#42A5F5',
  primarySoft: '#E3F2FD',

  secondary: '#0288D1',
  accent: '#00BFA5',
  accentSoft: '#E0F7F3',

  purple: '#7C3AED',
  purpleSoft: '#F3E8FF',
  pink: '#EC4899',
  pinkSoft: '#FCE7F3',
  orange: '#F97316',
  orangeSoft: '#FFEDD5',
  amber: '#F59E0B',
  amberSoft: '#FEF3C7',
  green: '#10B981',
  greenSoft: '#D1FAE5',
  teal: '#14B8A6',
  tealSoft: '#CCFBF1',
  red: '#EF4444',
  redSoft: '#FEE2E2',
  indigo: '#6366F1',
  indigoSoft: '#E0E7FF',

  bg: '#F4F7FB',
  bgAlt: '#EEF2F8',
  surface: '#FFFFFF',
  surfaceAlt: '#FAFBFD',

  textPrimary: '#101828',
  textSecondary: '#475467',
  textTertiary: '#98A2B3',
  textInverse: '#FFFFFF',

  border: '#E4E7EC',
  borderSoft: '#F2F4F7',
  divider: '#EAECF0',

  success: '#12B76A',
  warning: '#F79009',
  danger: '#F04438',
  info: '#2E90FA',
};

export const gradients = {
  heroBlue: ['#1E6BE6', '#2E90FA', '#53B1FD'],
  heroPurple: ['#7C3AED', '#A855F7', '#C084FC'],
  heroTeal: ['#0F766E', '#14B8A6', '#5EEAD4'],
  heroSunset: ['#F97316', '#FB923C', '#FDBA74'],
  heroPink: ['#DB2777', '#EC4899', '#F9A8D4'],
  heroGreen: ['#059669', '#10B981', '#6EE7B7'],
  heroMidnight: ['#0F172A', '#1E3A8A', '#2563EB'],
  authBg: ['#EEF4FF', '#E0ECFF', '#F5EEFF'],
};

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

export const shadows = {
  sm: Platform.select({
    ios: {
      shadowColor: '#0B1A33',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
    },
    default: { elevation: 2 },
  }) as object,
  md: Platform.select({
    ios: {
      shadowColor: '#0B1A33',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
    },
    default: { elevation: 4 },
  }) as object,
  lg: Platform.select({
    ios: {
      shadowColor: '#0B1A33',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
    default: { elevation: 8 },
  }) as object,
  colored: (color: string) =>
    Platform.select({
      ios: {
        shadowColor: color,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      default: { elevation: 6 },
    }) as object,
};

export const typography = {
  display: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  headline: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  title: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
};
