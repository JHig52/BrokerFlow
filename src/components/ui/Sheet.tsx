"use client";

import React, { useEffect, useRef, useState } from "react";

// Module-level stack shared by every Sheet instance, so that stacked sheets
// (e.g. QuickLogSheet opened from within the Command Center) behave like a
// single dialog stack: Escape closes only the topmost sheet, and body-scroll
// stays locked as long as at least one sheet is open.
let openStack: symbol[] = [];

/**
 * The shared modal/bottom-sheet shell — the `modal-backdrop` +
 * `modal-sheet` (mobile) / `modal-dialog` (desktop) convention used by
 * FollowUpDrawer, QuickLogSheet, CreateDealSheet, DeleteModal, etc.
 *
 * <lg: slides up from the bottom (sheet). ≥lg: centered dialog that scales in.
 * Focus is trapped while open; Esc and scrim-click close. Motion collapses to
 * opacity-only under prefers-reduced-motion (globals.css).
 */
export default function Sheet({
  open,
  onClose,
  title,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  /** Rendered as the sheet header with a 44px close button. Omit to fully own the content. */
  title?: string;
  children: React.ReactNode;
  size?: "md" | "lg";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  // Stable per-instance stack identity. A lazy useState initialiser gives the
  // same guarantee as the old lazy ref write without touching a ref during
  // render (react-hooks/refs).
  const [id] = useState<symbol>(() => Symbol("sheet"));

  // Keep onClose in a ref so the Esc handler always has the latest version
  // without adding it to the focus-trap effect's deps — an inline onClose
  // from the parent (e.g. FollowUpDrawer) changes identity on every render
  // (including background refetches), which would fire the focus effect and
  // yank focus away from the textarea mid-keystroke.
  //
  // The assignment lives in an effect rather than in the render body: writing
  // a ref during render is what react-hooks/refs flags. Behaviour is unchanged
  // because the Esc handler dereferences onCloseRef at *event* time, which is
  // always after the effect has run for the current render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Stack registration + body scroll lock (stays locked as long as any sheet
  // in the stack is open) + Esc to close (topmost sheet only) + focus trap.
  useEffect(() => {
    if (!open) return;
    openStack.push(id);
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    function focusables(): HTMLElement[] {
      if (!panel) return [];
      return Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    }

    // Move focus into the sheet
    const first = focusables()[0];
    (first ?? panel)?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        // Only the topmost sheet in the stack responds — otherwise a
        // stacked sheet (e.g. QuickLogSheet opened from the Command
        // Center) would close whichever sheet happened to mount first
        // instead of the one the user is actually looking at.
        if (openStack[openStack.length - 1] !== id) return;
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const els = focusables();
      if (els.length === 0) return;
      const firstEl = els[0];
      const lastEl = els[els.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      openStack = openStack.filter((x) => x !== id);
      if (openStack.length === 0) document.body.style.overflow = "";
      previouslyFocused?.focus?.();
    };
    // `id` is stable for the lifetime of the instance (lazy useState initialiser).
    // onClose is intentionally omitted — it lives in onCloseRef precisely so an
    // unstable parent callback can't re-fire this effect and steal focus.
  }, [open, id]);

  if (!open) return null;

  const maxW = size === "lg" ? "lg:max-w-2xl" : "lg:max-w-md";

  return (
    // z-50: the shell mounts this before the content tree, so it must sit
    // above the FAB (z-40) and bottom nav (z-30) regardless of DOM order.
    <div className="fixed inset-0 z-50 lg:flex lg:items-center lg:justify-center">
      {/* Scrim */}
      <div className="modal-backdrop absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />

      {/* Panel: bottom sheet <lg, centered dialog ≥lg */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`modal-sheet sheet-panel absolute bottom-0 left-0 right-0 rounded-t-3xl max-h-[80vh] flex flex-col outline-none
          lg:static lg:rounded-2xl lg:w-full ${maxW} lg:max-h-[85vh] lg:shadow-xl`}
        style={{ background: "var(--ds-bg)" }}
      >
        {/* Drag handle (mobile affordance) */}
        <div className="flex justify-center pt-3 pb-1 shrink-0 lg:hidden">
          <div className="w-10 h-1 rounded-full" style={{ background: "var(--ds-border-medium)" }} />
        </div>

        {title && (
          <div
            className="flex items-center justify-between pl-5 pr-2 py-2 shrink-0"
            style={{ borderBottom: "1px solid var(--ds-border)" }}
          >
            <h2 style={{ font: "var(--text-h3)", color: "var(--ds-text-heading)" }}>{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer transition-colors"
              style={{ color: "var(--ds-text-subtle)" }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>
  );
}
