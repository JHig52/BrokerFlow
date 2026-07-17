"use client";

import React from "react";

/**
 * F-06 — the single global failure-feedback surface for optimistic writes:
 * revert local state, then `toast({ variant: "error", action: { label: "Retry", … } })`.
 * Rendered by ToastProvider; the queue logic is a pure reducer so it's unit-testable.
 */

export type ToastVariant = "error" | "success" | "info";

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  duration: number;
  action?: { label: string; onClick: () => void };
}

export type ToastAction =
  | { type: "add"; toast: ToastItem }
  | { type: "dismiss"; id: number };

/** Max simultaneously visible toasts; oldest is dropped beyond this. */
export const TOAST_STACK_LIMIT = 3;

export function toastReducer(state: ToastItem[], action: ToastAction): ToastItem[] {
  switch (action.type) {
    case "add": {
      const next = [...state, action.toast];
      return next.length > TOAST_STACK_LIMIT ? next.slice(next.length - TOAST_STACK_LIMIT) : next;
    }
    case "dismiss":
      return state.filter((t) => t.id !== action.id);
  }
}

const VARIANT_STYLE: Record<ToastVariant, { color: string; background: string; border: string }> = {
  error:   { color: "var(--ds-danger-text)",  background: "var(--ds-danger-bg)",  border: "var(--ds-danger-border)" },
  success: { color: "var(--ds-success-text)", background: "var(--ds-success-bg)", border: "var(--ds-success-border)" },
  info:    { color: "var(--ds-info-text)",    background: "var(--ds-info-bg)",    border: "var(--ds-info-border)" },
};

export function ToastView({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const v = VARIANT_STYLE[toast.variant];
  return (
    <div
      role={toast.variant === "error" ? "alert" : "status"}
      className="modal-backdrop-enter pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg"
      style={{ background: v.background, border: `1px solid ${v.border}`, boxShadow: "var(--shadow-lg)" }}
    >
      <p className="flex-1 text-sm font-medium" style={{ color: v.color }}>
        {toast.message}
      </p>
      {toast.action && (
        <button
          onClick={() => {
            toast.action!.onClick();
            onDismiss(toast.id);
          }}
          className="shrink-0 min-h-[44px] min-w-[44px] px-3 rounded-lg text-sm font-bold cursor-pointer"
          style={{ color: v.color, border: `1px solid ${v.border}`, background: "var(--ds-bg)" }}
        >
          {toast.action.label}
        </button>
      )}
      <button
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
        className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
        style={{ color: v.color }}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
