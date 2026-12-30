// Centralized adaptive backend health monitor for /api/health
// Runs non-blocking at app startup, recovers automatically without page refresh,
// pauses background-tab polling cleanly, and never floods the backend.

export const DEFAULT_HEALTH_CHECK_TIMEOUT_MS = 2500;
export const STARTUP_POLL_INTERVAL_MS = 5000;
export const BACKOFF_POLL_INTERVAL_MS = 10000;
export const EXTENDED_POLL_INTERVAL_MS = 20000;
export const READY_POLL_INTERVAL_OPEN_MS = 30000;
export const READY_POLL_INTERVAL_CLOSED_MS = 45000;

export function createBackendHealthMonitor(baseUrl, { timeoutMs = DEFAULT_HEALTH_CHECK_TIMEOUT_MS } = {}) {
  const state = {
    status: "checking", // "checking" | "starting" | "ready" | "unavailable"
    consecutiveFailures: 0,
    lastCheckedAt: 0,
    lastHealthyAt: 0,
    drawerOpen: false,
  };

  let started = false;
  let stopped = false;
  let pollTimer = null;
  let inFlightPromise = null;
  const listeners = new Set();

  function snapshot() {
    return {
      status: state.status,
      isReady: state.status === "ready",
      consecutiveFailures: state.consecutiveFailures,
      lastCheckedAt: state.lastCheckedAt,
      lastHealthyAt: state.lastHealthyAt,
    };
  }

  function notify() {
    const snap = snapshot();
    listeners.forEach((listener) => {
      try {
        listener(snap);
      } catch {
        // Ignore listener errors so health monitoring stays resilient
      }
    });
  }

  function clearScheduledPoll() {
    if (pollTimer !== null) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
  }

  function getNextPollDelay() {
    if (state.status === "ready") {
      return state.drawerOpen ? READY_POLL_INTERVAL_OPEN_MS : READY_POLL_INTERVAL_CLOSED_MS;
    }
    if (state.consecutiveFailures <= 5) {
      return STARTUP_POLL_INTERVAL_MS;
    }
    if (state.consecutiveFailures <= 11) {
      return BACKOFF_POLL_INTERVAL_MS;
    }
    return EXTENDED_POLL_INTERVAL_MS;
  }

  function scheduleNextPoll() {
    clearScheduledPoll();
    if (stopped || !started) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      return;
    }
    pollTimer = setTimeout(() => {
      pollTimer = null;
      checkNow();
    }, getNextPollDelay());
  }

  async function pingHealth() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${baseUrl}/api/health`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) return false;
      try {
        const data = await response.json();
        return !data || data.status === "ok";
      } catch {
        return true;
      }
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkNow({ manual = false } = {}) {
    if (stopped) return false;
    if (inFlightPromise) return inFlightPromise;

    clearScheduledPoll();

    if (manual && state.status !== "ready") {
      state.status = "checking";
      notify();
    }

    inFlightPromise = (async () => {
      const healthy = await pingHealth();
      state.lastCheckedAt = Date.now();

      if (healthy) {
        state.consecutiveFailures = 0;
        state.lastHealthyAt = state.lastCheckedAt;
        state.status = "ready";
      } else {
        state.consecutiveFailures += 1;
        state.status = state.consecutiveFailures <= 6 && state.lastHealthyAt === 0 ? "starting" : "unavailable";
      }

      notify();
      inFlightPromise = null;
      scheduleNextPoll();
      return healthy;
    })();

    return inFlightPromise;
  }

  function handleVisibilityChange() {
    if (stopped || !started) return;
    if (document.visibilityState === "hidden") {
      clearScheduledPoll();
      return;
    }
    const elapsed = Date.now() - state.lastCheckedAt;
    if (state.status !== "ready" || elapsed >= 10000) {
      checkNow();
    } else {
      scheduleNextPoll();
    }
  }

  function start() {
    if (started) return;
    started = true;
    stopped = false;
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }
    checkNow();
  }

  function stop() {
    stopped = true;
    started = false;
    clearScheduledPoll();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  }

  function setDrawerOpen(isOpen) {
    const changed = state.drawerOpen !== Boolean(isOpen);
    state.drawerOpen = Boolean(isOpen);
    if (changed && started && !stopped) {
      if (state.drawerOpen && state.status !== "ready") {
        checkNow();
      } else if (!inFlightPromise) {
        scheduleNextPoll();
      }
    }
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(snapshot());
    return () => listeners.delete(listener);
  }

  return {
    start,
    stop,
    checkNow,
    setDrawerOpen,
    subscribe,
    getState: snapshot,
    isReady: () => state.status === "ready",
  };
}
