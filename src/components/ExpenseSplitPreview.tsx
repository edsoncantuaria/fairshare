import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export interface PreviewLine {
  name: string;
  amount: string;
}

interface Props {
  title: string;
  lines: PreviewLine[];
  emptyLabel: string;
  error?: string;
}

export function ExpenseSplitPreview({ title, lines, emptyLabel, error }: Props) {
  const { theme } = useTheme();
  const { colors, font } = theme;
  return (
    <View style={[styles.card, { backgroundColor: colors.ticket, borderColor: colors.border }]}>
      <Text style={[styles.label, { color: colors.inkSecondary, fontFamily: font.mono }]}>
        {title}
      </Text>
      {error ? (
        <Text style={[styles.error, { color: colors.oweText, fontFamily: font.body }]}>
          {error}
        </Text>
      ) : null}
      {lines.length === 0 && !error ? (
        <Text style={[styles.empty, { color: colors.inkSecondary, fontFamily: font.body }]}>
          {emptyLabel}
        </Text>
      ) : null}
      {lines.map((line) => (
        <View key={line.name} style={[styles.row, { borderTopColor: colors.hairline }]}>
          <Text style={[styles.name, { color: colors.ink, fontFamily: font.body }]}>
            {line.name}
          </Text>
          <Text style={[styles.amount, { color: colors.ink, fontFamily: font.mono }]}>
            {line.amount}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 8, padding: 14, gap: 8 },
  label: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 36,
    paddingVertical: 4,
    borderTopWidth: 1,
    gap: 8,
  },
  name: { fontSize: 15, flex: 1 },
  amount: { fontSize: 15 },
  empty: { fontSize: 14 },
  error: { fontSize: 14 },
});
