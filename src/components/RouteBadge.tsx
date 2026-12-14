import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export type BadgeTone = 'receive' | 'owe' | 'settled' | 'pending' | 'neutral';

interface RouteBadgeProps {
  label: string;
  tone: BadgeTone;
  showPrefix?: boolean;
  testID?: string;
}

export function RouteBadge({ label, tone, showPrefix = true, testID }: RouteBadgeProps) {
  const { theme } = useTheme();
  const { colors, font } = theme;

  let bg = colors.recess;
  let border = 'transparent';
  let text = colors.muted;
  let prefix = '';

  if (tone === 'receive') {
    bg = colors.receiveSoft;
    border = colors.receive;
    text = colors.receive;
    prefix = '↙ ';
  } else if (tone === 'owe') {
    bg = colors.oweSoft;
    border = colors.owe;
    text = colors.owe;
    prefix = '↗ ';
  } else if (tone === 'settled') {
    bg = colors.accent;
    border = colors.accent;
    text = colors.onAccent;
    prefix = '✓ ';
  } else if (tone === 'pending') {
    bg = colors.accentSoft;
    border = colors.accent;
    text = colors.accentDeep;
  }

  return (
    <View
      testID={testID}
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: border === 'transparent' ? 0 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: text,
            fontFamily: font.monoSemiBold,
          },
        ]}
        numberOfLines={1}
      >
        {showPrefix ? prefix : ''}
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    letterSpacing: 0.7,
  },
});
