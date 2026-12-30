// Production Prajwal AI chat streaming and JD Analyzer drawer.
// Preserves non-blocking portfolio access, plain-text HTTP streaming,
// bounded conversation history matching ChatRequest, and safe DOM rendering.

import { escapeHtml, icon, PROFILE_AVATAR_URL, renderProfileAvatar, showToastError } from "./ui.js";
import { renderMarkdownFragment } from "./markdown.js";

export const BACKEND_BASE_URL =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://prajwalai.onrender.com";

export const ACCEPTED_FILE_TYPES = [".pdf", ".docx", ".txt"];
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_CHAT_MESSAGE_LENGTH = 4000;
export const MAX_RECRUITER_MESSAGE_LENGTH = 2000;
export const MAX_HISTORY_MESSAGES = 20;
export const RECENT_HISTORY_WINDOW = 6;
export const MAX_PREVIOUS_JDS = 3;
export const MAX_CONVERSATION_SUMMARY_CHARS = 1500;

export const CHAT_STREAM_TIMEOUT_MS = 45000;
export const JD_ANALYSIS_TIMEOUT_MS = 90000;
export const HEALTH_CHECK_TIMEOUT_MS = 2500;

export const STREAM_INTERRUPTION_SUFFIX = "Sorry, the AI response was interrupted. Please try again.";

export function clampConversationHistory(history) {
  if (!Array.isArray(history)) return [];
  const valid = [];
  for (const item of history) {
    if (!item || (item.role !== "user" && item.role !== "assistant")) continue;
    const content = String(item.content || "").trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);
    if (!content) continue;
    valid.push({ role: item.role, content });
  }
  return valid.slice(-MAX_HISTORY_MESSAGES);
}

function clipText(value, maxLen) {
  const cleaned = String(value || "").trim();
  if (!cleaned) return "";
  return cleaned.length <= maxLen ? cleaned : cleaned.slice(0, maxLen).trimEnd();
}

