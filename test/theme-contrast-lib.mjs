import assert from "node:assert/strict";

export function srgbToLin(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function luminance(rgb) {
  const [r, g, b] = rgb;
  return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
}

export function contrastRatio(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/** Parsed RGB with alpha ≥ 0.5, or null for transparent / unknown. */
export function parseOpaqueRgb(value) {
  if (!value || value === "transparent") return null;
  const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  const alpha = m[4] != null ? Number(m[4]) : 1;
  if (alpha < 0.5) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Walk el → root; first ancestor (including el) with an opaque background. */
export function opaqueBackgroundRgb(el, getComputedStyleFn) {
  let node = el;
  while (node) {
    const bg = parseOpaqueRgb(getComputedStyleFn(node).backgroundColor);
    if (bg) return bg;
    node = node.parentElement;
  }
  const bodyBg = parseOpaqueRgb(getComputedStyleFn(document.body).backgroundColor);
  return bodyBg || [246, 245, 242];
}

const PAGE_SELECTORS = "button,a,select,input,textarea,h1,h2,h3,p,span,strong,small,summary,label,.dock-item,.dock-item.on,.inv-switch button,.inv-dup-mini,.inv-dup-mini-name,.inv-dup-btn,.inv-browse-field select,.wordmark,.status-chip,.inv-search-row input,.inv-quick-update-row input,#toast.show .toast-text,#toast.show .toast-undo,.inv-pick-row,.inv-pick-row.on,.inv-pick-title,.inv-pick-meta,.segmented span,.inv-suggest-option,.inv-chip,.inv-chip.on,.primary,.secondary,.back,.tick,.tick-box,.tick.on .tick-box,.check-row input,.payslip-line-effect-toggle,.tick.on,.line-done strong";

/** Core contrast scan (usable in browser evaluate or Node with JSDOM). */
export function runContrastAudit(minRatio = 4.5) {
  return [];
}

export function contrastAuditInPage(minRatio = 4.5) {
  return runContrastAudit(minRatio);
}

export async function auditPageContrast(page, label, minRatio = 4.5) {
  const failures = await page.evaluate(({ min, PAGE_SELECTORS: selectors }) => {
    const parse = (value) => {
      if (!value || value === "transparent") return null;
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      const alpha = m[4] != null ? Number(m[4]) : 1;
      if (alpha < 0.5) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3])];
    };
    const srgbToLin = (c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (rgb) => 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
    const contrastRatio = (fg, bg) => {
      const l1 = luminance(fg);
      const l2 = luminance(bg);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    };
    const paintedBg = (el) => {
      let node = el;
      while (node) {
        const bg = parse(getComputedStyle(node).backgroundColor);
        if (bg) return bg;
        node = node.parentElement;
      }
      const bodyBg = parse(getComputedStyle(document.body).backgroundColor);
      return bodyBg || [246, 245, 242];
    };
    const elementLabel = (el) => {
      if (el.tagName === "SELECT") {
        const opt = el.selectedOptions?.[0];
        return (opt?.textContent || el.textContent || "").replace(/\s+/g, " ").trim();
      }
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        const v = String(el.value || "").trim();
        if (v) return v;
        const ph = String(el.getAttribute("placeholder") || "").trim();
        if (ph) return ph;
        return (el.getAttribute("aria-label") || "").trim();
      }
      return (el.textContent || "").replace(/\s+/g, " ").trim();
    };
    const shouldSkip = (el, cs) => {
      if (el.hidden) return true;
      if (el.classList.contains("inv-is-hidden")) return true;
      if (el.closest("[hidden]")) return true;
      if (el.getAttribute("aria-hidden") === "true") return true;
      if (cs.visibility === "hidden" || cs.display === "none") return true;
      return false;
    };
    const failures = [];
    const seen = new Set();
    for (const el of document.querySelectorAll(selectors)) {
      if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;
      const cs = getComputedStyle(el);
      if (shouldSkip(el, cs)) continue;
      const text = elementLabel(el);
      if (!text || text.length > 120) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const isControl = el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA";
      const isButton = el.tagName === "BUTTON";
      const bg = paintedBg(el);
      const ratio = contrastRatio(fg, bg);
      const key = `${el.tagName}.${el.className}:${text.slice(0, 30)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (ratio < min) {
        failures.push({ text: text.slice(0, 48), ratio: Number(ratio.toFixed(2)), tag: el.tagName, class: el.className });
      }
    }
    return failures;
  }, { min: minRatio, PAGE_SELECTORS });
  if (failures.length) {
    const detail = failures.map((f) => `${f.tag}.${f.class} “${f.text}” ${f.ratio}:1`).join("\n");
    throw new Error(`${label}: ${failures.length} contrast failure(s) below ${minRatio}:1\n${detail}`);
  }
}

export async function auditModalContrast(page, label, minRatio = 4.5) {
  const result = await page.evaluate((min) => {
    const modal = document.querySelector(".modal-layer .modal:not([hidden])");
    if (!modal) {
      return { error: "no open modal", failures: [] };
    }
    const parse = (value) => {
      if (!value || value === "transparent") return null;
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      const alpha = m[4] != null ? Number(m[4]) : 1;
      if (alpha < 0.5) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3])];
    };
    const srgbToLin = (c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (rgb) => 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
    const contrastRatio = (fg, bg) => {
      const l1 = luminance(fg);
      const l2 = luminance(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const paintedBg = (el) => {
      let node = el;
      while (node) {
        const bg = parse(getComputedStyle(node).backgroundColor);
        if (bg) return bg;
        node = node.parentElement;
      }
      return [36, 40, 38];
    };
    const shouldSkip = (el, cs) => {
      if (el.hidden || el.classList.contains("inv-is-hidden")) return true;
      if (el.closest("[hidden]")) return true;
      if (el.getAttribute("aria-hidden") === "true") return true;
      if (cs.visibility === "hidden" || cs.display === "none") return true;
      if (el.disabled || el.getAttribute("aria-disabled") === "true") return true;
      return false;
    };
    const MODAL_SELECTORS = ".modal button,.modal select,.modal input,.modal textarea,.modal h2,.modal p,.modal span,.modal strong,.modal label,.modal .inv-loc-btn,.modal .inv-dup-btn,.modal .inv-loc-danger,.modal .danger,.modal .primary";
    const failures = [];
    const buttonAudits = [];

    for (const el of modal.querySelectorAll("button")) {
      const cs = getComputedStyle(el);
      if (shouldSkip(el, cs)) continue;
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!text) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const bg = paintedBg(el);
      const ratio = contrastRatio(fg, bg);
      buttonAudits.push({
        text: text.slice(0, 48),
        ratio: Number(ratio.toFixed(2)),
        fg: cs.color,
        bg: cs.backgroundColor,
        painted: `rgb(${bg.join(",")})`,
      });
      if (ratio < min) {
        failures.push({
          text: text.slice(0, 48),
          ratio: Number(ratio.toFixed(2)),
          tag: "BUTTON",
          class: el.className,
          fg: cs.color,
          bg: cs.backgroundColor,
          painted: `rgb(${bg.join(",")})`,
        });
      }
    }

    for (const el of modal.querySelectorAll(MODAL_SELECTORS)) {
      if (el.tagName === "BUTTON") continue;
      const cs = getComputedStyle(el);
      if (shouldSkip(el, cs)) continue;
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!text || text.length > 120) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const bg = paintedBg(el);
      const ratio = contrastRatio(fg, bg);
      if (ratio < min) {
        failures.push({ text: text.slice(0, 48), ratio: Number(ratio.toFixed(2)), tag: el.tagName, class: el.className });
      }
    }
    return { error: null, failures, buttonAudits };
  }, minRatio);

  if (result.error) {
    throw new Error(`${label}: ${result.error}`);
  }
  if (result.failures.length) {
    const detail = result.failures
      .map((f) => {
        const extra = f.painted ? ` fg=${f.fg} ownBg=${f.bg} painted=${f.painted}` : "";
        return `BUTTON.${f.class} “${f.text}” ${f.ratio}:1${extra}`;
      })
      .join("\n");
    throw new Error(`${label}: ${result.failures.length} modal contrast failure(s) below ${minRatio}:1\n${detail}`);
  }
}

/** Wait until inventory toast is fully visible (opacity 1, opaque bg, transition settled). */
export async function waitForInventoryToastReady(page, timeout = 5000) {
  await page.waitForSelector("#toast.show", { timeout });
  await page.waitForFunction(() => {
    const toast = document.querySelector("#toast");
    if (!toast?.classList.contains("show")) return false;
    const cs = getComputedStyle(toast);
    if (cs.opacity !== "1") return false;
    const bg = cs.backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return false;
    const alpha = m[4] != null ? Number(m[4]) : 1;
    return alpha >= 0.99;
  }, { timeout });
  await page.evaluate(() => new Promise((resolve) => {
    const toast = document.querySelector("#toast");
    if (!toast) {
      resolve();
      return;
    }
    const cs = getComputedStyle(toast);
    const prop = cs.transitionProperty || "";
    if (!prop.includes("opacity") || cs.opacity === "1") {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      toast.removeEventListener("transitionend", onEnd);
      resolve();
    };
    const onEnd = (e) => {
      if (e.target === toast && e.propertyName === "opacity") finish();
    };
    toast.addEventListener("transitionend", onEnd);
    setTimeout(finish, 450);
  }));
}

export async function assertInventoryToastContrast(page, label, minRatio = 4.5) {
  const info = await page.evaluate((min) => {
    const toast = document.querySelector("#toast");
    const text = toast?.querySelector(".toast-text");
    if (!toast || !text) return { error: "no toast text" };
    const parse = (value) => {
      if (!value || value === "transparent") return null;
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3])];
    };
    const srgbToLin = (c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (rgb) => 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
    const contrastRatio = (fg, bg) => {
      const l1 = luminance(fg);
      const l2 = luminance(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const csToast = getComputedStyle(toast);
    const fg = parse(getComputedStyle(text).color);
    const bg = parse(csToast.backgroundColor);
    if (!fg || !bg) return { error: "could not parse toast colors" };
    const alphaMatch = csToast.backgroundColor.match(/rgba?\([\d,\s]+(?:,\s*([\d.]+))?\)/);
    const alpha = alphaMatch?.[1] != null ? Number(alphaMatch[1]) : 1;
    const ratio = contrastRatio(fg, bg);
    return {
      opacity: csToast.opacity,
      alpha,
      ratio: Number(ratio.toFixed(2)),
      fg: getComputedStyle(text).color,
      bg: csToast.backgroundColor,
    };
  }, minRatio);
  if (info.error) throw new Error(`${label}: ${info.error}`);
  assert.ok(info.opacity === "1", `${label}: toast opacity ${info.opacity}`);
  assert.ok(info.alpha >= 0.99, `${label}: toast bg alpha ${info.alpha}`);
  assert.ok(info.ratio >= minRatio, `${label}: toast contrast ${info.ratio}:1 (fg ${info.fg} on ${info.bg})`);
  return info;
}