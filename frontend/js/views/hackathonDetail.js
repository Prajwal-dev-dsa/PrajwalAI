// WarmBridge collaborative hackathon view (/hackathons/warmbridge/)
// Aligned with Editorial Engineering design system and canonical public-profile.json.

import { escapeHtml, icon, renderChip } from "../components/ui.js";
import { sanitizeHref } from "../components/markdown.js";
import { renderInteractiveArchitecture } from "../components/diagram.js";
import { WARMBRIDGE_CONFIG } from "../data/detailConfigs.js";

export function renderHackathonDetailView(container, hackathon, certifications = [], { onOpenAssistant }) {
  const wb = hackathon.project;
  const stages = WARMBRIDGE_CONFIG.stages;
  const initialStage = stages.find((s) => s.id === WARMBRIDGE_CONFIG.defaultStageId) || stages[0];
  const participationCert = (certifications || []).find(
    (c) => c.related_hackathon === hackathon.name || (c.issuer || "").toLowerCase() === "wemakedevs"
  );
  const certUrl = sanitizeHref(participationCert?.verification_url);

  const awsDiagram = renderInteractiveArchitecture({
    idPrefix: "wb-aws",
    rows: WARMBRIDGE_CONFIG.awsRows,
    defaultNodeId: WARMBRIDGE_CONFIG.defaultNodeId,
    inspectorMetaLabel: "ARCHITECTURE NOTE",
    extraMetaHtml: `
      <div class="panel-dim" style="margin-top:8px;">
        <span class="mono-sm text-primary-bright" style="display:block; margin-bottom:4px;">IMPLEMENTATION STATUS</span>
        <p class="body-sm" style="margin-bottom:0;">${escapeHtml(wb.implementation_status)}</p>
      </div>
    `,
  });

  container.innerHTML = `
    <section class="section-band editorial-grid">
      <div class="container flex-stack">
        <div class="flex-wrap-row" style="justify-content:space-between;">
          <a href="/#hackathons" class="btn btn-secondary btn-sm">
            ${icon("arrow-left", 15)}
            <span>Back to Hackathons</span>
          </a>
          <div class="flex-wrap-row">
            ${wb.demo_video ? `<a href="${escapeHtml(wb.demo_video)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><span>Demo Video</span>${icon("external", 14)}</a>` : ""}
            <a href="${escapeHtml(wb.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><span>GitHub</span>${icon("external", 14)}</a>
            <a href="${escapeHtml(wb.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm"><span>Live Demo</span>${icon("external", 14)}</a>
          </div>
        </div>

        <div class="grid-12" style="align-items:start;">
          <div class="col-span-8 flex-stack hero-stagger-1">
            <div class="flex-wrap-row">
              ${renderChip(hackathon.name, "primary")}
              ${renderChip(`17–20 Dec 2026 • ${hackathon.event_series}`, "warm")}
              ${renderChip(hackathon.recognition, "bright")}
            </div>
            <h1 class="display-md">
              ${escapeHtml(wb.name)} Winter-Relief &amp;
              <span class="text-primary-bright">Traceable AWS Architecture</span>
            </h1>
            <p class="body-lg" style="margin-bottom:0; max-width:65ch;">
              ${escapeHtml(wb.description)}
            </p>
          </div>

          <aside class="col-span-4 card card--featured hero-stagger-2">
            <span class="eyebrow">COLLABORATION &amp; CREDENTIAL</span>
            <ul class="flex-stack-sm body-sm" style="margin-bottom:0;">
              <li><strong style="color:var(--on-surface);">Team (${escapeHtml(String(hackathon.team_size))}):</strong> ${escapeHtml((hackathon.team || []).join(" & "))}</li>
              <li><strong style="color:var(--on-surface);">Recognition:</strong> ${escapeHtml(hackathon.recognition)} (${escapeHtml(hackathon.participation_status)})</li>
              <li><strong class="text-sand-warm">Payment Scope:</strong> Razorpay Test Mode only (no live fundraising)</li>
            </ul>
            ${certUrl ? `
              <a href="${escapeHtml(certUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                ${icon("shieldCheck", 14)}
                <span>Verify Participation Certificate</span>
                ${icon("external", 13)}
              </a>
            ` : ""}
            <button type="button" id="wbAiBtn" class="btn btn-tertiary">
              ${icon("sparkles", 16)}
              <span>Ask Prajwal AI</span>
            </button>
          </aside>
        </div>
      </div>
    </section>

    <section class="section-band">
      <div class="container flex-stack">
        <div class="section-header-row" data-reveal style="margin-bottom:0;">
          <div>
            <span class="eyebrow">02 / SIX-STAGE VERIFIED WORKFLOW</span>
            <h2 class="headline-lg">Interactive Blanket-Donation Pipeline</h2>
            <p class="body-sm" style="margin-bottom:0; margin-top:4px;">
              Select any stage to inspect its role boundary and verification rules.
            </p>
          </div>
          <span class="mono-sm text-muted">Click or tap a stage to inspect</span>
        </div>

        <div class="pipeline-track" data-ambient-pause aria-hidden="true">
          <span class="pipeline-flow-dot"></span>
          ${stages
            .map(
              (stage) =>
                `<span class="pipeline-dot${stage.tone === "warm" ? " pipeline-dot--warm" : ""}${stage.id === initialStage.id ? " is-active" : ""}" data-stage-dot="${escapeHtml(stage.id)}"></span>`
            )
            .join("")}
        </div>

        <div class="pipeline-grid" role="group" aria-label="Six-stage WarmBridge workflow">
          ${stages
            .map((stage) => {
              const isSelected = stage.id === initialStage.id;
              const warmClass = stage.tone === "warm" ? " pipeline-stage--warm" : "";
              return `
                <button
                  type="button"
                  class="pipeline-stage${warmClass}${isSelected ? " is-selected" : ""}"
                  data-wb-stage="${escapeHtml(stage.id)}"
                  aria-pressed="${isSelected ? "true" : "false"}"
                >
                  <span class="mono-sm ${stage.tone === "warm" ? "text-sand-warm" : "text-primary-bright"}">${escapeHtml(stage.code)}</span>
                  <span class="title-md">${escapeHtml(stage.shortTitle)}</span>
                  <span class="body-sm" style="font-size:0.8125rem;">${escapeHtml(stage.subtitle)}</span>
                </button>
              `;
            })
            .join("")}
        </div>

        <div id="wbStagePanel" class="card card--low" aria-live="polite">
          <span id="wbStageEyebrow" class="eyebrow">${escapeHtml(initialStage.eyebrow)}</span>
          <h3 id="wbStageHeading" class="headline-md">${escapeHtml(initialStage.heading)}</h3>
          <p id="wbStageDesc" class="body-sm" style="margin-bottom:0; max-width:75ch;">
            ${escapeHtml(initialStage.description)}
          </p>
        </div>
      </div>
    </section>

    <section class="section-band section-band--tinted">
      <div class="container flex-stack">
        <div class="section-header-row" data-reveal style="margin-bottom:0;">
          <div>
            <span class="eyebrow">03 / DOCUMENTED AWS TOPOLOGY</span>
            <h2 class="headline-lg">Interactive System Architecture</h2>
            <p class="body-sm" style="margin-bottom:0; margin-top:4px;">
              Select any documented AWS or Next.js frontend component to inspect its role.
            </p>
          </div>
          <span class="mono-sm text-sand-warm">Razorpay: Test Mode Only</span>
        </div>

        ${awsDiagram.html}
      </div>
    </section>

    <section class="section-band">
      <div class="container grid-12" style="align-items:stretch;">
        <div class="col-span-7 card" data-reveal>
          <span class="eyebrow">04 / COLLABORATIVE ENGINEERING SCOPE</span>
          <h2 class="headline-md">Team Contributions &amp; Six Role Portals</h2>
          <div class="flex-wrap-row">
            ${(wb.roles || []).map((role) => renderChip(role, "bright")).join("")}
          </div>
          <ul class="flex-stack-sm body-sm" style="margin-bottom:0;">
            ${(wb.team_contribution || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
          <div class="panel-dim" style="border-color:var(--tertiary);">
            <span class="mono-sm text-sand-warm" style="display:block; margin-bottom:4px;">IMPORTANT SCOPE NOTE</span>
            <p class="body-sm" style="margin-bottom:0;">${escapeHtml(wb.important_scope_note)}</p>
          </div>
        </div>

        <div class="col-span-5 card" data-reveal data-delay="1">
          <span class="eyebrow">05 / VERIFIED STACK</span>
          <h2 class="headline-md">Technologies Used</h2>
          <div class="flex-wrap-row">
            ${(wb.technologies || [])
              .map((tech) => renderChip(tech, tech === "Razorpay Test Mode" ? "warm" : ""))
              .join("")}
          </div>
          <div style="margin-top:auto; padding-top:12px; border-top:1px solid var(--outline-variant);">
            <a href="/#hackathons" class="btn btn-secondary btn-sm">
              ${icon("arrow-left", 14)}
              <span>Back to Hackathons</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;

  // Bind 6-stage interactive pipeline
  const stageMap = new Map(stages.map((s) => [s.id, s]));
  const stageButtons = container.querySelectorAll("[data-wb-stage]");
  const stageDots = container.querySelectorAll("[data-stage-dot]");
  const stagePanel = container.querySelector("#wbStagePanel");
  const eyebrowEl = container.querySelector("#wbStageEyebrow");
  const headingEl = container.querySelector("#wbStageHeading");
  const descEl = container.querySelector("#wbStageDesc");

  stageButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const stageId = btn.getAttribute("data-wb-stage");
      const stage = stageMap.get(stageId);
      if (!stage) return;

      stageButtons.forEach((otherBtn) => {
        const active = otherBtn.getAttribute("data-wb-stage") === stageId;
        otherBtn.classList.toggle("is-selected", active);
        otherBtn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      stageDots.forEach((dot) => {
        dot.classList.toggle("is-active", dot.getAttribute("data-stage-dot") === stageId);
      });

      if (eyebrowEl) eyebrowEl.textContent = stage.eyebrow;
      if (headingEl) headingEl.textContent = stage.heading;
      if (descEl) descEl.textContent = stage.description;

      if (stagePanel) {
        stagePanel.classList.remove("is-updating");
        void stagePanel.offsetWidth;
        stagePanel.classList.add("is-updating");
      }
    });
  });

  awsDiagram.bind(container);

  container.querySelector("#wbAiBtn")?.addEventListener("click", () => {
    onOpenAssistant(
      "Explain WarmBridge's 6-stage blanket-donation workflow, AWS serverless architecture, collaborative team scope with Avinash Kumar Sharma, and Razorpay Test Mode note."
    );
  });
}
