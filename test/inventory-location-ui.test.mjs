import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = "2026-01-01T00:00:00.000Z";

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

const DUPED = {
  version: 2,
  places: [
    { id: "p-office", name: "Office", createdAt: at, updatedAt: at },
    { id: "p-office2", name: "the office", createdAt: at, updatedAt: at },
    { id: "p-walk", name: "Walk-in", createdAt: at, updatedAt: at },
    { id: "p-walk2", name: "Walk in", createdAt: at, updatedAt: at },
    { id: "p-play", name: "Playroom", createdAt: at, updatedAt: at },
  ],
  containers: [
    { id: "c-dad", name: "Dad drawer", placeId: null, needsPlace: true, createdAt: at, updatedAt: at },
    { id: "c-dad2", name: "dad drawer", placeId: null, needsPlace: true, createdAt: at, updatedAt: at },
    { id: "c-sticky", name: "Sticky stuff box", placeId: "p-walk", needsPlace: false, createdAt: at, updatedAt: at },
    { id: "c-sticky2", name: "Sticky stuff box", placeId: "p-walk2", needsPlace: false, createdAt: at, updatedAt: at },
    { id: "c-placed", name: "Desk bits", placeId: "p-play", needsPlace: false, createdAt: at, updatedAt: at },
  ],
  items: [
    { id: "i1", name: "Tape", containerId: "c-sticky", stock: "plenty", updatedAt: at },
    { id: "i2", name: "Scissors", containerId: "c-placed", stock: "plenty", updatedAt: at },
  ],
  deleted: [],
};

test("WebKit 390px: deduped location filter and compact unplaced prompt", async (t) => {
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
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, DUPED);
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.click('[data-action="local-workbook"]');
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector("#inv-quick-said", { timeout: 15000 });
  await page.waitForFunction(
    () => document.querySelector('[data-action="inv-filter-location"]'),
    null,
    { timeout: 20000 },
  );
  const roomOptions = await page.locator('optgroup[label="Rooms"] option').allTextContents();
  const uniqueRooms = new Set(roomOptions.map((t) => t.trim()).filter(Boolean));
  assert.equal(uniqueRooms.size, roomOptions.length, "room filter should not list duplicates");
  assert.ok([...uniqueRooms].some((t) => /office/i.test(t)));
  assert.ok([...uniqueRooms].some((t) => /walk-?in/i.test(t)));
  const boxOptions = await page.locator('optgroup[label="Boxes"] option').allTextContents();
  assert.ok(boxOptions.some((t) => /Dad drawer · Playroom/.test(t) || /Desk bits · Playroom/.test(t) || /Sticky stuff box · Walk-in/.test(t) || /no room yet/i.test(t)));
  const dupSticky = boxOptions.filter((t) => /^Sticky stuff box/i.test(t.trim()));
  assert.equal(dupSticky.length, 1, "sticky box should appear once in filter");
  await page.screenshot({ path: "/opt/cursor/artifacts/inv-location-filter-390.png" });
  const unplaced = page.locator(".inv-unplaced");
  await unplaced.waitFor({ state: "visible", timeout: 5000 });
  await unplaced.locator("summary").click();
  const placeSelects = page.locator(".inv-unplaced-select");
  assert.equal(await placeSelects.count(), 1, "one unplaced box row after dedupe");
  const roomChoices = await placeSelects.first().locator("option").allTextContents();
  const roomNames = roomChoices.map((t) => t.trim()).filter((t) => t && t !== "Choose…" && t !== "New room…");
  assert.equal(new Set(roomNames).size, roomNames.length, "room picker should not duplicate rooms");
  await page.screenshot({ path: "/opt/cursor/artifacts/inv-unplaced-compact-390.png" });
  await page.screenshot({ path: "/opt/cursor/artifacts/inv-inventory-page-390.png", fullPage: true });
  await browser.close();
  server.close();
});