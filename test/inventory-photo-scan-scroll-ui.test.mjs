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

/** Synthetic fixture rows — no household data. */
const MANY_SCAN_ITEMS = [
  { name: "Plug socket", count: 3, confidence: 0.88, note: "white" },
  { name: "Fuse 3A", count: 6, confidence: 0.72, note: "" },
  { name: "Fuse 5A", count: 4, confidence: 0.7, note: "" },
  { name: "Cable clip", count: 12, confidence: 0.65, note: "" },
  { name: "Wall plug", count: 2, confidence: 0.6, note: "" },
  { name: "Spare breaker", count: 1, confidence: 0.55, note: "" },
];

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

test("photo scan review sheet scrolls with sticky footer (390 light/dark)", async () => {
  mkdirSync(shotDir, { recursive: true });

  const port = 20340 + Math.floor(Math.random() * 200);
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
        photoScan: true,
        geminiModel: "gemini-2.0-flash",
      }));
    }, SEED);
    const page = await context.newPage();

    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      const local = page.getByRole("button", { name: /local workbook/i });
      if (await local.isVisible().catch(() => false)) await local.click();
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector(".inv-scan-btn", { timeout: 15000 });

      const preview = `data:image/jpeg;base64,${DEMO_JPEG_B64}`;
      await page.evaluate(({ items, thumb }) => {
        window.__tabE2e.openPhotoScanReviewFixture(items, thumb);
      }, { items: MANY_SCAN_ITEMS, thumb: preview });
      await page.waitForSelector("#inv-photo-scan-review-form", { timeout: 10000 });

      const layout = await page.evaluate(() => {
        const form = document.getElementById("inv-photo-scan-review-form");
        const scroll = form?.querySelector(".sheet-scroll");
        const bar = form?.querySelector(".sheet-save-bar");
        const rows = form?.querySelectorAll(".inv-scan-review-row") || [];
        if (!form || !scroll || !bar || rows.length < 4) return null;
        const confirm = bar.querySelector("button[type=submit].primary");
        const br = bar.getBoundingClientRect();
        const cr = confirm?.getBoundingClientRect();
        const beforeScroll = scroll.scrollTop;
        scroll.scrollTop = scroll.scrollHeight;
        const last = rows[rows.length - 1];
        const lr = last.getBoundingClientRect();
        return {
          rowCount: rows.length,
          enhanced: form.dataset.sheetEnhanced === "1",
          scrollable: scroll.scrollHeight > scroll.clientHeight + 8,
          scrollMoved: scroll.scrollTop > beforeScroll,
          barVisible: br.top > 0 && br.top < window.innerHeight,
          confirmVisible: Boolean(cr && cr.top > 0 && cr.top < window.innerHeight),
          confirmAboveFold: Boolean(cr && cr.top >= 0 && cr.top < window.innerHeight),
          lastReachable: lr.top < br.top,
          touchAction: getComputedStyle(scroll).touchAction,
          overflowY: getComputedStyle(scroll).overflowY,
        };
      });

      assert.ok(layout, "scan review sheet layout");
      assert.ok(layout.rowCount >= 4, "fixture should render 4+ rows");
      assert.equal(layout.enhanced, true, "sheet uses data-sheet-enhanced");
      assert.equal(layout.overflowY, "auto", "scroll region overflow");
      assert.ok(layout.scrollable, `scroll body should overflow (${mode})`);
      assert.ok(layout.scrollMoved, `scrollTop should move (${mode})`);
      assert.ok(layout.barVisible, `sticky footer visible (${mode})`);
      assert.ok(layout.confirmVisible, `Confirm visible in viewport (${mode})`);
      assert.ok(layout.lastReachable, `last row reachable above footer (${mode})`);
      assert.equal(layout.touchAction, "pan-y", "touch scrolling allowed in sheet");

      await page.screenshot({
        path: join(shotDir, `inventory-photo-scan-review-scroll-390-${mode}.png`),
        fullPage: false,
      });
    } finally {
      await browser.close();
    }
  }

  server.close();
});