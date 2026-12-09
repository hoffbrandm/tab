import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { auditModalContrast, auditPageContrast } from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-01T12:00:00.000Z";
const DEMO_JPEG_B64 = readFileSync(join(root, "test/fixtures/demo-inventory-thumb.jpg")).toString("base64");

const UX_SEED = {
  version: 2,
  blobs: {
    "ph-ux-thumb": { mime: "image/jpeg", data: DEMO_JPEG_B64, w: 48, h: 48, at },
  },
};

const INV = {
  version: 2,
  places: [
    { id: "loft", name: "Loft", createdAt: at, updatedAt: at },
    { id: "kit", name: "Kitchen", createdAt: at, updatedAt: at },
  ],
  containers: [
    { id: "eth", name: "Networking tub", placeId: "loft", createdAt: at, updatedAt: at },
    { id: "away", name: "Van crate", placeId: "kit", createdAt: at, updatedAt: at },
  ],
  items: [
    {
      id: "long",
      name: "Ethernet extension punchdown box",
      stock: "plenty",
      containerId: "eth",
      photoId: "ph-ux-thumb",
      valuePence: 1200,
      count: 4,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "short",
      name: "Torque wrench",
      stock: "low",
      placeId: "loft",
      minCount: 2,
      expiryDate: "2026-12-20",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "away",
      name: "Demo safe",
      stock: "plenty",
      containerId: "eth",
      awayContainerId: "away",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "plain",
      name: "Socket set",
      stock: "plenty",
      placeId: "loft",
      createdAt: at,
      updatedAt: at,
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

async function webkitPage(colorScheme, viewport) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport,
    isMobile: true,
    hasTouch: true,
    colorScheme,
  });
  await context.addInitScript(({ inv, media }) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(inv));
    sessionStorage.setItem("tab.test.inventory-media", JSON.stringify(media));
  }, { inv: INV, media: UX_SEED });
  return { browser, page: await context.newPage() };
}

async function openInventory(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) await local.click();
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-item-row-layout", { timeout: 15000 });
}

test("UX round 2 WebKit screenshots light and dark (390 and 420)", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 19800 + Math.floor(Math.random() * 400);
  const server = await startStaticServer(root, port);

  for (const [mode, vp, suffix] of [
    ["light", { width: 390, height: 844 }, "390"],
    ["dark", { width: 390, height: 844 }, "390"],
    ["light", { width: 420, height: 912 }, "420"],
  ]) {
    const { browser, page } = await webkitPage(mode, vp);
    try {
      await openInventory(page, port);
      await auditPageContrast(page, `ux round2 list ${mode} ${suffix}`);
      const textLefts = await page.evaluate(() => [...document.querySelectorAll(".inv-item-row-layout")].map((row) => {
        const copy = row.querySelector(".inv-item-row-copy");
        return copy ? copy.getBoundingClientRect().left : 0;
      }));
      const spread = Math.max(...textLefts) - Math.min(...textLefts);
      assert.ok(spread < 1.5, `row text blocks align (${spread}px spread)`);

      await page.screenshot({ path: join(shotDir, `inventory-ux-list-${suffix}-${mode}.png`), fullPage: false });

      await page.locator('button[data-action="inv-edit"]', { hasText: "Torque wrench" }).click();
      await page.waitForSelector("#inv-item-form");
      await auditModalContrast(page, `edit item ${mode} ${suffix}`);
      await page.screenshot({ path: join(shotDir, `inventory-ux-edit-default-${suffix}-${mode}.png`), fullPage: false });
      await page.locator('select[name="containerId"]').selectOption("__new__");
      await page.waitForFunction(() => getComputedStyle(document.querySelector('input[name="newContainer"]')).display !== "none");
      await page.screenshot({ path: join(shotDir, `inventory-ux-edit-new-box-${suffix}-${mode}.png`), fullPage: false });
      await page.locator('#modal-root .sheet-save-bar [data-action="close-modal"]').first().click();
      await page.waitForSelector("#inv-item-form", { state: "hidden", timeout: 10000 });

      await page.getByRole("button", { name: /Rooms.*boxes/i }).click();
      await page.waitForSelector(".inv-loc-card");
      if (mode === "dark") {
        const addRoomStyles = await page.locator("#inv-locations-form button.secondary", { hasText: "Add room" }).evaluate((el) => {
          const cs = getComputedStyle(el);
          return { color: cs.color, backgroundColor: cs.backgroundColor };
        });
        const bg = addRoomStyles.backgroundColor.match(/\d+/g).map(Number);
        assert.ok(bg[0] < 80 && bg[1] < 80 && bg[2] < 80, `Add room should use dark surface, got ${addRoomStyles.backgroundColor}`);
      }
      await auditModalContrast(page, `rooms sheet ${mode} ${suffix}`);
      await page.screenshot({ path: join(shotDir, `inventory-ux-rooms-${suffix}-${mode}.png`), fullPage: false });
      await page.locator('[data-action="modal-close"]').click();
      await page.waitForSelector("#inv-locations-form", { state: "hidden", timeout: 10000 });

      await page.locator('[data-action="inv-row-photo-view"]').first().click();
      await page.waitForSelector(".inv-photo-lightbox", { timeout: 10000 });
      await auditModalContrast(page, `photo view ${mode} ${suffix}`);
      await page.screenshot({ path: join(shotDir, `inventory-ux-photo-view-${suffix}-${mode}.png`), fullPage: false });
      await page.locator('#modal-root .sheet-save-bar [data-action="close-modal"]').first().click();
    } finally {
      await browser.close();
    }
  }

  server.close();
});