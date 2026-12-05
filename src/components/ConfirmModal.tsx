import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
  testID?: string;
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive,
  testID,
}: Props) {
  const { theme } = useTheme();
  const { colors, font } = theme;
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View
          style={[styles.card, { backgroundColor: colors.ticket, borderColor: colors.border }]}
          testID={testID}
        >
          <Text style={[styles.title, { color: colors.ink, fontFamily: font.display }]}>
            {title}
          </Text>
          <Text style={[styles.message, { color: colors.inkSecondary, fontFamily: font.body }]}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              onPress={onCancel}
              style={[styles.btn, styles.secondary, { borderColor: colors.border }]}
            >
              <Text style={[styles.btnText, { color: colors.ink, fontFamily: font.mono }]}>
                {cancelLabel.toUpperCase()}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              onPress={onConfirm}
              style={[
                styles.btn,
                { backgroundColor: destructive ? colors.danger : colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.btnText,
                  {
                    color: destructive ? colors.onDanger : colors.onPrimary,
                    fontFamily: font.mono,
                  },
                ]}
              >
                {confirmLabel.toUpperCase()}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 20 },
  card: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 20,
    gap: 10,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  title: { fontSize: 28 },
  message: { fontSize: 15, lineHeight: 22 },
  actions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  btn: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: 'transparent', borderWidth: 1 },
  btnText: { fontSize: 13, letterSpacing: 1 },
});
