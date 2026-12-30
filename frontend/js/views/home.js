// Complete Homepage view (/) aligned with Editorial Engineering design system
// and canonical public-profile.json.

import { escapeHtml, icon, renderChip, renderTechChips } from "../components/ui.js";
import { sanitizeHref } from "../components/markdown.js";
import { CONTACT_FORM_ENDPOINT } from "../config.js";
import { isValidFormspreeEndpoint, submitContactForm } from "../services/contactForm.js";

const ECO_NODES = {
  frontend: {
    title: "NODE: 01 // REACT, NEXT.JS & TYPESCRIPT",
    desc: "Client interfaces across independent apps using React.js, Next.js, TypeScript, Redux, Tailwind CSS, and Leaflet.",
    proj: "Saarthi • Zestro • CortexAI",
  },
  cloud: {
    title: "NODE: 02 // AWS ECS, LAMBDA & CLOUD INFRA",
    desc: "Dockerized ECR/ECS services (ALB, VPC, Subnets, Security Groups) on SelloraAI; serverless Lambda, API Gateway, Cognito, and S3 on WarmBridge.",
    proj: "SelloraAI • WarmBridge",
  },
  backend: {
    title: "NODE: 03 // NODE.JS & EXPRESS MICROSERVICES",
    desc: "Independent Node.js/Express backends including a 5-microservice API Gateway on SelloraAI and a 4-microservice gateway on CortexAI.",
    proj: "CortexAI • SelloraAI",
  },
  data: {
    title: "NODE: 04 // POSTGRESQL, MONGODB, REDIS & QDRANT",
    desc: "PostgreSQL/Prisma (Saarthi, PixelShop), MongoDB (CortexAI, Zestro, YouTube Clone), DynamoDB (WarmBridge), Upstash Redis, and Qdrant (CortexAI).",
    proj: "CortexAI • Saarthi • PixelShop",
  },
  ai: {
    title: "NODE: 05 // LANGCHAIN, LANGGRAPH & LLM APIS",
    desc: "CortexAI orchestrates 8 agents with LangGraph, Qdrant RAG, Groq, DeepSeek, and Gemini; SelloraAI uses LangChain/Groq; Saarthi & Zestro use Gemini API.",
    proj: "CortexAI • SelloraAI • Saarthi",
  },
};

const SKILL_CATEGORIES = [
  { key: "programming_languages", title: "Programming Languages", num: "01", group: "stack" },
  { key: "frontend_development", title: "Frontend Development", num: "02", group: "stack" },
  { key: "backend_development", title: "Backend Development", num: "03", group: "stack" },
  { key: "databases", title: "Databases", num: "04", group: "stack" },
  { key: "ai_engineering", title: "AI Engineering", num: "05", group: "ai" },
  { key: "cloud_and_deployment", title: "Cloud & Deployment", num: "06", group: "ai" },
  { key: "tools_and_platforms", title: "Tools & Platforms", num: "07", group: "stack" },
];

const WORKFLOW_STRIPS = {
  Saarthi: ["7-Step KYC", "Video KYC", "10km Match", "Socket.IO"],
  Zestro: ["Leaflet Geo", "Stripe / COD", "Live Track", "OTP Verify"],
};

