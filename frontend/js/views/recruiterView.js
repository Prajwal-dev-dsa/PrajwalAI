// Complete Recruiter Quick View (/recruiter/)
// Driven dynamically from canonical public-profile.json without duplicate data or mock AI replies.

import { escapeHtml, icon, renderChip, renderProfileAvatar, renderTechChips } from "../components/ui.js";
import { sanitizeHref } from "../components/markdown.js";

export function renderRecruiterView(container, profile, { onOpenAssistant }) {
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

  const internship = experience[0];
  const hackathon = hackathons[0];
  const warmbridge = hackathon?.project;

  const quickSkills = [
    ...(technical_skills.programming_languages || []),
    ...(technical_skills.ai_engineering || []).slice(0, 4),
    "AWS",
  ];

  container.innerHTML = `
    <section class="section-band editorial-grid">
      <div class="container flex-stack">
        <div class="flex-wrap-row hero-stagger-1" style="justify-content:space-between;">
          <div>
            <span class="eyebrow">01 / RECRUITER QUICK VIEW</span>
            <h1 class="headline-lg" style="margin-top:4px;">30-Second Candidate Snapshot</h1>
          </div>
          <a href="/" class="btn btn-secondary btn-sm">
            ${icon("arrow-left", 15)}
            <span>Back to Homepage</span>
          </a>
        </div>

        <div class="card card--featured hero-stagger-2">
          <div class="flex-wrap-row divider-bottom" style="justify-content:space-between; align-items:flex-start;">
            <div class="flex-wrap-row" style="align-items:flex-start; gap:16px; max-width:68ch;">
              ${renderProfileAvatar({ size: 60, className: "profile-avatar--lg", alt: identity.name })}
              <div class="flex-stack-sm">
                <h2 class="headline-md">${escapeHtml(identity.name)} — Full-Stack &amp; AI Engineer</h2>
                <p class="body-md" style="margin-bottom:0;">
                  ${escapeHtml(education.degree)} • ${escapeHtml(education.institution)} (${escapeHtml(education.start_date)} – ${escapeHtml(education.expected_end_date)}, CGPA <strong class="text-sand-warm tabular-nums">${escapeHtml(education.cgpa)}</strong>)
                </p>
                <p class="body-sm" style="margin-bottom:0;">
                  ${escapeHtml(professional_preferences.opportunity_preference)}
                </p>
              </div>
            </div>

            <div class="flex-wrap-row">
              <a href="/assets/Prajwal_Resume.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                ${icon("download", 14)}
                <span>Download Resume</span>
              </a>
              <a href="${escapeHtml(contact.linkedin)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                <span>LinkedIn</span>
                ${icon("external", 13)}
              </a>
              <a href="${escapeHtml(contact.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                <span>GitHub</span>
                ${icon("external", 13)}
              </a>
              <a href="${escapeHtml(contact.leetcode)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                <span>LeetCode</span>
                ${icon("external", 13)}
              </a>
              <a href="mailto:${escapeHtml(contact.email)}" class="btn btn-secondary btn-sm">
                ${icon("mail", 14)}
                <span>Email</span>
              </a>
              <a href="tel:${escapeHtml(contact.mobile)}" class="btn btn-secondary btn-sm">
                ${icon("phone", 14)}
                <span>Call</span>
              </a>
              <button type="button" id="recruiterAiBtn" class="btn btn-tertiary btn-sm">
                ${icon("sparkles", 14)}
                <span>Ask Prajwal AI</span>
              </button>
            </div>
          </div>

          <div class="grid-3" style="align-items:start;">
            <div class="flex-stack-sm">
              <span class="mono-sm text-primary-bright">INTERNSHIP EXPERIENCE (3 MONTHS)</span>
              <h3 class="title-md">${escapeHtml(internship.role)} — ${escapeHtml(internship.company)} (${escapeHtml(internship.project)})</h3>
              <p class="body-sm" style="margin-bottom:0;">
                May 1 – July 31, 2026 (${escapeHtml(internship.duration)}). Collaborated in a two-member team on React.js/TypeScript modules, an Express.js API Gateway across 5 microservices, Razorpay verification, LangChain/Groq analytics, and Docker + AWS ECR/ECS deployment.
              </p>
              <div class="flex-wrap-row" style="padding-top:4px;">
                ${renderTechChips(quickSkills, 8)}
              </div>
              <a href="/#experience" class="mono-sm text-primary-bright" style="padding-top:4px;">
                Internship Experience →
              </a>
            </div>

            <div class="flex-stack-sm">
              <span class="mono-sm text-primary-bright">PROJECTS (7) &amp; HACKATHON (1)</span>
              <ul class="flex-stack-sm body-sm" style="margin-bottom:0; padding-left:1rem;">
                ${projects
                  .map(
                    (proj) => `
                      <li>
                        <a href="${escapeHtml(proj.route)}" class="text-primary-bright" style="font-weight:600;">${escapeHtml(proj.name)} →</a>
                        <span> ${escapeHtml(proj.category)}</span>
                      </li>
                    `
                  )
                  .join("")}
                <li>
                  <a href="${escapeHtml(hackathon.route)}" class="text-sand-warm" style="font-weight:600;">${escapeHtml(warmbridge.name)} (Hackathon) →</a>
                  <span> Collaborative Winter Hacks 2026 (${escapeHtml(hackathon.recognition)}; Razorpay Test Mode only)</span>
                </li>
              </ul>
              <a href="/#projects" class="mono-sm text-primary-bright" style="padding-top:4px;">
                Projects Overview →
              </a>
            </div>

            <div class="flex-stack-sm">
              <span class="mono-sm text-primary-bright">ACHIEVEMENTS (3)</span>
              <ul class="flex-stack-sm body-sm" style="margin-bottom:0; padding-left:1rem;">
                ${achievements
                  .map(
                    (ach) => `
                      <li>
                        <strong style="color:var(--on-surface);">${escapeHtml(ach.title)}:</strong>
                        <span> ${escapeHtml(ach.details)}</span>
                      </li>
                    `
                  )
                  .join("")}
              </ul>
              <div class="panel-dim flex-stack-sm" style="margin-top:4px;">
                <span class="mono-sm text-sand-warm">PROGRAMMING LANGUAGES</span>
                <div class="flex-wrap-row">
                  ${renderTechChips(technical_skills.programming_languages)}
                </div>
              </div>
              <a href="/#skills" class="mono-sm text-primary-bright" style="padding-top:2px;">
                All 7 Skill Categories →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-band">
      <div class="container grid-2" style="align-items:stretch;">
        <div class="card" data-reveal data-delay="1">
          <div class="flex-wrap-row" style="justify-content:space-between;">
            <div>
              <span class="eyebrow">02 / CERTIFICATIONS &amp; SKILLS</span>
              <h2 class="headline-md">Certifications &amp; Stack Summary</h2>
            </div>
            <div class="flex-wrap-row">
              <a href="/#certifications" class="mono-sm text-primary-bright">Certifications →</a>
              <a href="/#education" class="mono-sm text-sand-warm">Education →</a>
            </div>
          </div>
          <ul class="flex-stack-sm body-sm" style="margin-bottom:0;">
            ${certifications
              .map((cert) => {
                const verifyUrl = sanitizeHref(cert.verification_url);
                return `
                  <li>
                    <strong style="color:var(--on-surface);">${escapeHtml(cert.name)}</strong>
                    <span> — ${escapeHtml(cert.issuer)} (${escapeHtml(cert.issued_date)})</span>
                    ${verifyUrl ? ` <a href="${escapeHtml(verifyUrl)}" target="_blank" rel="noopener noreferrer" class="mono-sm text-primary-bright" style="text-decoration:underline; margin-left:4px;">Verify</a>` : ""}
                  </li>
                `;
              })
              .join("")}
          </ul>
          <div class="panel-dim flex-stack-sm" style="margin-top:auto;">
            <span class="mono-sm text-primary-bright">AI &amp; CLOUD PLATFORMS</span>
            <div class="flex-wrap-row">
              ${renderTechChips([...(technical_skills.ai_engineering || []), ...(technical_skills.cloud_and_deployment || []).slice(0, 7)])}
            </div>
          </div>
        </div>

        <div class="card" data-reveal data-delay="2">
          <span class="eyebrow">03 / PREFERENCES &amp; LIVE ASSISTANT</span>
          <h2 class="headline-md">Target Roles &amp; JD Matching</h2>
          <p class="body-sm" style="margin-bottom:0;">
            Stated career interests (distinct from documented internship experience) alongside real AI assistant &amp; JD Analyzer prompts:
          </p>
          <div class="flex-wrap-row">
            ${(professional_preferences.target_roles || []).map((role) => renderChip(role, "warm")).join("")}
            ${(professional_preferences.working_interests || []).map((interest) => renderChip(interest)).join("")}
          </div>
          <div class="flex-stack-sm" style="margin-top:auto; padding-top:8px; border-top:1px solid var(--outline-variant);">
            <span class="mono-sm text-sand-warm">RECRUITER ASSISTANT PROMPTS</span>
            <div class="flex-wrap-row">
              <button type="button" class="btn btn-secondary btn-sm recruiter-prompt-btn" data-prompt="Tell me about Prajwal's internship at DTechAcademy.">
                DTechAcademy Internship
              </button>
              <button type="button" class="btn btn-secondary btn-sm recruiter-prompt-btn" data-prompt="Summarize CortexAI, Saarthi, and WarmBridge with GitHub and live links.">
                Project Summary
              </button>
              <button type="button" id="recruiterJdBtn" class="btn btn-tertiary-soft btn-sm">
                ${icon("paperclip", 14)}
                <span>Open AI / JD Analyzer</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector("#recruiterAiBtn")?.addEventListener("click", () => onOpenAssistant());
  container.querySelector("#recruiterJdBtn")?.addEventListener("click", () => onOpenAssistant());
  container.querySelectorAll(".recruiter-prompt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      onOpenAssistant(btn.getAttribute("data-prompt") || "");
    });
  });
}
