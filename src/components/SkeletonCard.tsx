import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  const { theme } = useTheme();
  const { colors } = theme;
  return (
    <View
      testID="skeleton-card"
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <View style={[styles.barShort, { backgroundColor: colors.recess }]} />
      {Array.from({ length: lines }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.barLong,
            { backgroundColor: colors.recess, width: idx === lines - 1 ? '65%' : '100%' },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  barShort: {
    height: 12,
    width: '35%',
    borderRadius: 6,
  },
  barLong: {
    height: 18,
    borderRadius: 8,
  },
});
