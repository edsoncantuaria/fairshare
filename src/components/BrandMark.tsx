import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

/** Monograma geométrico "P": haste e meia-lua sobre quadrado Deep Ochre. */
export function BrandMark() {
  const { theme } = useTheme();
  const { accent, onAccent } = theme.colors;
  return (
    <View style={[styles.mark, { backgroundColor: accent }]} accessibilityElementsHidden>
      <View style={[styles.stem, { backgroundColor: onAccent }]} />
      <View style={[styles.bowl, { borderColor: onAccent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { width: 34, height: 34, borderRadius: 4 },
  stem: { position: 'absolute', left: 10, top: 8, width: 4, height: 18 },
  bowl: {
    position: 'absolute',
    left: 14,
    top: 8,
    width: 11,
    height: 12,
    borderWidth: 4,
    borderLeftWidth: 0,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
});
