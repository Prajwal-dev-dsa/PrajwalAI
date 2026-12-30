// Shared navigation header, mobile drawer, footer, theme/motion controls, and persistent AI launcher

import { escapeHtml, icon, renderProfileAvatar } from "./ui.js";

export function renderHeaderShell(container, { themeController, motionController, onOpenCmd, onOpenAssistant }) {
  container.innerHTML = `
    <a class="skip-link" href="#mainContent">Skip to content</a>
    <header class="site-header">
      <div class="container header-inner">
        <a href="/#home" class="brand-link" aria-label="Prajwal Portfolio Home">
          ${renderProfileAvatar({ size: 34, className: "brand-avatar", alt: "Prajwal" })}
          <span class="brand-name">Prajwal</span>
        </a>

        <nav class="primary-nav" aria-label="Primary navigation">
          <a href="/#home" class="nav-link" data-nav="home">Home</a>
          <a href="/#about" class="nav-link" data-nav="about">About</a>
          <a href="/#projects" class="nav-link" data-nav="projects">Projects</a>
          <a href="/#experience" class="nav-link" data-nav="experience">Experience</a>
          <a href="/#skills" class="nav-link" data-nav="skills">Skills</a>
          <a href="/#hackathons" class="nav-link" data-nav="hackathon">Hackathons</a>
          <a href="/#certifications" class="nav-link" data-nav="certifications">Certifications</a>
          <a href="/#education" class="nav-link" data-nav="education">Education</a>
          <a href="/#contact" class="nav-link" data-nav="contact">Contact</a>
        </nav>

        <div class="header-actions">
          <button
            type="button"
            id="themeToggleBtn"
            class="theme-toggle-btn"
            aria-label="Switch to light theme"
            aria-pressed="false"
            title="Toggle Light / Dark theme"
          >
            ${icon("sun", 16)}
          </button>
          <button type="button" id="headerCmdBtn" class="btn btn-secondary btn-sm desktop-only-md" aria-label="Open command palette">
            ${icon("terminal", 14)}
            <span class="mono-sm">Cmd+K</span>
          </button>
          <button type="button" id="mobileHeaderCmdBtn" class="mobile-menu-btn mobile-only-md" aria-label="Open command palette">
            ${icon("search", 16)}
          </button>
          <a href="/recruiter/" class="btn btn-secondary btn-sm desktop-only-sm" data-nav="recruiter">
            ${icon("badge", 14)}
            <span>Recruiter View</span>
          </a>
          <a href="/assets/Prajwal_Resume.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm desktop-only-xl">
            <span>Resume</span>
          </a>
          <button type="button" id="headerAiBtn" class="btn btn-tertiary btn-sm">
            ${icon("sparkles", 14)}
            <span>Ask Prajwal AI</span>
          </button>
          <button
            type="button"
            id="mobileMenuToggle"
            class="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded="false"
            aria-controls="mobileNavDrawer"
          >
            ${icon("menu", 18)}
          </button>
        </div>
      </div>

      <nav id="mobileNavDrawer" class="mobile-drawer" aria-label="Mobile navigation" hidden>
        <a href="/#home" class="mobile-nav-link" data-nav="home"><span>00 / Home</span></a>
        <a href="/#about" class="mobile-nav-link" data-nav="about"><span>01 / About</span></a>
        <a href="/#projects" class="mobile-nav-link" data-nav="projects"><span>02 / Projects (7)</span></a>
        <a href="/#experience" class="mobile-nav-link" data-nav="experience"><span>03 / Internship Experience</span></a>
        <a href="/#skills" class="mobile-nav-link" data-nav="skills"><span>04 / Technical Skills</span></a>
        <a href="/#hackathons" class="mobile-nav-link" data-nav="hackathon"><span>05 / WarmBridge Hackathon</span></a>
        <a href="/#certifications" class="mobile-nav-link" data-nav="certifications"><span>06 / Certifications &amp; Achievements</span></a>
        <a href="/#education" class="mobile-nav-link" data-nav="education"><span>07 / Education</span></a>
        <a href="/#contact" class="mobile-nav-link" data-nav="contact"><span>08 / Contact</span></a>
        <a href="/recruiter/" class="mobile-nav-link" data-nav="recruiter"><span>Recruiter Quick View</span></a>
        <a href="/assets/Prajwal_Resume.pdf" target="_blank" rel="noopener noreferrer" class="mobile-nav-link"><span>Resume PDF</span></a>
        <button type="button" id="mobileThemeBtn" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">
          ${icon("sun", 14)}
          <span id="mobileThemeLabel">Switch to Light Theme</span>
        </button>
        <button type="button" id="mobileMotionBtn" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">
          ${icon("activity", 14)}
          <span id="mobileMotionLabel">Ambient Motion: On</span>
        </button>
        <button type="button" id="mobileCmdBtn" class="btn btn-secondary btn-sm" style="justify-content:flex-start;">
          ${icon("terminal", 14)}
          <span>Developer Command Palette (Cmd+K)</span>
        </button>
        <button type="button" id="mobileAiBtn" class="btn btn-tertiary btn-sm" style="justify-content:flex-start;">
          ${icon("sparkles", 14)}
          <span>Ask Prajwal AI &amp; JD Analyzer</span>
        </button>
      </nav>
    </header>
  `;

  const drawer = container.querySelector("#mobileNavDrawer");
  const toggleBtn = container.querySelector("#mobileMenuToggle");
  const themeBtn = container.querySelector("#themeToggleBtn");
  const mobileThemeBtn = container.querySelector("#mobileThemeBtn");
  const mobileThemeLabel = container.querySelector("#mobileThemeLabel");
  const mobileMotionBtn = container.querySelector("#mobileMotionBtn");
  const mobileMotionLabel = container.querySelector("#mobileMotionLabel");

  function syncThemeUI(theme) {
    const isLight = theme === "light";
    if (themeBtn) {
      themeBtn.innerHTML = icon(isLight ? "moon" : "sun", 16);
      themeBtn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
      themeBtn.setAttribute("aria-pressed", String(isLight));
      themeBtn.title = isLight ? "Switch to Dark theme" : "Switch to Light theme";
    }
    if (mobileThemeBtn && mobileThemeLabel) {
      mobileThemeLabel.textContent = isLight ? "Switch to Dark Theme" : "Switch to Light Theme";
    }
  }

  function syncMotionUI(reduced) {
    if (mobileMotionBtn && mobileMotionLabel) {
      mobileMotionLabel.textContent = reduced ? "Ambient Motion: Reduced" : "Ambient Motion: On";
      mobileMotionBtn.setAttribute("aria-pressed", String(reduced));
    }
  }

  themeController?.subscribe(syncThemeUI);
  motionController?.subscribe(syncMotionUI);

  themeBtn?.addEventListener("click", () => themeController?.toggle());
  mobileThemeBtn?.addEventListener("click", () => themeController?.toggle());
  mobileMotionBtn?.addEventListener("click", () => motionController?.toggleAmbientMotion());

  function setMobileMenu(open) {
    drawer.hidden = !open;
    toggleBtn.setAttribute("aria-expanded", String(open));
    toggleBtn.innerHTML = icon(open ? "x" : "menu", 18);
  }

  toggleBtn.addEventListener("click", () => {
    setMobileMenu(drawer.hidden);
  });

  document.addEventListener("keydown", (event) => {
    const anyModalOpen = document.querySelector("#cmdModal:not([hidden]), #assistantBackdrop:not([hidden])");
    if (event.key === "Escape" && !drawer.hidden && !anyModalOpen) {
      setMobileMenu(false);
      toggleBtn.focus();
    }
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMobileMenu(false));
  });

  container.querySelector("#headerCmdBtn")?.addEventListener("click", onOpenCmd);
  container.querySelector("#mobileHeaderCmdBtn")?.addEventListener("click", () => {
    setMobileMenu(false);
    onOpenCmd();
  });
  container.querySelector("#mobileCmdBtn")?.addEventListener("click", () => {
    setMobileMenu(false);
    onOpenCmd();
  });

  container.querySelector("#headerAiBtn")?.addEventListener("click", () => onOpenAssistant());
  container.querySelector("#mobileAiBtn")?.addEventListener("click", () => {
    setMobileMenu(false);
    onOpenAssistant();
  });

  function setActiveKey(activeKey) {
    container.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-nav") === activeKey);
    });
  }

  return {
    closeMobileMenu: () => setMobileMenu(false),
    updateActiveSection: setActiveKey,
    updateActiveNav(route) {
      const hashMap = {
        "#about": "about",
        "#projects": "projects",
        "#experience": "experience",
        "#skills": "skills",
        "#hackathons": "hackathon",
        "#certifications": "certifications",
        "#education": "education",
        "#contact": "contact",
      };
      const activeKey =
        route.kind === "home"
          ? hashMap[window.location.hash] || "home"
          : route.kind === "project"
            ? "projects"
            : route.kind === "hackathon"
              ? "hackathon"
              : route.kind === "recruiter"
                ? "recruiter"
                : "";

      setActiveKey(activeKey);
    },
  };
}

