import { StyleSheet } from 'react-native';
import type { Theme } from '../theme/theme';

/** Estilos dos formulários dentro de AppModal. */
export function makeDialogStyles({ colors, font, radius }: Theme) {
  return StyleSheet.create({
    title: { fontFamily: font.display, fontSize: 22, letterSpacing: -0.55, color: colors.ink },
    label: {
      fontFamily: font.monoSemiBold,
      fontSize: 11,
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    body: { fontFamily: font.body, fontSize: 14, color: colors.muted },
    strong: { fontFamily: font.bodySemiBold, fontSize: 15, color: colors.ink },
    mono: {
      fontFamily: font.monoSemiBold,
      fontSize: 14,
      color: colors.ink,
      fontVariant: ['tabular-nums'],
    },
    input: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: radius.md,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontFamily: font.body,
      fontSize: 15,
      color: colors.ink,
      backgroundColor: colors.bg,
    },
    panel: {
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: radius.md,
      padding: 12,
      gap: 8,
      backgroundColor: colors.recess,
    },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    error: { fontFamily: font.bodySemiBold, fontSize: 14, color: colors.oweText },
    actions: {
      flexDirection: 'row',
      gap: 10,
      justifyContent: 'flex-end',
      marginTop: 4,
      flexWrap: 'wrap',
    },
    primary: {
      minHeight: 46,
      paddingHorizontal: 18,
      borderRadius: radius.md,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryText: { fontFamily: font.bodyBold, fontSize: 14, color: colors.onAccent },
    secondary: {
      minHeight: 46,
      paddingHorizontal: 16,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryText: { fontFamily: font.bodySemiBold, fontSize: 14, color: colors.ink },
  });
}