function clipStringList(items, maxItems, maxItemLen) {
  if (!Array.isArray(items)) return [];
  const out = [];
  for (const item of items) {
    const text = clipText(item, maxItemLen);
    if (text) out.push(text);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function buildActiveJdContext(analysis, fallbackFilename = "job-description") {
  if (!analysis || typeof analysis !== "object") return null;
  const filename = clipText(analysis.filename || fallbackFilename || "job-description", 260) || "job-description";
  const req = analysis.requirements && typeof analysis.requirements === "object"
    ? {
        is_job_description: analysis.requirements.is_job_description !== false,
        job_title: clipText(analysis.requirements.job_title, 200),
        responsibilities: clipStringList(analysis.requirements.responsibilities, 25, 450),
        required_skills: clipStringList(analysis.requirements.required_skills, 35, 280),
        preferred_skills: clipStringList(analysis.requirements.preferred_skills, 35, 280),
        experience_requirement: clipText(analysis.requirements.experience_requirement, 400),
        education_requirement: clipText(analysis.requirements.education_requirement, 400),
        other_requirements: clipStringList(analysis.requirements.other_requirements, 25, 450),
      }
    : null;

  const overall = ["strong", "moderate", "limited"].includes(analysis.overall_alignment)
    ? analysis.overall_alignment
    : "limited";

  return {
    filename,
    alignment_score: typeof analysis.alignment_score === "number" ? analysis.alignment_score : null,
    overall_alignment: overall,
    scorable_requirements_count:
      typeof analysis.scorable_requirements_count === "number" && analysis.scorable_requirements_count >= 0
        ? analysis.scorable_requirements_count
        : 0,
    summary: clipText(analysis.summary, 1200),
    strong_matches: clipStringList(analysis.strong_matches, 12, 480),
    partial_matches: clipStringList(analysis.partial_matches, 12, 480),
    gaps: clipStringList(analysis.gaps, 12, 480),
    relevant_projects: clipStringList(analysis.relevant_projects, 10, 280),
    relevant_experience: clipStringList(analysis.relevant_experience, 6, 280),
    requirements: req,
    extracted_text_excerpt: analysis.extracted_text ? clipText(analysis.extracted_text, 4000) : null,
  };
}

export function toPreviousJdSummary(activeJd) {
  if (!activeJd || typeof activeJd !== "object") return null;
  return {
    filename: clipText(activeJd.filename || "job-description", 260) || "job-description",
    job_title: clipText(activeJd.requirements?.job_title || "", 200),
    alignment_score: typeof activeJd.alignment_score === "number" ? activeJd.alignment_score : null,
    overall_alignment: ["strong", "moderate", "limited"].includes(activeJd.overall_alignment)
      ? activeJd.overall_alignment
      : "limited",
    summary: clipText(activeJd.summary, 600),
    gaps: clipStringList(activeJd.gaps, 6, 280),
    required_skills: clipStringList(activeJd.requirements?.required_skills, 15, 280),
  };
}

function formatCompactJDTurnSummary(activeJd) {
  const title = activeJd?.requirements?.job_title || activeJd?.filename || "Job Description";
  const scorePart =
    typeof activeJd?.alignment_score === "number"
      ? `${activeJd.alignment_score}/100 (${activeJd.overall_alignment})`
      : activeJd?.overall_alignment || "analyzed";
  const summaryPart = activeJd?.summary ? ` ${clipText(activeJd.summary, 280)}` : "";
  return `Analyzed JD "${clipText(title, 120)}" (${activeJd?.filename}): JD Alignment ${scorePart}.${summaryPart}`;
}

function formatCompactTurnSnippet(role, content) {
  const prefix = role === "user" ? "User" : "Assistant";
  const singleLine = String(content || "").replace(/\s+/g, " ").trim();
  if (!singleLine) return "";
  const clipped = singleLine.length <= 150 ? singleLine : `${singleLine.slice(0, 147).trimEnd()}...`;
  return `${prefix}: ${clipped}`;
}

export function buildArchivedConversationSummary(entries, maxChars = MAX_CONVERSATION_SUMMARY_CHARS) {
  if (!Array.isArray(entries) || entries.length === 0) return "";
  if (entries.length <= 6) {
    const joined = entries.join("\n");
    return joined.length <= maxChars ? joined : joined.slice(joined.length - maxChars).trimStart();
  }

  // Retain first 2 archived snippets (initial context/preferences) plus most recent entries within cap
  const head = entries.slice(0, 2);
  let used = head.reduce((sum, item) => sum + item.length + 1, 0);
  const tailKept = [];
  for (let i = entries.length - 1; i >= 2; i -= 1) {
    const item = entries[i];
    const cost = item.length + 1;
    if (used + cost > maxChars) break;
    tailKept.push(item);
    used += cost;
  }
  const combined = [...head, ...tailKept.reverse()].join("\n");
  return combined.length <= maxChars ? combined : combined.slice(0, maxChars - 3).trimEnd() + "...";
}

export async function pingBackendHealth(timeoutMs = HEALTH_CHECK_TIMEOUT_MS) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${BACKEND_BASE_URL}/api/health`, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

export async function getAssistantResponse(
  userText,
  history,
  { jdContext = null, conversationSummary = null } = {}
) {
  const safeMessage = String(userText || "").trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);
  const safeHistory = clampConversationHistory(history);

  const payload = {
    message: safeMessage,
    history: safeHistory,
    ...(jdContext ? { jd_context: jdContext } : {}),
    ...(conversationSummary ? { conversation_summary: clipText(conversationSummary, MAX_CONVERSATION_SUMMARY_CHARS) } : {}),
  };

  const response = await fetch(`${BACKEND_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new Error("Invalid response received from backend.");
  }

  if (!response.ok) {
    throw new Error(data?.detail || "Failed to generate AI response.");
  }
  if (!data?.response) {
    throw new Error("AI backend returned an empty response.");
  }
  return data.response;
}

export async function analyzeJobDescription(file, userMessage, requestController) {
  const formData = new FormData();
  formData.append("file", file);
  if (userMessage && userMessage.trim()) {
    formData.append("message", userMessage.trim());
  }

  const timeoutId = setTimeout(() => requestController.abort("timeout"), JD_ANALYSIS_TIMEOUT_MS);

  try {
    const response = await fetch(`${BACKEND_BASE_URL}/api/jd/analyze`, {
      method: "POST",
      body: formData,
      signal: requestController.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      const parseErr = new Error(
        response.ok
          ? "Invalid response received from JD analysis backend."
          : `Unexpected server response (${response.status}). Please try again.`
      );
      parseErr.status = response.status;
      parseErr.retryable = [408, 429, 500, 502, 503, 504].includes(response.status);
      throw parseErr;
    }

    if (!response.ok) {
      const httpErr = new Error(data?.detail || "Failed to analyze the job description.");
      httpErr.status = response.status;
      httpErr.retryable = [408, 429, 500, 502, 503, 504].includes(response.status);
      throw httpErr;
    }
    if (!data) {
      const emptyErr = new Error("JD analysis returned an empty response.");
      emptyErr.status = 502;
      emptyErr.retryable = true;
      throw emptyErr;
    }
    return data;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function formatJDAnalysisMarkdown(analysis) {
  const formatList = (items) => {
    if (!Array.isArray(items) || items.length === 0) return "_None identified._";
    return items.map((item) => `- ${item}`).join("\n");
  };

  const alignment = analysis.overall_alignment
    ? analysis.overall_alignment.charAt(0).toUpperCase() + analysis.overall_alignment.slice(1)
    : "Unknown";

  const scoreLine =
    typeof analysis.alignment_score === "number"
      ? `**JD Alignment:** ${analysis.alignment_score}/100 (${alignment})`
      : `**JD Alignment:** Not scorable (${alignment})`;

  return [
    "## Job Fit Analysis",
    scoreLine,
    "_Estimated alignment based on documented experience and the job requirements._",
    "### Summary",
    analysis.summary,
    "### Strong Matches",
    formatList(analysis.strong_matches),
    "### Partial Matches",
    formatList(analysis.partial_matches),
    "### Important Gaps",
    formatList(analysis.gaps),
    "### Relevant Projects",
    formatList(analysis.relevant_projects),
    "### Internship Experience",
    formatList(analysis.relevant_experience),
  ].join("\n\n");
}

function createJDListSection(title, items, toneClass = "") {
  const section = document.createElement("div");
  section.className = "jd-section";

  const heading = document.createElement("h4");
  heading.className = `jd-section-title ${toneClass}`.trim();
  heading.textContent = title;
  section.appendChild(heading);

  if (!Array.isArray(items) || items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "jd-empty";
    empty.textContent = "None identified.";
    section.appendChild(empty);
    return section;
  }

  const ul = document.createElement("ul");
  ul.className = "jd-list";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = String(item);
    ul.appendChild(li);
  });
  section.appendChild(ul);
  return section;
}

function renderJDAnalysisCard(analysis) {
  const card = document.createElement("div");
  card.className = "jd-result-card";

  const hasScore = typeof analysis.alignment_score === "number";
  const score = hasScore ? Math.max(0, Math.min(100, Math.round(analysis.alignment_score))) : 0;
  const alignmentRaw = String(analysis.overall_alignment || "limited").toLowerCase();
  const alignmentLabel = alignmentRaw.charAt(0).toUpperCase() + alignmentRaw.slice(1);

  const header = document.createElement("div");
  header.className = "jd-score-header";

  const scoreTitleWrap = document.createElement("div");
  const scoreHeading = document.createElement("div");
  scoreHeading.className = "jd-score-value tabular-nums";
  scoreHeading.textContent = hasScore ? `JD Alignment: ${score}/100` : "JD Alignment: Not scorable";
  scoreTitleWrap.appendChild(scoreHeading);

  const badge = document.createElement("span");
  badge.className = `chip ${
    alignmentRaw === "strong" ? "chip--primary" : alignmentRaw === "moderate" ? "chip--warm" : "chip--error"
  }`;
  badge.textContent = `${alignmentLabel} Fit`;

  header.appendChild(scoreTitleWrap);
  header.appendChild(badge);
  card.appendChild(header);

  if (hasScore) {
    const track = document.createElement("div");
    track.className = "jd-progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "JD Alignment Score");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(score));

    const fill = document.createElement("div");
    fill.className = `jd-progress-fill jd-progress-fill--${alignmentRaw}`;
    fill.style.width = "0%";
    track.appendChild(fill);
    card.appendChild(track);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fill.style.width = `${score}%`;
      });
    });
  }

  const disclaimer = document.createElement("p");
  disclaimer.className = "jd-score-note";
  disclaimer.textContent = "Estimated alignment based on documented experience and the job requirements.";
  card.appendChild(disclaimer);

  if (analysis.summary) {
    const summaryEl = document.createElement("p");
    summaryEl.className = "jd-summary";
    summaryEl.textContent = analysis.summary;
    card.appendChild(summaryEl);
  }

  card.appendChild(createJDListSection("Strong Matches", analysis.strong_matches, "jd-title--strong"));
  card.appendChild(createJDListSection("Partial Matches", analysis.partial_matches, "jd-title--partial"));
  card.appendChild(createJDListSection("Important Gaps", analysis.gaps, "jd-title--gap"));
  card.appendChild(createJDListSection("Relevant Projects", analysis.relevant_projects));
  card.appendChild(createJDListSection("Internship Experience", analysis.relevant_experience));

  return card;
}

