import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = "2026-01-01T00:00:00.000Z";

const SEED = {
  version: 2,
  places: [{ id: "p-garage", name: "Garage", createdAt: at, updatedAt: at }],
  containers: [{
    id: "c-el",
    name: "Electrical box",
    placeId: "p-garage",
    needsPlace: false,
    createdAt: at,
    updatedAt: at,
  }],
  items: [{
    id: "i1",
    name: "Two gang socket",
    containerId: "c-el",
    stock: "plenty",
    count: 3,
    location: "Electrical box · Garage",
    updatedAt: at,
    createdAt: at,
    aliases: [],
    history: [],
  }],
  deleted: [],
};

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

test("WebKit 390px: Rooms & boxes entry visible and filters on tap", async (t) => {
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
  const page = await (await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })).newPage();
  await page.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, SEED);
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.click('[data-action="local-workbook"]');
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-rooms-entry", { timeout: 15000 });
  const box = await page.locator(".inv-rooms-entry").boundingBox();
  assert.ok(box && box.width >= 280, "Rooms & boxes button spans the narrow viewport");
  await page.locator(".inv-rooms-entry").click();
  await page.waitForSelector("#inv-locations-form", { timeout: 8000 });
  await page.locator('[data-action="inv-show-place"][data-id="p-garage"]').click();
  await page.waitForSelector("#inv-locations-form", { state: "detached", timeout: 8000 });
  assert.match(await page.locator(".line-main").first().innerText(), /Two gang socket/i);
  await browser.close();
  server.close();
});