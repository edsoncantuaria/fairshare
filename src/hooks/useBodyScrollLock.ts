import { useEffect } from 'react';
import { Platform } from 'react-native';

let locks = 0;
let previousOverflow = '';

/** Web: trava o scroll do body enquanto houver ao menos um modal aberto. */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (locks++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    return () => {
      if (--locks === 0) document.body.style.overflow = previousOverflow;
    };
  }, [locked]);
}
