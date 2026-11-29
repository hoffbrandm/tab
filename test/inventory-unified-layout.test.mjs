import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { INV_UNIFIED_PLACEHOLDER } from "../inventory-quick-update.js";
import { UNIFIED_LAYOUT_SEED } from "./inventory-unified-seed.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function startStaticServer(dir, port) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = req.url?.split("?")[0] || "/";
      const file = path === "/" ? "/index.html" : path;
      try {
        const full = join(dir, decodeURIComponent(file));
        const ext = full.slice(full.lastIndexOf("."));
        const types = {
          ".js": "application/javascript",
          ".css": "text/css",
          ".html": "text/html",
        };
        res.writeHead(200, { "content-type": types[ext] || "text/plain" });
        res.end(readFileSync(full));
      } catch {
        res.writeHead(404).end();
      }
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

test("unified placeholder", () => {
  assert.match(INV_UNIFIED_PLACEHOLDER, /Search or say what you're adding/);
});

test("app uses one inventoryUnifiedSection", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.match(app, /function inventoryUnifiedSection\(\)/);
  assert.doesNotMatch(app, /function inventorySearchSection\(\)/);
  assert.doesNotMatch(app, /id="inv-search"/);
  assert.match(app, /inv-preview-save/);
  assert.match(app, /intent === "add"/);
});

async function webkitPage(width, height) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, UNIFIED_LAYOUT_SEED);
  const page = await context.newPage();
  return { browser, page };
}

const SNAPSHOT_PHRASES = [
  {
    slug: "rj45-box",
    text: "put 2 RJ45 plugs in the ethernet box",
    assertPreview: async (page) => {
      await page.waitForSelector(".inv-add-preview", { timeout: 8000 });
      const item = await page.locator(".inv-add-preview-fields dd").first().textContent();
      const count = await page.locator(".inv-add-preview-fields div:nth-child(2) dd").textContent();
      const room = await page.locator(".inv-add-preview-fields div:nth-child(3) dd").textContent();
      const box = await page.locator(".inv-add-preview-fields div:nth-child(4) dd").textContent();
      assert.match(item || "", /RJ45 plug/i);
      assert.equal(count?.trim(), "2");
      assert.match(room || "", /Walk-in/i);
      assert.match(box || "", /Ethernet box/i);
      const emptySearch = await page.locator('#inv-results .helper:has-text("Nothing like")').count();
      assert.equal(emptySearch, 0);
    },
  },
  {
    slug: "walk-in",
    text: "put 2 RJ45 plugs in the ethernet box in the walk-in",
    assertPreview: async (page) => {
      await page.waitForSelector(".inv-add-preview", { timeout: 8000 });
      const room = await page.locator(".inv-add-preview-fields div:nth-child(3) dd").textContent();
      assert.match(room || "", /Walk-in/i);
    },
  },
];

for (const { id, width, height } of [
  { id: "390x844", width: 390, height: 844 },
  { id: "420x912", width: 420, height: 912 },
]) {
  test(`WebKit ${id}: seeded workbook captures`, async (t) => {
    try {
      await import("playwright");
    } catch {
      t.skip("playwright not installed");
      return;
    }
    const server = await startStaticServer(join(root, "_site"), 0);
    const port = server.address().port;
    const { browser, page } = await webkitPage(width, height);
    await page.goto(`http://127.0.0.1:${port}/`);
    const local = page.getByRole("button", { name: /local workbook/i });
    if (await local.isVisible().catch(() => false)) await local.click();
    await page.goto(`http://127.0.0.1:${port}/#/inventory`);
    await page.waitForSelector("#inv-quick-said", { timeout: 15000 });
    const manualAdds = await page.locator('[data-action="inv-add"]').count();
    assert.equal(manualAdds, 1);

    for (const shot of SNAPSHOT_PHRASES) {
      await page.fill("#inv-quick-said", shot.text);
      await page.waitForTimeout(400);
      await shot.assertPreview(page);
      if (shot.slug === "rj45-box") {
        await page.screenshot({ path: `/opt/cursor/artifacts/inv-unified-${id}.png` });
      }
      if (shot.slug === "walk-in" && id === "390x844") {
        await page.screenshot({ path: `/opt/cursor/artifacts/inv-unified-walkin-${id}.png` });
      }
    }

    await browser.close();
    server.close();
  });
}