/**
 * Home · Planned list tick boxes in dark (synthetic one-offs only).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer, openLocalWorkbook, goToHashScreen } from "./sheet-save-e2e-harness.mjs";
import { contrastRatio } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";

const MONTH = "2026-12";

async function seedPlanned(page) {
  await page.evaluate((month) => {
    window.__tabE2e.patchLocalHousehold((h) => {
      h.perDiem = { amountPence: 42000 };
      h.oneOffs = [
        {
          id: "o-transport",
          name: "Transport day",
          month,
          estimatePence: 1500,
          purchased: true,
          paidFrom: "card",
          dueDay: 5,
        },
        {
          id: "o-demo",
          name: "Demo planned item",
          month,
          estimatePence: 2500,
          purchased: false,
          paidFrom: "cash",
          dueDay: 12,
        },
      ];
    });
  }, MONTH);
}

async function tickBoxContrast(page) {
  return page.evaluate(() => {
    const parse = (v) => {
      const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
    };
    const srgbToLin = (c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const lum = (rgb) => 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
    const ratio = (a, b) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const out = { off: null, on: null };
    const off = document.querySelector(".tick:not(.on) .tick-box");
    const on = document.querySelector(".tick.on .tick-box");
    if (off) {
      const cs = getComputedStyle(off);
      const bg = parse(cs.backgroundColor);
      const border = parse(cs.borderTopColor);
      if (bg && border) out.off = { borderVsBg: ratio(border, bg) };
    }
    if (on) {
      const cs = getComputedStyle(on);
      const bg = parse(cs.backgroundColor);
      const fg = parse(cs.color);
      if (bg && fg) out.on = { checkVsBg: ratio(fg, bg) };
    }
    return out;
  });
}

test("Home Planned ticks: dark before reference (legacy white boxes)", async (t) => {
  mkdirSync(shotDir, { recursive: true });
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
    await seedPlanned(page);
    await goToHashScreen(page, "home");
    await page.addStyleTag({
      content: `.tick-box{background:#fff!important;border-color:var(--ink)!important;color:#fff!important;box-shadow:0 0 0 1px #fff!important}.tick.on .tick-box{background:var(--ink)!important;border-color:var(--ink)!important;color:#fff!important}.line-done .line-copy strong{text-decoration:none!important;opacity:1!important}`,
    });
    await page.evaluate(() => {
      const d = document.querySelector('details[data-home-section="planned"]');
      if (d) d.open = true;
    });
    await page.waitForSelector(".tick-box", { timeout: 10000 });
    await page.screenshot({
      path: join(shotDir, "home-planned-ticks-390-dark-before.png"),
      fullPage: false,
    });
  } finally {
    await browser.close();
    server.close();
  }
});

test("Home Planned ticks: dark contrast and 390 screenshot", async (t) => {
  mkdirSync(shotDir, { recursive: true });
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
    await seedPlanned(page);
    await goToHashScreen(page, "home");
    await page.evaluate(() => {
      const d = document.querySelector('details[data-home-section="planned"]');
      if (d) d.open = true;
    });
    await page.waitForSelector(".tick-box", { timeout: 10000 });
    const contrasts = await tickBoxContrast(page);
    assert.ok(contrasts.off?.borderVsBg >= 3, `unticked outline ${contrasts.off?.borderVsBg}`);
    assert.ok(contrasts.on?.checkVsBg >= 4.5, `ticked check ${contrasts.on?.checkVsBg}`);
    assert.ok(await page.locator(".line-done").count() >= 1);
    await page.screenshot({
      path: join(shotDir, "home-planned-ticks-390-dark-after.png"),
      fullPage: false,
    });
  } finally {
    await browser.close();
    server.close();
  }
});

test("Home Planned ticks: Noir invert contrast", async (t) => {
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
    colorScheme: "light",
  });
  const page = await context.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await openLocalWorkbook(page, port);
    await seedPlanned(page);
    await page.evaluate(() => {
      document.documentElement.style.filter = "invert(1) hue-rotate(180deg)";
      document.documentElement.style.backgroundColor = "#ffffff";
      document.body.style.backgroundColor = "#ffffff";
    });
    await goToHashScreen(page, "home");
    await page.evaluate(() => {
      const d = document.querySelector('details[data-home-section="planned"]');
      if (d) d.open = true;
    });
    await page.waitForSelector(".tick.on .tick-box", { timeout: 10000 });
    const contrasts = await tickBoxContrast(page);
    assert.ok(contrasts.on?.checkVsBg >= 4.5);
    await page.screenshot({
      path: join(shotDir, "home-planned-ticks-390-noir-after.png"),
      fullPage: false,
    });
  } finally {
    await browser.close();
    server.close();
  }
});