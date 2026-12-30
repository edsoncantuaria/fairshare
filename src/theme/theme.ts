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
  '#9A5B13',
  '#0369A1',
  '#047857',
  '#334155',
  '#7C4A1E',
  '#4338CA',
  '#0F766E',
  '#B91C1C',
] as const;

const sharedFont = {
  display: 'BricolageGrotesque_700Bold',
  displayMedium: 'BricolageGrotesque_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemiBold: 'DMSans_700Bold',
  bodyBold: 'DMSans_700Bold',
  mono: 'AzeretMono_400Regular',
  monoSemiBold: 'AzeretMono_600SemiBold',
};

const sharedSpacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
const sharedRadius = { sm: 3, md: 4, lg: 4 };

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    bg: '#F9F8F5',
    surface: '#FFFFFF',
    recess: '#F1EFE9',
    ink: '#181612',
    muted: '#5D584F',
    line: '#DFDBD2',
    accent: '#9A5B13',
    accentDeep: '#7A460B',
    accentSoft: '#FBF3E6',
    onAccent: '#FFFFFF',
    route: '#D4B48C',
    receive: '#1D634B',
    receiveText: '#1D634B',
    receiveSoft: '#EAF4EF',
    owe: '#B83B24',
    oweText: '#B83B24',
    oweSoft: '#FBEDEA',
    danger: '#B83B24',
    dangerText: '#B83B24',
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
    bg: '#15130F',
    surface: '#1E1B16',
    recess: '#27231D',
    ink: '#F3EFE7',
    muted: '#A69E92',
    line: '#363129',
    accent: '#E8A64B',
    accentDeep: '#F3BE72',
    accentSoft: '#332614',
    onAccent: '#15130F',
    route: '#805F32',
    receive: '#72C9A8',
    receiveText: '#72C9A8',
    receiveSoft: '#14291F',
    owe: '#F28B72',
    oweText: '#F28B72',
    oweSoft: '#331B17',
    danger: '#F28B72',
    dangerText: '#F28B72',
    onDanger: '#15130F',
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
