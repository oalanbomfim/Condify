import React, { createContext, useContext, useState, useCallback } from 'react';
import { cn } from '@/src/lib/utils';

type ToastType = 'success' | 'danger' | 'warn' | 'info';

interface Toast {
  id: number;
  message: string;
  type?: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "px-4 py-3 rounded-xl shadow-2xl text-sm font-semibold min-w-[280px] max-w-[340px] animate-pop",
              toast.type === 'success' && "bg-az text-white",
              toast.type === 'danger' && "bg-red-600 text-white",
              toast.type === 'warn' && "bg-dou text-white",
              toast.type === 'info' && "bg-mr text-white"
            )}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
}
