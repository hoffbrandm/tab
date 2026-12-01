import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { contrastRatio } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-15T12:00:00.000Z";

const PRICE_SEED = {
  version: 2,
  places: [{ id: "kit", name: "Kitchen", createdAt: at, updatedAt: at }],
  containers: [],
  items: [
    {
      id: "glue",
      name: "Super glue",
      stock: "out",
      placeId: "kit",
      count: 0,
      priceEstimate: {
        amount_gbp: 5,
        range_low_gbp: 4,
        range_high_gbp: 7,
        source_label: "AR bot (rough UK retail)",
        checked_at: at,
        user_override: false,
      },
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "tape",
      name: "Masking tape",
      stock: "low",
      placeId: "kit",
      priceEstimate: {
        amount_gbp: 3,
        range_low_gbp: 2,
        range_high_gbp: 5,
        source_label: "Manual override",
        checked_at: at,
        user_override: true,
      },
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "ok",
      name: "Cable ties",
      stock: "plenty",
      placeId: "kit",
      priceEstimate: {
        amount_gbp: 8,
        range_low_gbp: 6,
        range_high_gbp: 10,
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

async function webkitPage(colorScheme) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme,
  });
  await context.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, PRICE_SEED);
  return { browser, page: await context.newPage() };
}

test("price estimate UI screenshots (light, dark)", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 20100 + Math.floor(Math.random() * 200);
  const server = await startStaticServer(root, port);

  for (const mode of ["light", "dark"]) {
    const { browser, page } = await webkitPage(mode);
    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      const local = page.getByRole("button", { name: /local workbook/i });
      if (await local.isVisible().catch(() => false)) await local.click();
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector(".inv-switch", { timeout: 15000 });
      await page.locator('[data-action="inv-view"][data-id="shop"]').click();
      await page.waitForSelector(".inv-tobuy-total", { timeout: 5000 });
      const totalText = await page.locator(".inv-tobuy-total").textContent();
      assert.match(totalText, /£8/);
      const chipContrast = await page.evaluate(() => {
        const parse = (v) => {
          const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
        };
        const el = document.querySelector(".inv-badge-estimate");
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { fg: parse(cs.color), bg: parse(cs.backgroundColor) };
      });
      assert.ok(chipContrast?.fg && chipContrast.bg);
      assert.ok(contrastRatio(chipContrast.fg, chipContrast.bg) >= 4.5, `estimate chip ${mode}`);
      await page.screenshot({
        path: join(shotDir, `inventory-price-tobuy-390-${mode}.png`),
        fullPage: false,
      });
      await page.locator('[data-action="inv-view"][data-id="items"]').click();
      await page.waitForSelector(".inv-badge-estimate", { timeout: 5000 });
      await page.screenshot({
        path: join(shotDir, `inventory-price-list-390-${mode}.png`),
        fullPage: false,
      });
    } finally {
      await browser.close();
    }
  }

  server.close();
});