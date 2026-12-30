// Safe DOM-based Markdown renderer for untrusted user and model-generated content.
// Builds DOM nodes with textContent and validated URL protocols (never innerHTML).

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export function sanitizeHref(rawUrl) {
  const candidate = String(rawUrl || "").trim();
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate, window.location.origin);
    if (!SAFE_URL_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

function formatLinkLabel(label, rawUrl) {
  const trimmed = String(label || "").trim();
  if (trimmed && trimmed !== rawUrl && !/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    if (host.includes("linkedin.com")) return "LinkedIn";
    if (host.includes("github.com")) return "GitHub";
    if (host.includes("leetcode.com")) return "LeetCode";
    return host || "Open Link";
  } catch {
    return "Open Link";
  }
}

function createAnchor(href, label) {
  const anchor = document.createElement("a");
  anchor.setAttribute("href", href);
  if (!href.startsWith("mailto:") && !href.startsWith("tel:")) {
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
  }
  anchor.textContent = label;
  return anchor;
}

const INLINE_TOKEN_RE =
  /`([^`]+)`|\[([^\]]+)\]\(([^\s)]+)\)|(https?:\/\/[^\s<]+)|(?<![\w.-])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})(?![\w.-])|\*\*([^*]+)\*\*|(?<!\*)\*([^*]+)\*(?!\*)|(?<![\w])_([^_]+)_(?![\w])/;

export function renderInlineFragment(text) {
  const fragment = document.createDocumentFragment();
  let remaining = String(text || "");

  while (remaining.length > 0) {
    const match = INLINE_TOKEN_RE.exec(remaining);
    if (!match) {
      fragment.appendChild(document.createTextNode(remaining));
      break;
    }

    if (match.index > 0) {
      fragment.appendChild(document.createTextNode(remaining.slice(0, match.index)));
    }

    const [
      fullMatch,
      inlineCode,
      mdLabel,
      mdUrl,
      rawUrl,
      emailAddr,
      boldText,
      italicStar,
      italicUnderscore,
    ] = match;

    if (inlineCode !== undefined) {
      const codeEl = document.createElement("code");
      codeEl.textContent = inlineCode;
      fragment.appendChild(codeEl);
    } else if (mdLabel !== undefined && mdUrl !== undefined) {
      const safeHref = sanitizeHref(mdUrl);
      if (safeHref) {
        fragment.appendChild(createAnchor(safeHref, formatLinkLabel(mdLabel, mdUrl)));
      } else {
        fragment.appendChild(document.createTextNode(mdLabel));
      }
    } else if (rawUrl !== undefined) {
      const trailingMatch = rawUrl.match(/[.,!?;:)\]]+$/);
      const trailing = trailingMatch ? trailingMatch[0] : "";
      const cleanRaw = trailing ? rawUrl.slice(0, -trailing.length) : rawUrl;
      const safeHref = sanitizeHref(cleanRaw);
      if (safeHref) {
        fragment.appendChild(createAnchor(safeHref, cleanRaw));
      } else {
        fragment.appendChild(document.createTextNode(cleanRaw));
      }
      if (trailing) {
        fragment.appendChild(document.createTextNode(trailing));
      }
    } else if (emailAddr !== undefined) {
      fragment.appendChild(createAnchor(`mailto:${emailAddr}`, emailAddr));
    } else if (boldText !== undefined) {
      const strong = document.createElement("strong");
      strong.appendChild(renderInlineFragment(boldText));
      fragment.appendChild(strong);
    } else if (italicStar !== undefined || italicUnderscore !== undefined) {
      const em = document.createElement("em");
      em.appendChild(renderInlineFragment(italicStar ?? italicUnderscore));
      fragment.appendChild(em);
    } else {
      fragment.appendChild(document.createTextNode(fullMatch));
    }

    remaining = remaining.slice(match.index + fullMatch.length);
  }

  return fragment;
}

const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/;
const HORIZONTAL_RULE_RE = /^\s*(?:[-*_]){3,}\s*$/;

function splitTableRow(line) {
  let trimmed = String(line || "").trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function buildCompactTableList(headerLine, bodyLines) {
  const headers = splitTableRow(headerLine);
  const ul = document.createElement("ul");

  for (const rowLine of bodyLines) {
    const cells = splitTableRow(rowLine);
    const li = document.createElement("li");
    const pairs = [];
    for (let i = 0; i < cells.length; i += 1) {
      const value = cells[i];
      if (!value) continue;
      const header = headers[i];
      if (header && !HORIZONTAL_RULE_RE.test(header)) {
        pairs.push(`${header}: ${value}`);
      } else {
        pairs.push(value);
      }
    }
    if (pairs.length) {
      li.appendChild(renderInlineFragment(pairs.join(" — ")));
      ul.appendChild(li);
    }
  }
  return ul;
}

export function renderMarkdownFragment(md) {
  const fragment = document.createDocumentFragment();
  const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");

  let inCodeBlock = false;
  let codeBuffer = [];
  let activeList = null;
  let activeListType = null;

  const flushList = () => {
    if (activeList) {
      fragment.appendChild(activeList);
      activeList = null;
      activeListType = null;
    }
  };

  const flushCodeBlock = () => {
    const pre = document.createElement("pre");
    const code = document.createElement("code");
    code.textContent = codeBuffer.join("\n");
    pre.appendChild(code);
    fragment.appendChild(pre);
    codeBuffer = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (line.trim().startsWith("```")) {
      if (inCodeBlock) {
        flushCodeBlock();
        inCodeBlock = false;
      } else {
        flushList();
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    if (!line.trim() || HORIZONTAL_RULE_RE.test(line)) {
      flushList();
      continue;
    }

    // Safely convert unexpected Markdown tables into compact readable lists
    if (line.includes("|") && i + 1 < lines.length && TABLE_SEPARATOR_RE.test(lines[i + 1])) {
      flushList();
      const headerLine = line;
      const bodyLines = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim() && lines[j].includes("|")) {
        bodyLines.push(lines[j]);
        j += 1;
      }
      if (bodyLines.length) {
        fragment.appendChild(buildCompactTableList(headerLine, bodyLines));
      }
      i = j - 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.*)/);
    if (headingMatch) {
      flushList();
      const level = headingMatch[1].length;
      const heading = document.createElement(`h${level}`);
      heading.appendChild(renderInlineFragment(headingMatch[2]));
      fragment.appendChild(heading);
      continue;
    }

    const ulMatch = line.match(/^[-*]\s+(.*)/);
    if (ulMatch) {
      if (activeListType !== "ul") {
        flushList();
        activeList = document.createElement("ul");
        activeListType = "ul";
      }
      const li = document.createElement("li");
      li.appendChild(renderInlineFragment(ulMatch[1]));
      activeList.appendChild(li);
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)/);
    if (olMatch) {
      if (activeListType !== "ol") {
        flushList();
        activeList = document.createElement("ol");
        activeListType = "ol";
      }
      const li = document.createElement("li");
      li.appendChild(renderInlineFragment(olMatch[1]));
      activeList.appendChild(li);
      continue;
    }

    flushList();
    const p = document.createElement("p");
    p.appendChild(renderInlineFragment(line));
    fragment.appendChild(p);
  }

  flushList();
  if (inCodeBlock && codeBuffer.length) {
    flushCodeBlock();
  }

  return fragment;
}