function renderSafeMarkdownInto(container, markdownText) {
  container.replaceChildren(renderMarkdownFragment(markdownText));
}

function createAssistantAvatarEl(isError = false) {
  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  if (isError) {
    avatar.textContent = "!";
    return avatar;
  }
  const img = document.createElement("img");
  img.src = PROFILE_AVATAR_URL;
  img.alt = "Prajwal";
  img.width = 28;
  img.height = 28;
  img.className = "profile-avatar";
  img.decoding = "async";
  avatar.appendChild(img);
  return avatar;
}

export function createAssistantDrawer(root, { healthMonitor, onBeforeOpen } = {}) {
  const state = {
    isSending: false,
    hasMessages: false,
    attachedFile: null,
    conversationHistory: [],
    archivedTurnSummaries: [],
    activeJdContext: null,
    previousJds: [],
    activeRequestController: null,
    stopRequestedByUser: false,
    backendStatus: healthMonitor?.getState().status || "checking",
    userPinnedToBottom: true,
  };

  function recordConversationExchange(userContent, assistantContent) {
    const cleanUser = clipText(userContent, MAX_CHAT_MESSAGE_LENGTH);
    const cleanAssistant = clipText(assistantContent, MAX_CHAT_MESSAGE_LENGTH);
    if (cleanUser) {
      state.conversationHistory.push({ role: "user", content: cleanUser });
    }
    if (cleanAssistant) {
      state.conversationHistory.push({ role: "assistant", content: cleanAssistant });
    }

    while (state.conversationHistory.length > RECENT_HISTORY_WINDOW) {
      const removed = state.conversationHistory.shift();
      const snippet = formatCompactTurnSnippet(removed.role, removed.content);
      if (snippet) {
        state.archivedTurnSummaries.push(snippet);
      }
    }

    if (state.archivedTurnSummaries.length > 36) {
      state.archivedTurnSummaries = [
        ...state.archivedTurnSummaries.slice(0, 2),
        ...state.archivedTurnSummaries.slice(-34),
      ];
    }
  }

  function buildJdContextPayload() {
    if (!state.activeJdContext && state.previousJds.length === 0) return null;
    return {
      active_jd: state.activeJdContext,
      ...(state.previousJds.length > 0 ? { previous_jds: state.previousJds } : {}),
    };
  }

  let previousFocus = null;
  let savedBodyOverflow = "";

  root.innerHTML = `
    <div id="assistantBackdrop" class="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Prajwal AI Assistant" hidden>
      <aside class="assistant-drawer">
        <header class="assistant-header">
          <div class="flex-wrap-row">
            ${renderProfileAvatar({ size: 32, className: "profile-avatar profile-avatar--sm", alt: "Prajwal" })}
            <div>
              <div class="title-md">Prajwal AI</div>
              <div class="mono-sm text-muted">Grounded Portfolio Assistant &amp; JD Analyzer</div>
            </div>
          </div>
          <div class="flex-wrap-row">
            <button type="button" id="assistantNewChatBtn" class="btn-icon" aria-label="New chat" title="New chat">
              ${icon("plus", 16)}
            </button>
            <button type="button" id="assistantCloseBtn" class="btn-icon" aria-label="Close assistant" title="Close">
              ${icon("x", 16)}
            </button>
          </div>
        </header>

        <div class="assistant-status-bar">
          <span class="mono-sm text-variant">Backend Connection</span>
          <div class="flex-wrap-row">
            <span id="assistantStatusChip" class="chip" role="status" aria-live="polite">
              <span class="status-dot status-dot--inline" aria-hidden="true"></span>
              <span id="assistantStatusLabel">Starting Up…</span>
            </span>
            <button type="button" id="assistantRetryHealthBtn" class="btn btn-secondary btn-sm" hidden>Check Now</button>
          </div>
        </div>

        <div id="assistantNotice" class="assistant-notice" role="status" aria-live="polite">
          <div class="flex-stack-sm" style="gap:6px;">
            <div class="flex-wrap-row" style="gap:8px;">
              <span class="connection-pulse" aria-hidden="true"></span>
              <span id="assistantNoticeTitle" class="mono-sm text-sand-warm">Starting AI backend…</span>
            </div>
            <p id="assistantNoticeText" class="body-sm" style="margin-bottom:0;">
              The AI assistant is starting up. You can continue exploring the portfolio in the meantime.
            </p>
            <div id="assistantProgressTrack" class="assistant-progress" aria-hidden="true">
              <div class="assistant-progress-fill"></div>
            </div>
          </div>
        </div>

        <div class="assistant-body-wrap">
          <div id="assistantBody" class="assistant-body" aria-live="polite" tabindex="0">
            <div id="assistantWelcome" class="assistant-welcome">
              <div class="panel-dim">
                <div class="title-md" style="margin-bottom:4px;">Ask about Prajwal or upload a Job Description</div>
                <p class="body-sm" style="margin-bottom:0;">
                  Grounded in Prajwal's documented profile (powered by a third-party LLM). Attach a PDF, DOCX, or TXT job description to run the JD Analyzer.
                </p>
              </div>
              <div class="flex-stack-sm">
                <button type="button" class="assistant-suggestion" data-prompt="Tell me about Prajwal's internship at DTechAcademy." disabled>
                  Tell me about Prajwal's internship at DTechAcademy.
                </button>
                <button type="button" class="assistant-suggestion" data-prompt="Explain CortexAI's microservices architecture." disabled>
                  Explain CortexAI's microservices architecture.
                </button>
                <button type="button" class="assistant-suggestion" data-prompt="Tell me about WarmBridge and Winter Hacks 2026." disabled>
                  Tell me about WarmBridge and Winter Hacks 2026.
                </button>
                <button type="button" class="assistant-suggestion" data-prompt="What programming languages and backend skills are documented?" disabled>
                  What programming languages and backend skills are documented?
                </button>
              </div>
            </div>
            <div id="assistantMessages" class="flex-stack"></div>
          </div>

          <button type="button" id="assistantJumpLatestBtn" class="assistant-jump-btn" hidden aria-label="Jump to latest message">
            ${icon("arrow-down", 13)}
            <span>Latest</span>
          </button>
        </div>

        <footer class="assistant-footer">
          <div id="assistantAttachmentBar" class="attachment-bar" hidden>
            <div style="min-width:0; flex:1;">
              <div id="assistantAttachmentName" class="body-sm" style="color:var(--on-surface); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></div>
              <div id="assistantAttachmentMeta" class="mono-sm text-muted"></div>
            </div>
            <button type="button" id="assistantRemoveAttachmentBtn" class="btn-icon" aria-label="Remove attachment">
              ${icon("x", 14)}
            </button>
          </div>

          <form id="assistantForm" class="composer-form">
            <button type="button" id="assistantAttachBtn" class="btn-icon" aria-label="Attach job description (PDF, DOCX, TXT)" title="Attach JD" disabled>
              ${icon("paperclip", 16)}
            </button>
            <input type="file" id="assistantFileInput" accept=".pdf,.docx,.txt" hidden disabled />
            <textarea
              id="assistantInput"
              class="composer-textarea"
              rows="1"
              placeholder="The AI assistant is starting up…"
              aria-label="Message Prajwal AI"
              disabled
            ></textarea>
            <button type="button" id="assistantStopBtn" class="btn btn-stop btn-sm" aria-label="Stop generation" hidden>
              <span>Stop</span>
            </button>
            <button type="submit" id="assistantSendBtn" class="btn btn-primary btn-sm" aria-label="Send message" disabled>
              ${icon("arrow-up", 16)}
            </button>
          </form>
        </footer>
      </aside>
    </div>
  `;

  const backdrop = root.querySelector("#assistantBackdrop");
  const drawer = root.querySelector(".assistant-drawer");
  const body = root.querySelector("#assistantBody");
  const welcome = root.querySelector("#assistantWelcome");
  const messagesEl = root.querySelector("#assistantMessages");
  const statusChip = root.querySelector("#assistantStatusChip");
  const statusLabel = root.querySelector("#assistantStatusLabel");
  const retryHealthBtn = root.querySelector("#assistantRetryHealthBtn");
  const noticeEl = root.querySelector("#assistantNotice");
  const noticeTitle = root.querySelector("#assistantNoticeTitle");
  const noticeText = root.querySelector("#assistantNoticeText");
  const progressTrack = root.querySelector("#assistantProgressTrack");
  const jumpLatestBtn = root.querySelector("#assistantJumpLatestBtn");
  const form = root.querySelector("#assistantForm");
  const input = root.querySelector("#assistantInput");
  const sendBtn = root.querySelector("#assistantSendBtn");
  const stopBtn = root.querySelector("#assistantStopBtn");
  const attachBtn = root.querySelector("#assistantAttachBtn");
  const fileInput = root.querySelector("#assistantFileInput");
  const attachmentBar = root.querySelector("#assistantAttachmentBar");
  const attachmentName = root.querySelector("#assistantAttachmentName");
  const attachmentMeta = root.querySelector("#assistantAttachmentMeta");
  const suggestionBtns = root.querySelectorAll(".assistant-suggestion");

  function isBackendReady() {
    return healthMonitor ? healthMonitor.isReady() : state.backendStatus === "ready";
  }

  function updateScrollHelpers() {
    const distanceFromBottom = body.scrollHeight - body.scrollTop - body.clientHeight;
    state.userPinnedToBottom = distanceFromBottom <= 56;
    const canScroll = body.scrollHeight > body.clientHeight + 24;
    jumpLatestBtn.hidden = !state.hasMessages || !canScroll || state.userPinnedToBottom;
  }

  function scrollToBottom({ force = false, smooth = false } = {}) {
    if (!force && !state.userPinnedToBottom) {
      updateScrollHelpers();
      return;
    }
    state.userPinnedToBottom = true;
    const prefersReduced =
      document.documentElement.getAttribute("data-motion") === "reduced" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    body.scrollTo({
      top: body.scrollHeight,
      behavior: smooth && !prefersReduced ? "smooth" : "auto",
    });
    jumpLatestBtn.hidden = true;
  }

  function syncReadinessControls() {
    const ready = isBackendReady();
    const hasText = input.value.trim().length > 0;
    const hasFile = Boolean(state.attachedFile);
    const controlsEnabled = ready && !state.isSending;

    input.disabled = !controlsEnabled;
    input.placeholder = ready
      ? "Ask Prajwal AI or attach a JD…"
      : "AI assistant is starting up…";
    form.classList.toggle("is-disabled", !controlsEnabled);

    sendBtn.hidden = state.isSending;
    sendBtn.disabled = !controlsEnabled || (!hasText && !hasFile);
    stopBtn.hidden = !state.isSending;
    attachBtn.disabled = !controlsEnabled;
    fileInput.disabled = !controlsEnabled;

    suggestionBtns.forEach((btn) => {
      btn.disabled = !controlsEnabled;
    });

    root.querySelectorAll("[data-retry-request='true']").forEach((btn) => {
      btn.disabled = !controlsEnabled;
    });
  }

  function applyStatusUI(mode) {
    state.backendStatus = mode;

    if (mode === "checking" || mode === "starting") {
      statusChip.className = "chip chip--warm";
      statusLabel.textContent = mode === "checking" ? "Checking…" : "Starting Up…";
      retryHealthBtn.hidden = mode === "checking";
      noticeTitle.textContent = "Connecting to AI backend…";
      noticeText.textContent =
        "The AI assistant is starting up. You can continue exploring the portfolio in the meantime.";
      progressTrack.hidden = false;
      noticeEl.hidden = false;
    } else if (mode === "unavailable") {
      statusChip.className = "chip chip--warm";
      statusLabel.textContent = "Reconnecting…";
      retryHealthBtn.hidden = false;
      noticeTitle.textContent = "Backend temporarily unreachable — retrying automatically";
      noticeText.textContent =
        "The AI assistant is starting up or temporarily unreachable. You can continue exploring the portfolio in the meantime.";
      progressTrack.hidden = false;
      noticeEl.hidden = false;
    } else if (mode === "ready") {
      statusChip.className = "chip chip--primary";
      statusLabel.textContent = "Ready";
      retryHealthBtn.hidden = true;
      noticeEl.hidden = true;
    } else if (mode === "streaming") {
      statusChip.className = "chip chip--primary";
      statusLabel.textContent = "Streaming…";
      retryHealthBtn.hidden = true;
      noticeEl.hidden = true;
    } else if (mode === "analyzing") {
      statusChip.className = "chip chip--primary";
      statusLabel.textContent = "Analyzing JD…";
      retryHealthBtn.hidden = true;
      noticeEl.hidden = true;
    } else if (mode === "error") {
      statusChip.className = "chip chip--error";
      statusLabel.textContent = "Request Failed";
      retryHealthBtn.hidden = false;
    }

    syncReadinessControls();
  }

  if (healthMonitor) {
    healthMonitor.subscribe((snap) => {
      if (!state.isSending) {
        applyStatusUI(snap.status);
      } else {
        // Never interrupt or overwrite active streaming/analysis UI mid-request
        syncReadinessControls();
      }
    });
  }

  function clearAttachment() {
    state.attachedFile = null;
    fileInput.value = "";
    attachmentBar.hidden = true;
    syncReadinessControls();
  }

  function attachCopyButton(wrapEl, textToCopy) {
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-secondary btn-sm";
    copyBtn.style.alignSelf = "flex-start";
    copyBtn.innerHTML = `${icon("copy", 12)} <span>Copy</span>`;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(textToCopy);
        copyBtn.innerHTML = `${icon("check", 12)} <span>Copied</span>`;
        setTimeout(() => {
          copyBtn.innerHTML = `${icon("copy", 12)} <span>Copy</span>`;
        }, 1600);
      } catch {}
    });
    wrapEl.appendChild(copyBtn);
  }

  function appendMessage(role, content, { statusNote = "", jdAnalysis = null } = {}) {
    if (!state.hasMessages) {
      state.hasMessages = true;
      welcome.hidden = true;
    }

    const row = document.createElement("div");
    row.className = role === "user" ? "msg-row msg-row--user msg-enter" : "msg-row msg-enter";

    if (role === "user") {
      const bubble = document.createElement("div");
      bubble.className = "msg-user-bubble";
      bubble.textContent = content;
      row.appendChild(bubble);
    } else {
      const avatar = createAssistantAvatarEl(false);

      const wrap = document.createElement("div");
      wrap.className = "msg-bot-wrap";

      const contentEl = document.createElement("div");
      contentEl.className = "msg-bot-content";
      if (jdAnalysis) {
        contentEl.appendChild(renderJDAnalysisCard(jdAnalysis));
      } else {
        renderSafeMarkdownInto(contentEl, content);
      }
      wrap.appendChild(contentEl);

      if (statusNote) {
        const noteEl = document.createElement("div");
        noteEl.className = "msg-status-note mono-sm";
        noteEl.textContent = statusNote;
        wrap.appendChild(noteEl);
      }

      attachCopyButton(wrap, content);
      row.appendChild(avatar);
      row.appendChild(wrap);
    }

    messagesEl.appendChild(row);
    if (jdAnalysis) {
      row.scrollIntoView({ block: "start", behavior: "smooth" });
      updateScrollHelpers();
    } else {
      scrollToBottom({ force: role === "user" });
    }
    return row;
  }

  function appendErrorMessage(messageText, retryPayload = null) {
    if (!state.hasMessages) {
      state.hasMessages = true;
      welcome.hidden = true;
    }

    const row = document.createElement("div");
    row.className = "msg-row msg-enter";

    const avatar = createAssistantAvatarEl(true);

    const wrap = document.createElement("div");
    wrap.className = "msg-bot-wrap";

    const card = document.createElement("div");
    card.className = "msg-error-card";

    const msgP = document.createElement("p");
    msgP.className = "body-sm";
    msgP.style.marginBottom = "0";
    msgP.style.color = "var(--on-surface)";
    msgP.textContent = messageText;
    card.appendChild(msgP);

    if (retryPayload && !retryPayload.attachedFile) {
      const actions = document.createElement("div");
      actions.className = "flex-wrap-row";
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "btn btn-primary btn-sm";
      retryBtn.dataset.retryRequest = "true";
      retryBtn.disabled = !isBackendReady() || state.isSending;
      retryBtn.textContent = "Retry Request";
      retryBtn.addEventListener("click", () => {
        if (!isBackendReady() || state.isSending) return;
        input.value = retryPayload.text;
        syncReadinessControls();
        sendMessage({ retryFromButton: true });
      });
      actions.appendChild(retryBtn);
      card.appendChild(actions);
    } else if (retryPayload && retryPayload.attachedFile) {
      const actions = document.createElement("div");
      actions.className = "flex-wrap-row";
      const retryJdBtn = document.createElement("button");
      retryJdBtn.type = "button";
      retryJdBtn.className = "btn btn-primary btn-sm";
      retryJdBtn.dataset.retryRequest = "true";
      retryJdBtn.disabled = !isBackendReady() || state.isSending;
      retryJdBtn.textContent = "Retry JD Analysis";
      retryJdBtn.addEventListener("click", () => {
        if (!isBackendReady() || state.isSending) return;
        state.attachedFile = retryPayload.attachedFile;
        attachmentName.textContent = retryPayload.attachedFile.name;
        attachmentMeta.textContent = `${retryPayload.attachedFile.extension.replace(".", "").toUpperCase()} • Ready for JD Analysis`;
        attachmentBar.hidden = false;
        input.value = retryPayload.text;
        syncReadinessControls();
        sendMessage({ retryFromButton: true });
      });
      actions.appendChild(retryJdBtn);
      card.appendChild(actions);
    }

    wrap.appendChild(card);
    row.appendChild(avatar);
    row.appendChild(wrap);
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function addThinking(label = "") {
    if (!state.hasMessages) {
      state.hasMessages = true;
      welcome.hidden = true;
    }
    const row = document.createElement("div");
    row.className = "msg-row msg-enter";
    const safeLabel = label
      ? `<div class="mono-sm text-muted" style="margin-top:6px;">${escapeHtml(label)}</div>`
      : "";
    row.innerHTML = `
      <div class="msg-avatar"><img src="${PROFILE_AVATAR_URL}" alt="Prajwal" width="28" height="28" class="profile-avatar" decoding="async" /></div>
      <div class="msg-bot-wrap">
        <div class="msg-bot-content">
          <div class="thinking-dots" aria-label="Thinking"><span></span><span></span><span></span></div>
          ${safeLabel}
        </div>
      </div>
    `;
    messagesEl.appendChild(row);
    scrollToBottom({ force: true });
    return row;
  }

  function createStreamingBotBubble() {
    const row = document.createElement("div");
    row.className = "msg-row msg-enter";
    const avatar = createAssistantAvatarEl(false);
    const wrap = document.createElement("div");
    wrap.className = "msg-bot-wrap";
    const contentEl = document.createElement("div");
    contentEl.className = "msg-bot-content";
    wrap.appendChild(contentEl);
    row.appendChild(avatar);
    row.appendChild(wrap);
    messagesEl.appendChild(row);
    return { row, wrap, contentEl };
  }

  function stopGeneration() {
    if (!state.isSending || !state.activeRequestController) return;
    state.stopRequestedByUser = true;
    state.activeRequestController.abort("user-stop");
  }

  async function sendMessage({ retryFromButton = false } = {}) {
    if (!isBackendReady() || state.isSending) return;

    const text = input.value.trim();
    const attachedMeta = state.attachedFile ? { ...state.attachedFile } : null;
    const attachedFile = attachedMeta?.file || null;
    if (!text && !attachedFile) return;

    if (!attachedFile && text.length > MAX_CHAT_MESSAGE_LENGTH) {
      showToastError(`Message is too long. Maximum length is ${MAX_CHAT_MESSAGE_LENGTH} characters.`);
      return;
    }
    if (attachedFile && text.length > MAX_RECRUITER_MESSAGE_LENGTH) {
      showToastError(`Recruiter instruction is too long. Maximum length is ${MAX_RECRUITER_MESSAGE_LENGTH} characters.`);
      return;
    }

    state.isSending = true;
    state.stopRequestedByUser = false;
    state.userPinnedToBottom = true;

    const displayMsg = attachedFile
      ? text
        ? `${text}\n\nAttachment: ${attachedFile.name}`
        : `Analyze this job description: ${attachedFile.name}`
      : text;

    if (!retryFromButton) {
      appendMessage("user", displayMsg);
    }

    clearAttachment();
    input.value = "";
    input.style.height = "auto";
    syncReadinessControls();
    applyStatusUI(attachedFile ? "analyzing" : "streaming");

    const controller = new AbortController();
    state.activeRequestController = controller;
    const thinking = addThinking(
      attachedFile ? "Analyzing job description against Prajwal's profile…" : ""
    );

    if (attachedFile) {
      try {
        const analysis = await analyzeJobDescription(attachedFile, text, controller);
        thinking.remove();
        if (state.activeJdContext) {
          const priorSummary = toPreviousJdSummary(state.activeJdContext);
          if (priorSummary) {
            state.previousJds = [...state.previousJds, priorSummary].slice(-MAX_PREVIOUS_JDS);
          }
        }
        state.activeJdContext = buildActiveJdContext(analysis, attachedFile.name);
        recordConversationExchange(displayMsg, formatCompactJDTurnSummary(state.activeJdContext));
        appendMessage("assistant", formatJDAnalysisMarkdown(analysis), { jdAnalysis: analysis });
        applyStatusUI(healthMonitor?.getState().status || "ready");
      } catch (error) {
        if (state.activeRequestController === controller) {
          thinking.remove();
          if (state.stopRequestedByUser) {
            appendErrorMessage("JD analysis was stopped before completion.", {
              text,
              attachedFile: attachedMeta,
            });
            applyStatusUI(healthMonitor?.getState().status || "ready");
          } else if (error?.name === "AbortError") {
            appendErrorMessage(
              "The JD analysis request timed out. You can retry with the attached file.",
              { text, attachedFile: attachedMeta }
            );
            applyStatusUI("error");
          } else if (error instanceof TypeError) {
            appendErrorMessage(
              "Could not reach the AI backend for JD analysis. Connection checks will resume automatically.",
              { text, attachedFile: attachedMeta }
            );
            healthMonitor?.checkNow();
            applyStatusUI("unavailable");
          } else if (error?.retryable === false) {
            appendErrorMessage(
              error.message || "The uploaded file could not be analyzed as a valid job description."
            );
            applyStatusUI(healthMonitor?.getState().status || "ready");
          } else {
            const msg = error?.message || "I couldn't analyze this job description right now.";
            appendErrorMessage(msg, { text, attachedFile: attachedMeta });
            applyStatusUI("error");
          }
        }
      } finally {
        if (state.activeRequestController === controller) {
          state.activeRequestController = null;
          state.isSending = false;
          state.stopRequestedByUser = false;
          syncReadinessControls();
        }
      }
      return;
    }

    const historyForRequest = clampConversationHistory(state.conversationHistory);
    const jdContextForRequest = buildJdContextPayload();
    const summaryForRequest = buildArchivedConversationSummary(state.archivedTurnSummaries);
    let streamTimeoutId = null;
    const resetStreamTimeout = () => {
      clearTimeout(streamTimeoutId);
      streamTimeoutId = setTimeout(() => controller.abort("timeout"), CHAT_STREAM_TIMEOUT_MS);
    };

    let fullResponse = "";
    let bubble = null;

    try {
      resetStreamTimeout();
      const response = await fetch(`${BACKEND_BASE_URL}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          history: historyForRequest,
          ...(jdContextForRequest ? { jd_context: jdContextForRequest } : {}),
          ...(summaryForRequest ? { conversation_summary: summaryForRequest } : {}),
        }),
      });

      if (!response.ok) {
        let message = "Failed to generate AI response.";
        try {
          const data = await response.json();
          if (data?.detail) message = String(data.detail);
        } catch {}
        throw new Error(message);
      }
      if (!response.body) throw new Error("Streaming is not supported by this browser.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        resetStreamTimeout();
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        fullResponse += chunk;
        if (!bubble) {
          thinking.remove();
          bubble = createStreamingBotBubble();
        }
        renderSafeMarkdownInto(bubble.contentEl, fullResponse);
        scrollToBottom();
      }

      const finalChunk = decoder.decode();
      if (finalChunk) {
        fullResponse += finalChunk;
        if (!bubble) {
          thinking.remove();
          bubble = createStreamingBotBubble();
        }
        renderSafeMarkdownInto(bubble.contentEl, fullResponse);
        scrollToBottom();
      }

      const trimmed = fullResponse.trim();
      if (!trimmed) {
        if (bubble) bubble.row.remove();
        throw new Error("AI backend returned an empty response.");
      }

      if (trimmed.endsWith(STREAM_INTERRUPTION_SUFFIX)) {
        const cleanPrefix = trimmed.slice(0, -STREAM_INTERRUPTION_SUFFIX.length).trim();
        if (bubble) {
          if (cleanPrefix) {
            renderSafeMarkdownInto(bubble.contentEl, cleanPrefix);
            const interruptedNote = document.createElement("div");
            interruptedNote.className = "msg-status-note mono-sm";
            interruptedNote.textContent = "Stream interrupted before completion.";
            bubble.wrap.appendChild(interruptedNote);
          } else {
            bubble.row.remove();
          }
        }
        appendErrorMessage("The AI response stream was interrupted mid-generation. Please try again.", {
          text,
          attachedFile: null,
        });
        applyStatusUI("error");
        return;
      }

      if (bubble) {
        attachCopyButton(bubble.wrap, fullResponse);
      }
      recordConversationExchange(text, fullResponse);
      applyStatusUI(healthMonitor?.getState().status || "ready");
    } catch (error) {
      if (state.activeRequestController !== controller) {
        thinking.remove();
        return;
      }

      thinking.remove();

      if (state.stopRequestedByUser) {
        if (bubble && fullResponse.trim()) {
          const noteEl = document.createElement("div");
          noteEl.className = "msg-status-note mono-sm";
          noteEl.textContent = "Generation stopped by user.";
          bubble.wrap.appendChild(noteEl);
          attachCopyButton(bubble.wrap, fullResponse);
        } else {
          if (bubble) bubble.row.remove();
          appendErrorMessage("Response generation stopped.", { text, attachedFile: null });
        }
        applyStatusUI(healthMonitor?.getState().status || "ready");
        return;
      }

      if (bubble && !fullResponse.trim()) {
        bubble.row.remove();
      } else if (bubble && fullResponse.trim()) {
        const partialNote = document.createElement("div");
        partialNote.className = "msg-status-note mono-sm";
        partialNote.textContent = "Connection interrupted mid-stream.";
        bubble.wrap.appendChild(partialNote);
      }

      if (error instanceof TypeError) {
        healthMonitor?.checkNow();
      }

      const errorMessage =
        error?.name === "AbortError"
          ? "The AI response timed out. Please try again."
          : error?.message || "I couldn't reach the AI backend right now. Please try again.";
      appendErrorMessage(errorMessage, { text, attachedFile: null });
      applyStatusUI(error instanceof TypeError ? "unavailable" : "error");
    } finally {
      clearTimeout(streamTimeoutId);
      if (state.activeRequestController === controller) {
        state.activeRequestController = null;
        state.isSending = false;
        state.stopRequestedByUser = false;
        syncReadinessControls();
      }
    }
  }

  function resetChat() {
    if (state.activeRequestController) {
      const stale = state.activeRequestController;
      state.activeRequestController = null;
      stale.abort("new-chat");
    }
    state.isSending = false;
    state.stopRequestedByUser = false;
    state.hasMessages = false;
    state.conversationHistory = [];
    state.archivedTurnSummaries = [];
    state.activeJdContext = null;
    state.previousJds = [];
    state.userPinnedToBottom = true;
    messagesEl.replaceChildren();
    welcome.hidden = false;
    jumpLatestBtn.hidden = true;
    clearAttachment();
    input.value = "";
    input.style.height = "auto";
    applyStatusUI(healthMonitor?.getState().status || "checking");
    healthMonitor?.checkNow();
    if (isBackendReady()) {
      input.focus();
    }
  }

  function getFocusableElements() {
    return Array.from(
      drawer.querySelectorAll('button:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function open(prefillPrompt = "") {
    const wasClosed = backdrop.hidden;
    if (wasClosed) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      onBeforeOpen?.();
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add("is-open"));
      healthMonitor?.setDrawerOpen(true);
    }
    if (prefillPrompt) {
      input.value = prefillPrompt;
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
    }
    syncReadinessControls();
    requestAnimationFrame(() => {
      if (isBackendReady()) {
        input.focus();
      } else {
        root.querySelector("#assistantCloseBtn")?.focus();
      }
    });
  }

  function close({ restoreFocus = true } = {}) {
    if (backdrop.hidden) return;
    backdrop.classList.remove("is-open");
    backdrop.hidden = true;
    healthMonitor?.setDrawerOpen(false);
    document.body.style.overflow = savedBodyOverflow;
    if (restoreFocus && previousFocus && document.contains(previousFocus)) {
      previousFocus.focus();
    }
    previousFocus = null;
  }

  body.addEventListener("scroll", updateScrollHelpers, { passive: true });
  jumpLatestBtn.addEventListener("click", () => scrollToBottom({ force: true, smooth: true }));

  root.querySelector("#assistantCloseBtn").addEventListener("click", () => close({ restoreFocus: true }));
  root.querySelector("#assistantNewChatBtn").addEventListener("click", resetChat);
  retryHealthBtn.addEventListener("click", () => healthMonitor?.checkNow({ manual: true }));
  stopBtn.addEventListener("click", stopGeneration);

  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) close({ restoreFocus: true });
  });

  document.addEventListener("keydown", (event) => {
    if (backdrop.hidden) return;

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

  attachBtn.addEventListener("click", () => {
    if (!isBackendReady() || state.isSending) return;
    fileInput.click();
  });
  root.querySelector("#assistantRemoveAttachmentBtn").addEventListener("click", clearAttachment);

  fileInput.addEventListener("change", (event) => {
    if (!isBackendReady() || state.isSending) {
      fileInput.value = "";
      return;
    }
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = `.${file.name.split(".").pop().toLowerCase()}`;
    if (!ACCEPTED_FILE_TYPES.includes(ext)) {
      showToastError(`Unsupported file type. Please attach a ${ACCEPTED_FILE_TYPES.join(", ")} file.`);
      clearAttachment();
      return;
    }
    if (file.size === 0) {
      showToastError("The selected file is empty.");
      clearAttachment();
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      showToastError("File is too large. Maximum size is 10 MB.");
      clearAttachment();
      return;
    }
    state.attachedFile = { file, name: file.name, extension: ext };
    attachmentName.textContent = file.name;
    attachmentMeta.textContent = `${ext.replace(".", "").toUpperCase()} • Ready for JD Analysis`;
    attachmentBar.hidden = false;
    fileInput.value = "";
    syncReadinessControls();
  });

  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
    syncReadinessControls();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!isBackendReady() || state.isSending) return;
      sendMessage();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!isBackendReady() || state.isSending) return;
    sendMessage();
  });

  suggestionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!isBackendReady() || state.isSending) return;
      input.value = btn.getAttribute("data-prompt") || "";
      syncReadinessControls();
      sendMessage();
    });
  });

  applyStatusUI(state.backendStatus);

  return {
    open,
    close: (opts) => close(opts),
    resetChat,
    isOpen: () => !backdrop.hidden,
    isBackendReady,
  };
}
