import { useWindowDimensions } from 'react-native';

export const WIDE_BREAKPOINT = 900;
export const SHELL_MAX_WIDTH = 880;

export function useWideLayout(): boolean {
  return useWindowDimensions().width >= WIDE_BREAKPOINT;
}
