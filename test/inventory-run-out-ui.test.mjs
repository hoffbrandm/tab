import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { INV_AI_STORAGE_KEY } from "../inventory-ai-settings.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-20T12:00:00.000Z";

const RUN_OUT_SEED = {
  version: 2,
  places: [{ id: "kit", name: "Kitchen", createdAt: at, updatedAt: at }],
  containers: [],
  items: [
    {
      id: "noprice",
      name: "Bin bags",
      stock: "plenty",
      count: 3,
      placeId: "kit",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "priced",
      name: "Masking tape",
      stock: "plenty",
      count: 2,
      placeId: "kit",
      priceEstimate: {
        amount_gbp: 4,
        range_low_gbp: 3,
        range_high_gbp: 5,
        source_label: "AR bot (rough UK retail)",
        checked_at: at,
        user_override: false,
      },
      createdAt: at,
      updatedAt: at,
    },
  ],
  deleted: [],
  notDuplicates: [],
};

function startStaticServer(dir, port) {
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
        res.writeHead(404).end();
      }
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

async function webkitPage(colorScheme, seed, aiSettings) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme,
  });
  await context.addInitScript(({ inv, ai, storageKey }) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
    if (ai) localStorage.setItem(storageKey, JSON.stringify(ai));
    if (navigator.serviceWorker?.getRegistrations) {
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) void reg.unregister();
      });
    }
    const realFetch = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      const href = String(url);
      if (href.includes("generateContent")) {
        return new Response(JSON.stringify({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify({ amount_gbp: 5.5, range_low_gbp: 4, range_high_gbp: 7 }) }],
            },
          }],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      if (href.includes("generativelanguage.googleapis.com") && href.includes("/models?")) {
        return new Response(JSON.stringify({
          models: [{
            name: "models/gemini-3.5-flash-lite",
            supportedGenerationMethods: ["generateContent"],
          }],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      return realFetch(url, init);
    };
  }, { inv: seed, ai: aiSettings, storageKey: INV_AI_STORAGE_KEY });
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.includes("generateContent")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify({ amount_gbp: 5.5, range_low_gbp: 4, range_high_gbp: 7 }) }],
            },
          }],
        }),
      });
      return;
    }
    if (url.includes("generativelanguage.googleapis.com") && url.includes("models")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ models: [{ name: "models/gemini-3.5-flash-lite" }] }),
      });
      return;
    }
    await route.continue();
  });
  return { browser, page: await context.newPage() };
}

async function openInventory(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) await local.click();
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-switch", { timeout: 15000 });
  await page.waitForFunction(
    () => window.__tabE2e?.inventory()?.items?.some((row) => row.id === "noprice"),
    { timeout: 20000 },
  );
}

async function applyNoir(page) {
  await page.evaluate(() => {
    const html = document.documentElement;
    html.style.filter = "invert(1) hue-rotate(180deg)";
    html.style.backgroundColor = "#ffffff";
    document.body.style.backgroundColor = "#ffffff";
  });
  await page.waitForTimeout(250);
}

const aiWithKey = {
  provider: "gemini",
  apiKey: "test-key",
  smartUnderstanding: true,
  priceEstimates: true,
  photoScan: false,
  geminiModel: "gemini-3.5-flash-lite",
};

