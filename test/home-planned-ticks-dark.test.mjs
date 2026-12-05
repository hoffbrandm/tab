/**
 * Home · Planned list tick boxes — contrast + screenshot framing (synthetic one-offs).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  capturePlannedTicksShot,
  assertPlannedScreenshotFraming,
  scrollPlannedListIntoViewport,
  seedPlannedHome,
  sha1File,
  stageMainSite,
} from "./home-planned-ticks-capture.mjs";
import { startStaticServer, openLocalWorkbook, goToHashScreen } from "./sheet-save-e2e-harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";

async function tickBoxContrast(page) {
  return page.evaluate(() => {
    const planned = document.querySelector('details[data-home-section="planned"]');
    const parse = (v) => {
      const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
    };
    const srgbToLin = (c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const lum = (rgb) => 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
    const ratio = (fg, bg) => {
      const l1 = lum(fg);
      const l2 = lum(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const out = { off: null, on: null };
    const offEl = planned?.querySelector(".tick:not(.on) .tick-box");
    const onEl = planned?.querySelector(".tick.on .tick-box");
    if (offEl) {
      const cs = getComputedStyle(offEl);
      const bg = parse(cs.backgroundColor);
      const border = parse(cs.borderTopColor);
      if (bg && border) out.off = { borderVsBg: ratio(border, bg) };
    }
    if (onEl) {
      const cs = getComputedStyle(onEl);
      const bg = parse(cs.backgroundColor);
      const fg = parse(cs.color);
      if (bg && fg) out.on = { checkVsBg: ratio(fg, bg) };
    }
    return out;
  });
}

test("Home Planned ticks: screenshots (main before + branch after) differ and show Planned list", async (t) => {
  mkdirSync(shotDir, { recursive: true });
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    t.skip("playwright not installed");
    return;
  }
  const beforePath = join(shotDir, "home-planned-ticks-390-dark-before.png");
  const afterDarkPath = join(shotDir, "home-planned-ticks-390-dark-after.png");
  const afterLightPath = join(shotDir, "home-planned-ticks-390-light-after.png");
  const afterNoirPath = join(shotDir, "home-planned-ticks-390-noir-after.png");

  const mainSite = stageMainSite();
  await capturePlannedTicksShot({ siteDir: mainSite, outPath: beforePath, mode: "dark" });
  await capturePlannedTicksShot({ siteDir: join(root, "_site"), outPath: afterDarkPath, mode: "dark" });
  await capturePlannedTicksShot({ siteDir: join(root, "_site"), outPath: afterLightPath, mode: "light" });
  await capturePlannedTicksShot({ siteDir: join(root, "_site"), outPath: afterNoirPath, mode: "noir" });

  const beforeSha = sha1File(beforePath);
  const afterSha = sha1File(afterDarkPath);
  assert.notEqual(beforeSha, afterSha, "before (main) and after (fix) dark PNGs must differ");
  assert.notEqual(sha1File(afterLightPath), beforeSha);
});

test("Home Planned ticks: dark contrast on fix build", async (t) => {
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    t.skip("playwright not installed");
    return;
  }
  const server = await startStaticServer(join(root, "_site"));
  const port = server.address().port;
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  const page = await context.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await openLocalWorkbook(page, port);
    await seedPlannedHome(page);
    await goToHashScreen(page, "home");
    await scrollPlannedListIntoViewport(page);
    const contrasts = await tickBoxContrast(page);
    assert.ok(contrasts.off?.borderVsBg >= 3, `unticked outline ${contrasts.off?.borderVsBg}`);
    assert.ok(contrasts.on?.checkVsBg >= 4.5, `ticked check ${contrasts.on?.checkVsBg}`);
    assert.ok((await page.locator('details[data-home-section="planned"] .line-done').count()) >= 2);
    await assertPlannedScreenshotFraming(page);
  } finally {
    await browser.close();
    server.close();
  }
});