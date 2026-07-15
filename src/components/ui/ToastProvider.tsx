"use client";

import React, { createContext, useCallback, useContext, useEffect, useReducer, useRef } from "react";
import { toastReducer, ToastView, type ToastItem, type ToastVariant } from "./Toast";

interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  action?: { label: string; onClick: () => void };
  duration?: number;
}

interface ToastContextValue {
  toast: (opts: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const DEFAULT_DURATION = 4000;

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
    dispatch({ type: "dismiss", id });
  }, []);

  const toast = useCallback(
    (opts: ToastOptions) => {
      const id = nextId.current++;
      const item: ToastItem = {
        id,
        message: opts.message,
        variant: opts.variant ?? "info",
        duration: opts.duration ?? DEFAULT_DURATION,
        action: opts.action,
      };
      dispatch({ type: "add", toast: item });
      timers.current.set(id, setTimeout(() => dismiss(id), item.duration));
    },
    [dismiss]
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* bottom-anchored, above the mobile bottom nav (h-16 + safe area) */}
      <div
        className="fixed left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none lg:left-auto lg:max-w-sm"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 5rem)" }}
      >
        {toasts.map((t) => (
          <ToastView key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
