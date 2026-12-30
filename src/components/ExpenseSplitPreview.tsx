import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { AvatarTag } from './AvatarTag';

export interface SplitPreviewLine {
  name: string;
  amount: string;
  color?: string;
}

interface ExpenseSplitPreviewProps {
  title: string;
  lines: SplitPreviewLine[];
  emptyLabel: string;
  error?: string;
}

export function ExpenseSplitPreview({ title, lines, emptyLabel, error }: ExpenseSplitPreviewProps) {
  const { theme } = useTheme();
  const { colors, font } = theme;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Text style={[styles.label, { color: colors.muted, fontFamily: font.monoSemiBold }]}>
        {title}
      </Text>
      {error ? (
        <Text style={[styles.error, { color: colors.oweText, fontFamily: font.bodySemiBold }]}>
          {error}
        </Text>
      ) : null}
      {lines.length === 0 ? (
        <Text style={[styles.muted, { color: colors.muted, fontFamily: font.body }]}>
          {emptyLabel}
        </Text>
      ) : (
        lines.map((line, i) => (
          <View
            key={`${line.name}-${i}`}
            style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}
          >
            <View style={styles.left}>
              {line.color ? <AvatarTag name={line.name} color={line.color} size={28} /> : null}
              <Text style={[styles.name, { color: colors.ink, fontFamily: font.bodyMedium }]}>
                {line.name}
              </Text>
            </View>
            <Text style={[styles.amount, { color: colors.ink, fontFamily: font.monoSemiBold }]}>
              {line.amount}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  label: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 42,
    paddingVertical: 6,
    gap: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  name: { fontSize: 15, flexShrink: 1 },
  amount: { fontSize: 14 },
  muted: { fontSize: 14 },
  error: { fontSize: 14 },
});
