import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = "2026-01-01T00:00:00.000Z";

const SEED = {
  version: 2,
  places: Array.from({ length: 14 }, (_, i) => ({
    id: `p-${i}`,
    name: `Room ${i + 1}`,
    createdAt: at,
    updatedAt: at,
  })),
  containers: [],
  items: [],
  deleted: [],
};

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

test("WebKit 390px: sticky save bar keeps last field above button", async (t) => {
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
    viewport: { width: 390, height: 600 },
    isMobile: true,
    hasTouch: true,
  })).newPage();
  await page.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, SEED);
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.click('[data-action="local-workbook"]');
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.goto(`http://127.0.0.1:${port}/#/more`);
  await page.locator('[data-action="inv-locations-manage"]').first().click();
  await page.waitForSelector(".sheet-save-bar", { timeout: 8000 });
  const lastTap = page.locator(".inv-loc-tap").last();
  await lastTap.scrollIntoViewIfNeeded();
  const layout = await page.evaluate(() => {
    const scroll = document.querySelector(".sheet-scroll");
    const bar = document.querySelector(".sheet-save-bar");
    const last = document.querySelector(".inv-loc-tap:last-of-type");
    if (!scroll || !bar || !last) return null;
    const br = bar.getBoundingClientRect();
    const lr = last.getBoundingClientRect();
    const sr = scroll.getBoundingClientRect();
    return {
      barTop: br.top,
      lastBottom: lr.bottom,
      scrollBottom: sr.bottom,
      barVisible: br.top < window.innerHeight && br.bottom > 0,
    };
  });
  assert.ok(layout?.barVisible, "save bar should stay visible in the viewport");
  assert.ok(layout.lastBottom <= layout.barTop + 2, "last room row should sit above the sticky save bar");
  assert.ok(layout.lastBottom <= layout.scrollBottom + 1, "last field should be inside the scroll area");
  await page.locator('[data-action="inv-add-place"]').click();
  await page.waitForSelector("#inv-place-form .sheet-save-bar", { timeout: 8000 });
  await page.fill('#inv-place-form input[name="name"]', "Loft");
  assert.ok(await page.$eval("#inv-place-form .sheet-save-bar", (el) => el.classList.contains("sheet-save-bar--dirty")));
  await page.screenshot({ path: "/opt/cursor/artifacts/sticky-save-rooms-390.png", fullPage: false });
  await browser.close();
  server.close();
});