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

/** Scan visible text controls on the current page; return failures below minRatio. */
export function contrastAuditInPage(minRatio = 4.5) {
  const parse = (value) => {
    if (!value || value === "transparent") return null;
    const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    const alpha = m[4] != null ? Number(m[4]) : 1;
    if (alpha < 0.05) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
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

  const selectors = [
    "button",
    "a",
    "select",
    "input",
    "textarea",
    "h1",
    "h2",
    "h3",
    "p",
    "span",
    "strong",
    "small",
    "summary",
    "label",
    ".dock-item",
    ".inv-switch button",
    ".inv-dup-mini",
    ".inv-dup-mini-name",
    ".inv-dup-btn",
    ".inv-browse-field select",
    ".wordmark",
    ".status-chip",
  ].join(",");

  const failures = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(selectors)) {
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 120) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    if (getComputedStyle(el).visibility === "hidden" || getComputedStyle(el).display === "none") continue;
    const fg = parse(getComputedStyle(el).color);
    if (!fg) continue;
    const bg = effectiveBg(el);
    const ratio = contrastRatio(fg, bg);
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
  }
  return failures;
}

export async function auditPageContrast(page, label, minRatio = 4.5) {
  const failures = await page.evaluate((min) => {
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
    const parse = (value) => {
      if (!value || value === "transparent") return null;
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      const alpha = m[4] != null ? Number(m[4]) : 1;
      if (alpha < 0.05) return null;
      return [Number(m[1]), Number(m[2]), Number(m[3])];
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
    const selectors = "button,a,select,input,textarea,h1,h2,h3,p,span,strong,small,summary,label,.dock-item,.inv-switch button,.inv-dup-mini,.inv-dup-mini-name,.inv-dup-btn,.inv-browse-field select,.wordmark,.status-chip";
    const failures = [];
    const seen = new Set();
    for (const el of document.querySelectorAll(selectors)) {
      if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!text || text.length > 120) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      if (getComputedStyle(el).visibility === "hidden" || getComputedStyle(el).display === "none") continue;
      const fg = parse(getComputedStyle(el).color);
      if (!fg) continue;
      const bg = effectiveBg(el);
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
    }
    return failures;
  }, minRatio);
  if (failures.length) {
    const detail = failures.map((f) => `${f.tag}.${f.class} “${f.text}” ${f.ratio}:1`).join("\n");
    throw new Error(`${label}: ${failures.length} contrast failure(s) below ${minRatio}:1\n${detail}`);
  }
}