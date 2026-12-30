// Global Dark/Light Theme Controller
// Preserves Dark as the original default, persists safely in localStorage,
// updates meta theme-color, and coordinates smooth surface transitions.

export const THEME_STORAGE_KEY = "prajwal_portfolio_theme";

const THEME_META_COLORS = {
  dark: "#001219",
  light: "#F4F7F8",
};

export function createThemeController() {
  const listeners = new Set();
  let transitionTimer = null;

  function readStoredTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === "light" || saved === "dark" ? saved : "dark";
    } catch {
      return "dark";
    }
  }

  function writeStoredTheme(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage unavailable (private mode / sandboxed iframe) — fail gracefully
    }
  }

  function updateMetaThemeColor(theme) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", THEME_META_COLORS[theme] || THEME_META_COLORS.dark);
    }
  }

  function applyTheme(theme, { persist = true, animate = false } = {}) {
    const next = theme === "light" ? "light" : "dark";
    const root = document.documentElement;

    if (animate && root.getAttribute("data-motion") !== "reduced") {
      clearTimeout(transitionTimer);
      root.classList.add("theme-transitioning");
      transitionTimer = setTimeout(() => {
        root.classList.remove("theme-transitioning");
      }, 280);
    }

    root.setAttribute("data-theme", next);
    updateMetaThemeColor(next);

    if (persist) {
      writeStoredTheme(next);
    }

    listeners.forEach((fn) => {
      try {
        fn(next);
      } catch {
        // Keep theme controller resilient
      }
    });

    return next;
  }

  function getTheme() {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return readStoredTheme();
  }

  function toggle() {
    const current = getTheme();
    const next = current === "dark" ? "light" : "dark";
    return applyTheme(next, { persist: true, animate: true });
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(getTheme());
    return () => listeners.delete(listener);
  }

  // Sync with head pre-boot attribute or storage immediately
  applyTheme(getTheme(), { persist: false, animate: false });

  return {
    getTheme,
    setTheme: (theme) => applyTheme(theme, { persist: true, animate: true }),
    toggle,
    subscribe,
  };
}
