const KEY = "souq-theme";

export function isDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function setDarkTheme(dark: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", dark);
  try {
    window.localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    /* ignore */
  }
}

/** Applies the saved theme on startup. */
export function applySavedTheme() {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(KEY) === "dark") document.documentElement.classList.add("dark");
  } catch {
    /* ignore */
  }
}
