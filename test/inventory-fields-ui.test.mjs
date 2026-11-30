import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditPageContrast } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";

const FIELDS_SEED = {
  version: 2,
  places: [{ id: "loft", name: "Loft", createdAt: "2026-12-01T12:00:00.000Z", updatedAt: "2026-12-01T12:00:00.000Z" }],
  containers: [],
  items: [
    {
      id: "w1",
      name: "Torque wrench",
      stock: "plenty",
      count: 1,
      valuePence: 4500,
      lentTo: "Alex",
      lentReturn: "2026-12-20",
      expiryDate: "2026-12-18",
      minCount: 1,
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

async function webkitPage(colorScheme, seed) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme,
  });
  await context.addInitScript((inv) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
  }, seed);
  return { browser, page: await context.newPage() };
}

test("extended fields inventory UI 390 viewport light + dark", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 18800 + Math.floor(Math.random() * 500);
  const server = await startStaticServer(root, port);

  for (const mode of ["light", "dark"]) {
    const { browser, page } = await webkitPage(mode, FIELDS_SEED);
    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      const local = page.getByRole("button", { name: /local workbook/i });
      if (await local.isVisible().catch(() => false)) {
        await local.click();
        await page.waitForSelector(".dock", { state: "attached", timeout: 20000 });
      }
      await page.goto(`http://127.0.0.1:${port}/#/inventory`);
      await page.waitForSelector(".inv-value-summary", { timeout: 15000 });
      await auditPageContrast(page, `inventory fields ${mode}`);
      assert.ok(await page.locator(".inv-badge-lent").count() >= 1);
      await page.screenshot({ path: join(shotDir, `inventory-fields-390-${mode}-viewport.png`) });
    } finally {
      await browser.close();
    }
  }
  server.close();
});