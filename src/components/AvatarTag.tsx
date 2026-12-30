import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface AvatarTagProps {
  name: string;
  color: string;
  size?: number;
  showName?: boolean;
  /** Set when the name is already written next to the avatar. */
  decorative?: boolean;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AvatarTag({
  name,
  color,
  size = 30,
  showName = false,
  decorative,
}: AvatarTagProps) {
  const { theme } = useTheme();
  const initials = getInitials(name);
  return (
    <View style={styles.row}>
      <View
        aria-hidden={decorative}
        style={[
          styles.pin,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            borderColor: theme.colors.surface,
          },
        ]}
      >
        <Text
          style={[
            styles.initials,
            {
              fontSize: Math.max(9, Math.round(size * 0.36)),
              fontFamily: theme.font.monoSemiBold,
              color: theme.colors.white,
            },
          ]}
        >
          {initials}
        </Text>
      </View>
      {showName ? (
        <Text
          style={[styles.name, { color: theme.colors.ink, fontFamily: theme.font.bodySemiBold }]}
          numberOfLines={1}
        >
          {name}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pin: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  initials: {
    letterSpacing: 0.3,
  },
  name: {
    fontSize: 14,
    flexShrink: 1,
  },
});
