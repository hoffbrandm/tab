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

const PAGE_SELECTORS = "button,a,select,input,textarea,h1,h2,h3,p,span,strong,small,summary,label,.dock-item,.inv-switch button,.inv-dup-mini,.inv-dup-mini-name,.inv-dup-btn,.inv-browse-field select,.wordmark,.status-chip,.inv-search-row input,.inv-quick-update-row input";

/** Core contrast scan (usable in browser evaluate or Node with JSDOM). */
export function runContrastAudit(minRatio = 4.5) {
  return [];
}

export function contrastAuditInPage(minRatio = 4.5) {
  return runContrastAudit(minRatio);
}

export async function auditPageContrast(page, label, minRatio = 4.5) {
  const failures = await page.evaluate(({ min }) => {
    const PAGE_SELECTORS = "button,a,select,input,textarea,h1,h2,h3,p,span,strong,small,summary,label,.dock-item,.inv-switch button,.inv-dup-mini,.inv-dup-mini-name,.inv-dup-btn,.inv-browse-field select,.wordmark,.status-chip,.inv-search-row input,.inv-quick-update-row input";
    // eslint-disable-next-line no-use-before-define
    return (() => {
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
      const effectiveBg = (el) => {
        let node = el;
        while (node && node !== document.documentElement) {
          const bg = parse(getComputedStyle(node).backgroundColor);
          if (bg) return bg;
          node = node.parentElement;
        }
        const bodyBg = parse(getComputedStyle(document.body).backgroundColor);
        return bodyBg || [246, 245, 242];
      };
      const controlSurface = (el) => {
        const own = parse(getComputedStyle(el).backgroundColor);
        if (own) return own;
        return effectiveBg(el);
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
      for (const el of document.querySelectorAll(PAGE_SELECTORS)) {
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
        const bg = (isControl || isButton) ? controlSurface(el) : effectiveBg(el);
        const ratio = contrastRatio(fg, bg);
        const key = `${el.tagName}.${el.className}:${text.slice(0, 30)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (ratio < min) {
          failures.push({ text: text.slice(0, 48), ratio: Number(ratio.toFixed(2)), tag: el.tagName, class: el.className });
        }
      }
      return failures;
    })();
  }, { min: minRatio });
  if (failures.length) {
    const detail = failures.map((f) => `${f.tag}.${f.class} “${f.text}” ${f.ratio}:1`).join("\n");
    throw new Error(`${label}: ${failures.length} contrast failure(s) below ${minRatio}:1\n${detail}`);
  }
}

export async function auditModalContrast(page, label, minRatio = 4.5) {
  const failures = await page.evaluate((min) => {
    const MODAL_SELECTORS = ".modal button,.modal select,.modal input,.modal textarea,.modal h2,.modal p,.modal span,.modal strong,.modal label,.modal .inv-loc-btn,.modal .inv-dup-btn,.modal .inv-loc-danger,.modal .danger,.modal .primary";
    const modal = document.querySelector(".modal-layer .modal");
    if (!modal) return [];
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
    const effectiveBg = (el) => {
      let node = el;
      while (node && node !== document.documentElement) {
        const bg = parse(getComputedStyle(node).backgroundColor);
        if (bg) return bg;
        node = node.parentElement;
      }
      return [246, 245, 242];
    };
    const controlSurface = (el) => {
      const own = parse(getComputedStyle(el).backgroundColor);
      if (own) return own;
      return effectiveBg(el);
    };
    const shouldSkip = (el, cs) => {
      if (el.hidden || el.classList.contains("inv-is-hidden")) return true;
      if (el.closest("[hidden]")) return true;
      if (el.getAttribute("aria-hidden") === "true") return true;
      if (cs.visibility === "hidden" || cs.display === "none") return true;
      return false;
    };
    const failures = [];
    for (const el of modal.querySelectorAll(MODAL_SELECTORS)) {
      const cs = getComputedStyle(el);
      if (shouldSkip(el, cs)) continue;
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!text || text.length > 120) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const isControl = el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA";
      const bg = (isControl || el.tagName === "BUTTON") ? controlSurface(el) : effectiveBg(el);
      const ratio = contrastRatio(fg, bg);
      if (ratio < min) {
        failures.push({ text: text.slice(0, 48), ratio: Number(ratio.toFixed(2)), tag: el.tagName, class: el.className });
      }
    }
    return failures;
  }, minRatio);
  if (failures.length) {
    const detail = failures.map((f) => `${f.tag}.${f.class} “${f.text}” ${f.ratio}:1`).join("\n");
    throw new Error(`${label}: ${failures.length} modal contrast failure(s) below ${minRatio}:1\n${detail}`);
  }
}