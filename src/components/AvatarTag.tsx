import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  name: string;
  color: string;
  size?: number;
  showName?: boolean;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function AvatarTag({ name, color, size = 28, showName = false }: Props) {
  const { theme } = useTheme();
  const { font, colors } = theme;
  return (
    <View style={styles.row} accessibilityLabel={name}>
      <View
        style={[
          styles.tag,
          {
            minWidth: size,
            height: size,
            borderRadius: 4,
            borderColor: color,
            backgroundColor: theme.mode === 'dark' ? colors.recess : '#FFFDF9',
          },
        ]}
      >
        <Text
          style={[
            styles.initials,
            { fontFamily: font.mono, color, fontSize: Math.max(10, Math.round(size * 0.4)) },
          ]}
        >
          {initials(name)}
        </Text>
      </View>
      {showName ? (
        <Text style={[styles.name, { fontFamily: font.body, color: colors.ink }]}>{name}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tag: {
    borderWidth: 1.5,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 15,
  },
});