test("Run out UI: zero count, auto price, To buy, preserve existing price", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 20300 + Math.floor(Math.random() * 200);
  const server = await startStaticServer(root, port);

  for (const mode of ["light", "dark", "noir"]) {
    const scheme = mode === "noir" ? "light" : mode;
    const { browser, page } = await webkitPage(scheme, RUN_OUT_SEED, aiWithKey);
    try {
      await openInventory(page, port);
      await page.waitForFunction(() => typeof window.__tabE2e?.openInventoryItemEdit === "function", { timeout: 15000 });
      await page.evaluate(() => window.__tabE2e.openInventoryItemEdit("noprice"));
      await page.waitForSelector("#inv-item-form", { timeout: 15000 });
      if (mode === "noir") await applyNoir(page);
      await page.screenshot({
        path: join(shotDir, `inventory-run-out-before-390-${mode}.png`),
        fullPage: false,
      });

      const runResult = await page.evaluate(() => window.__tabE2e.runOutItem("noprice"));
      assert.equal(runResult.ok, true, JSON.stringify(runResult));
      assert.equal(runResult.stock, "out", JSON.stringify(runResult));
      assert.equal(runResult.count, 0, JSON.stringify(runResult));
      await page.waitForSelector('[data-action="inv-view"][data-id="shop"].on', { timeout: 15000 });

      let item = await page.evaluate(() => window.__tabE2e.inventory().items.find((r) => r.id === "noprice"));
      assert.equal(item.stock, "out");
      assert.equal(item.count, 0);

      await page.waitForFunction(
        () => {
          const row = window.__tabE2e?.inventory().items.find((r) => r.id === "noprice");
          return row?.priceEstimate?.amount_gbp === 5.5;
        },
        { timeout: 12000 },
      );

      await page.waitForSelector('.inv-item-list button:has-text("Bin bags")', { timeout: 8000 }).catch(() => {});
      await page.screenshot({
        path: join(shotDir, `inventory-run-out-tobuy-390-${mode}.png`),
        fullPage: false,
      });

      const toBuy = await page.evaluate(() => window.__tabE2e.inventory().items.filter((r) => r.stock === "out" || r.stock === "low"));
      assert.equal(toBuy.filter((r) => r.id === "noprice").length, 1);
      item = await page.evaluate(() => window.__tabE2e.inventory().items.find((r) => r.id === "noprice"));
      assert.equal(item.priceEstimate.amount_gbp, 5.5);

      await page.locator('[data-action="inv-view"][data-id="items"]').click();
      await page.evaluate(() => window.__tabE2e.openInventoryItemEdit("priced"));
      await page.waitForSelector("#inv-item-form");
      await page.evaluate(() => window.__tabE2e.runOutItem("priced"));
      await page.waitForSelector('[data-action="inv-view"][data-id="shop"].on', { timeout: 15000 });
      const priced = await page.evaluate(() => window.__tabE2e.inventory().items.find((r) => r.id === "priced"));
      assert.equal(priced.priceEstimate.amount_gbp, 4);
    } finally {
      await browser.close();
    }
  }

  const { browser, page } = await webkitPage("light", RUN_OUT_SEED, { ...aiWithKey, apiKey: "" });
  try {
    await openInventory(page, port);
    await page.waitForFunction(() => typeof window.__tabE2e?.openInventoryItemEdit === "function", { timeout: 15000 });
    await page.evaluate(() => window.__tabE2e.openInventoryItemEdit("noprice"));
    await page.waitForSelector("#inv-item-form", { timeout: 15000 });
    await page.evaluate(() => window.__tabE2e.runOutItem("noprice"));
    await page.waitForSelector('[data-action="inv-view"][data-id="shop"].on', { timeout: 15000 });
    const item = await page.evaluate(() => window.__tabE2e.inventory().items.find((r) => r.id === "noprice"));
    assert.equal(item.stock, "out");
    assert.equal(item.priceEstimate, undefined);
  } finally {
    await browser.close();
  }

  {
    const { browser, page } = await webkitPage("light", RUN_OUT_SEED, aiWithKey);
    try {
      await openInventory(page, port);
      await page.evaluate(() => window.__tabE2e.openInventoryItemEdit("noprice"));
      await page.waitForSelector("#inv-item-form");
      await page.locator('#inv-item-form label:has(input[name="stock"][value="out"])').click();
      await page.waitForSelector('[data-action="inv-view"][data-id="shop"].on', { timeout: 15000 });
      const item = await page.evaluate(() => window.__tabE2e.inventory().items.find((r) => r.id === "noprice"));
      assert.equal(item.stock, "out");
      assert.equal(item.count, 0);
    } finally {
      await browser.close();
    }
  }

  server.close();
});