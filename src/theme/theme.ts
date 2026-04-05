import { Platform } from 'react-native';

// Soft Minimal Neo-Mobile UI Theme
// Light and Dark color schemes with Indigo/Violet primary accent

export const lightColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSecondary: '#F1F5F9',
  surfaceElevated: '#FFFFFF',

  primary: '#6366F1',      // Indigo 500
  primaryLight: '#818CF8', // Indigo 400
  primaryDark: '#4F46E5',  // Indigo 600
  secondary: '#8B5CF6',    // Violet 500
  accent: '#10B981',       // Emerald 500
  error: '#EF4444',        // Red 500
  warning: '#F59E0B',      // Amber 500
  success: '#22C55E',      // Green 500

  text: {
    primary: '#1E293B',    // Slate 800
    secondary: '#64748B',  // Slate 500
    tertiary: '#94A3B8',   // Slate 400
    inverse: '#FFFFFF',
    accent: '#6366F1',
  },

  border: '#E2E8F0',       // Slate 200
  borderLight: '#F1F5F9',  // Slate 100

  // Chat specific
  messageSent: '#6366F1',
  messageReceived: 'rgba(99, 102, 241, 0.08)',

  // Gradients
  gradients: {
    primary: ['#6366F1', '#8B5CF6'],
    header: ['#6366F1', '#818CF8'],
    accent: ['#10B981', '#34D399'],
  },

  overlay: 'rgba(15, 23, 42, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.08)',

  // Status
  online: '#22C55E',
  offline: '#94A3B8',
};

export const darkColors = {
  background: '#0F172A',     // Slate 900
  surface: '#1E293B',        // Slate 800
  surfaceSecondary: '#334155', // Slate 700
  surfaceElevated: '#1E293B',

  primary: '#818CF8',        // Indigo 400
  primaryLight: '#A5B4FC',   // Indigo 300
  primaryDark: '#6366F1',    // Indigo 500
  secondary: '#A78BFA',      // Violet 400
  accent: '#34D399',         // Emerald 400
  error: '#F87171',          // Red 400
  warning: '#FBBF24',        // Amber 400
  success: '#4ADE80',        // Green 400

  text: {
    primary: '#F8FAFC',      // Slate 50
    secondary: '#94A3B8',    // Slate 400
    tertiary: '#64748B',     // Slate 500
    inverse: '#1E293B',
    accent: '#818CF8',
  },

  border: '#334155',         // Slate 700
  borderLight: '#475569',    // Slate 600

  // Chat specific
  messageSent: '#6366F1',
  messageReceived: 'rgba(255, 255, 255, 0.08)',

  // Gradients
  gradients: {
    primary: ['#6366F1', '#8B5CF6'],
    header: ['#4F46E5', '#6366F1'],
    accent: ['#059669', '#10B981'],
  },

  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.3)',

  // Status
  online: '#4ADE80',
  offline: '#64748B',
};

export type ThemeColors = typeof lightColors;

export const typography = {
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    display: 32,
    hero: 40,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    black: '900' as const,
  },
  fontFamily: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  bubble: 22,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};

// Legacy export for backward compatibility during migration
export const colors = lightColors;
