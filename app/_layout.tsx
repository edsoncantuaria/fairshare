import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import { AzeretMono_400Regular, AzeretMono_600SemiBold } from '@expo-google-fonts/azeret-mono';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';
import { AppStoreProvider } from '../src/store/appStore';
import { initI18n } from '../src/i18n';
import { ToastProvider } from '../src/components/ToastContext';
import { lightTheme } from '../src/theme/theme';
import { View, ActivityIndicator } from 'react-native';

initI18n();

function RootStack() {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.bg },
          headerTintColor: theme.colors.ink,
          headerTitleStyle: { fontFamily: theme.font.display },
          contentStyle: { backgroundColor: theme.colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="group/[id]" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    AzeretMono_400Regular,
    AzeretMono_600SemiBold,
  });

  if (!loaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: lightTheme.colors.bg,
        }}
      >
        <ActivityIndicator color={lightTheme.colors.accent} />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <AppStoreProvider>
        <ToastProvider>
          <RootStack />
        </ToastProvider>
      </AppStoreProvider>
    </ThemeProvider>
  );
}
