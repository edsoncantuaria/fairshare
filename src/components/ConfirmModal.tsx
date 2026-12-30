import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { AppModal } from './AppModal';
import { PressScale } from './PressScale';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { theme } = useTheme();
  const { colors, font, radius } = theme;
  const tone = destructive ? colors.danger : colors.accent;
  return (
    <AppModal label={title} visible={visible} onClose={onCancel} maxWidth={460}>
      <Text style={[styles.title, { color: colors.ink, fontFamily: font.display }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.muted, fontFamily: font.body }]}>
        {message}
      </Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          onPress={onCancel}
          style={[styles.btn, { borderColor: colors.line, borderRadius: radius.md }]}
        >
          <Text style={[styles.btnText, { color: colors.ink, fontFamily: font.bodySemiBold }]}>
            {cancelLabel}
          </Text>
        </Pressable>
        <PressScale
          accessibilityLabel={confirmLabel}
          onPress={onConfirm}
          style={[
            styles.btn,
            { backgroundColor: tone, borderColor: tone, borderRadius: radius.md },
          ]}
        >
          <Text
            style={[
              styles.btnText,
              { color: destructive ? colors.onDanger : colors.onAccent, fontFamily: font.bodyBold },
            ]}
          >
            {confirmLabel}
          </Text>
        </PressScale>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, letterSpacing: -0.5 },
  message: { fontSize: 15, lineHeight: 22 },
  actions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  btn: {
    minHeight: 46,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 14 },
});
