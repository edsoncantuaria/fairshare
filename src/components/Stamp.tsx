import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export type StampTone = 'receive' | 'owe' | 'settled' | 'neutral';

interface Props {
  label: string;
  tone: StampTone;
  rotate?: boolean;
}

export function Stamp({ label, tone, rotate }: Props) {
  const { theme } = useTheme();
  const { colors, font } = theme;
  const color =
    tone === 'receive'
      ? colors.receiveText
      : tone === 'owe'
        ? colors.oweText
        : tone === 'settled'
          ? colors.inkSecondary
          : colors.inkSecondary;
  const borderStyle = tone === 'settled' ? 'dashed' : 'solid';
  const rotation = rotate ? '1.5deg' : '0deg';
  return (
    <View
      style={[styles.stamp, { borderColor: color, borderStyle, transform: [{ rotate: rotation }] }]}
      accessibilityLabel={label}
    >
      <Text style={[styles.text, { color, fontFamily: font.mono }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  text: {
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
