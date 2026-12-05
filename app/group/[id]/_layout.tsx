import React from 'react';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../src/theme/ThemeContext';

export default function GroupLayout() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.paper },
        headerTintColor: theme.colors.ink,
        headerTitleStyle: { fontFamily: theme.font.display },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: theme.colors.ticket, borderTopColor: theme.colors.border, minHeight: 64 },
        tabBarActiveTintColor: theme.colors.ink,
        tabBarInactiveTintColor: theme.colors.inkSecondary,
        tabBarLabelStyle: { fontFamily: theme.font.body, fontSize: 12 },
        sceneStyle: { backgroundColor: theme.colors.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('nav.group'), tabBarLabel: t('nav.group') }} />
      <Tabs.Screen name="add" options={{ title: t('nav.add'), tabBarLabel: t('nav.add') }} />
      <Tabs.Screen name="settle" options={{ title: t('nav.settle'), tabBarLabel: t('nav.settle') }} />
      <Tabs.Screen name="reports" options={{ title: t('nav.reports'), tabBarLabel: t('nav.reports') }} />
      <Tabs.Screen name="settings" options={{ title: t('nav.settings'), tabBarLabel: t('nav.settings') }} />
    </Tabs>
  );
}
