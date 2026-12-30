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
  '#882144',
  '#0369A1',
  '#047857',
  '#B45309',
  '#7C4A1E',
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
const sharedRadius = { sm: 6, md: 8, lg: 12, pill: 999 };

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    bg: '#FAF8F5',
    surface: '#FFFFFF',
    recess: '#F3EFE9',
    ink: '#181512',
    muted: '#5E574F',
    line: '#E2DCD3',
    accent: '#882144',
    accentDeep: '#661632',
    accentSoft: '#FAEEF2',
    onAccent: '#FFFFFF',
    route: '#D4A5B5',
    receive: '#1D634B',
    receiveText: '#1D634B',
    receiveSoft: '#EAF4EF',
    owe: '#B43B24',
    oweText: '#B43B24',
    oweSoft: '#FBEDEA',
    danger: '#B43B24',
    dangerText: '#B43B24',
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
    bg: '#141210',
    surface: '#1D1A17',
    recess: '#26221E',
    ink: '#F4EFE8',
    muted: '#A89F94',
    line: '#363029',
    accent: '#E3789B',
    accentDeep: '#F4B0C6',
    accentSoft: '#341A24',
    onAccent: '#141210',
    route: '#7A3C52',
    receive: '#72C9A8',
    receiveText: '#72C9A8',
    receiveSoft: '#14291F',
    owe: '#F28B72',
    oweText: '#F28B72',
    oweSoft: '#331B17',
    danger: '#F28B72',
    dangerText: '#F28B72',
    onDanger: '#141210',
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
