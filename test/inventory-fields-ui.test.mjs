import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditPageContrast, contrastRatio } from "./theme-contrast-lib.mjs";

function md5(path) {
  return createHash("md5").update(readFileSync(path)).digest("hex");
}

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

async function openInventoryFields(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) {
    await local.click();
    await page.waitForSelector(".dock", { state: "attached", timeout: 20000 });
  }
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-value-summary", { timeout: 15000 });
}

test("extended fields inventory UI 390 viewport light + dark + Noir", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 18800 + Math.floor(Math.random() * 500);
  const server = await startStaticServer(root, port);

  const lightPath = join(shotDir, "inventory-fields-390-light-viewport.png");
  const darkPath = join(shotDir, "inventory-fields-390-dark-viewport.png");
  const noirPath = join(shotDir, "inventory-fields-390-noir-viewport.png");

  for (const [mode, path] of [["light", lightPath], ["dark", darkPath]]) {
    const { browser, page } = await webkitPage(mode, FIELDS_SEED);
    try {
      await openInventoryFields(page, port);
      await auditPageContrast(page, `inventory fields ${mode}`);
      assert.ok(await page.locator(".inv-badge-lent").count() >= 1);
      await page.screenshot({ path, fullPage: false });
    } finally {
      await browser.close();
    }
  }

  const { browser, page } = await webkitPage("light", FIELDS_SEED);
  try {
    await openInventoryFields(page, port);
    await page.evaluate(() => {
      const html = document.documentElement;
      html.style.filter = "invert(1) hue-rotate(180deg)";
      html.style.backgroundColor = "#ffffff";
      document.body.style.backgroundColor = "#ffffff";
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: noirPath, fullPage: false });
    const badge = await page.locator(".inv-badge-lent").first();
    const colors = await badge.evaluate((el) => {
      const cs = getComputedStyle(el);
      const parse = (v) => {
        const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
      };
      return { fg: parse(cs.color), bg: parse(cs.backgroundColor) };
    });
    assert.ok(contrastRatio(colors.fg, colors.bg) >= 4.5, "lent badge (noir)");
  } finally {
    await browser.close();
  }

  assert.notEqual(md5(lightPath), md5(noirPath), "Noir invert screenshot must differ from light");
  assert.notEqual(md5(darkPath), md5(noirPath), "Noir invert screenshot must differ from dark");

  server.close();
});