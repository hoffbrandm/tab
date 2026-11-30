import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-01T12:00:00.000Z";

const INV = {
  version: 2,
  places: [{ id: "loft", name: "Loft", createdAt: at, updatedAt: at }],
  containers: [{ id: "eth", name: "Networking tub", placeId: "loft", createdAt: at, updatedAt: at }],
  items: [{
    id: "short",
    name: "Torque wrench",
    stock: "low",
    placeId: "loft",
    createdAt: at,
    updatedAt: at,
  }],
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

async function openEditSheet(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) await local.click();
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.locator('button[data-action="inv-edit"]', { hasText: "Torque wrench" }).click();
  await page.waitForSelector("#inv-item-form");
}

for (const mode of ["light", "dark"]) {
  test(`Where new-name inputs visibility (${mode})`, async () => {
    mkdirSync(shotDir, { recursive: true });
    const port = 20100 + Math.floor(Math.random() * 400);
    const server = await startStaticServer(root, port);
    const { webkit } = await import("playwright");
    const browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      colorScheme: mode,
    });
    await context.addInitScript((inv) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
    }, INV);
    const page = await context.newPage();
    try {
      await openEditSheet(page, port);
      const boxName = page.locator('input[name="newContainer"]');
      const roomName = page.locator('input[name="newPlace"]');
      assert.ok(await boxName.isHidden());
      assert.ok(await roomName.isHidden());
      await page.screenshot({ path: join(shotDir, `inventory-ux-edit-default-390-${mode}.png`), fullPage: false });

      await page.locator('select[name="containerId"]').selectOption("__new__");
      await page.waitForFunction(() => {
        const el = document.querySelector('input[name="newContainer"]');
        return el && !el.hidden && getComputedStyle(el).display !== "none";
      });
      assert.ok(await boxName.isVisible());
      assert.ok(await roomName.isHidden());
      await page.screenshot({ path: join(shotDir, `inventory-ux-edit-new-box-390-${mode}.png`), fullPage: false });

      await page.locator('select[name="containerId"]').selectOption("");
      await page.locator('select[name="placeId"]').selectOption("__new__");
      await page.waitForFunction(() => {
        const el = document.querySelector('input[name="newPlace"]');
        return el && !el.hidden && getComputedStyle(el).display !== "none";
      });
      assert.ok(await boxName.isHidden());
      assert.ok(await roomName.isVisible());
      await page.screenshot({ path: join(shotDir, `inventory-ux-edit-new-room-390-${mode}.png`), fullPage: false });
    } finally {
      await browser.close();
    }
    server.close();
  });
}