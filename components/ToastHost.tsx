'use client';

import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore } from '@/store/toast';

export function ToastHost() {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed z-50 top-4 right-4 left-4 sm:left-auto flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const styles =
          toast.variant === 'error'
            ? 'bg-rose-600 text-white'
            : toast.variant === 'info'
              ? 'bg-[#F1E9CC] text-[#4C1D4F] border border-[#4C1D4F]/20'
              : 'bg-[#4C1D4F] text-white';
        const Icon =
          toast.variant === 'error'
            ? AlertCircle
            : toast.variant === 'info'
              ? Info
              : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg text-sm font-medium ${styles}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
