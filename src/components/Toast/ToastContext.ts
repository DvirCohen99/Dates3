import { createContext, useContext } from 'react';

export interface ToastMessage {
  message: string;
  type: 'info' | 'success' | 'action';
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

interface ToastContextValue {
  showToast: (toast: ToastMessage) => void;
}

export const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}
