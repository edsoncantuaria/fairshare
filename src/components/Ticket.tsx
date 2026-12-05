import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  children: React.ReactNode;
  stub?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}

export function Ticket({ children, stub, style, testID }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;
  const notchSize = 20;
  const notchRadius = notchSize / 2;
  return (
    <View
      testID={testID}
      style={[
        styles.card,
        { backgroundColor: colors.ticket, borderColor: colors.border },
        style,
      ]}
    >
      <View style={styles.body}>{children}</View>
      {stub ? (
        <>
          <View style={styles.perforationRow} testID="ticket-perforation">
            <View
              testID="ticket-notch-left"
              style={[
                styles.notch,
                {
                  width: notchSize,
                  height: notchSize,
                  borderRadius: notchRadius,
                  backgroundColor: colors.paper,
                  borderColor: colors.border,
                  left: -notchRadius - 1,
                  marginTop: -notchRadius,
                },
              ]}
            />
            <View style={[styles.dashLine, { borderColor: colors.border }]} testID="ticket-dash" />
            <View
              testID="ticket-notch-right"
              style={[
                styles.notch,
                {
                  width: notchSize,
                  height: notchSize,
                  borderRadius: notchRadius,
                  backgroundColor: colors.paper,
                  borderColor: colors.border,
                  right: -notchRadius - 1,
                  marginTop: -notchRadius,
                },
              ]}
            />
          </View>
          <View style={[styles.stub, { backgroundColor: colors.recess }]}>{stub}</View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'visible',
  },
  body: {
    padding: 16,
  },
  perforationRow: {
    height: 0,
    position: 'relative',
    zIndex: 2,
    justifyContent: 'center',
  },
  dashLine: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginHorizontal: 14,
  },
  notch: {
    position: 'absolute',
    borderWidth: 1,
    top: 0,
  },
  stub: {
    padding: 14,
    paddingTop: 16,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
  },
});
