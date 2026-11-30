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

/** Core contrast scan (usable in browser evaluate or Node with JSDOM). */
export function runContrastAudit(minRatio = 4.5) {
  const parse = (value) => {
    if (!value || value === "transparent") return null;
    const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    const alpha = m[4] != null ? Number(m[4]) : 1;
    if (alpha < 0.05) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  };
  const srgbToLinLocal = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminanceLocal = (rgb) => 0.2126 * srgbToLinLocal(rgb[0]) + 0.7152 * srgbToLinLocal(rgb[1]) + 0.0722 * srgbToLinLocal(rgb[2]);
  const contrastRatioLocal = (fg, bg) => {
    const l1 = luminanceLocal(fg);
    const l2 = luminanceLocal(bg);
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
      const type = (el.getAttribute("type") || "text").toLowerCase();
      if (type === "search") return "search field";
      return (el.getAttribute("aria-label") || "").trim();
    }
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  };
  const selectors = "button,a,select,input,textarea,h1,h2,h3,p,span,strong,small,summary,label,.dock-item,.inv-switch button,.inv-dup-mini,.inv-dup-mini-name,.inv-dup-btn,.inv-browse-field select,.wordmark,.status-chip,.inv-search-row input,.inv-quick-update-row input";
  const failures = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(selectors)) {
    if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;
    const text = elementLabel(el);
    if (!text || text.length > 120) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const fg = parse(cs.color);
    if (!fg) continue;
    const isControl = el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA";
    const bg = isControl ? controlSurface(el) : effectiveBg(el);
    const ratio = contrastRatioLocal(fg, bg);
    const key = `${el.tagName}.${el.className}:${text.slice(0, 30)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (ratio < minRatio) {
      failures.push({
        text: text.slice(0, 48),
        ratio: Number(ratio.toFixed(2)),
        tag: el.tagName,
        class: el.className,
      });
    }
    if (el.tagName === "INPUT" && !String(el.value || "").trim()) {
      let phFg = null;
      try {
        phFg = parse(getComputedStyle(el, "::placeholder").color);
      } catch { /* no placeholder pseudo */ }
      if (phFg) {
        const phRatio = contrastRatioLocal(phFg, bg);
        if (phRatio < minRatio) {
          failures.push({
            text: `placeholder: ${text.slice(0, 36)}`,
            ratio: Number(phRatio.toFixed(2)),
            tag: el.tagName,
            class: el.className,
          });
        }
      }
    }
  }
  return failures;
}

export function contrastAuditInPage(minRatio = 4.5) {
  return runContrastAudit(minRatio);
}

export async function auditPageContrast(page, label, minRatio = 4.5) {
  const failures = await page.evaluate((min) => {
    const parse = (value) => {
      if (!value || value === "transparent") return null;
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      const alpha = m[4] != null ? Number(m[4]) : 1;
      if (alpha < 0.05) return null;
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
        const type = (el.getAttribute("type") || "text").toLowerCase();
        if (type === "search") return "search field";
        return (el.getAttribute("aria-label") || "").trim();
      }
      return (el.textContent || "").replace(/\s+/g, " ").trim();
    };
    const selectors = "button,a,select,input,textarea,h1,h2,h3,p,span,strong,small,summary,label,.dock-item,.inv-switch button,.inv-dup-mini,.inv-dup-mini-name,.inv-dup-btn,.inv-browse-field select,.wordmark,.status-chip,.inv-search-row input,.inv-quick-update-row input";
    const failures = [];
    const seen = new Set();
    for (const el of document.querySelectorAll(selectors)) {
      if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;
      const text = elementLabel(el);
      if (!text || text.length > 120) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const isControl = el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA";
      const bg = isControl ? controlSurface(el) : effectiveBg(el);
      const ratio = contrastRatio(fg, bg);
      const key = `${el.tagName}.${el.className}:${text.slice(0, 30)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (ratio < min) {
        failures.push({
          text: text.slice(0, 48),
          ratio: Number(ratio.toFixed(2)),
          tag: el.tagName,
          class: el.className,
        });
      }
      if (el.tagName === "INPUT" && !String(el.value || "").trim()) {
        let phFg = null;
        try {
          phFg = parse(getComputedStyle(el, "::placeholder").color);
        } catch { /* no placeholder pseudo */ }
        if (phFg) {
          const phOnly = contrastRatio(phFg, bg);
          if (phOnly < min) {
            failures.push({
              text: `placeholder: ${text.slice(0, 36)}`,
              ratio: Number(phOnly.toFixed(2)),
              tag: el.tagName,
              class: el.className,
            });
          }
        }
      }
    }
    return failures;
  }, minRatio);
  if (failures.length) {
    const detail = failures.map((f) => `${f.tag}.${f.class} “${f.text}” ${f.ratio}:1`).join("\n");
    throw new Error(`${label}: ${failures.length} contrast failure(s) below ${minRatio}:1\n${detail}`);
  }
}