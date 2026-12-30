// Complete Stitch-aligned Project Detail view (/projects/<slug>/)
// driven by canonical public-profile.json and modular diagram configuration.

import { escapeHtml, icon, renderChip } from "../components/ui.js";
import { renderInteractiveArchitecture } from "../components/diagram.js";
import { PROJECT_DETAIL_CONFIGS } from "../data/detailConfigs.js";

function renderCortexAgentRoster(project) {
  const agents = project.agents || [];
  const details = project.agent_details || {};

  return `
    <div class="card">
      <span class="eyebrow">03 / AGENT ROSTER</span>
      <h2 class="headline-md">${escapeHtml(String(project.agent_count || agents.length))} Specialized AI Agents</h2>
      <div class="grid-2" style="gap:10px;">
        ${agents
          .map((agentName) => {
            const techList = details[agentName] || [];
            return `
              <div class="feature-tile">
                <strong style="color:var(--on-surface);">${escapeHtml(agentName)}:</strong>
                <span> ${escapeHtml(techList.join(" • "))}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderCortexHighlightsAndStack(project) {
  const highlights = [
    {
      label: "Multi-Provider LLM Routing",
      text: "Routes tasks across Groq, DeepSeek through OpenRouter, and Google Gemini via LangChain and LangGraph.",
    },
    {
      label: "Credit-Based Billing",
      text: "Free, Go, Pro, and Enterprise tiers integrated with Razorpay payments and Billing microservice.",
    },
    {
      label: "Files, Voice & Artifacts",
      text: "Cloudinary persistent storage, voice input, light/dark themes, and Monaco Editor live coding preview.",
    },
    {
      label: "Auth & Reliability",
      text: "Server-side Firebase Authentication verification, Upstash Redis caching/rate limits, and backend wake-up handling.",
    },
  ];

  return `
    <div class="card">
      <span class="eyebrow">04 / PLATFORM ENGINEERING</span>
      <h2 class="headline-md">Production Highlights &amp; Stack</h2>
      <ul class="flex-stack-sm body-sm" style="margin-bottom:0;">
        ${highlights
          .map(
            (item) =>
              `<li><strong style="color:var(--on-surface);">${escapeHtml(item.label)}:</strong> ${escapeHtml(item.text)}</li>`
          )
          .join("")}
      </ul>
      <div class="panel-dim flex-stack-sm">
        <span class="mono-sm text-primary-bright">VERIFIED TECHNOLOGIES (${(project.technologies || []).length})</span>
        <div class="flex-wrap-row">
          ${renderAccentTechChips(project.technologies, ["LangGraph", "Qdrant", "Razorpay"])}
        </div>
      </div>
    </div>
  `;
}

function renderAccentTechChips(items, warmSet = []) {
  const warm = new Set(warmSet);
  return (items || [])
    .map((tech) => renderChip(tech, warm.has(tech) ? "warm" : ""))
    .join("");
}

function renderBottomSection(project, config) {
  if (config?.bottomMode === "cortexai") {
    return `
      <section class="section-band">
        <div class="container grid-2" style="align-items:stretch;">
          ${renderCortexAgentRoster(project)}
          ${renderCortexHighlightsAndStack(project)}
        </div>
      </section>
    `;
  }

  if (config?.bottomMode === "two-cards") {
    return `
      <section class="section-band">
        <div class="container flex-stack">
          <div class="grid-2" style="align-items:stretch;">
            ${(config.bottomCards || [])
              .map(
                (card) => `
                  <div class="card">
                    <span class="eyebrow">${escapeHtml(card.eyebrow)}</span>
                    <h2 class="headline-md">${escapeHtml(card.title)}</h2>
                    <ul class="flex-stack-sm body-sm" style="margin-bottom:0;">
                      ${card.items
                        .map(
                          (item) =>
                            `<li><strong style="color:var(--on-surface);">${escapeHtml(item.label)}:</strong> ${escapeHtml(item.text)}</li>`
                        )
                        .join("")}
                    </ul>
                  </div>
                `
              )
              .join("")}
          </div>

          <div class="card">
            <span class="eyebrow">05 / VERIFIED STACK</span>
            <h2 class="headline-md">Technologies Used</h2>
            <div class="flex-wrap-row">
              ${renderAccentTechChips(project.technologies, ["Google Gemini API", "Socket.IO"])}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  const features = project.core_features || [];
  const featureGridClass = features.length <= 4 ? "flex-stack-sm" : "grid-2";

  return `
    <section class="section-band">
      <div class="container grid-12" style="align-items:stretch;">
        <div class="col-span-7 card">
          <span class="eyebrow">03 / DOCUMENTED CAPABILITIES</span>
          <h2 class="headline-md">${project.slug === "youtube-clone" ? "Key Platform Features" : "Core Features"}</h2>
          <div class="${featureGridClass}" style="gap:10px;">
            ${features.map((feat) => `<div class="feature-tile">${escapeHtml(feat)}</div>`).join("")}
          </div>
        </div>

        <div class="col-span-5 card">
          <span class="eyebrow">04 / VERIFIED STACK</span>
          <h2 class="headline-md">Technologies Used</h2>
          <div class="flex-wrap-row">
            ${renderAccentTechChips(project.technologies, config?.accentTechs || [])}
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderProjectDetailView(container, profile, project, { onOpenAssistant }) {
  const config = PROJECT_DETAIL_CONFIGS[project.slug];
  const otherProjects = (profile.projects || []).filter((p) => p.slug !== project.slug);

  const diagram = config
    ? renderInteractiveArchitecture({
        idPrefix: `proj-${project.slug}`,
        rows: config.rows,
        defaultNodeId: config.defaultNodeId,
        inspectorMetaLabel: config.inspectorMetaLabel,
      })
    : null;

  const caseBadge = config?.caseEyebrow || `01 / ${project.category}`;

  container.innerHTML = `
    <section class="section-band editorial-grid">
      <div class="container flex-stack">
        <div class="flex-wrap-row" style="justify-content:space-between;">
          <a href="/#projects" class="btn btn-secondary btn-sm">
            ${icon("arrow-left", 15)}
            <span>Back to Projects</span>
          </a>
          <div class="flex-wrap-row">
            <a href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
              <span>GitHub</span>
              ${icon("external", 14)}
            </a>
            <a href="${escapeHtml(project.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
              <span>Live Demo</span>
              ${icon("external", 14)}
            </a>
          </div>
        </div>

        <div class="grid-12" style="align-items:start;">
          <div class="col-span-8 flex-stack hero-stagger-1">
            <div class="flex-wrap-row">
              ${renderChip(caseBadge, "primary")}
              ${project.period ? renderChip(project.period, "warm") : ""}
              ${project.status ? renderChip(project.status, "bright") : ""}
            </div>
            <h1 class="display-md">
              ${config
                ? `${escapeHtml(config.headlineLead)} <span class="text-primary-bright">${escapeHtml(config.headlineAccent)}</span>`
                : escapeHtml(project.name)}
            </h1>
            <p class="body-lg" style="margin-bottom:0; max-width:65ch;">
              ${escapeHtml(project.description)}
            </p>
          </div>

          <aside class="col-span-4 card card--featured hero-stagger-2">
            <span class="eyebrow">AI ASSISTANT CONTEXT</span>
            <p class="body-sm" style="margin-bottom:0;">
              ${escapeHtml(config?.assistantPrompt || `Ask Prajwal AI about ${project.name}'s architecture, features, or documented tech stack.`)}
            </p>
            <button type="button" id="projectAiBtn" class="btn btn-tertiary">
              ${icon("sparkles", 16)}
              <span>Ask Prajwal AI</span>
            </button>
          </aside>
        </div>
      </div>
    </section>

    ${diagram ? `
      <section class="section-band section-band--tinted">
        <div class="container flex-stack">
          <div class="section-header-row" data-reveal style="margin-bottom:0;">
            <div>
              <span class="eyebrow">${escapeHtml(config.topologyEyebrow)}</span>
              <h2 class="headline-lg">${escapeHtml(config.topologyTitle)}</h2>
              <p class="body-sm" style="margin-bottom:0; margin-top:4px;">${escapeHtml(config.topologySubtitle)}</p>
            </div>
            <span class="mono-sm text-muted">${escapeHtml(config.topologyHint)}</span>
          </div>

          ${diagram.html}
        </div>
      </section>
    ` : ""}

    ${renderBottomSection(project, config)}

    <section class="section-band section-band--tinted">
      <div class="container flex-stack">
        <div class="flex-wrap-row" data-reveal style="justify-content:space-between;">
          <div>
            <span class="eyebrow">PORTFOLIO NAVIGATION</span>
            <h2 class="title-lg">Other Main Projects</h2>
          </div>
          <a href="/#projects" class="btn btn-secondary btn-sm">
            ${icon("arrow-left", 14)}
            <span>Back to Projects</span>
          </a>
        </div>

        <div class="grid-3">
          ${otherProjects
            .map(
              (other, idx) => `
                <a href="${escapeHtml(other.route)}" class="card card--low card--interactive" data-reveal data-delay="${(idx % 3) + 1}" style="padding:14px;">
                  <div class="flex-wrap-row" style="justify-content:space-between;">
                    <span class="title-md">${escapeHtml(other.name)}</span>
                    <span class="mono-sm text-primary-bright">View →</span>
                  </div>
                  <span class="body-sm">${escapeHtml(other.category)}</span>
                </a>
              `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;

  diagram?.bind(container);

  container.querySelector("#projectAiBtn")?.addEventListener("click", () => {
    onOpenAssistant(
      config?.assistantQuery || `Explain the architecture and key technologies of ${project.name}.`
    );
  });
}
