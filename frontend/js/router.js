// Client-side router with clean static route entries and 404 handling

import { normalizeRoutePath, resolveRoute } from "./data.js";

export function createRouter({ profile, onRouteChange }) {
  function navigate(targetHref, { replace = false } = {}) {
    const url = new URL(targetHref, window.location.origin);
    if (url.origin !== window.location.origin) {
      window.open(url.href, "_blank", "noopener,noreferrer");
      return;
    }

    const nextFull = `${normalizeRoutePath(url.pathname)}${url.hash}`;
    const currentFull = `${normalizeRoutePath(window.location.pathname)}${window.location.hash}`;

    if (nextFull !== currentFull) {
      if (replace) {
        window.history.replaceState({}, "", nextFull);
      } else {
        window.history.pushState({}, "", nextFull);
      }
    }

    renderCurrent(url.hash);
  }

  function renderCurrent(hash = window.location.hash) {
    const route = resolveRoute(window.location.pathname, profile);
    document.title = route.title;
    onRouteChange(route);

    if (hash) {
      const targetId = hash.slice(1);
      requestAnimationFrame(() => {
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView();
        }
      });
    } else {
      window.scrollTo(0, 0);
    }
  }

  function handleDocumentClick(event) {
    const link = event.target.closest("a[href]");
    if (!link) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const href = link.getAttribute("href");
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:")) return;

    if (href.startsWith("#")) {
      const target = document.getElementById(href.slice(1));
      if (target) {
        event.preventDefault();
        window.history.pushState({}, "", `${normalizeRoutePath(window.location.pathname)}${href}`);
        renderCurrent(href);
      }
      return;
    }

    const resolved = new URL(href, window.location.origin);
    if (resolved.origin !== window.location.origin) return;

    event.preventDefault();
    navigate(resolved.pathname + resolved.hash);
  }

  function start() {
    document.addEventListener("click", handleDocumentClick);
    window.addEventListener("popstate", () => renderCurrent(window.location.hash));
    renderCurrent(window.location.hash);
  }

  return { start, navigate };
}
