import React from 'react';
import { Animated, Modal, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useEntrance } from '../hooks/useEntrance';

interface AppModalProps {
  visible: boolean;
  /** Nome acessível do diálogo. */
  label: string;
  onClose: () => void;
  maxWidth?: number;
  children: React.ReactNode;
}

/** Base única dos diálogos: trava o scroll do body e mantém um só scroll. */
export function AppModal({ visible, label, onClose, maxWidth = 480, children }: AppModalProps) {
  const { theme } = useTheme();
  const { colors, radius } = theme;
  useBodyScrollLock(visible);
  const entrance = useEntrance(visible);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      aria-label={label}
    >
      <ScrollView
        style={styles.overlay}
        contentContainerStyle={styles.center}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          style={[
            styles.card,
            {
              maxWidth,
              backgroundColor: colors.surface,
              borderColor: colors.line,
              borderRadius: radius.lg,
            },
            entrance,
          ]}
        >
          {children}
        </Animated.View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(24, 21, 18, 0.55)' },
  center: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: { borderWidth: 1, padding: 20, gap: 12, width: '100%', alignSelf: 'center' },
});
