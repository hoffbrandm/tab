import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditPageContrast, contrastRatio } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const DEMO_JPEG_B64 = readFileSync(join(root, "test/fixtures/demo-inventory-thumb.jpg")).toString("base64");

const MEDIA_SEED = {
  version: 1,
  blobs: {
    "ph-test-thumb": {
      mime: "image/jpeg",
      data: DEMO_JPEG_B64,
      w: 48,
      h: 48,
      at: "2026-12-01T12:00:00.000Z",
    },
  },
};

const INV_SEED = {
  version: 2,
  places: [{ id: "loft", name: "Loft", createdAt: "2026-12-01T12:00:00.000Z", updatedAt: "2026-12-01T12:00:00.000Z" }],
  containers: [],
  items: [
    {
      id: "cam1",
      name: "Demo camera",
      stock: "plenty",
      photoId: "ph-test-thumb",
      valuePence: 12000,
      placeId: "loft",
      updatedAt: "2026-12-01T12:00:00.000Z",
      createdAt: "2026-12-01T12:00:00.000Z",
    },
    {
      id: "lid1",
      name: "Demo lid",
      stock: "plenty",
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
  await context.addInitScript(({ inv, media }) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
    sessionStorage.setItem("tab.test.inventory-media", JSON.stringify(media));
  }, { inv: INV_SEED, media: MEDIA_SEED });
  return { browser, page: await context.newPage() };
}

async function openInventory(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) {
    await local.click();
    await page.waitForSelector(".dock", { state: "attached", timeout: 20000 });
  }
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-row-thumb", { timeout: 15000 });
  await page.waitForSelector(".inv-browse-field select", { timeout: 15000 });
}

test("inventory media thumbs 390 light + dark + Noir", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 19200 + Math.floor(Math.random() * 500);
  const server = await startStaticServer(root, port);

  const lightPath = join(shotDir, "inventory-media-390-light-viewport.png");
  const darkPath = join(shotDir, "inventory-media-390-dark-viewport.png");
  const noirPath = join(shotDir, "inventory-media-390-noir-viewport.png");

  for (const [mode, path] of [["light", lightPath], ["dark", darkPath]]) {
    const { browser, page } = await webkitPage(mode);
    try {
      await openInventory(page, port);
      await auditPageContrast(page, `inventory media ${mode}`);
      const img = page.locator(".inv-row-thumb").first();
      const ok = await img.evaluate((el) => {
        const canvas = document.createElement("canvas");
        canvas.width = 8;
        canvas.height = 8;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(el, 0, 0, 8, 8);
        const { data } = ctx.getImageData(0, 0, 8, 8);
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] !== data[i + 1] || data[i] !== data[i + 2]) return true;
          if (data[i] < 250 || data[i] > 5) return true;
        }
        return false;
      });
      assert.ok(ok, "row thumb should render non-flat demo pixels");
      assert.ok(await page.locator(".inv-row-photo-placeholder").count() >= 1);
      await page.screenshot({ path, fullPage: false });
    } finally {
      await browser.close();
    }
  }

  const { browser, page } = await webkitPage("light");
  try {
    await openInventory(page, port);
    await page.evaluate(() => {
      const html = document.documentElement;
      html.style.filter = "invert(1) hue-rotate(180deg)";
      html.style.backgroundColor = "#ffffff";
      document.body.style.backgroundColor = "#ffffff";
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: noirPath, fullPage: false });
    const thumb = page.locator(".inv-row-thumb").first();
    const colors = await thumb.evaluate((el) => {
      const cs = getComputedStyle(el);
      const parse = (v) => {
        const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
      };
      return { fg: parse(cs.color), bg: parse(cs.backgroundColor) };
    });
    assert.ok(contrastRatio(colors.fg, colors.bg) >= 3, "row thumb (noir)");
  } finally {
    await browser.close();
  }

  assert.notEqual(md5(lightPath), md5(noirPath), "Noir invert screenshot must differ from light");
  assert.notEqual(md5(darkPath), md5(noirPath), "Noir invert screenshot must differ from dark");

  server.close();
});