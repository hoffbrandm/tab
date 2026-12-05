import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-15T12:00:00.000Z";

const SEED = {
  version: 2,
  places: [],
  containers: [],
  items: [{
    id: "sock",
    name: "Plug socket",
    stock: "plenty",
    count: 2,
    createdAt: at,
    updatedAt: at,
  }],
  deleted: [],
  notDuplicates: [],
};

const MOCK_SCAN = {
  items: [
    { name: "Plug socket", count: 3, confidence: 0.88, note: "white" },
    { name: "Fuse", count: 6, confidence: 0.72, note: "" },
  ],
};

const DEMO_JPEG_B64 = readFileSync(join(root, "test/fixtures/demo-inventory-thumb.jpg")).toString("base64");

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

test("photo scan UI (mocked vision) light and dark", async () => {
  mkdirSync(shotDir, { recursive: true });

  const port = 20300 + Math.floor(Math.random() * 200);
  const server = await startStaticServer(root, port);
  const { webkit } = await import("playwright");

  for (const mode of ["light", "dark"]) {
    const browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      colorScheme: mode,
    });
    await context.addInitScript((seed) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
      localStorage.setItem("tab.inventory.ai.v1", JSON.stringify({
        provider: "gemini",
        apiKey: "test-key",
        smartUnderstanding: true,
        priceEstimates: false,
        photoScan: true,
        geminiModel: "gemini-2.0-flash",
      }));
    }, SEED);
    const page = await context.newPage();
    await page.route(/generativelanguage\.googleapis\.com/, async (route) => {
      if (route.request().url().includes("generateContent")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            candidates: [{
              content: {
                parts: [{ text: JSON.stringify(MOCK_SCAN) }],
              },
            }],
          }),
        });
      } else {
        await route.fulfill({ status: 200, body: '{"models":[]}' });
      }
    });

    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      const local = page.getByRole("button", { name: /local workbook/i });
      if (await local.isVisible().catch(() => false)) await local.click();
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector(".inv-scan-btn", { timeout: 15000 });
      await page.screenshot({
        path: join(shotDir, `inventory-photo-scan-button-390-${mode}.png`),
        fullPage: false,
      });
      const preview = `data:image/jpeg;base64,${DEMO_JPEG_B64}`;
      await page.evaluate(({ items, thumb }) => {
        window.__tabE2e.openPhotoScanReviewFixture(items, thumb);
      }, { items: MOCK_SCAN.items, thumb: preview });
      await page.waitForSelector("#inv-photo-scan-review-form", { timeout: 10000 });
      await page.screenshot({
        path: join(shotDir, `inventory-photo-scan-review-390-${mode}.png`),
        fullPage: false,
      });
      const existingMode = await page.locator('input[name="scanMode_scan-0"][value="existing"]').count();
      assert.ok(existingMode > 0, "existing item offers add-to-existing");
      assert.ok(await page.locator('input[name="scanLocation_scan-0"]').isVisible());
      assert.ok(await page.locator('input[name="scanAmount_scan-0"]').isVisible());
      await page.fill('input[name="scanName_scan-1"]', "Demo fuse, garage");
      await page.dispatchEvent('input[name="scanName_scan-1"]', "input");
      const hint = page.locator('[data-scan-parse-hint="scan-1"]');
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-scan-parse-hint="scan-1"]');
        return el && !el.hidden && el.textContent.includes("location");
      }, { timeout: 3000 });
    } finally {
      await browser.close();
    }
  }

  const { browser, page } = await webkit.launch().then(async (b) => {
    const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      colorScheme: "dark",
    });
    await ctx.addInitScript((seed) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
      localStorage.setItem("tab.inventory.ai.v1", JSON.stringify({
        provider: "gemini",
        apiKey: "test-key",
        smartUnderstanding: true,
        photoScan: true,
        geminiModel: "gemini-2.0-flash",
      }));
    }, SEED);
    const p = await ctx.newPage();
    return { browser: b, page: p };
  });
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    const local = page.getByRole("button", { name: /local workbook/i });
    if (await local.isVisible().catch(() => false)) await local.click();
    await page.evaluate(({ items, thumb }) => {
      window.__tabE2e.openPhotoScanReviewFixture(items, thumb);
    }, { items: MOCK_SCAN.items, thumb: `data:image/jpeg;base64,${DEMO_JPEG_B64}` });
    await page.waitForSelector("#inv-photo-scan-review-form");
    await page.evaluate(() => {
      document.documentElement.style.filter = "invert(1) hue-rotate(180deg)";
    });
    await page.waitForTimeout(200);
    await page.screenshot({
      path: join(shotDir, "inventory-photo-scan-review-390-noir.png"),
      fullPage: false,
    });
    const loc = page.locator('input[name="scanLocation_scan-0"]');
    const colors = await loc.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { fg: cs.color, bg: cs.backgroundColor };
    });
    assert.ok(colors.fg && colors.bg, "location field readable in noir");
  } finally {
    await browser.close();
  }

  server.close();
});