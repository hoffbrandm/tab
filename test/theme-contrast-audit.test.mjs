import test from "node:test";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditPageContrast } from "./theme-contrast-lib.mjs";
import { DUP_SUGGESTIONS_SEED } from "./inventory-dup-suggestions-seed.mjs";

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

async function webkitContext(colorScheme, seed) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme,
  });
  await context.addInitScript((inv) => {
    if (inv) sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
  }, seed);
  const page = await context.newPage();
  return { browser, page };
}

async function bootLocal(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) {
    await local.click();
    await page.waitForSelector(".dock", { state: "attached", timeout: 25000 });
  }
}

for (const scheme of ["light", "dark"]) {
  test(`contrast audit: Home (${scheme})`, async () => {
    const port = 16000 + Math.floor(Math.random() * 1000);
    const server = await startStaticServer(root, port);
    const { browser, page } = await webkitContext(scheme, null);
    try {
      await bootLocal(page, port);
      if (!page.url().includes("#/home")) {
        await page.goto(`http://127.0.0.1:${port}/#/home`);
      }
      await page.waitForSelector(".dock .dock-item", { state: "attached", timeout: 25000 });
      await auditPageContrast(page, `Home ${scheme}`);
    } finally {
      await browser.close();
      server.close();
    }
  });

  test(`contrast audit: Inventory (${scheme})`, async () => {
    const port = 16100 + Math.floor(Math.random() * 1000);
    const server = await startStaticServer(root, port);
    const { browser, page } = await webkitContext(scheme, DUP_SUGGESTIONS_SEED);
    try {
      await bootLocal(page, port);
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector(".inv-switch", { timeout: 15000 });
      await page.locator(".inv-near-dup-summary").click().catch(() => {});
      await auditPageContrast(page, `Inventory ${scheme}`);
    } finally {
      await browser.close();
      server.close();
    }
  });
}