export function renderHomeView(container, profile, { onOpenAssistant }) {
  const {
    identity,
    contact,
    education,
    experience,
    projects,
    hackathons,
    certifications,
    technical_skills,
    achievements,
    professional_preferences,
  } = profile;

  const flagship = projects[0];
  const tier1 = projects.slice(1, 3);
  const tier2 = projects.slice(3);
  const internship = experience[0];
  const hackathon = hackathons[0];
  const warmbridge = hackathon?.project;
  const formConfigured = isValidFormspreeEndpoint(CONTACT_FORM_ENDPOINT);

  container.innerHTML = `
    <!-- 00 / HERO -->
    <section id="home" class="section-band section-band--hero editorial-grid">
      <div class="container grid-12" style="align-items:center;">
        <div class="col-span-6 flex-stack">
          <div class="status-pill hero-stagger-1">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="mono-sm text-sand-warm">00 / PORTFOLIO • B.TECH CSE (NSU)</span>
          </div>

          <h1 class="display-lg hero-stagger-2">
            Engineering<br>
            <span class="text-primary-bright">intelligent systems</span><br>
            for the real web.
          </h1>

          <p class="body-lg hero-stagger-3" style="max-width:58ch; margin-bottom:0;">
            I'm <strong style="color:var(--sand-warm);">${escapeHtml(identity.name)}</strong>, a final-year B.Tech Computer Science and Engineering student building React and Next.js interfaces, Node.js microservices, and LLM-powered applications—alongside a 3-month Full Stack internship at ${escapeHtml(internship.company)} and collaborative AWS hackathon work on ${escapeHtml(warmbridge.name)}.
          </p>

          <div class="flex-wrap-row hero-stagger-4" style="padding-top:4px;">
            <a href="#projects" class="btn btn-primary">
              <span>Explore Work</span>
              ${icon("arrow-down", 16)}
            </a>
            <a href="/assets/Prajwal_Resume.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
              ${icon("download", 16)}
              <span>Resume PDF</span>
            </a>
            <button type="button" id="heroAiBtn" class="btn btn-tertiary-soft">
              ${icon("sparkles", 16)}
              <span>Ask Prajwal AI</span>
            </button>
          </div>
        </div>

        <div class="col-span-6 hero-stagger-5">
          <div class="eco-box" data-ambient-pause>
            <div class="flex-wrap-row divider-bottom" style="justify-content:space-between;">
              <div class="flex-wrap-row">
                <span class="status-dot" style="background:var(--primary-bright); color:var(--primary-bright);" aria-hidden="true"></span>
                <span class="mono-sm text-primary-bright">portfolio.capabilities // independent apps</span>
              </div>
              <span class="mono-sm text-sand-warm">Select a node</span>
            </div>

            <svg viewBox="0 0 480 270" style="width:100%; height:auto; display:block;" role="img" aria-label="Interactive Portfolio Capabilities Map across independent applications">
              <path id="ecoPath1" d="M 110 62 L 240 62 L 240 112" stroke="var(--primary)" stroke-width="1.75" fill="none" class="svg-flow"></path>
              <path id="ecoPath2" d="M 370 62 L 240 62 L 240 112" stroke="var(--tertiary)" stroke-width="1.75" fill="none" class="svg-flow"></path>
              <path id="ecoPath3" d="M 240 164 L 110 208" stroke="var(--primary-bright)" stroke-width="1.75" fill="none" class="svg-flow"></path>
              <path id="ecoPath4" d="M 240 164 L 370 208" stroke="var(--orange-burnt)" stroke-width="1.75" fill="none" class="svg-flow"></path>

              <circle r="3" fill="var(--primary-bright)" class="svg-pulse-node">
                <animateMotion dur="3.4s" repeatCount="indefinite" path="M 110 62 L 240 62 L 240 112"></animateMotion>
              </circle>
              <circle r="3" fill="var(--tertiary)" class="svg-pulse-node">
                <animateMotion dur="3.8s" repeatCount="indefinite" path="M 370 62 L 240 62 L 240 112"></animateMotion>
              </circle>
              <circle r="3" fill="var(--primary-bright)" class="svg-pulse-node">
                <animateMotion dur="3.1s" repeatCount="indefinite" path="M 240 164 L 110 208"></animateMotion>
              </circle>
              <circle r="3" fill="var(--tertiary)" class="svg-pulse-node">
                <animateMotion dur="3.5s" repeatCount="indefinite" path="M 240 164 L 370 208"></animateMotion>
              </circle>

              <g class="eco-node" data-eco="frontend" tabindex="0" role="button" aria-label="Inspect React and Next.js Client Layer" aria-pressed="false">
                <rect x="16" y="24" width="180" height="62" rx="6" fill="var(--svg-node-bg)" stroke="var(--primary)" stroke-width="1.5"></rect>
                <text x="32" y="46" fill="var(--svg-text-tag)" font-family="IBM Plex Mono, monospace" font-size="10">01 // CLIENT LAYER</text>
                <text x="32" y="68" fill="var(--svg-text-primary)" font-family="Syne, sans-serif" font-size="14" font-weight="700">React &amp; Next.js</text>
              </g>

              <g class="eco-node" data-eco="cloud" tabindex="0" role="button" aria-label="Inspect AWS ECS and Lambda Cloud Layer" aria-pressed="false">
                <rect x="276" y="24" width="188" height="62" rx="6" fill="var(--svg-node-bg)" stroke="var(--tertiary)" stroke-width="1.5"></rect>
                <text x="292" y="46" fill="var(--svg-text-warm)" font-family="IBM Plex Mono, monospace" font-size="10">02 // CLOUD INFRA</text>
                <text x="292" y="68" fill="var(--svg-text-primary)" font-family="Syne, sans-serif" font-size="13.5" font-weight="700">AWS ECS &amp; Lambda</text>
              </g>

              <g class="eco-node" data-eco="backend" tabindex="0" role="button" aria-label="Inspect Node.js API Gateway Pattern" aria-pressed="true">
                <rect x="140" y="108" width="200" height="62" rx="6" fill="var(--svg-node-teal-bg)" stroke="var(--primary-bright)" stroke-width="2"></rect>
                <text x="158" y="130" fill="var(--svg-text-teal-tag)" font-family="IBM Plex Mono, monospace" font-size="10">03 // ORCHESTRATION</text>
                <text x="158" y="152" fill="var(--svg-text-primary)" font-family="Syne, sans-serif" font-size="14" font-weight="700">Node.js API Gateway</text>
              </g>

              <g class="eco-node" data-eco="data" tabindex="0" role="button" aria-label="Inspect Databases and Vector Stores" aria-pressed="false">
                <rect x="16" y="192" width="180" height="62" rx="6" fill="var(--svg-node-bg)" stroke="var(--svg-node-stroke)" stroke-width="1.5"></rect>
                <text x="32" y="214" fill="var(--svg-text-tag)" font-family="IBM Plex Mono, monospace" font-size="10">04 // DATA &amp; VECTOR</text>
                <text x="32" y="236" fill="var(--svg-text-primary)" font-family="Syne, sans-serif" font-size="14" font-weight="700">Postgres • Qdrant</text>
              </g>

              <g class="eco-node" data-eco="ai" tabindex="0" role="button" aria-label="Inspect LangGraph and RAG Pipelines" aria-pressed="false">
                <rect x="284" y="192" width="180" height="62" rx="6" fill="var(--svg-node-warm-bg)" stroke="var(--tertiary)" stroke-width="1.5"></rect>
                <text x="300" y="214" fill="var(--svg-text-warm)" font-family="IBM Plex Mono, monospace" font-size="10">05 // LLM PIPELINES</text>
                <text x="300" y="236" fill="var(--svg-text-primary)" font-family="Syne, sans-serif" font-size="14" font-weight="700">LangGraph • RAG</text>
              </g>
            </svg>

            <div id="ecoInspector" class="panel-dim flex-wrap-row" style="justify-content:space-between;">
              <div style="min-width:0; flex:1;">
                <span id="ecoTitle" class="eyebrow">${ECO_NODES.backend.title}</span>
                <p id="ecoDesc" class="body-sm" style="margin-top:4px; margin-bottom:0;">${ECO_NODES.backend.desc}</p>
              </div>
              <span id="ecoProj" class="chip chip--bright">${ECO_NODES.backend.proj}</span>
            </div>

            <p class="mono-sm text-muted" style="margin-bottom:0;">
              Represents independent projects across the portfolio—not a single unified deployment.
            </p>

            <div class="stat-grid-3">
              <div class="stat-tile">
                <span class="mono-sm text-muted" style="display:block;">CGPA</span>
                <span class="title-md text-sand-warm tabular-nums">${escapeHtml(education.cgpa)}</span>
              </div>
              <div class="stat-tile">
                <span class="mono-sm text-muted" style="display:block;">DSA Solved</span>
                <span class="title-md text-primary-bright tabular-nums" data-count-target="600" data-count-suffix="+">600+</span>
              </div>
              <div class="stat-tile">
                <span class="mono-sm text-muted" style="display:block;">Shipped</span>
                <span class="title-md tabular-nums">7 Apps + 1 Hack</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 01 / ABOUT -->
    <section id="about" class="section-band">
      <div class="container grid-12" style="align-items:start;">
        <div class="col-span-6 flex-stack" data-reveal>
          <span class="eyebrow">01 / ABOUT</span>
          <h2 class="headline-lg">Systems-minded engineer with product craft.</h2>
          <p class="body-lg" style="margin-bottom:0;">
            ${escapeHtml(identity.professional_summary)}
          </p>
          <p class="body-md" style="margin-bottom:0;">
            Based in ${escapeHtml(identity.location)} • Target roles: ${escapeHtml((professional_preferences.target_roles || []).join(", "))}.
          </p>
          <div class="flex-wrap-row">
            <a href="#projects" class="btn btn-secondary btn-sm">7 Personal Projects &amp; Architectures</a>
            <a href="#hackathons" class="btn btn-secondary btn-sm">WarmBridge Hackathon</a>
          </div>
        </div>

        <div class="col-span-6 grid-2">
          <article class="card card--low" data-reveal data-delay="1">
            <span class="headline-md text-primary-bright tabular-nums">600+</span>
            <h3 class="title-md">DSA Problems Solved</h3>
            <p class="body-sm" style="margin-bottom:0;">Across LeetCode and GeeksforGeeks.</p>
          </article>
          <article class="card card--low" data-reveal data-delay="2">
            <span class="headline-md text-sand-warm tabular-nums">Top 5</span>
            <h3 class="title-md">NSU Problem Solvers</h3>
            <p class="body-sm" style="margin-bottom:0;">Ranked at ${escapeHtml(education.institution)} on GeeksforGeeks.</p>
          </article>
          <article class="card card--low" data-reveal data-delay="3">
            <span class="headline-md text-primary-bright tabular-nums">${escapeHtml(education.cgpa)}</span>
            <h3 class="title-md">B.Tech CSE CGPA</h3>
            <p class="body-sm" style="margin-bottom:0;">${escapeHtml(education.institution)} (${escapeHtml(education.start_date)} – ${escapeHtml(education.expected_end_date)}).</p>
          </article>
          <article class="card card--low" data-reveal data-delay="4">
            <span class="headline-md text-tertiary">1st Prize</span>
            <h3 class="title-md">College Debugging Competition</h3>
            <p class="body-sm" style="margin-bottom:0;">Won 1st Prize in a college-level Debugging Competition.</p>
          </article>
        </div>
      </div>
    </section>

    <!-- 02 / SELECTED WORK (7 Main Projects) -->
    <section id="projects" class="section-band section-band--tinted">
      <div class="container">
        <div class="section-header-row" data-reveal>
          <div class="flex-stack-sm">
            <span class="eyebrow">02 / SELECTED WORK</span>
            <h2 class="headline-lg">Featured &amp; Core Projects</h2>
            <p class="body-md" style="margin-bottom:0; max-width:65ch;">
              Seven personal full-stack and AI-engineered applications with interactive architecture breakdowns. Collaborative hackathon work is listed separately below.
            </p>
          </div>
          <a href="#hackathons" class="mono-sm text-primary-bright">
            05 / WINTER HACKS 2026 (WARMBRIDGE) →
          </a>
        </div>

        <div class="flex-stack">
          ${renderFlagshipProjectCard(flagship)}

          <div class="grid-2">
            ${tier1.map((proj, idx) => renderProjectCard(proj, idx + 1)).join("")}
          </div>

          <div class="grid-4">
            ${tier2.map((proj, idx) => renderCompactProjectCard(proj, idx + 1)).join("")}
          </div>
        </div>
      </div>
    </section>

    <!-- 03 / INTERNSHIP EXPERIENCE (DTechAcademy Only) -->
    <section id="experience" class="section-band">
      <div class="container flex-stack">
        <div class="flex-stack-sm" data-reveal>
          <span class="eyebrow">03 / INTERNSHIP EXPERIENCE</span>
          <h2 class="headline-lg">Internship Experience</h2>
          <p class="body-md" style="margin-bottom:0;">Full Stack Developer Intern — DTechAcademy (${escapeHtml(internship.project)}).</p>
        </div>

        <div class="timeline" data-reveal data-delay="1">
          <span class="timeline-marker" aria-hidden="true"></span>
          <article class="card">
            <div class="flex-wrap-row divider-bottom" style="justify-content:space-between;">
              <div>
                <span class="mono-sm text-primary-bright">INTERNSHIP • PRODUCT: ${escapeHtml(internship.project.toUpperCase())}</span>
                <h3 class="headline-md" style="margin-top:4px;">${escapeHtml(internship.role)} — ${escapeHtml(internship.company)}</h3>
              </div>
              <span class="chip chip--warm tabular-nums">May 1 – July 31, 2026 (${escapeHtml(internship.duration)})</span>
            </div>

            <div class="grid-2">
              ${internship.responsibilities.map((resp) => `
                <div class="body-sm" style="display:flex; gap:8px; align-items:flex-start;">
                  <span class="text-primary-bright" style="flex-shrink:0;">${icon("check", 16)}</span>
                  <span>${escapeHtml(resp)}</span>
                </div>
              `).join("")}
            </div>

            <div class="flex-wrap-row">
              ${renderTechChips(internship.technologies_used)}
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- 04 / TECHNICAL SKILLS (All 7 Canonical Categories) -->
    <section id="skills" class="section-band section-band--tinted">
      <div class="container">
        <div class="section-header-row" data-reveal>
          <div class="flex-stack-sm">
            <span class="eyebrow">04 / ENGINEERING ECOSYSTEM</span>
            <h2 class="headline-lg">Technical Skills</h2>
            <p class="body-md" style="margin-bottom:0;">
              Structured across all 7 documented canonical categories — no arbitrary percentage bars or inferred proficiency claims.
            </p>
          </div>
          <div class="flex-wrap-row" role="tablist" aria-label="Filter skill categories">
            <button type="button" class="tab-btn is-active" role="tab" aria-selected="true" data-skill-filter="all">All (7)</button>
            <button type="button" class="tab-btn" role="tab" aria-selected="false" data-skill-filter="ai">AI &amp; Cloud</button>
            <button type="button" class="tab-btn" role="tab" aria-selected="false" data-skill-filter="stack">Languages &amp; Stack</button>
          </div>
        </div>

        <div class="grid-3" id="skillsGrid">
          ${SKILL_CATEGORIES.map((cat, idx) => {
            const list = technical_skills[cat.key] || [];
            return `
              <article class="card skill-card" data-skill-group="${cat.group}" data-reveal data-delay="${(idx % 4) + 1}">
                <div class="flex-wrap-row" style="justify-content:space-between;">
                  <h3 class="title-lg">${escapeHtml(cat.title)}</h3>
                  <span class="mono-sm text-muted">${cat.num}</span>
                </div>
                <div class="flex-wrap-row">
                  ${renderTechChips(list)}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </div>
    </section>

    <!-- 05 / HACKATHONS (WarmBridge Separate) -->
    <section id="hackathons" class="section-band editorial-grid">
      <div class="container flex-stack">
        <div class="flex-stack-sm" data-reveal>
          <span class="eyebrow">05 / HACKATHONS • COLLABORATIVE ENTRY</span>
          <h2 class="headline-lg">${escapeHtml(warmbridge.name)} — Winter Hacks 2026</h2>
          <p class="body-md" style="margin-bottom:0;">
            ${escapeHtml(hackathon.name)} — ${escapeHtml(hackathon.event_series)} (17–20 December 2026) • ${escapeHtml(hackathon.recognition)}
          </p>
        </div>

        <article class="card card--interactive" data-reveal data-delay="1">
          <a href="${escapeHtml(hackathon.route)}" class="card-stretched-link" aria-label="View WarmBridge Hackathon details"></a>
          <div class="flex-wrap-row" style="justify-content:space-between; align-items:flex-start;">
            <p class="body-md" style="max-width:65ch; margin-bottom:0;">${escapeHtml(warmbridge.description)}</p>
            <div class="card-actions" style="border-top:0; padding-top:0; margin-top:0;">
              <a href="${escapeHtml(hackathon.route)}" class="btn btn-primary btn-sm">Explore Architecture</a>
              <a href="${escapeHtml(warmbridge.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Live Demo</a>
              <a href="${escapeHtml(warmbridge.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">GitHub</a>
            </div>
          </div>

          <div class="panel-dim flex-stack-sm">
            <span class="mono-sm text-primary-bright">WORKFLOW PIPELINE // 6 ROLE-BASED STAGES</span>
            <div class="grid-6">
              ${["Donor Pledge", "Centre Inspection", "Verified Inventory", "NGO Allocation", "Volunteer Delivery", "Shelter OTP Handover"]
                .map((stage, i) => `
                  <div class="stat-tile">
                    <span class="mono-sm text-tertiary" style="display:block;">STAGE 0${i + 1}</span>
                    <span class="body-sm" style="color:var(--on-surface); font-weight:600;">${stage}</span>
                  </div>
                `).join("")}
            </div>
          </div>

          <p class="mono-sm text-muted" style="margin-bottom:0;">
            Scope note: ${escapeHtml(warmbridge.important_scope_note)} Collaborated with ${escapeHtml((hackathon.team || []).join(" & "))}.
          </p>
        </article>
      </div>
    </section>

    <!-- 06 / CERTIFICATIONS & ACHIEVEMENTS -->
    <section id="certifications" class="section-band section-band--tinted">
      <div class="container flex-stack">
        <div class="section-header-row" data-reveal style="margin-bottom:0;">
          <div class="flex-stack-sm">
            <span class="eyebrow">06 / CERTIFICATIONS &amp; ACHIEVEMENTS</span>
            <h2 class="headline-lg">Certifications &amp; Achievements</h2>
            <p class="body-md" style="margin-bottom:0;">
              Four verified certificates alongside competitive programming and debugging achievements.
            </p>
          </div>
          <a href="#education" class="mono-sm text-primary-bright">07 / EDUCATION →</a>
        </div>

        <div class="flex-stack-sm">
          <div class="flex-wrap-row" style="justify-content:space-between;">
            <span class="mono-sm text-primary-bright">CERTIFICATIONS (${certifications.length})</span>
            <span class="mono-sm text-muted">Click Verify Certificate to open official proof</span>
          </div>
          <div class="grid-2">
            ${certifications.map((cert, idx) => {
              const verifyUrl = sanitizeHref(cert.verification_url);
              return `
                <article class="card cert-card" data-reveal data-delay="${(idx % 4) + 1}">
                  <div class="flex-stack-sm">
                    <div class="flex-wrap-row" style="justify-content:space-between;">
                      <span class="mono-sm text-primary-bright">${escapeHtml(cert.issuer)} • ${escapeHtml(cert.issued_date)}</span>
                      ${cert.related_hackathon ? renderChip("Hackathon Participation", "warm") : ""}
                    </div>
                    <h3 class="title-md">${escapeHtml(cert.name)}</h3>
                  </div>
                  ${verifyUrl ? `
                    <div class="card-actions">
                      <a href="${escapeHtml(verifyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                        ${icon("shieldCheck", 14)}
                        <span>Verify Certificate</span>
                        ${icon("external", 13)}
                      </a>
                    </div>
                  ` : ""}
                </article>
              `;
            }).join("")}
          </div>
        </div>

        <div class="flex-stack-sm" style="padding-top:8px;">
          <span class="mono-sm text-sand-warm">ACHIEVEMENTS (${achievements.length})</span>
          <div class="grid-3">
            ${achievements.map((ach, idx) => `
              <article class="card achievement-card" data-reveal data-delay="${idx + 1}">
                <div class="title-md" style="display:flex; gap:8px; align-items:flex-start;">
                  <span class="text-tertiary" style="flex-shrink:0; margin-top:2px;">${icon("award", 16)}</span>
                  <span>${escapeHtml(ach.title)}</span>
                </div>
                <p class="body-sm" style="margin-bottom:0;">${escapeHtml(ach.details)}</p>
              </article>
            `).join("")}
          </div>
        </div>
      </div>
    </section>

    <!-- 07 / EDUCATION -->
    <section id="education" class="section-band">
      <div class="container flex-stack">
        <div class="flex-stack-sm" data-reveal>
          <span class="eyebrow">07 / EDUCATION</span>
          <h2 class="headline-lg">Education</h2>
        </div>

        <article class="card card--featured" data-reveal data-delay="1">
          <div class="flex-wrap-row" style="justify-content:space-between; align-items:flex-start;">
            <div class="flex-stack-sm">
              <div class="flex-wrap-row">
                <span class="text-primary-bright">${icon("graduationCap", 18)}</span>
                <span class="mono-sm text-primary-bright tabular-nums">${escapeHtml(education.start_date)} – ${escapeHtml(education.expected_end_date)}</span>
              </div>
              <h3 class="headline-md">${escapeHtml(education.institution)}</h3>
              <p class="body-md" style="margin-bottom:0;">${escapeHtml(education.degree)}</p>
            </div>
            <div class="stat-tile" style="padding:12px 18px;">
              <span class="mono-sm text-muted" style="display:block;">CGPA</span>
              <span class="headline-md text-sand-warm tabular-nums">${escapeHtml(education.cgpa)}</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 08 / CONTACT -->
    <section id="contact" class="section-band section-band--tinted">
      <div class="container grid-12" style="align-items:start;">
        <div class="col-span-6 flex-stack" data-reveal>
          <span class="eyebrow">08 / CONTACT</span>
          <h2 class="headline-lg">Get in Touch</h2>
          <p class="body-md" style="margin-bottom:0; max-width:60ch;">
            ${escapeHtml(professional_preferences.opportunity_preference)} Reach out using the inquiry form or direct channels below.
          </p>

          <div class="grid-2">
            <a href="mailto:${escapeHtml(contact.email)}" class="card card--low card-link-tile" style="flex-direction:row; align-items:center; padding:14px;">
              <span class="text-primary-bright">${icon("mail", 18)}</span>
              <span class="body-sm" style="color:var(--on-surface); overflow:hidden; text-overflow:ellipsis;">${escapeHtml(contact.email)}</span>
            </a>
            <a href="tel:${escapeHtml(contact.mobile)}" class="card card--low card-link-tile" style="flex-direction:row; align-items:center; padding:14px;">
              <span class="text-primary-bright">${icon("phone", 18)}</span>
              <span class="mono-sm tabular-nums" style="color:var(--on-surface);">${escapeHtml(contact.mobile)}</span>
            </a>
            <a href="${escapeHtml(contact.linkedin)}" target="_blank" rel="noopener noreferrer" class="card card--low card-link-tile" style="flex-direction:row; align-items:center; justify-content:space-between; padding:14px;">
              <span class="title-md">LinkedIn</span>
              ${icon("external", 15)}
            </a>
            <a href="${escapeHtml(contact.github)}" target="_blank" rel="noopener noreferrer" class="card card--low card-link-tile" style="flex-direction:row; align-items:center; justify-content:space-between; padding:14px;">
              <span class="title-md">GitHub</span>
              ${icon("external", 15)}
            </a>
            <a href="${escapeHtml(contact.leetcode)}" target="_blank" rel="noopener noreferrer" class="card card--low card-link-tile" style="flex-direction:row; align-items:center; justify-content:space-between; padding:14px;">
              <span class="title-md">LeetCode</span>
              ${icon("external", 15)}
            </a>
            <a href="/assets/Prajwal_Resume.pdf" target="_blank" rel="noopener noreferrer" download="Prajwal_Resume.pdf" class="btn btn-primary" style="justify-content:space-between;">
              <span>Download Resume</span>
              ${icon("download", 16)}
            </a>
          </div>
        </div>

        <form id="directInquiryForm" class="col-span-6 card" data-reveal data-delay="1" novalidate>
          <div class="flex-wrap-row" style="justify-content:space-between;">
            <h3 class="title-lg">Direct Inquiry</h3>
            <span class="chip ${formConfigured ? "chip--primary" : "chip--warm"}">
              ${formConfigured ? "Direct Email Delivery (Formspree)" : "Endpoint Setup Pending"}
            </span>
          </div>
          <p class="body-sm" style="margin-bottom:0;">
            ${formConfigured
              ? "Send a message directly from the website without leaving this page."
              : `Configure your Formspree form endpoint in <code>frontend/js/config.js</code> to enable direct delivery, or email <a href="mailto:${escapeHtml(contact.email)}" class="text-primary-bright" style="text-decoration:underline;">${escapeHtml(contact.email)}</a>.`}
          </p>

          <input type="text" id="inquiryGotcha" name="_gotcha" style="display:none;" tabindex="-1" autocomplete="off" aria-hidden="true" />

          <div class="grid-2">
            <label class="field-label">
              <span class="field-caption">Name</span>
              <input id="inquiryName" name="name" class="input-control" type="text" maxlength="120" placeholder="Recruiter or Engineer Name" required />
            </label>
            <label class="field-label">
              <span class="field-caption">Email Address</span>
              <input id="inquiryEmail" name="email" class="input-control" type="email" maxlength="254" placeholder="you@company.com" required />
            </label>
          </div>

          <label class="field-label">
            <span class="field-caption">Message</span>
            <textarea id="inquiryMessage" name="message" class="textarea-control" rows="4" maxlength="4000" placeholder="Role details, interview availability, or project question..." required></textarea>
          </label>

          <p class="mono-sm text-muted" style="margin-bottom:0;">
            Submitted details are used solely to respond to your inquiry and processed via Formspree when configured.
          </p>

          <div class="flex-wrap-row" style="justify-content:space-between;">
            <button type="submit" id="inquirySubmitBtn" class="btn btn-primary">
              ${icon("mail", 16)}
              <span id="inquirySubmitLabel">Send Message</span>
            </button>
            <button type="button" id="contactAiBtn" class="btn btn-tertiary-soft btn-sm">
              ${icon("sparkles", 14)}
              <span>Or Ask Prajwal AI</span>
            </button>
          </div>

          <div id="inquiryFeedback" class="inquiry-feedback" role="status" aria-live="polite" hidden></div>
        </form>
      </div>
    </section>
  `;

  // Interactive ecosystem nodes
  const ecoInspector = container.querySelector("#ecoInspector");
  container.querySelectorAll("[data-eco]").forEach((node) => {
    const activate = () => {
      const data = ECO_NODES[node.getAttribute("data-eco")];
      if (!data) return;
      container.querySelectorAll("[data-eco]").forEach((el) => {
        el.setAttribute("aria-pressed", String(el === node));
      });
      container.querySelector("#ecoTitle").textContent = data.title;
      container.querySelector("#ecoDesc").textContent = data.desc;
      container.querySelector("#ecoProj").textContent = data.proj;
      if (ecoInspector) {
        ecoInspector.classList.remove("is-updating");
        void ecoInspector.offsetWidth;
        ecoInspector.classList.add("is-updating");
      }
    };
    node.addEventListener("click", activate);
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  // Skills filter tabs
  container.querySelectorAll("[data-skill-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-skill-filter");
      container.querySelectorAll("[data-skill-filter]").forEach((tab) => {
        const selected = tab === btn;
        tab.classList.toggle("is-active", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      container.querySelectorAll(".skill-card").forEach((card) => {
        card.hidden = filter !== "all" && card.getAttribute("data-skill-group") !== filter;
      });
    });
  });

  // Hosted Formspree contact submission (AJAX Fetch, no mailto: fallback submission)
  const inquiryForm = container.querySelector("#directInquiryForm");
  const submitBtn = container.querySelector("#inquirySubmitBtn");
  const submitLabel = container.querySelector("#inquirySubmitLabel");
  const feedbackEl = container.querySelector("#inquiryFeedback");
  let isSubmittingContact = false;

  inquiryForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmittingContact) return;

    const nameInput = container.querySelector("#inquiryName");
    const emailInput = container.querySelector("#inquiryEmail");
    const messageInput = container.querySelector("#inquiryMessage");
    const gotchaInput = container.querySelector("#inquiryGotcha");

    isSubmittingContact = true;
    submitBtn.disabled = true;
    submitLabel.textContent = "Sending…";
    feedbackEl.hidden = false;
    feedbackEl.className = "inquiry-feedback";
    feedbackEl.textContent = "Submitting your message…";

    const result = await submitContactForm({
      name: nameInput?.value,
      email: emailInput?.value,
      message: messageInput?.value,
      honeypot: gotchaInput?.value,
    });

    isSubmittingContact = false;
    submitBtn.disabled = false;
    submitLabel.textContent = "Send Message";

    feedbackEl.hidden = false;
    feedbackEl.className = `inquiry-feedback ${result.ok ? "inquiry-feedback--success" : "inquiry-feedback--error"}`;
    feedbackEl.textContent = result.message;

    if (result.ok) {
      inquiryForm.reset();
    }
  });

  container.querySelector("#heroAiBtn")?.addEventListener("click", () => onOpenAssistant());
  container.querySelector("#contactAiBtn")?.addEventListener("click", () => onOpenAssistant());
}

function renderFlagshipProjectCard(project) {
  return `
    <article class="card card--featured card--interactive" data-reveal data-delay="1">
      <a href="${escapeHtml(project.route)}" class="card-stretched-link" aria-label="View ${escapeHtml(project.name)} details"></a>
      <div class="grid-12" style="align-items:center;">
        <div class="col-span-7 flex-stack">
          <div class="flex-wrap-row">
            ${renderChip(project.category, "primary")}
            ${project.period ? renderChip(project.period, "warm") : ""}
            <span class="mono-sm text-sand-warm">4 Microservices • ${project.agent_count} Specialized Agents</span>
          </div>
          <h3 class="headline-md">${escapeHtml(project.name)}</h3>
          <p class="body-md" style="margin-bottom:0;">${escapeHtml(project.description)}</p>
          <div class="flex-wrap-row">
            ${renderTechChips(project.technologies, 6)}
          </div>
          <div class="card-actions">
            <a href="${escapeHtml(project.route)}" class="btn btn-primary btn-sm">Explore Architecture</a>
            <a href="${escapeHtml(project.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Live Demo</a>
            <a href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">GitHub</a>
          </div>
        </div>

        <div class="col-span-5 panel-dim flex-stack-sm">
          <div class="flex-wrap-row" style="justify-content:space-between;">
            <span class="mono-sm text-tertiary">cortex.gateway // topology</span>
            <span class="mono-sm text-primary-bright">${project.agent_count} AGENTS</span>
          </div>
          <div class="stat-tile" style="text-align:center;">
            <span class="mono-sm">API Gateway (Express + Redis Rate Limit)</span>
          </div>
          <div class="grid-4" style="gap:6px;">
            ${(project.platform_structure?.microservices || []).map((svc) => `
              <div class="stat-tile" style="text-align:center;">
                <span class="mono-sm text-primary-bright">${escapeHtml(svc)}</span>
              </div>
            `).join("")}
          </div>
          <div class="grid-2" style="gap:6px;">
            <div class="stat-tile"><span class="mono-sm text-variant">Chat • Search • Coding</span></div>
            <div class="stat-tile"><span class="mono-sm text-variant">PDF-RAG • Image • PPT</span></div>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderProjectCard(project, delayIndex = 1) {
  const strip = WORKFLOW_STRIPS[project.name];
  return `
    <article class="card card--interactive" data-reveal data-delay="${delayIndex}">
      <a href="${escapeHtml(project.route)}" class="card-stretched-link" aria-label="View ${escapeHtml(project.name)} details"></a>
      <div class="flex-wrap-row" style="justify-content:space-between;">
        <span class="mono-sm text-primary-bright">${escapeHtml(project.category)}</span>
        ${project.period ? `<span class="mono-sm text-sand-warm">${escapeHtml(project.period)}</span>` : ""}
      </div>
      <h3 class="title-lg">${escapeHtml(project.name)}</h3>
      <p class="body-sm" style="margin-bottom:0;">${escapeHtml(project.description)}</p>
      ${strip ? `
        <div class="workflow-strip">
          ${strip.map((step, i) => `${i > 0 ? "<span>→</span>" : ""}<span style="color:${i === 0 ? "var(--primary-bright)" : i === 2 ? "var(--sand-warm)" : "inherit"};">${escapeHtml(step)}</span>`).join("")}
        </div>
      ` : ""}
      <div class="flex-wrap-row">
        ${renderTechChips(project.technologies, 5)}
      </div>
      <div class="card-actions">
        <a href="${escapeHtml(project.route)}" class="btn btn-primary btn-sm">Explore Architecture</a>
        <a href="${escapeHtml(project.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Live Demo</a>
        <a href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">GitHub</a>
      </div>
    </article>
  `;
}

function renderCompactProjectCard(project, delayIndex = 1) {
  return `
    <article class="card card--low card--interactive" data-reveal data-delay="${delayIndex}">
      <a href="${escapeHtml(project.route)}" class="card-stretched-link" aria-label="View ${escapeHtml(project.name)} details"></a>
      <span class="mono-sm text-primary-bright">${escapeHtml(project.category)}</span>
      <h3 class="title-md">${escapeHtml(project.name)}</h3>
      <p class="body-sm" style="margin-bottom:0;">${escapeHtml(project.description)}</p>
      <div class="card-actions">
        <a href="${escapeHtml(project.route)}" class="mono-sm text-sand-warm">Details</a>
        <span class="text-muted">•</span>
        <a href="${escapeHtml(project.live)}" target="_blank" rel="noopener noreferrer" class="mono-sm text-primary-bright">Live</a>
        <span class="text-muted">•</span>
        <a href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer" class="mono-sm text-variant">GitHub</a>
      </div>
    </article>
  `;
}
