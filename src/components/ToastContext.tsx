import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useEntrance } from '../hooks/useEntrance';

export type ToastTone = 'success' | 'error' | 'info';
type ShowToast = (message: string, tone?: ToastTone) => void;

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

const TOAST_MS = 3200;
const ToastContext = createContext<ShowToast | null>(null);

function ToastCard({ toast }: { toast: Toast }) {
  const { theme } = useTheme();
  const { colors, font, radius } = theme;
  const entrance = useEntrance(true, 8);
  const edge =
    toast.tone === 'success' ? colors.receive : toast.tone === 'error' ? colors.owe : colors.accent;
  return (
    <Animated.View
      testID="toast"
      style={[
        styles.toast,
        { backgroundColor: colors.surface, borderColor: edge, borderRadius: radius.md },
        entrance,
      ]}
    >
      <Text style={[styles.text, { color: colors.ink, fontFamily: font.bodySemiBold }]}>
        {toast.message}
      </Text>
    </Animated.View>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback<ShowToast>((message, tone = 'success') => {
    clearTimeout(timer.current);
    setToast({ id: ++nextId.current, message, tone });
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {/* A região viva fica sempre montada para o leitor de tela anunciar a troca. */}
      <View style={styles.region} accessibilityLiveRegion="polite">
        {toast ? <ToastCard key={toast.id} toast={toast} /> : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  region: {
    position: 'absolute',
    bottom: 92,
    left: 12,
    right: 12,
    alignItems: 'center',
    pointerEvents: 'none',
    zIndex: 10000,
  },
  toast: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, maxWidth: 420 },
  text: { fontSize: 14 },
});
