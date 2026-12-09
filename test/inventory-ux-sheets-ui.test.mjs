/**
 * HA-73/75: no X on sheets (Save and Discard side by side), filter and search
 * survive edit-and-back, scan review has Room/Box and keeps a thumbnail.
 * Synthetic data only.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = "2026-12-01T12:00:00.000Z";
const SEED = {
  version: 2,
  places: [
    { id: "pl-kit", name: "Kitchen", createdAt: at, updatedAt: at },
    { id: "pl-gar", name: "Garage", createdAt: at, updatedAt: at },
  ],
  containers: [{ id: "ct-red", name: "Red toolbox", placeId: "pl-gar", createdAt: at, updatedAt: at }],
  items: [
    ["i1", "Tesco baby carrots in water", null, "pl-kit"],
    ["i2", "Stoov electric heated water bottle", null, "pl-kit"],
    ["i3", "Claw hammer", "ct-red", "pl-gar"],
    ["i4", "Masking tape", "ct-red", "pl-gar"],
    ["i5", "Wood screws", "ct-red", "pl-gar"],
  ].map(([id, name, containerId, placeId]) => ({ id, name, containerId, placeId, count: 8, stock: "plenty", createdAt: at, updatedAt: at })),
  deleted: [],
  notDuplicates: [],
};
const THUMB = readFileSync(join(root, "test/fixtures/demo-inventory-thumb.jpg")).toString("base64");

function serve() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = req.url?.split("?")[0] || "/";
      try {
        const full = join(root, decodeURIComponent(path === "/" ? "/index.html" : path));
        const ext = full.slice(full.lastIndexOf("."));
        res.writeHead(200, { "content-type": { ".js": "application/javascript", ".css": "text/css", ".html": "text/html" }[ext] || "text/plain" });
        res.end(readFileSync(full));
      } catch { res.writeHead(404).end(); }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

test("sheets, filter memory and scan review on a phone", async () => {
  const server = await serve();
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript((seed) => sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed)), SEED);
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.locator('[data-action="local-workbook"]').tap();
    await page.waitForFunction(() => typeof window.__tabE2e?.household === "function");

    // Every sheet: no X up top, Discard beside Save at the foot.
    for (const kind of ["exception", "monthly", "inv-item"]) {
      await page.evaluate((k) => window.__tabE2e.openSheet(k), kind);
      await page.waitForSelector("#modal-root .sheet-save-pair");
      const sheet = await page.evaluate(() => {
        const modal = document.querySelector("#modal-root .modal");
        const pair = modal.querySelector(".sheet-save-pair");
        const [left, right] = pair.querySelectorAll("button");
        const a = left.getBoundingClientRect();
        const b = right.getBoundingClientRect();
        return { x: Boolean(modal.querySelector(".close")), left: left.textContent.trim(), rightSubmit: right.type === "submit", sameRow: Math.abs(a.top - b.top) < 2 };
      });
      assert.deepEqual(sheet, { x: false, left: "Discard", rightSubmit: true, sameRow: true }, kind);
      await page.locator("#modal-root .sheet-discard").tap();
      await page.waitForFunction(() => !document.body.classList.contains("modal-open"));
    }

    // Filter, edit, save: the filter and the row are still there.
    await page.evaluate(() => { history.pushState(null, "", "#/inventory"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await page.waitForSelector('select[data-action="inv-filter-location"]');
    await page.selectOption('select[data-action="inv-filter-location"]', "place:pl-gar");
    await page.locator('[data-action="inv-edit"][data-id="i5"]').tap();
    await page.waitForSelector("#inv-item-form");
    await page.locator('#inv-item-form button[type="submit"]').tap();
    await page.waitForFunction(() => !document.body.classList.contains("modal-open"));
    assert.equal(await page.inputValue('select[data-action="inv-filter-location"]'), "place:pl-gar");
    assert.equal(await page.locator('.inv-item-list [data-action="inv-edit"]').count(), 3);

    // Search with a strong match shows only it.
    await page.fill("#inv-quick-said", "Baby carrots");
    await page.locator("#inv-quick-said").press("Enter");
    await page.waitForFunction(() => document.querySelectorAll("#inv-results .inv-result").length > 0);
    await page.waitForTimeout(400);
    const names = await page.$$eval("#inv-results .inv-result strong", (els) => els.map((el) => el.textContent));
    assert.deepEqual(names, ["Tesco baby carrots in water"]);
    await page.fill("#inv-quick-said", "");
    await page.locator("#inv-quick-said").press("Enter");

    // Scan review: Room and Box per row, thumbnail kept with the saved items.
    await page.evaluate((thumb) => window.__tabE2e.openPhotoScanReviewFixture([
      { name: "Cable ties", count: 40, location_guess: "Red toolbox" },
    ], `data:image/jpeg;base64,${thumb}`), THUMB);
    await page.waitForSelector("#inv-photo-scan-review-form");
    assert.equal(await page.inputValue('input[name="scanPlace_scan-0"]'), "Garage");
    assert.equal(await page.inputValue('input[name="scanBox_scan-0"]'), "Red toolbox");
    assert.equal(await page.locator("#inv-photo-scan-review-form").getByText("not saved to your gist").count(), 0);
    await page.locator('#inv-photo-scan-review-form button[type="submit"]').tap();
    await page.waitForFunction(() => !document.body.classList.contains("modal-open"));
    const saved = await page.evaluate(() => {
      const item = window.__tabE2e.inventory().items.find((row) => row.name === "Cable ties");
      return { box: item?.containerId, scan: item?.scanPhotoId, stored: Boolean(window.__tabE2e.scanMedia().blobs[item?.scanPhotoId]) };
    });
    assert.equal(saved.box, "ct-red");
    assert.match(saved.scan || "", /^sc-/);
    assert.equal(saved.stored, true);
  } finally {
    await browser.close();
    server.close();
  }
});
