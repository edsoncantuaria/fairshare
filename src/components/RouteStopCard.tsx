import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface RouteStopCardProps {
  pinColor: string;
  isFirst?: boolean;
  isLast?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
  children: React.ReactNode;
}

export function RouteStopCard({
  pinColor,
  isFirst = false,
  isLast = false,
  onPress,
  accessibilityLabel,
  testID,
  children,
}: RouteStopCardProps) {
  const { theme } = useTheme();
  const { colors } = theme;

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.line,
    },
  ];

  return (
    <View style={styles.row} testID={testID}>
      <View style={styles.rail}>
        <View
          style={[
            styles.lineSegment,
            {
              borderLeftColor: isFirst ? 'transparent' : colors.route,
            },
          ]}
        />
        <View
          testID="route-stop-pin"
          style={[
            styles.pin,
            {
              borderColor: pinColor,
              backgroundColor: colors.surface,
            },
          ]}
        />
        <View
          style={[
            styles.lineSegment,
            {
              borderLeftColor: isLast ? 'transparent' : colors.route,
            },
          ]}
        />
      </View>

      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onPress}
          style={({ pressed }) => [cardStyle, pressed && { opacity: 0.92 }]}
        >
          {children}
        </Pressable>
      ) : (
        <View style={cardStyle}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  rail: {
    width: 20,
    alignItems: 'center',
  },
  lineSegment: {
    flex: 1,
    width: 0,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  pin: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    marginVertical: 2,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginVertical: 5,
  },
});
