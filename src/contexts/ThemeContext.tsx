import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

/**
 * ThemeContext
 *
 * - Provides app-wide theme state ("dark" | "light")
 * - Persists preference to localStorage under key "spai_theme"
 * - Applies the "light-theme" class to <html> when theme === "light"
 *
 * Usage:
 * - Wrap the app with <ThemeProvider> in `src/main.tsx` or `src/App.tsx`
 * - Consume via `const { theme, toggleTheme, setTheme } = useTheme()`
 */

type Theme = "dark" | "light";

const STORAGE_KEY = "spai_theme";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function readSavedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {
    // ignore
  }
  return null;
}

function applyThemeClass(theme: Theme) {
  try {
    document.documentElement.classList.toggle("light-theme", theme === "light");
  } catch {
    // ignore (non-browser)
  }
}

export function ThemeProvider({
  children,
  defaultTheme,
}: {
  children: ReactNode;
  defaultTheme?: Theme;
}) {
  const [theme, setThemeState] = useState<Theme>(() => readSavedTheme() || defaultTheme || "dark");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = (t: Theme) => setThemeState(t);
  const toggleTheme = () => setThemeState((t) => (t === "light" ? "dark" : "light"));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}