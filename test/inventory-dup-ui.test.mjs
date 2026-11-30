import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { DUP_SUGGESTIONS_SEED } from "./inventory-dup-suggestions-seed.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const artifacts = join(root, "test-artifacts");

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

async function webkitPage(width, height, colorScheme) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    colorScheme: colorScheme || "light",
  });
  await context.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, DUP_SUGGESTIONS_SEED);
  const page = await context.newPage();
  return { browser, page };
}

test("duplicate pair cards at 390 WebKit light + dark", async () => {
  mkdirSync(artifacts, { recursive: true });
  const port = 17765 + Math.floor(Math.random() * 1000);
  const server = await startStaticServer(root, port);

  for (const mode of ["light", "dark"]) {
    const { browser, page } = await webkitPage(390, 844, mode);
    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      const local = page.getByRole("button", { name: /local workbook/i });
      if (await local.isVisible().catch(() => false)) await local.click();
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector(".inv-near-dup", { state: "attached", timeout: 15000 });
      const summary = page.locator(".inv-near-dup-summary");
      await summary.click();
      await page.waitForSelector(".inv-dup-pair", { timeout: 5000 });
      assert.ok(await page.locator(".inv-dup-mini").count() >= 2);
      assert.ok(await page.locator('.inv-dup-btn:has-text("Merge")').count() >= 1);
      assert.ok(await page.locator('.inv-dup-btn:has-text("Not the same")').count() >= 1);
      const maleFemale = await page.locator('.inv-dup-mini:has-text("Male")').count();
      assert.equal(maleFemale, 0, "qualifier-opposite pairs should not appear");
      await page.screenshot({
        path: join(artifacts, `inventory-dup-suggestions-390-${mode}.png`),
        fullPage: true,
      });
    } finally {
      await browser.close();
    }
  }

  server.close();
});