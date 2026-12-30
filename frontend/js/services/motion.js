// Reusable Motion & Accessibility Controller
// Manages reduced-motion preference persistence, IntersectionObserver section reveals,
// offscreen ambient animation pausing, tab visibility pausing, and sticky header elevation.

export const MOTION_STORAGE_KEY = "prajwal_portfolio_motion";

export function createMotionController() {
  const listeners = new Set();
  const mediaQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let activeCleanup = () => {};

  function readStoredPreference() {
    try {
      const saved = localStorage.getItem(MOTION_STORAGE_KEY);
      if (saved === "reduced" || saved === "full") return saved;
    } catch {
      // Ignore storage failures
    }
    return null;
  }

  function writeStoredPreference(pref) {
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, pref);
    } catch {
      // Ignore storage failures
    }
  }

  function isReduced() {
    const stored = readStoredPreference();
    if (stored === "reduced") return true;
    if (stored === "full") return Boolean(mediaQuery?.matches);
    return Boolean(mediaQuery?.matches);
  }

  function syncAttributes() {
    const reduced = isReduced();
    document.documentElement.setAttribute("data-motion", reduced ? "reduced" : "full");
    document.documentElement.classList.add("motion-ready");
    listeners.forEach((fn) => {
      try {
        fn(reduced);
      } catch {
        // Ignore
      }
    });
  }

  function toggleAmbientMotion() {
    const nextPref = isReduced() ? "full" : "reduced";
    writeStoredPreference(nextPref);
    syncAttributes();
    return isReduced();
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(isReduced());
    return () => listeners.delete(listener);
  }

  function handleVisibility() {
    document.documentElement.setAttribute(
      "data-tab-hidden",
      document.visibilityState === "hidden" ? "true" : "false"
    );
  }

  function handleScrollElevation() {
    const header = document.querySelector(".site-header");
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
  }

  function setupViewMotion(rootContainer) {
    activeCleanup();
    activeCleanup = () => {};

    if (!rootContainer) return;

    const reduced = isReduced();
    const revealEls = Array.from(rootContainer.querySelectorAll("[data-reveal]"));
    const ambientEls = Array.from(rootContainer.querySelectorAll("[data-ambient-pause]"));

    if (reduced || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -36px 0px", threshold: 0.04 }
    );

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add("is-revealed");
      } else {
        revealObserver.observe(el);
      }
    });

    // Safety fallback so no element can remain hidden on unusual viewport sizes
    const fallbackTimer = setTimeout(() => {
      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 120) {
          el.classList.add("is-revealed");
        }
      });
    }, 1200);

    // Pause offscreen continuous SVG/ambient animations
    let ambientObserver = null;
    if (ambientEls.length) {
      ambientObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.setAttribute("data-offscreen", entry.isIntersecting ? "false" : "true");
          });
        },
        { rootMargin: "80px 0px 80px 0px", threshold: 0.01 }
      );
      ambientEls.forEach((el) => ambientObserver.observe(el));
    }

    // One-time subtle counter entrance for explicit numeric stats (e.g., 600+)
    const counterEl = rootContainer.querySelector("[data-count-target]");
    if (counterEl && !counterEl.dataset.counted) {
      counterEl.dataset.counted = "true";
      const target = Number(counterEl.getAttribute("data-count-target"));
      const suffix = counterEl.getAttribute("data-count-suffix") || "";
      if (Number.isFinite(target) && target > 0) {
        const duration = 680;
        const start = performance.now();
        const step = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const val = Math.round(target * eased);
          counterEl.textContent = `${val}${suffix}`;
          if (progress < 1 && !isReduced()) {
            requestAnimationFrame(step);
          } else {
            counterEl.textContent = `${target}${suffix}`;
          }
        };
        requestAnimationFrame(step);
      }
    }

    activeCleanup = () => {
      clearTimeout(fallbackTimer);
      revealObserver.disconnect();
      ambientObserver?.disconnect();
    };
  }

  function triggerRouteEntrance(mainEl) {
    if (!mainEl || isReduced()) return;
    mainEl.classList.remove("route-enter");
    void mainEl.offsetWidth;
    mainEl.classList.add("route-enter");
  }

  syncAttributes();
  handleVisibility();
  handleScrollElevation();

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("scroll", handleScrollElevation, { passive: true });
  }
  mediaQuery?.addEventListener?.("change", syncAttributes);

  return {
    isReduced,
    toggleAmbientMotion,
    subscribe,
    setupViewMotion,
    triggerRouteEntrance,
    cleanup: () => activeCleanup(),
  };
}
