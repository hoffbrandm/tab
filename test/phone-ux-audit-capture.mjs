/**
 * Capture phone-sized screenshots (synthetic local workbook only).
 * Run: node stage-site.mjs && PLAYWRIGHT_BROWSERS_PATH=.playwright node test/phone-ux-audit-capture.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startStaticServer, ensureTabE2e } from "./sheet-save-e2e-harness.mjs";

const OUT = "/opt/cursor/artifacts/phone-ux-audit";

const VIEWPORTS = [
  { id: "390x844", width: 390, height: 844, safe: { top: 47, bottom: 34 } },
  { id: "420x912", width: 420, height: 912, safe: { top: 54, bottom: 34 } },
];

const ROUTES = [
  "home",
  "planned",
  "tabs",
  "inventory",
  "more",
  "weeklies",
  "monthlies",
  "annual",
  "pots",
  "payslips",
  "ani",
  "giving",
];

const SHEETS = [
  { name: "friend-form", open: (p) => p.evaluate(() => window.__tabE2e.openSheet("friend")) },
  { name: "monthly-form", open: (p) => p.evaluate(() => window.__tabE2e.openSheet("monthly")) },
  { name: "inv-item-form", open: (p) => p.evaluate(() => window.__tabE2e.openSheet("inv-item")) },
  { name: "inv-locations-form", open: (p) => p.evaluate(() => window.__tabE2e.openSheet("inv-locations")) },
  { name: "inv-ai-settings-form", open: (p) => p.evaluate(() => window.__tabE2e.openSheet("inv-ai-settings")) },
];

async function seedSynthetic(page) {
  await page.evaluate(() => {
    const h = window.__tabE2e.household();
    h.people = [{ id: "p1", name: "Alex" }];
    h.monthlies = [{ id: "m1", name: "Demo monthly", amountPence: 12000, paidFrom: "card" }];
    window.__tabE2e.store().friends = [{ id: "f1", name: "Sam", balancePence: 0 }];
    window.__tabE2e.inventory().items.push({
      id: "i1",
      name: "Demo tape",
      stock: "plenty",
      location: "Loft · Red box",
      updatedAt: new Date().toISOString(),
    });
  });
}

async function injectSafeAreaOverlay(page, safe) {
  await page.evaluate(({ top, bottom }) => {
    const id = "ux-audit-safe";
    document.getElementById(id)?.remove();
    const el = document.createElement("div");
    el.id = id;
    el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:10000;";
    el.innerHTML = `
      <div style="position:absolute;top:0;left:0;right:0;height:${top}px;background:rgba(255,80,80,0.12);border-bottom:1px dashed rgba(180,40,40,0.35)"></div>
      <div style="position:absolute;bottom:0;left:0;right:0;height:${bottom}px;background:rgba(255,80,80,0.1);border-top:1px dashed rgba(180,40,40,0.35)"></div>`;
    document.body.appendChild(el);
  }, safe);
}

async function snap(page, path) {
  await page.waitForTimeout(200);
  await page.screenshot({ path, fullPage: false });
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const server = await startStaticServer(join(process.cwd(), "_site"));
  const port = server.address().port;
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch (e) {
    console.error("playwright missing", e);
    process.exit(1);
  }
  const notes = [];

  for (const vp of VIEWPORTS) {
    const browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.locator('[data-action="local-workbook"]').tap();
    await ensureTabE2e(page, port);
    await seedSynthetic(page);

    for (const route of ROUTES) {
      await page.goto(`http://127.0.0.1:${port}/#/${route}`);
      await ensureTabE2e(page, port);
      await injectSafeAreaOverlay(page, vp.safe);
      const file = join(OUT, `${vp.id}--screen--${route}.png`);
      await snap(page, file);
    }

    await page.goto(`http://127.0.0.1:${port}/#/inventory`);
    await ensureTabE2e(page, port);
    await page.fill("#inv-quick-said", "tape");
    await page.fill("#inv-quick-said", "");
    await injectSafeAreaOverlay(page, vp.safe);
    await snap(page, join(OUT, `${vp.id}--screen--inventory-search.png`));

    for (const sheet of SHEETS) {
      await ensureTabE2e(page, port);
      await sheet.open(page);
      await page.waitForTimeout(300);
      await injectSafeAreaOverlay(page, vp.safe);
      await snap(page, join(OUT, `${vp.id}--sheet--${sheet.name}.png`));
      await page.locator('.modal [data-action="close-modal"]').tap().catch(() => {});
      await page.waitForFunction(() => !document.body.classList.contains("modal-open"), { timeout: 5000 }).catch(() => {});
    }

    const metrics = await page.evaluate(() => {
      const dock = document.querySelector(".dock");
      const close = document.querySelector(".modal .close");
      const back = document.querySelector(".back");
      const rect = (el) => (el ? el.getBoundingClientRect() : null);
      return {
        dock: rect(dock),
        close: rect(close),
        back: rect(back),
        shellPadTop: getComputedStyle(document.querySelector(".shell") || document.body).paddingTop,
      };
    });
    notes.push({ vp: vp.id, metrics });

    await browser.close();
  }

  writeFileSync(join(OUT, "metrics.json"), JSON.stringify(notes, null, 2));
  server.close();
  console.log("Wrote", OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});