import { describe, it, expect } from "vitest";
import { toastReducer, type ToastItem } from "../Toast";

const item = (id: number, overrides: Partial<ToastItem> = {}): ToastItem => ({
  id,
  message: `toast ${id}`,
  variant: "info",
  duration: 4000,
  ...overrides,
});

describe("toastReducer (F-06 queue logic)", () => {
  it("adds a toast", () => {
    const next = toastReducer([], { type: "add", toast: item(1) });
    expect(next).toHaveLength(1);
    expect(next[0].message).toBe("toast 1");
  });

  it("stacks multiple toasts in order", () => {
    let s = toastReducer([], { type: "add", toast: item(1) });
    s = toastReducer(s, { type: "add", toast: item(2) });
    expect(s.map((t) => t.id)).toEqual([1, 2]);
  });

  it("dismisses a toast by id, leaving others", () => {
    let s = toastReducer([], { type: "add", toast: item(1) });
    s = toastReducer(s, { type: "add", toast: item(2) });
    s = toastReducer(s, { type: "dismiss", id: 1 });
    expect(s.map((t) => t.id)).toEqual([2]);
  });

  it("dismissing an unknown id is a no-op", () => {
    const s = toastReducer([item(1)], { type: "dismiss", id: 99 });
    expect(s.map((t) => t.id)).toEqual([1]);
  });

  it("caps the visible stack at 3, dropping the oldest", () => {
    let s: ToastItem[] = [];
    for (let i = 1; i <= 4; i++) s = toastReducer(s, { type: "add", toast: item(i) });
    expect(s.map((t) => t.id)).toEqual([2, 3, 4]);
  });

  it("preserves the retry action through the queue", () => {
    let called = false;
    const t = item(1, { variant: "error", action: { label: "Retry", onClick: () => { called = true; } } });
    const s = toastReducer([], { type: "add", toast: t });
    s[0].action!.onClick();
    expect(called).toBe(true);
    expect(s[0].action!.label).toBe("Retry");
  });
});
