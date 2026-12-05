import React from 'react';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useTheme } from '../../../src/theme/ThemeContext';
import { TabIcon, type IconName } from '../../../src/components/TabIcons';

function TabLabel({
  label,
  focused,
  color,
  font,
}: {
  label: string;
  focused: boolean;
  color: string;
  font: string;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 3 }}>
      <Text style={{ fontFamily: font, fontSize: 12, color, fontWeight: focused ? '700' : '400' }}>
        {label}
      </Text>
      <View
        style={{
          width: 18,
          height: 2,
          borderRadius: 1,
          backgroundColor: focused ? color : 'transparent',
        }}
      />
    </View>
  );
}

export default function GroupLayout() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, font } = theme;

  const screen = (name: string, label: string, icon: IconName) => (
    <Tabs.Screen
      name={name}
      options={{
        title: label,
        tabBarLabel: ({ focused, color }) => (
          <TabLabel label={label} focused={focused} color={String(color)} font={font.body} />
        ),
        tabBarIcon: ({ color, focused }) => (
          <TabIcon name={icon} color={String(color)} focused={focused} />
        ),
        tabBarAccessibilityLabel: label,
      }}
    />
  );

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: font.display },
        headerShadowVisible: false,
        headerTransparent: false,
        tabBarStyle: {
          backgroundColor: colors.ticket,
          borderTopColor: colors.border,
          minHeight: 68,
          paddingTop: 6,
          paddingBottom: 6,
        },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSecondary,
        tabBarShowLabel: true,
        sceneStyle: { backgroundColor: colors.paper },
      }}
    >
      {screen('index', t('nav.group'), 'group')}
      {screen('add', t('nav.add'), 'add')}
      {screen('settle', t('nav.settle'), 'settle')}
      {screen('reports', t('nav.reports'), 'reports')}
      {screen('settings', t('nav.settings'), 'settings')}
    </Tabs>
  );
}
