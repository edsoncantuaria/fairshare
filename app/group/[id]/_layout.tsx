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
    <Text
      style={{
        fontFamily: font,
        fontSize: 11,
        color,
        fontWeight: focused ? '700' : '500',
        marginTop: 2,
      }}
      numberOfLines={1}
    >
      {label}
    </Text>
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
        headerShown: false,
        tabBarLabel: ({ focused, color }) => (
          <TabLabel
            label={label}
            focused={focused}
            color={String(color)}
            font={focused ? font.bodyBold : font.bodyMedium}
          />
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
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          minHeight: 72,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarShowLabel: true,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {screen('index', t('nav.group'), 'group')}
      {screen('settle', t('nav.settle'), 'settle')}
      <Tabs.Screen
        name="add"
        options={{
          title: t('nav.add'),
          headerShown: false,
          tabBarAccessibilityLabel: t('nav.add'),
          tabBarLabel: () => null,
          tabBarIcon: ({ focused }) => (
            <View
              testID="tab-add-fab"
              style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -12,
                borderWidth: focused ? 2 : 0,
                borderColor: colors.accentDeep,
              }}
            >
              <TabIcon name="add" color={colors.onAccent} focused={focused} size={22} />
            </View>
          ),
        }}
      />
      {screen('reports', t('nav.reports'), 'reports')}
      {screen('settings', t('nav.settings'), 'settings')}
    </Tabs>
  );
}
