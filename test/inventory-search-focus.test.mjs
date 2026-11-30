import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { SEARCH_FOCUS_SEED } from "./inventory-search-focus-seed.mjs";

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
  }, SEARCH_FOCUS_SEED);
  const page = await context.newPage();
  return { browser, page };
}

test("typing in unified search keeps keyboard focus (WebKit 390)", async () => {
  const port = 18765 + Math.floor(Math.random() * 1000);
  const server = await startStaticServer(root, port);
  const { browser, page } = await webkitPage(390, 844);
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    const local = page.getByRole("button", { name: /local workbook/i });
    if (await local.isVisible().catch(() => false)) await local.click();
    await page.goto(`http://127.0.0.1:${port}/#/inventory`);
    await page.waitForSelector("#inv-quick-said", { timeout: 15000 });
    const input = page.locator("#inv-quick-said");
    await input.click();

    for (const ch of "rj") {
      await input.press(ch);
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => document.activeElement?.id || ""), "inv-quick-said", `lost focus after "${ch}"`);
    }

    const phrase = "rj45 connector";
    for (const ch of phrase.slice(2)) {
      await input.press(ch);
      await page.waitForTimeout(120);
      const active = await page.evaluate(() => document.activeElement?.id || "");
      assert.equal(active, "inv-quick-said", `lost focus after "${ch}"`);
    }

    await page.waitForTimeout(600);
    const titles = await page.locator(".inv-result strong").allTextContents();
    assert.ok(titles.some((t) => /RJ45/i.test(t)), `expected RJ45 hits, got ${titles.join(", ")}`);
    assert.ok(titles.some((t) => /connector/i.test(t)), `expected connector hit, got ${titles.join(", ")}`);
  } finally {
    await browser.close();
    server.close();
  }
});