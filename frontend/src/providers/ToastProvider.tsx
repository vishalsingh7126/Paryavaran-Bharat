"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

interface ToastOptions {
  title: string;
  message: string;
  duration?: number;
}

interface ToastContextType {
  toast: {
    success: (options: ToastOptions) => void;
    error: (options: ToastOptions) => void;
    warning: (options: ToastOptions) => void;
    info: (options: ToastOptions) => void;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: ToastType, { title, message, duration = 3500 }: ToastOptions) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, message }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useMemo(
    () => ({
      success: (options: ToastOptions) => addToast("success", options),
      error: (options: ToastOptions) => addToast("error", options),
      warning: (options: ToastOptions) => addToast("warning", options),
      info: (options: ToastOptions) => addToast("info", options),
    }),
    [addToast]
  );

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />,
    error: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />,
    info: <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />,
  };

  const glows = {
    success: "shadow-[0_0_20px_rgba(16,185,129,0.15)] border-emerald-500/20",
    error: "shadow-[0_0_20px_rgba(244,63,94,0.15)] border-rose-500/20",
    warning: "shadow-[0_0_20px_rgba(245,158,11,0.15)] border-amber-500/20",
    info: "shadow-[0_0_20px_rgba(14,165,233,0.15)] border-sky-500/20",
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast Portal Container */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 pointer-events-none max-w-sm w-full font-sans">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.9, x: 20 }}
              animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9, x: 50, transition: { duration: 0.2 } }}
              className={`w-full rounded-xl border bg-slate-950/90 backdrop-blur-md p-4 flex gap-3 ${glows[t.type]} pointer-events-auto`}
            >
              {icons[t.type]}
              <div className="flex-1 space-y-1 text-left">
                <h4 className="font-sans font-bold text-sm text-white tracking-wide leading-tight">{t.title}</h4>
                <p className="font-sans text-xs text-brand-titanium/80 leading-normal">{t.message}</p>
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-brand-titanium/40 hover:text-white transition-colors cursor-pointer self-start p-0.5 hover:bg-white/5 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
