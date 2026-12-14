export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  colors: {
    bg: string;
    surface: string;
    recess: string;
    ink: string;
    muted: string;
    line: string;
    accent: string;
    accentDeep: string;
    accentSoft: string;
    onAccent: string;
    route: string;
    receive: string;
    receiveText: string;
    receiveSoft: string;
    owe: string;
    oweText: string;
    oweSoft: string;
    danger: string;
    dangerText: string;
    onDanger: string;
    white: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
  font: {
    display: string;
    displayMedium: string;
    body: string;
    bodyMedium: string;
    bodySemiBold: string;
    bodyBold: string;
    mono: string;
    monoSemiBold: string;
  };
}

export const MEMBER_PIN_COLORS = [
  '#6D28D9',
  '#0369A1',
  '#047857',
  '#B45309',
  '#BE185D',
  '#4338CA',
  '#0F766E',
  '#B91C1C',
] as const;

const sharedFont = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  body: 'HankenGrotesk_400Regular',
  bodyMedium: 'HankenGrotesk_500Medium',
  bodySemiBold: 'HankenGrotesk_600SemiBold',
  bodyBold: 'HankenGrotesk_700Bold',
  mono: 'AzeretMono_400Regular',
  monoSemiBold: 'AzeretMono_600SemiBold',
};

const sharedSpacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
const sharedRadius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    bg: '#F5F3FA',
    surface: '#FFFFFF',
    recess: '#ECE8F6',
    ink: '#1E1B2E',
    muted: '#5F5975',
    line: '#DDD7EC',
    accent: '#6D28D9',
    accentDeep: '#4C1D95',
    accentSoft: '#EDE9FE',
    onAccent: '#FFFFFF',
    route: '#B7A8F0',
    receive: '#15803D',
    receiveText: '#147236',
    receiveSoft: '#ECFDF3',
    owe: '#B91C1C',
    oweText: '#B91C1C',
    oweSoft: '#FEF2F2',
    danger: '#B91C1C',
    dangerText: '#B91C1C',
    onDanger: '#FFFFFF',
    white: '#FFFFFF',
  },
  spacing: sharedSpacing,
  radius: sharedRadius,
  font: sharedFont,
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    bg: '#14101F',
    surface: '#1D1830',
    recess: '#261F3D',
    ink: '#F1EEFA',
    muted: '#A49DC0',
    line: '#322A4E',
    accent: '#A78BFA',
    accentDeep: '#DDD6FE',
    accentSoft: '#2E2352',
    onAccent: '#14101F',
    route: '#6B58A6',
    receive: '#4ADE80',
    receiveText: '#4ADE80',
    receiveSoft: '#142E24',
    owe: '#F87171',
    oweText: '#F87171',
    oweSoft: '#351923',
    danger: '#F87171',
    dangerText: '#F87171',
    onDanger: '#14101F',
    white: '#FFFFFF',
  },
  spacing: sharedSpacing,
  radius: sharedRadius,
  font: sharedFont,
};

export const themes: Record<ThemeMode, Theme> = {
  light: lightTheme,
  dark: darkTheme,
};
