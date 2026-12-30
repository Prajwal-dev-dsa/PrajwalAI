// 404 Not Found view for missing routes

import { escapeHtml, icon } from "../components/ui.js";

export function renderNotFoundView(container, requestedPath) {
  container.innerHTML = `
    <section class="section-band editorial-grid">
      <div class="container">
        <div class="card card--featured hero-stagger-1" style="max-width:640px; margin-inline:auto;">
          <span class="eyebrow">404 // PAGE NOT FOUND</span>
          <h1 class="headline-lg">This portfolio page does not exist.</h1>
          <p class="body-md" style="margin-bottom:0;">
            No documented route was found for <code class="mono-sm">${escapeHtml(requestedPath)}</code>.
          </p>
          <div class="flex-wrap-row">
            <a href="/" class="btn btn-primary">
              ${icon("arrow-left", 16)}
              <span>Return Home</span>
            </a>
            <a href="/recruiter/" class="btn btn-secondary">Recruiter Quick View</a>
            <a href="/hackathons/warmbridge/" class="btn btn-secondary">WarmBridge Hackathon</a>
          </div>
        </div>
      </div>
    </section>
  `;
}
