import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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

async function addManualItem(page, name) {
  await page.getByRole("button", { name: /Add manually/i }).tap();
  await page.waitForSelector("#inv-item-form .sheet-save-bar", { timeout: 8000 });
  await page.fill('#inv-item-form input[name="name"]', name);
  await page.locator('#inv-item-form .sheet-save-bar button[type="submit"]').tap();
  await page.waitForSelector("#inv-item-form", { state: "detached", timeout: 8000 });
}

test("WebKit 390px: manual add and voice confirm save three items into the list", async (t) => {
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
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })).newPage();
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator('[data-action="local-workbook"]').tap();
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector('[data-action="inv-add"]', { timeout: 15000 });

  const names = ["Widget Alpha", "Widget Beta", "Widget Gamma"];
  for (const name of names) {
    await addManualItem(page, name);
    await page.waitForTimeout(300);
    const n = await page.evaluate(() => window.__tabInventoryTest?.().count ?? 0);
    assert.equal(n, names.indexOf(name) + 1, `after adding ${name}`);
  }

  await page.fill("#inv-quick-said", "Picture hooks in the kitchen drawer");
  await page.waitForSelector(".inv-add-preview", { timeout: 15000 });
  await page.locator('[data-action="inv-preview-edit"]').tap();
  await page.waitForSelector("#inv-quick-confirm-form .sheet-save-bar", { timeout: 15000 });
  const voiceName = await page.inputValue('#inv-quick-confirm-form input[name="name"]');
  assert.ok(voiceName.trim(), "voice check should propose an item name");
  await page.locator('#inv-quick-confirm-form .sheet-save-bar button[type="submit"]').tap();
  await page.waitForSelector("#inv-quick-confirm-form", { state: "detached", timeout: 12000 });

  const snapshot = await page.evaluate(() => window.__tabInventoryTest?.() || { count: 0, names: [] });
  assert.equal(snapshot.count, 4, `in-memory inventory should hold four items; got ${snapshot.names.join(", ")}`);
  assert.ok(snapshot.names.some((n) => /widget alpha/i.test(n)));
  assert.ok(snapshot.names.some((n) => /hook/i.test(n)));

  const rowCount = await page.locator(".inv-item-row").count();
  assert.equal(rowCount, 4, "list should show four scannable rows");

  const tabLabel = await page.locator('[data-action="inv-view"][data-id="items"]').textContent();
  assert.match(tabLabel || "", /\(4\)/);

  await page.screenshot({ path: "/opt/cursor/artifacts/inv-list-four-items-390.png", fullPage: false });
  await page.getByRole("button", { name: /Add manually/i }).tap();
  await page.waitForSelector("#inv-item-form .sheet-save-bar", { timeout: 8000 });
  await page.screenshot({ path: "/opt/cursor/artifacts/inv-manual-add-sheet-390.png", fullPage: false });

  await browser.close();
  server.close();
});