"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Theme = "light" | "dark" | "system";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
  /** The resolved mode actually in use (never "system") */
  resolved: "light" | "dark";
}

// F-02 (Phase 4, ACCEPTED): the product is light-only. The provider keeps its
// export surface (useTheme / default export) so imports don't break, but theme
// resolution is pinned to "light": `.dark` is never applied to <html>, and any
// stored "dark"/"system" preference is migrated away on mount. ThemeToggle.tsx
// stays unrendered and out of scope. The `.dark { … }` tokens in globals.css
// are inert.
const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  resolved: "light",
});

export function useTheme() {
  return useContext(ThemeContext);
}

const STORAGE_KEY = "brokerflow_theme";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme] = useState<Theme>("light");

  useEffect(() => {
    // Pin: never dark, regardless of OS preference or stored key.
    document.documentElement.classList.remove("dark");
    // Migration: clear a persisted "dark"/"system" preference so a future
    // re-introduction of theming starts from a clean slate.
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "system") {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  function setTheme(_t: Theme) {
    // Light-only per F-02 — intentionally a no-op.
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolved: "light" }}>
      {children}
    </ThemeContext.Provider>
  );
}
