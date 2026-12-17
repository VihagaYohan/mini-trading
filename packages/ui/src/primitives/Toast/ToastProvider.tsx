import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ToastOptions, ToastProviderProps } from './Toast.types';
import { ToastHost } from './ToastHost';

const DURATION = 5000;

const ToastContext = createContext<((toast: ToastOptions) => void) | null>(null);

/**
 * Put it once around the app, inside of the `ThemeProvider`. Shows one message at a time; a new one
 * takes the place of the old one.
 */
export function ToastProvider({ children, ...host }: ToastProviderProps) {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const close = useCallback(() => setToast(null), []);
  // A copy, so that the same message starts its time again.
  const show = useCallback((next: ToastOptions) => setToast({ ...next }), []);

  useEffect(() => {
    // Errors and actions wait: a person may need more time to read or to reach the button.
    if (!toast || toast.action || toast.tone === 'error') return;
    const timer = setTimeout(close, DURATION);
    return () => clearTimeout(timer);
  }, [toast, close]);

  return (
    <ToastContext value={show}>
      {children}
      <ToastHost {...host} toast={toast} onClose={close} />
    </ToastContext>
  );
}

/** `const showToast = useToast(); showToast({ message })` */
export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast needs a ToastProvider around it.');
  return show;
}
