export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  colors: {
    paper: string;
    ticket: string;
    recess: string;
    ink: string;
    inkSecondary: string;
    border: string;
    hairline: string;
    receive: string;      // sage accent/fill
    receiveText: string;  // sage text on paper (AA)
    owe: string;          // terracotta fill
    oweText: string;      // terracotta text on paper (AA)
    amber: string;        // focus / active tag / exchange badge
    amberText: string;    // amber text when needed on paper
    white: string;
    danger: string;
    dangerText: string;
    primary: string;
    onPrimary: string;
    onDanger: string;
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
    body: string;
    mono: string;
  };
}

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    paper: '#FAF6F0',
    ticket: '#FFFFFF',
    recess: '#F3ECE1',
    ink: '#1F1A17',
    inkSecondary: '#5E554C',
    border: '#D8CEC0',
    hairline: '#D8CEC0',
    receive: '#2E6F5E',
    receiveText: '#1F5A4A',
    owe: '#C85A32',
    oweText: '#A23E18',
    amber: '#B86D1F',
    amberText: '#8A560F',
    white: '#FFFFFF',
    danger: '#A23E18',
    dangerText: '#A23E18',
    primary: '#1F1A17',
    onPrimary: '#FAF6F0',
    onDanger: '#FFFFFF',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 4, md: 8, lg: 12 },
  font: {
    display: 'Newsreader_600SemiBold',
    body: 'DMSans_400Regular',
    mono: 'JetBrainsMono_400Regular',
  },
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    paper: '#17140F',
    ticket: '#211C16',
    recess: '#2A241C',
    ink: '#F2EADD',
    inkSecondary: '#CFC6B8',
    border: '#3A3228',
    hairline: '#3A3228',
    receive: '#7FC4AE',
    receiveText: '#7FC4AE',
    owe: '#F08A62',
    oweText: '#F08A62',
    amber: '#E6A24F',
    amberText: '#E6A24F',
    white: '#FFFFFF',
    danger: '#F08A62',
    dangerText: '#F08A62',
    primary: '#F2EADD',
    onPrimary: '#17140F',
    onDanger: '#17140F',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 4, md: 8, lg: 12 },
  font: {
    display: 'Newsreader_600SemiBold',
    body: 'DMSans_400Regular',
    mono: 'JetBrainsMono_400Regular',
  },
};

export const themes: Record<ThemeMode, Theme> = {
  light: lightTheme,
  dark: darkTheme,
};
