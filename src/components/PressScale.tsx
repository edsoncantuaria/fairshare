import React from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';

const webTransition = {
  transitionProperty: 'transform, opacity',
  transitionDuration: '160ms',
  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as unknown as ViewStyle;

type PressScaleProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

/** Botão principal com feedback de pressão scale(0.97). */
export function PressScale({ style, disabled, ...props }: PressScaleProps) {
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        style,
        Platform.OS === 'web' && !reduced && webTransition,
        pressed && !reduced && { transform: [{ scale: 0.97 }] },
        disabled && { opacity: 0.45 },
      ]}
    />
  );
}
