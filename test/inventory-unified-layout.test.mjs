import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { INV_UNIFIED_PLACEHOLDER } from "../inventory-quick-update.js";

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
  assert.match(app, /inv-unified-mic/);
});

for (const { id, width, height } of [
  { id: "390x844", width: 390, height: 844 },
  { id: "420x912", width: 420, height: 912 },
]) {
  test(`WebKit ${id}: one box, search + add preview`, async (t) => {
    let webkit;
    try {
      ({ webkit } = await import("playwright"));
    } catch {
      t.skip("playwright not installed");
      return;
    }
    const server = await startStaticServer(join(root, "_site"), 0);
    const port = server.address().port;
    const browser = await webkit.launch();
    const page = await (await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    })).newPage();
    await page.goto(`http://127.0.0.1:${port}/#/inventory`);
    const localBtn = page.getByRole("button", { name: /local workbook/i });
    if (await localBtn.isVisible().catch(() => false)) await localBtn.click();
    await page.waitForSelector("#inv-quick-said", { timeout: 15000 });
    const manualAdds = await page.locator('[data-action="inv-add"]').count();
    assert.equal(manualAdds, 1);
  await page.fill("#inv-quick-said", "where are the hooks");
  await page.waitForSelector("#inv-results .inv-result, #inv-results .helper", { timeout: 8000 });
  await page.fill("#inv-quick-said", "put 2 RJ45 plugs in the ethernet box");
  await page.waitForSelector(".inv-add-preview", { timeout: 8000 });
  await page.screenshot({ path: `/opt/cursor/artifacts/inv-unified-${id}.png` });
    await browser.close();
    server.close();
  });
}