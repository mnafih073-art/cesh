import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 md:bottom-6 md:right-6">
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            className={`flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${
              isSuccess
                ? 'border-emerald-200 bg-white text-navy-900 dark:border-emerald-800 dark:bg-navy-900 dark:text-white'
                : isError
                ? 'border-rose-200 bg-white text-navy-900 dark:border-rose-800 dark:bg-navy-900 dark:text-white'
                : 'border-electric-200 bg-white text-navy-900 dark:border-electric-800 dark:bg-navy-900 dark:text-white'
            }`}
          >
            {isSuccess && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            {isError && (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            )}
            {!isSuccess && !isError && (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-600" />
            )}
            <p className="text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="ml-auto rounded p-0.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
