import React from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useEntrance } from '../hooks/useEntrance';

/** Carimbo de quitação com leve rotação. */
export function SettledStamp({ label }: { label: string }) {
  const { theme } = useTheme();
  const { colors, font, radius } = theme;
  const entrance = useEntrance(true, -6);
  return (
    <Animated.View
      testID="settled-stamp"
      style={[
        styles.stamp,
        { borderColor: colors.receive, borderRadius: radius.sm },
        { opacity: entrance.opacity, transform: [...entrance.transform, { rotate: '-1.5deg' }] },
      ]}
    >
      <Text style={[styles.text, { color: colors.receiveText, fontFamily: font.monoSemiBold }]}>
        {label.toUpperCase()}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stamp: { borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 11, letterSpacing: 1.2, fontVariant: ['tabular-nums'] },
});
