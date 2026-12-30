import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useWideLayout } from '../hooks/useWideLayout';

/** Duas colunas no desktop; no mobile os blocos seguem em uma coluna. */
export function Columns({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  const wide = useWideLayout();
  if (!wide) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }
  return (
    <View style={styles.row}>
      <View style={styles.column}>{left}</View>
      <View style={styles.column}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  column: { flex: 1, minWidth: 0, gap: 14 },
});
