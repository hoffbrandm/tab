import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  INV_QUICK_PLACEHOLDER,
  INV_SEARCH_PLACEHOLDER,
} from "../inventory-quick-update.js";
import { parseInventory, applyUpdate, searchItems, understandSearch } from "../inventory.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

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
        res.writeHead(404).end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

test("placeholders export Add vs Search copy", () => {
  assert.match(INV_QUICK_PLACEHOLDER, /^Add: 3 RJ45 plugs, Ethernet box$/);
  assert.match(INV_SEARCH_PLACEHOLDER, /Have we got/i);
  assert.doesNotMatch(INV_QUICK_PLACEHOLDER, /Where are/i);
  assert.ok(INV_QUICK_PLACEHOLDER.length <= 34);
});

test("search answers how many / where without using add parser", () => {
  const inv = parseInventory({
    version: 2,
    items: [],
    places: [],
    containers: [],
  });
  applyUpdate(inv, { name: "RJ45 plug", location: "Ethernet box", stock: "plenty", count: 3, forceNew: true });
  const howMany = searchItems(inv, understandSearch("how many RJ45 plugs"));
  assert.ok(howMany.results.length >= 1);
  assert.match(howMany.results[0].item.name, /RJ45/i);
});

test("inventory screen source separates Search panel before Add panel", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  const searchAt = app.indexOf("inventorySearchSection()");
  const addAt = app.indexOf("inventoryQuickUpdateSection()");
  const screenBody = app.slice(app.indexOf("function inventoryScreen()"), app.indexOf("function smartLine()"));
  const addBody = app.slice(app.indexOf("function inventoryQuickUpdateSection()"), app.indexOf("function showsInventoryItemPick"));
  assert.ok(searchAt > 0 && addAt > 0);
  assert.ok(screenBody.indexOf("inventorySearchSection()") < screenBody.indexOf("inventoryQuickUpdateSection()"));
  assert.match(addBody, /inv-add-submit/);
  assert.doesNotMatch(addBody, /Check<\/button>/);
  assert.doesNotMatch(addBody, /inv-quick-send/);
  assert.doesNotMatch(addBody, /Add manually[\s\S]*·/);
  assert.match(app, /inv-prefill-add/);
});

for (const { id, width, height } of [
  { id: "390x844", width: 390, height: 844 },
  { id: "420x912", width: 420, height: 912 },
]) {
  test(`WebKit ${id}: Search and Add panels visible and ordered`, async (t) => {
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
    const page = await (await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    })).newPage();
    await page.goto(`http://127.0.0.1:${port}/#/inventory`);
    const localBtn = page.getByRole("button", { name: /local workbook/i });
    if (await localBtn.isVisible().catch(() => false)) await localBtn.click();
    await page.waitForSelector("#inv-search", { timeout: 15000 });
    await page.waitForSelector("#inv-quick-said", { timeout: 15000 });
    const searchLabel = await page.locator("#inv-search-label").textContent();
    const addLabel = await page.locator("#inv-add-label").textContent();
    assert.equal(searchLabel?.trim(), "Search");
    assert.equal(addLabel?.trim(), "Add");
    const order = await page.evaluate(() => {
      const s = document.querySelector(".inv-search-panel");
      const a = document.querySelector(".inv-add-panel");
      if (!s || !a) return false;
      return (s.compareDocumentPosition(a) & 4) === 4;
    });
    assert.equal(order, true);
    const manualAdds = await page.locator('[data-action="inv-add"]').count();
    assert.equal(manualAdds, 1, "single manual-add entry point");
    await page.fill("#inv-search", "RJ45");
    await page.waitForSelector('[data-action="inv-prefill-add"]', { timeout: 8000 });
    await page.locator('[data-action="inv-prefill-add"]').tap();
    await page.waitForFunction(() => document.querySelector("#inv-quick-said")?.value.includes("RJ45"));
    assert.equal(await page.evaluate(() => document.body.classList.contains("modal-open")), false);
    await page.screenshot({ path: `/opt/cursor/artifacts/inv-search-add-${id}.png` });
    await browser.close();
    server.close();
  });
}