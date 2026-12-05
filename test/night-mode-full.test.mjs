/**
 * Full-app dark / Noir contrast audit + 390px contact sheet (synthetic data only).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { auditPageContrast, auditModalContrast } from "./theme-contrast-lib.mjs";
import { openLocalWorkbook, goToHashScreen } from "./sheet-save-e2e-harness.mjs";
import { INVENTORY_E2E_SEED } from "./inventory-e2e-seed.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts/night-contact-sheet-390";

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = req.url?.split("?")[0] || "/";
      const file = path === "/" ? "/index.html" : path;
      try {
        const full = join(dir, decodeURIComponent(file));
        const ext = full.slice(full.lastIndexOf("."));
        const types = { ".js": "application/javascript", ".css": "text/css", ".html": "text/html" };
        res.writeHead(200, { "content-type": types[ext] || "text/plain" });
        res.end(readFileSync(full));
      } catch {
        if (!res.headersSent) res.writeHead(404).end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function boot(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  await page.evaluate((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, INVENTORY_E2E_SEED);
  await openLocalWorkbook(page, port);
  await page.waitForFunction(() => typeof window.__tabE2e?.patchLocalHousehold === "function");
  await page.evaluate(() => {
    window.__tabE2e.patchLocalHousehold((h) => {
      h.people = [{ id: "p1", name: "Alex" }];
      h.perDiem = { amountPence: 50000 };
      h.monthlies = [{ id: "m1", name: "Demo rent", amountPence: 88000, paidFrom: "bank", dueDay: 1 }];
      h.payslips = [{
        id: "pay1",
        personId: "p1",
        taxYear: "2026-27",
        periodMonth: "2026-12",
        moneyLandsMonth: "2026-12",
        label: "Demo payslip",
        grossPence: 320000,
        lines: [{ id: "l1", name: "Demo pay", effect: "plus", amountPence: 320000 }],
      }];
      h.pots = [{ id: "pot1", name: "Rainy day", targetPence: 100000, balancePence: 25000 }];
      h.cards = [{ id: "c1", name: "Demo card", balancePence: 0 }];
      h.oneOffs = [
        { id: "o1", name: "Transport day", month: "2026-12", estimatePence: 1500, purchased: true, paidFrom: "card", dueDay: 5 },
        { id: "o2", name: "Demo planned", month: "2026-12", estimatePence: 2200, purchased: false, paidFrom: "cash", dueDay: 10 },
      ];
    });
    window.__tabE2e.store().friends = [{ id: "f1", name: "Sam", balancePence: 0 }];
  });
}

async function applyNoir(page) {
  await page.evaluate(() => {
    document.documentElement.classList.add("noir");
    document.documentElement.style.filter = "invert(1) hue-rotate(180deg)";
    document.documentElement.style.backgroundColor = "#ffffff";
    document.body.style.backgroundColor = "#ffffff";
  });
}

const ROUTES = [
  "home", "planned", "tabs", "inventory", "more", "weeklies", "monthlies", "annual", "pots", "payslips", "giving",
];

const SHEETS = [
  ["friend", "friend"],
  ["inv-item", "inv-item"],
  ["inv-locations", "inv-locations"],
  ["payslip", "payslip"],
  ["card", "card"],
  ["sub", "sub"],
];

test("night mode: full app contrast (dark + Noir) and 390 contact sheet", async (t) => {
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
  const report = { dark: { pages: 0, modals: 0 }, noir: { pages: 0, modals: 0 } };

  for (const [mode, noir] of [["dark", false], ["noir", true]]) {
    const browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      colorScheme: noir ? "light" : "dark",
    });
    await context.addInitScript((seed) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
    }, INVENTORY_E2E_SEED);
    const page = await context.newPage();
    try {
      await boot(page, port);
      if (noir) await applyNoir(page);

      for (const route of ROUTES) {
        await goToHashScreen(page, route);
        await page.waitForSelector(".dock", { timeout: 20000 });
        if (route === "home") {
          await page.evaluate(() => {
            const d = document.querySelector('details[data-home-section="planned"]');
            if (d) d.open = true;
          });
          await page.waitForSelector(".tick-box", { timeout: 10000 }).catch(() => {});
        }
        await auditPageContrast(page, `${mode} ${route}`, 4.5);
        report[mode].pages += 1;
        await page.screenshot({
          path: join(shotDir, `${mode}-${route}.png`),
          fullPage: false,
        });
      }

      for (const [name, kind] of SHEETS) {
        await goToHashScreen(page, "home");
        await page.evaluate((k) => window.__tabE2e.openSheet(k), kind);
        await page.waitForSelector(".modal .modal form, #modal-root form", { timeout: 10000 });
        await auditModalContrast(page, `${mode} sheet ${name}`, 4.5);
        report[mode].modals += 1;
        await page.screenshot({
          path: join(shotDir, `${mode}-sheet-${name}.png`),
          fullPage: false,
        });
        await page.locator('[data-action="close-modal"]').first().click({ timeout: 3000 }).catch(() => {});
      }
    } finally {
      await browser.close();
    }
  }

  writeFileSync(join(shotDir, "audit-summary.json"), JSON.stringify(report, null, 2));
  assert.ok(report.dark.pages >= ROUTES.length);
  server.close();
});