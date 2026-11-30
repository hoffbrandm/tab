import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditPageContrast } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const DEMO_JPEG_B64 = readFileSync(join(root, "test/fixtures/demo-inventory-thumb.jpg")).toString("base64");

const MEDIA_SEED = {
  version: 1,
  blobs: {
    "ph-test-thumb": {
      mime: "image/jpeg",
      data: DEMO_JPEG_B64,
      w: 48,
      h: 48,
      at: "2026-12-01T12:00:00.000Z",
    },
  },
};

const INV_SEED = {
  version: 2,
  places: [{ id: "loft", name: "Loft", createdAt: "2026-12-01T12:00:00.000Z", updatedAt: "2026-12-01T12:00:00.000Z" }],
  containers: [],
  items: [
    {
      id: "cam1",
      name: "Demo camera",
      stock: "plenty",
      photoId: "ph-test-thumb",
      placeId: "loft",
      updatedAt: "2026-12-01T12:00:00.000Z",
      createdAt: "2026-12-01T12:00:00.000Z",
    },
    {
      id: "lid1",
      name: "Demo lid",
      stock: "plenty",
      placeId: "loft",
      updatedAt: "2026-12-01T12:00:00.000Z",
      createdAt: "2026-12-01T12:00:00.000Z",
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
  await context.addInitScript(({ inv, media }) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
    sessionStorage.setItem("tab.test.inventory-media", JSON.stringify(media));
  }, { inv: INV_SEED, media: MEDIA_SEED });
  return { browser, page: await context.newPage() };
}

test("inventory item row text aligns 12px past thumb (light + dark)", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 19600 + Math.floor(Math.random() * 500);
  const server = await startStaticServer(root, port);

  const lightPath = join(shotDir, "inventory-row-align-390-light-viewport.png");
  const darkPath = join(shotDir, "inventory-row-align-390-dark-viewport.png");

  for (const [mode, path] of [["light", lightPath], ["dark", darkPath]]) {
    const { browser, page } = await webkitPage(mode);
    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      const local = page.getByRole("button", { name: /local workbook/i });
      if (await local.isVisible().catch(() => false)) {
        await local.click();
        await page.waitForSelector(".dock", { state: "attached", timeout: 20000 });
      }
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector("button.inv-item-row.line-main", { timeout: 15000 });
      await auditPageContrast(page, `inventory rows ${mode}`);
      const metrics = await page.evaluate(() => {
        const rows = [...document.querySelectorAll("button.inv-item-row.line-main")];
        return rows.map((row) => {
          const thumb = row.querySelector(".inv-row-thumb, .inv-row-photo-placeholder");
          const copy = row.querySelector(".inv-item-row-copy");
          if (!thumb || !copy) return null;
          const t = thumb.getBoundingClientRect();
          const c = copy.getBoundingClientRect();
          return { gap: c.left - t.right, textLeft: c.left };
        }).filter(Boolean);
      });
      assert.equal(metrics.length, 2);
      const textLefts = metrics.map((m) => m.textLeft);
      assert.ok(Math.abs(textLefts[0] - textLefts[1]) < 1.5, "name blocks share the same left edge");
      for (const m of metrics) {
        assert.ok(m.gap >= 11 && m.gap <= 13.5, `12px gap past thumb, got ${m.gap}`);
      }
      await page.screenshot({ path, fullPage: false });
    } finally {
      await browser.close();
    }
  }

  server.close();
});