export function renderFooterShell(container, profile, { motionController, onOpenAssistant }) {
  const name = escapeHtml(profile?.identity?.name || "Prajwal");
  const contact = profile?.contact || {};
  container.innerHTML = `
    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="flex-wrap-row">
          ${renderProfileAvatar({ size: 24, className: "brand-avatar", alt: name })}
          <span class="mono-sm text-muted">© 2026 ${name} • Jamshedpur, Jharkhand, India</span>
          <button type="button" id="footerMotionToggle" class="btn btn-secondary btn-sm mono-sm" aria-pressed="false" title="Toggle ambient motion">
            ${icon("activity", 13)}
            <span id="footerMotionLabel">Motion: On</span>
          </button>
        </div>
        <div class="footer-links">
          <a href="/#about">About</a>
          <a href="/#projects">Projects</a>
          <a href="/#experience">Experience</a>
          <a href="/#skills">Skills</a>
          <a href="/#hackathons">WarmBridge</a>
          <a href="/#certifications">Certifications</a>
          <a href="/#education">Education</a>
          <a href="/#contact">Contact</a>
          <a href="/recruiter/">Recruiter</a>
          <a href="/assets/Prajwal_Resume.pdf" target="_blank" rel="noopener noreferrer">Resume</a>
          <a href="${escapeHtml(contact.github || "#")}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="${escapeHtml(contact.linkedin || "#")}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="${escapeHtml(contact.leetcode || "#")}" target="_blank" rel="noopener noreferrer">LeetCode</a>
        </div>
      </div>
    </footer>
    <button type="button" id="persistentAiLauncher" class="ai-launcher" aria-label="Open Prajwal AI Assistant">
      ${icon("sparkles", 16)}
      <span>Prajwal AI</span>
    </button>
  `;

  const footerMotionBtn = container.querySelector("#footerMotionToggle");
  const footerMotionLabel = container.querySelector("#footerMotionLabel");

  motionController?.subscribe((reduced) => {
    if (footerMotionBtn && footerMotionLabel) {
      footerMotionBtn.setAttribute("aria-pressed", String(reduced));
      footerMotionLabel.textContent = reduced ? "Motion: Reduced" : "Motion: On";
    }
  });

  footerMotionBtn?.addEventListener("click", () => motionController?.toggleAmbientMotion());
  container.querySelector("#persistentAiLauncher")?.addEventListener("click", () => onOpenAssistant());
}
