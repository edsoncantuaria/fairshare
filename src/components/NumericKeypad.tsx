import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface NumericKeypadProps {
  decimalSeparator: ',' | '.';
  allowDecimal: boolean;
  onDigit: (digit: string) => void;
  onDecimal: () => void;
  onBackspace: () => void;
  backspaceLabel: string;
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

export function NumericKeypad({
  decimalSeparator,
  allowDecimal,
  onDigit,
  onDecimal,
  onBackspace,
  backspaceLabel,
}: NumericKeypadProps) {
  const { theme } = useTheme();
  const { colors, font } = theme;

  return (
    <View style={styles.grid} testID="numeric-keypad">
      {ROWS.map((row, rowIdx) => (
        <View key={rowIdx} style={styles.row}>
          {row.map((digit) => (
            <Pressable
              key={digit}
              accessibilityRole="button"
              accessibilityLabel={digit}
              onPress={() => onDigit(digit)}
              style={({ pressed }) => [
                styles.key,
                {
                  backgroundColor: pressed ? colors.recess : colors.surface,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text style={[styles.keyText, { color: colors.ink, fontFamily: font.display }]}>
                {digit}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={decimalSeparator}
          disabled={!allowDecimal}
          onPress={onDecimal}
          style={({ pressed }) => [
            styles.key,
            {
              backgroundColor: pressed ? colors.line : colors.recess,
              borderColor: colors.line,
              opacity: allowDecimal ? 1 : 0.4,
            },
          ]}
        >
          <Text style={[styles.keyText, { color: colors.ink, fontFamily: font.display }]}>
            {decimalSeparator}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="0"
          onPress={() => onDigit('0')}
          style={({ pressed }) => [
            styles.key,
            {
              backgroundColor: pressed ? colors.recess : colors.surface,
              borderColor: colors.line,
            },
          ]}
        >
          <Text style={[styles.keyText, { color: colors.ink, fontFamily: font.display }]}>0</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backspaceLabel}
          onPress={onBackspace}
          style={({ pressed }) => [
            styles.key,
            {
              backgroundColor: pressed ? colors.line : colors.recess,
              borderColor: colors.line,
            },
          ]}
        >
          <Text style={[styles.keyText, { color: colors.ink, fontFamily: font.display }]}>⌫</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 20,
  },
});
