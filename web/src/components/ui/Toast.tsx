import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let globalToastHandler: ToastContextValue | null = null;

export const toast = {
  success: (message: string, title?: string) => globalToastHandler?.success(message, title),
  error: (message: string, title?: string) => globalToastHandler?.error(message, title),
  info: (message: string, title?: string) => globalToastHandler?.info(message, title),
  warning: (message: string, title?: string) => globalToastHandler?.warning(message, title),
  show: (t: Omit<ToastItem, 'id'>) => globalToastHandler?.showToast(t),
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toastData: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9) + Date.now();
    const newToast: ToastItem = { ...toastData, id };
    
    setToasts((prev) => [...prev, newToast]);

    const duration = toastData.duration ?? 4000;
    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const success = useCallback((message: string, title = 'Success') => {
    showToast({ type: 'success', title, message });
  }, [showToast]);

  const error = useCallback((message: string, title = 'Error') => {
    showToast({ type: 'error', title, message });
  }, [showToast]);

  const info = useCallback((message: string, title = 'Information') => {
    showToast({ type: 'info', title, message });
  }, [showToast]);

  const warning = useCallback((message: string, title = 'Warning') => {
    showToast({ type: 'warning', title, message });
  }, [showToast]);

  const contextValue = { showToast, success, error, info, warning };
  globalToastHandler = contextValue;

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 left-4 sm:left-auto z-[200] flex flex-col gap-2 sm:w-96 pointer-events-none"
      >
        {toasts.map((t) => {
          const tone =
            t.type === 'success' ? { icon: CheckCircle2, cls: 'text-success' }
            : t.type === 'error' ? { icon: AlertCircle, cls: 'text-danger' }
            : t.type === 'warning' ? { icon: AlertCircle, cls: 'text-warning' }
            : { icon: Info, cls: 'text-info' };
          const Icon = tone.icon;
          return (
            <div
              key={t.id}
              role={t.type === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto rounded-lg border border-line bg-elevated shadow-lg px-3.5 py-3 flex items-start gap-3 animate-fade-up"
            >
              <Icon size={16} className={`shrink-0 mt-0.5 ${tone.cls}`} aria-hidden />
              <div className="min-w-0 flex-1">
                {t.title && <p className="text-sm font-semibold text-main">{t.title}</p>}
                <p className="text-sm text-muted break-words">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="shrink-0 -mr-1 -mt-0.5 p-1 text-muted hover:text-main rounded"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
