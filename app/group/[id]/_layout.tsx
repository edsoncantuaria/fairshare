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

/** Filete de 2px no topo da aba ativa. */
function TabIndicator({
  focused,
  color,
  top = -10,
}: {
  focused: boolean;
  color: string;
  top?: number;
}) {
  if (!focused) return null;
  return (
    <View
      testID="tab-indicator"
      style={{
        position: 'absolute',
        top,
        width: 36,
        height: 2,
        borderRadius: 1,
        backgroundColor: color,
      }}
    />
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
          <View style={{ alignItems: 'center' }}>
            <TabIndicator focused={focused} color={colors.accent} />
            <TabIcon name={icon} color={String(color)} focused={focused} />
          </View>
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
            <View style={{ alignItems: 'center' }}>
              <TabIndicator focused={focused} color={colors.accent} top={-18} />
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
            </View>
          ),
        }}
      />
      {screen('reports', t('nav.reports'), 'reports')}
      {screen('settings', t('nav.settings'), 'settings')}
    </Tabs>
  );
}
