// Canonical public profile loader and route matching

const PROFILE_URL = "/data/public-profile.json";

let cachedProfilePromise = null;

export const STATIC_ROUTES = new Map([
  ["/", { kind: "home", title: "Prajwal — Full-Stack & AI Engineer Portfolio" }],
  ["/recruiter/", { kind: "recruiter", title: "Recruiter Quick View — Prajwal Portfolio" }],
  ["/hackathons/warmbridge/", { kind: "hackathon", slug: "warmbridge", title: "WarmBridge — Winter Hacks 2026 | Prajwal Portfolio" }],
]);

export function loadPublicProfile() {
  if (!cachedProfilePromise) {
    cachedProfilePromise = fetch(PROFILE_URL).then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to load public profile (${res.status})`);
      }
      return res.json();
    });
  }
  return cachedProfilePromise;
}

export function normalizeRoutePath(pathname) {
  let clean = pathname || "/";
  if (clean.endsWith("/index.html")) {
    clean = clean.slice(0, -"index.html".length);
  }
  if (!clean.startsWith("/")) {
    clean = `/${clean}`;
  }
  if (!clean.endsWith("/") && !/\.html?$/i.test(clean)) {
    clean = `${clean}/`;
  }
  return clean;
}

export function resolveRoute(pathname, profile) {
  const normalized = normalizeRoutePath(pathname);

  if (STATIC_ROUTES.has(normalized)) {
    return {
      path: normalized,
      ...STATIC_ROUTES.get(normalized),
    };
  }

  const projectMatch = normalized.match(/^\/projects\/([a-z0-9-]+)\/$/);
  if (projectMatch && profile?.projects) {
    const slug = projectMatch[1];
    const project = profile.projects.find((item) => item.slug === slug);
    if (project) {
      return {
        path: normalized,
        kind: "project",
        slug,
        project,
        title: `${project.name} — Project Details | Prajwal Portfolio`,
      };
    }
  }

  return {
    path: pathname || "/",
    kind: "not-found",
    title: "Page Not Found | Prajwal Portfolio",
  };
}
