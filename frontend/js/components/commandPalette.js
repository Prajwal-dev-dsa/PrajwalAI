// Global Developer Command Palette (Ctrl+K / Cmd+K & Mobile Touch Trigger)

import { escapeHtml, icon } from "./ui.js";

function buildCommandRegistry(profile) {
  const contact = profile.contact || {};

  const projectCommands = (profile.projects || []).map((project) => ({
    id: `project-${project.slug}`,
    label: `Project → ${project.name} (${project.category})`,
    tag: "PROJECT",
    keywords: [
      project.name,
      project.category,
      project.period || "",
      ...(project.technologies || []).slice(0, 8),
    ].join(" "),
    href: project.route,
  }));

  const hackathonCommands = (profile.hackathons || []).map((hack) => ({
    id: `hackathon-${hack.slug}`,
    label: `Hackathon → ${hack.project.name} (${hack.name})`,
    tag: "HACKATHON",
    keywords: [
      hack.project.name,
      hack.name,
      "AWS Lambda DynamoDB Cognito Winter Hacks Razorpay Test Mode",
    ].join(" "),
    href: hack.route,
  }));

  const commands = [
    { id: "nav-home", label: "Navigate → Home", tag: "NAV", keywords: "home hero start top", href: "/#home" },
    { id: "nav-about", label: "Navigate → About & Highlights", tag: "NAV", keywords: "about summary highlights bio", href: "/#about" },
    { id: "nav-projects", label: "Navigate → Projects (7)", tag: "NAV", keywords: "projects portfolio selected work", href: "/#projects" },
    {
      id: "nav-experience",
      label: "Navigate → Internship Experience (DTechAcademy • SelloraAI)",
      tag: "NAV",
      keywords: "experience internship dtechacademy selloraai",
      href: "/#experience",
    },
    {
      id: "nav-skills",
      label: "Navigate → Technical Skills (7 Categories)",
      tag: "NAV",
      keywords: "skills stack languages ai cloud backend frontend",
      href: "/#skills",
    },
    {
      id: "nav-hackathons",
      label: "Navigate → Hackathons (WarmBridge)",
      tag: "NAV",
      keywords: "hackathons warmbridge winter hacks aws",
      href: "/#hackathons",
    },
    {
      id: "nav-certifications",
      label: "Navigate → Certifications & Achievements",
      tag: "NAV",
      keywords: "certifications achievements dsa debugging wemakedevs simplilearn forage hp life",
      href: "/#certifications",
    },
    {
      id: "nav-education",
      label: "Navigate → Education (NSU • B.Tech CSE)",
      tag: "NAV",
      keywords: "education cgpa nsu netaji subhas university btech",
      href: "/#education",
    },
    { id: "nav-contact", label: "Navigate → Contact & Direct Inquiry", tag: "NAV", keywords: "contact email phone inquiry message", href: "/#contact" },
    { id: "route-recruiter", label: "Recruiter Quick View (30-Second Snapshot)", tag: "RECRUITER", keywords: "recruiter snapshot hiring quick view", href: "/recruiter/" },
    ...projectCommands,
    ...hackathonCommands,
    {
      id: "action-theme",
      label: "Theme → Switch Light / Dark Mode",
      tag: "THEME",
      keywords: "theme light dark mode toggle appearance",
      action: "theme",
    },
    {
      id: "action-motion",
      label: "Motion → Toggle Ambient Motion (On / Reduced)",
      tag: "MOTION",
      keywords: "motion animation reduce pause accessibility",
      action: "motion",
    },
    {
      id: "action-resume",
      label: "Action → Download / View Resume (PDF)",
      tag: "PDF",
      keywords: "resume cv pdf download",
      href: "/assets/Prajwal_Resume.pdf",
      external: true,
    },
    {
      id: "ai-open",
      label: "Ask Prajwal AI — Open Assistant & JD Analyzer",
      tag: "AI",
      keywords: "prajwal ai chat jd analyzer job description upload",
      action: "assistant",
      prompt: "",
    },
    {
      id: "ai-internship",
      label: "Ask Prajwal AI → Summarize DTechAcademy Internship",
      tag: "AI",
      keywords: "ask ai internship dtechacademy selloraai",
      action: "assistant",
      prompt: "Tell me about Prajwal's internship at DTechAcademy.",
    },
    {
      id: "ai-cortexai",
      label: "Ask Prajwal AI → Explain CortexAI Architecture",
      tag: "AI",
      keywords: "ask ai cortexai langgraph rag microservices",
      action: "assistant",
      prompt: "Explain CortexAI's microservices architecture.",
    },
    {
      id: "ai-warmbridge",
      label: "Ask Prajwal AI → Tell me about WarmBridge",
      tag: "AI",
      keywords: "ask ai warmbridge hackathon winter hacks aws",
      action: "assistant",
      prompt: "Tell me about WarmBridge and Winter Hacks 2026.",
    },
    {
      id: "ext-github",
      label: "External → Open GitHub Profile",
      tag: "EXTERNAL",
      keywords: "github code repos Prajwal-dev-dsa",
      href: contact.github,
      external: true,
    },
    {
      id: "ext-linkedin",
      label: "External → Open LinkedIn Profile",
      tag: "EXTERNAL",
      keywords: "linkedin profile prajwald01",
      href: contact.linkedin,
      external: true,
    },
    {
      id: "ext-leetcode",
      label: "External → Open LeetCode Profile",
      tag: "EXTERNAL",
      keywords: "leetcode dsa Prajwald01",
      href: contact.leetcode,
      external: true,
    },
    {
      id: "contact-email",
      label: `Contact → Email (${contact.email || "Email"})`,
      tag: "CONTACT",
      keywords: "email mailto contact",
      href: contact.email ? `mailto:${contact.email}` : "",
      direct: true,
    },
    {
      id: "contact-phone",
      label: `Contact → Call (${contact.mobile || "Phone"})`,
      tag: "CONTACT",
      keywords: "call phone mobile telephone contact",
      href: contact.mobile ? `tel:${contact.mobile}` : "",
      direct: true,
    },
  ];

  return commands.filter((cmd) => cmd.action || cmd.href);
}

