import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditPageContrast } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";

const SEED = {
  version: 2,
  places: [{ id: "loft", name: "Loft", createdAt: "2026-12-01T12:00:00.000Z", updatedAt: "2026-12-01T12:00:00.000Z" }],
  containers: [],
  items: [
    {
      id: "w1",
      name: "Demo safe",
      stock: "plenty",
      valuePence: 25000,
      placeId: "loft",
      updatedAt: "2026-12-01T12:00:00.000Z",
      createdAt: "2026-12-01T12:00:00.000Z",
    },
  ],
  deleted: [],
  notDuplicates: [],
};

function md5(path) {
  return createHash("md5").update(readFileSync(path)).digest("hex");
}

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

async function webkitPage(colorScheme) {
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
  }, SEED);
  return { browser, page: await context.newPage() };
}

test("offline + insurance UI 390 light + dark + Noir", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 19400 + Math.floor(Math.random() * 500);
  const server = await startStaticServer(root, port);

  const lightPath = join(shotDir, "inventory-offline-390-light-viewport.png");
  const darkPath = join(shotDir, "inventory-offline-390-dark-viewport.png");
  const noirPath = join(shotDir, "inventory-offline-390-noir-viewport.png");

  async function open(page, port) {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    const local = page.getByRole("button", { name: /local workbook/i });
    if (await local.isVisible().catch(() => false)) {
      await local.click();
      await page.waitForSelector(".dock", { state: "attached", timeout: 20000 });
    }
    await page.goto(`http://127.0.0.1:${port}/#/inventory`);
    await page.waitForSelector(".inv-insurance-btn", { timeout: 15000 });
    await page.waitForSelector(".inv-browse-field select", { timeout: 15000 });
  }

  for (const [mode, path] of [["light", lightPath], ["dark", darkPath]]) {
    const { browser, page } = await webkitPage(mode);
    try {
      await open(page, port);
      await auditPageContrast(page, `inventory offline ${mode}`);
      await page.screenshot({ path, fullPage: false });
    } finally {
      await browser.close();
    }
  }

  const { browser, page } = await webkitPage("light");
  try {
    await open(page, port);
    await page.evaluate(() => {
      const html = document.documentElement;
      html.style.filter = "invert(1) hue-rotate(180deg)";
      html.style.backgroundColor = "#ffffff";
      document.body.style.backgroundColor = "#ffffff";
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: noirPath, fullPage: false });
  } finally {
    await browser.close();
  }

  assert.notEqual(md5(lightPath), md5(noirPath), "Noir invert screenshot must differ from light");
  assert.notEqual(md5(darkPath), md5(noirPath), "Noir invert screenshot must differ from dark");

  server.close();
});