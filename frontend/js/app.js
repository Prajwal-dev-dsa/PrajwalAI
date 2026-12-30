// Main application bootstrap for Prajwal Portfolio & Prajwal AI

import { loadPublicProfile } from "./data.js";
import { createRouter } from "./router.js";
import { renderHeaderShell, renderFooterShell } from "./components/shell.js";
import { createCommandPalette } from "./components/commandPalette.js";
import { BACKEND_BASE_URL, createAssistantDrawer } from "./components/assistant.js";
import { createBackendHealthMonitor } from "./services/backendHealth.js";
import { createThemeController } from "./services/theme.js";
import { createMotionController } from "./services/motion.js";
import { renderHomeView } from "./views/home.js";
import { renderProjectDetailView } from "./views/projectDetail.js";
import { renderHackathonDetailView } from "./views/hackathonDetail.js";
import { renderRecruiterView } from "./views/recruiterView.js";
import { renderNotFoundView } from "./views/notFound.js";

const HOME_SECTION_MAP = [
  ["home", "home"],
  ["about", "about"],
  ["projects", "projects"],
  ["experience", "experience"],
  ["skills", "skills"],
  ["hackathons", "hackathon"],
  ["certifications", "certifications"],
  ["education", "education"],
  ["contact", "contact"],
];

function setupHomeScrollSpy(mainContent, header) {
  if (!("IntersectionObserver" in window)) return () => {};

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!visible.length) return;
      const hitId = visible[0].target.id;
      const match = HOME_SECTION_MAP.find(([id]) => id === hitId);
      if (match) {
        header.updateActiveSection(match[1]);
      }
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: [0.05, 0.25, 0.5] }
  );

  HOME_SECTION_MAP.forEach(([id]) => {
    const el = mainContent.querySelector(`#${id}`);
    if (el) observer.observe(el);
  });

  return () => observer.disconnect();
}

async function bootstrap() {
  const headerRoot = document.getElementById("headerRoot");
  const mainContent = document.getElementById("mainContent");
  const footerRoot = document.getElementById("footerRoot");
  const overlaysRoot = document.getElementById("overlaysRoot");

  const themeController = createThemeController();
  const motionController = createMotionController();
  const healthMonitor = createBackendHealthMonitor(BACKEND_BASE_URL);
  healthMonitor.start();

  try {
    const profile = await loadPublicProfile();

    const assistantMount = document.createElement("div");
    const cmdMount = document.createElement("div");
    overlaysRoot.appendChild(assistantMount);
    overlaysRoot.appendChild(cmdMount);

    let router = null;
    let header = null;
    let cmdPalette = null;

    const assistant = createAssistantDrawer(assistantMount, {
      healthMonitor,
      onBeforeOpen: () => {
        header?.closeMobileMenu();
        cmdPalette?.close({ restoreFocus: false });
      },
    });

    const openAssistant = (prompt = "") => assistant.open(prompt);

    cmdPalette = createCommandPalette(cmdMount, profile, {
      navigate: (href) => router?.navigate(href),
      onOpenAssistant: openAssistant,
      themeController,
      motionController,
      onBeforeOpen: () => {
        header?.closeMobileMenu();
        assistant.close({ restoreFocus: false });
      },
    });

    header = renderHeaderShell(headerRoot, {
      themeController,
      motionController,
      onOpenCmd: () => cmdPalette.open(),
      onOpenAssistant: openAssistant,
    });

    renderFooterShell(footerRoot, profile, {
      motionController,
      onOpenAssistant: openAssistant,
    });

    let cleanupScrollSpy = () => {};

    router = createRouter({
      profile,
      onRouteChange(route) {
        cleanupScrollSpy();
        cleanupScrollSpy = () => {};
        header.closeMobileMenu();
        header.updateActiveNav(route);

        if (route.kind === "home") {
          renderHomeView(mainContent, profile, {
            onOpenAssistant: (prompt) => assistant.open(prompt),
          });
          cleanupScrollSpy = setupHomeScrollSpy(mainContent, header);
        } else if (route.kind === "project") {
          renderProjectDetailView(mainContent, profile, route.project, {
            onOpenAssistant: (prompt) => assistant.open(prompt),
          });
        } else if (route.kind === "hackathon") {
          renderHackathonDetailView(
            mainContent,
            profile.hackathons[0],
            profile.certifications,
            {
              onOpenAssistant: (prompt) => assistant.open(prompt),
            }
          );
        } else if (route.kind === "recruiter") {
          renderRecruiterView(mainContent, profile, {
            onOpenAssistant: (prompt) => assistant.open(prompt),
          });
        } else {
          renderNotFoundView(mainContent, route.path);
        }

        motionController.triggerRouteEntrance(mainContent);
        motionController.setupViewMotion(mainContent);
      },
    });

    router.start();
  } catch (error) {
    mainContent.innerHTML = `
      <section class="section-band">
        <div class="container">
          <div class="card">
            <span class="eyebrow">DATA LOAD ERROR</span>
            <h1 class="headline-md">Unable to load portfolio data.</h1>
            <p class="body-sm" style="margin-bottom:0;">${String(error?.message || "Unknown error")}</p>
          </div>
        </div>
      </section>
    `;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
