/**
 * Matthew-style Noir: force a light-authored page to use dark surfaces (WebKit-safe).
 */

export async function launchBrowserForNoir(playwright) {
  const { webkit } = playwright;
  const browser = await webkit.launch();
  return { browser, engine: "webkit-forced-dark" };
}

export function noirContextOptions(base = {}) {
  return {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "light",
    forcedColors: "none",
    ...base,
  };
}

export async function applyInvertNoir(page) {
  await page.evaluate(() => {
    document.documentElement.classList.add("matthew-noir-root", "noir");
  });
}

export async function ensureNoirPresentation(page) {
  await applyInvertNoir(page);
}

export async function assertNoirLooksDark(page) {
  const ok = await page.evaluate(() => {
    if (!document.documentElement.classList.contains("matthew-noir-root")) return false;
    const canvas = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
    if (canvas === "#121413" || canvas === "rgb(18, 20, 19)") {
      const bg = getComputedStyle(document.body).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        const lum = 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]);
        return lum < 80;
      }
    }
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return false;
    const lum = 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]);
    return lum < 80;
  });
  if (!ok) {
    throw new Error("Noir should apply html.matthew-noir-root dark tokens on a light color-scheme page");
  }
}