export function createCommandPalette(root, profile, { navigate, onOpenAssistant, onBeforeOpen, themeController, motionController }) {
  const items = buildCommandRegistry(profile);

  root.innerHTML = `
    <div id="cmdModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Developer Command Palette" hidden>
      <div class="cmd-dialog">
        <div class="cmd-input-row">
          ${icon("search", 18)}
          <input
            id="cmdSearchInput"
            class="cmd-input"
            type="text"
            placeholder="Type a section, project, hackathon, or action..."
            aria-label="Filter commands"
            aria-controls="cmdResultsList"
            autocomplete="off"
          />
          <button type="button" id="cmdCloseBtn" class="btn btn-secondary btn-sm mono-sm" aria-label="Close command palette">ESC</button>
        </div>
        <div id="cmdResultsList" class="cmd-list" role="listbox" aria-label="Matching commands"></div>
        <div class="cmd-footer">
          <span class="mono-sm text-muted">↑/↓ Navigate • Enter Open • Esc Close</span>
          <span class="mono-sm text-primary-bright">${items.length} commands</span>
        </div>
      </div>
    </div>
  `;

  const modal = root.querySelector("#cmdModal");
  const dialog = root.querySelector(".cmd-dialog");
  const input = root.querySelector("#cmdSearchInput");
  const list = root.querySelector("#cmdResultsList");
  const closeBtn = root.querySelector("#cmdCloseBtn");

  const defaultLimit = 9;
  let filtered = items.slice(0, defaultLimit);
  let activeIndex = 0;
  let previousFocus = null;
  let savedBodyOverflow = "";

  function getFocusableElements() {
    return Array.from(
      dialog.querySelectorAll('input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function renderList() {
    if (!filtered.length) {
      input.removeAttribute("aria-activedescendant");
      list.innerHTML = `
        <div class="cmd-empty">
          <div class="title-md">No matching commands</div>
          <div class="body-sm">Try "CortexAI", "WarmBridge", "Recruiter", "Skills", "Resume", or "Prajwal AI".</div>
          <button type="button" id="cmdClearQueryBtn" class="btn btn-secondary btn-sm">Clear search</button>
        </div>
      `;
      list.querySelector("#cmdClearQueryBtn")?.addEventListener("click", () => {
        resetFilter();
        input.focus();
      });
      return;
    }

    const activeId = `cmd-item-${activeIndex}`;
    input.setAttribute("aria-activedescendant", activeId);

    list.innerHTML = filtered
      .map((item, idx) => {
        const isActive = idx === activeIndex;
        const selectedClass = isActive ? "cmd-item is-selected" : "cmd-item";
        return `
          <button
            type="button"
            id="cmd-item-${idx}"
            class="${selectedClass}"
            data-cmd-idx="${idx}"
            role="option"
            aria-selected="${isActive ? "true" : "false"}"
          >
            <span class="body-sm" style="color:inherit; font-weight:500;">${escapeHtml(item.label)}</span>
            <span class="mono-sm cmd-item-tag">${isActive ? "Enter" : escapeHtml(item.tag)}</span>
          </button>
        `;
      })
      .join("");

    const activeEl = list.querySelector(`#${activeId}`);
    activeEl?.scrollIntoView?.({ block: "nearest" });
  }

  function filterItems(query) {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      filtered = items.slice(0, defaultLimit);
    } else {
      filtered = items
        .filter(
          (item) =>
            item.label.toLowerCase().includes(clean) ||
            item.tag.toLowerCase().includes(clean) ||
            item.keywords.toLowerCase().includes(clean)
        )
        .slice(0, 14);
    }
    activeIndex = 0;
    renderList();
  }

  function resetFilter() {
    input.value = "";
    filterItems("");
  }

  function executeItem(item) {
    if (!item) return;
    if (item.action === "assistant") {
      close({ restoreFocus: false });
      onOpenAssistant(item.prompt || "");
      return;
    }
    if (item.action === "theme") {
      themeController?.toggle();
      close({ restoreFocus: true });
      return;
    }
    if (item.action === "motion") {
      motionController?.toggleAmbientMotion();
      close({ restoreFocus: true });
      return;
    }
    if (item.external) {
      close({ restoreFocus: true });
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    if (item.direct) {
      close({ restoreFocus: true });
      window.location.href = item.href;
      return;
    }
    close({ restoreFocus: false });
    navigate(item.href);
  }

  function open() {
    if (!modal.hidden) return;
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    onBeforeOpen?.();
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add("is-open"));
    resetFilter();
    requestAnimationFrame(() => input.focus());
  }

  function close({ restoreFocus = true } = {}) {
    if (modal.hidden) return;
    modal.classList.remove("is-open");
    modal.hidden = true;
    document.body.style.overflow = savedBodyOverflow;
    if (restoreFocus && previousFocus && document.contains(previousFocus)) {
      previousFocus.focus();
    }
    previousFocus = null;
  }

  input.addEventListener("input", () => filterItems(input.value));

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" && filtered.length) {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % filtered.length;
      renderList();
    } else if (event.key === "ArrowUp" && filtered.length) {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
      renderList();
    } else if (event.key === "Enter" && filtered[activeIndex]) {
      event.preventDefault();
      executeItem(filtered[activeIndex]);
    }
  });

  list.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-cmd-idx]");
    if (!btn) return;
    const idx = Number(btn.getAttribute("data-cmd-idx"));
    if (filtered[idx]) {
      executeItem(filtered[idx]);
    }
  });

  closeBtn.addEventListener("click", () => close({ restoreFocus: true }));
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close({ restoreFocus: true });
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (modal.hidden) open();
      else close({ restoreFocus: true });
      return;
    }

    if (modal.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      close({ restoreFocus: true });
      return;
    }

    if (event.key === "Tab") {
      const focusable = getFocusableElements();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  return {
    open,
    close: (opts) => close(opts),
    isOpen: () => !modal.hidden,
  };
}
