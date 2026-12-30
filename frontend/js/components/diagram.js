// Reusable interactive architecture topology diagram and live inspector component

import { escapeHtml, icon } from "./ui.js";

export function renderInteractiveArchitecture({
  idPrefix,
  rows,
  defaultNodeId,
  inspectorMetaLabel = "CONNECTED RELATIONSHIPS",
  extraMetaHtml = "",
}) {
  const nodesById = new Map();
  rows.forEach((row) => {
    (row.nodes || []).forEach((node) => {
      nodesById.set(node.id, node);
    });
  });

  const initialNode = nodesById.get(defaultNodeId) || nodesById.values().next().value;

  const canvasHtml = rows
    .map((row) => {
      if (row.type === "arrow") {
        return `
          <div class="arch-arrow" aria-hidden="true">
            <span class="arch-connector-track"><span class="arch-connector-dot"></span></span>
            ${icon("arrow-down", 15)}
          </div>
        `;
      }

      const rowClass = `arch-row arch-row--${row.type || "stack"}`;
      const nodesHtml = (row.nodes || [])
        .map((node) => {
          const isSelected = node.id === initialNode?.id;
          const toneClass = node.tone ? ` arch-node--${node.tone}` : "";
          return `
            <button
              type="button"
              class="arch-node${toneClass}${isSelected ? " is-selected" : ""}"
              data-arch-group="${escapeHtml(idPrefix)}"
              data-arch-node="${escapeHtml(node.id)}"
              aria-pressed="${isSelected ? "true" : "false"}"
            >
              <span class="arch-node-tag">${escapeHtml(node.tag)}</span>
              <span class="arch-node-label">${escapeHtml(node.label)}</span>
            </button>
          `;
        })
        .join("");

      return `<div class="${rowClass}">${nodesHtml}</div>`;
    })
    .join("");

  const html = `
    <div class="grid-12" style="align-items:stretch;">
      <div class="col-span-7 arch-canvas" data-ambient-pause role="group" aria-label="Interactive system components">
        ${canvasHtml}
      </div>

      <aside class="col-span-5 arch-inspector" aria-live="polite">
        <div class="flex-wrap-row" style="justify-content:space-between;">
          <span id="${escapeHtml(idPrefix)}Eyebrow" class="eyebrow">${escapeHtml(initialNode?.eyebrow || "")}</span>
          <span class="mono-sm text-primary-bright" aria-hidden="true">${icon("terminal", 14)}</span>
        </div>

        <h3 id="${escapeHtml(idPrefix)}Title" class="headline-md">${escapeHtml(initialNode?.title || "")}</h3>
        <p id="${escapeHtml(idPrefix)}Desc" class="body-sm" style="margin-bottom:0;">
          ${escapeHtml(initialNode?.description || "")}
        </p>

        <div class="arch-inspector-meta flex-stack-sm">
          <span id="${escapeHtml(idPrefix)}MetaLabel" class="mono-sm text-sand-warm">
            ${escapeHtml(initialNode?.metaLabel || inspectorMetaLabel)}
          </span>
          <p id="${escapeHtml(idPrefix)}Meta" class="mono-sm text-muted" style="margin-bottom:0; line-height:1.5;">
            ${escapeHtml(initialNode?.meta || "")}
          </p>
          ${extraMetaHtml}
        </div>
      </aside>
    </div>
  `;

  function bind(container) {
    const buttons = Array.from(container.querySelectorAll(`[data-arch-group="${idPrefix}"]`));
    const inspectorEl = container.querySelector(".arch-inspector");
    const eyebrowEl = container.querySelector(`#${idPrefix}Eyebrow`);
    const titleEl = container.querySelector(`#${idPrefix}Title`);
    const descEl = container.querySelector(`#${idPrefix}Desc`);
    const metaLabelEl = container.querySelector(`#${idPrefix}MetaLabel`);
    const metaEl = container.querySelector(`#${idPrefix}Meta`);

    function selectNode(nodeId) {
      const node = nodesById.get(nodeId);
      if (!node) return;

      buttons.forEach((btn) => {
        const active = btn.getAttribute("data-arch-node") === nodeId;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (eyebrowEl) eyebrowEl.textContent = node.eyebrow || "";
      if (titleEl) titleEl.textContent = node.title || "";
      if (descEl) descEl.textContent = node.description || "";
      if (metaLabelEl) metaLabelEl.textContent = node.metaLabel || inspectorMetaLabel;
      if (metaEl) metaEl.textContent = node.meta || "";

      if (inspectorEl) {
        inspectorEl.classList.remove("is-updating");
        void inspectorEl.offsetWidth;
        inspectorEl.classList.add("is-updating");
      }
    }

    buttons.forEach((btn, index) => {
      btn.addEventListener("click", () => {
        selectNode(btn.getAttribute("data-arch-node"));
      });
      btn.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          const next = buttons[(index + 1) % buttons.length];
          next?.focus();
          selectNode(next?.getAttribute("data-arch-node"));
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          const prev = buttons[(index - 1 + buttons.length) % buttons.length];
          prev?.focus();
          selectNode(prev?.getAttribute("data-arch-node"));
        }
      });
    });
  }

  return { html, bind };
}
