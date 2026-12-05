import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { syncItemLocationFields } from "../inventory-places.js";
import { contrastRatio } from "./theme-contrast-lib.mjs";
import { openLocalWorkbook } from "./sheet-save-e2e-harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-05T00:00:00.000Z";

const SEED = {
  version: 2,
  places: [{ id: "p-w", name: "Workshop", createdAt: at, updatedAt: at }],
  containers: [{
    id: "c-e",
    name: "Electrical spares box",
    placeId: "p-w",
    needsPlace: false,
    createdAt: at,
    updatedAt: at,
  }],
  items: [
    {
      id: "sock",
      name: "Single gang plug socket",
      stock: "plenty",
      count: 2,
      containerId: "c-e",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "legacy-screws",
      name: "Plug socket screws",
      stock: "plenty",
      count: null,
      location: "Electrical spares box · Workshop",
      legacyLocation: "Electrical spares box · Workshop",
      aliases: [],
      history: [],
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
        if (!res.headersSent) res.writeHead(404).end();
      }
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/** Scroll so the confirm form shows item fields and the How many block in the 390×844 viewport. */
async function shotConfirmViewport(page, confirm, path) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await confirm.evaluate((form) => {
    const stock = form.querySelector(".inv-stock-field");
    const top = form.getBoundingClientRect().top;
    const stockBottom = stock?.getBoundingClientRect().bottom ?? top;
    const viewH = window.innerHeight;
    if (stockBottom - top > viewH - 16) {
      stock?.scrollIntoView({ block: "end", behavior: "instant" });
    } else {
      form.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });
  await page.screenshot({ path, fullPage: false });
}

async function bootInventoryPage(page, port, seed) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  await openLocalWorkbook(page, port);
  await page.waitForFunction(
    () => typeof window.__tabE2e?.openInventoryConfirmFixture === "function",
    { timeout: 15000 },
  );
  await page.goto(`http://127.0.0.1:${port}/#/inventory`, { waitUntil: "domcontentloaded" });
}

test("smart add UI screenshots at 390px light and dark", async () => {
  mkdirSync(shotDir, { recursive: true });
  const port = 20400 + Math.floor(Math.random() * 200);
  const server = await startStaticServer(join(root, "_site"), port);
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    server.close();
    test.skip("playwright not installed");
    return;
  }

  const invLike = {
    version: 2,
    places: SEED.places,
    containers: SEED.containers,
    items: SEED.items,
  };
  syncItemLocationFields(invLike);

  const saidShort = "plug socket screws quite a few of them";
  const pShort = buildRulesAddProposal(saidShort, invLike);
  pShort.pickId = "new";

  const saidFull = "plug socket screws in the electrical spares box in the workshop, quite a few";
  const pFull = buildRulesAddProposal(saidFull, invLike);
  pFull.pickId = "new";

  for (const mode of ["light", "dark"]) {
    const browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      colorScheme: mode,
    });
    await context.addInitScript((seed) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
    }, SEED);
    const page = await context.newPage();
    try {
      await bootInventoryPage(page, port);

      await page.evaluate(({ prop, text }) => {
        window.__tabE2e.openInventoryConfirmFixture(prop, text);
      }, { prop: JSON.parse(JSON.stringify(pShort)), text: saidShort });
      const confirm = page.locator("#inv-quick-confirm-form");
      await confirm.waitFor({ timeout: 15000 });
      const nameVal = await confirm.locator('[name="name"]').inputValue();
      assert.equal(nameVal, "Plug socket screws");
      const countVal = await confirm.locator('[name="count"]').inputValue();
      assert.equal(countVal, "");
      assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "");
      assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "");
      await confirm.locator('input[name="stock"][value="plenty"]').isChecked();
      if (mode === "dark") {
        const pickOn = confirm.locator(".inv-pick-row.on").first();
        const colors = await pickOn.evaluate((el) => {
          const parse = (v) => {
            const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
          };
          let node = el;
          while (node) {
            const bg = parse(getComputedStyle(node).backgroundColor);
            if (bg.some((n) => n > 0)) return { fg: parse(getComputedStyle(el).color), bg };
            node = node.parentElement;
          }
          return { fg: parse(getComputedStyle(el).color), bg: [18, 32, 24] };
        });
        assert.ok(contrastRatio(colors.fg, colors.bg) >= 4.5, "selected pick row contrast in dark");
      }

      await shotConfirmViewport(
        page,
        confirm,
        join(shotDir, `inventory-smart-add-plug-screws-390-${mode}.png`),
      );
      await shotConfirmViewport(
        page,
        confirm,
        join(shotDir, `inventory-confirm-separate-line-390-${mode}.png`),
      );
      await confirm.locator('[data-action="inv-pick"][data-id="new"]').tap().catch(() => {});

      await page.evaluate(({ prop, text }) => {
        window.__tabE2e.openInventoryConfirmFixture(prop, text);
      }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
      await confirm.waitFor({ timeout: 15000 });
      assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "Workshop");
      assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "Electrical spares box");
      await shotConfirmViewport(
        page,
        confirm,
        join(shotDir, `inventory-smart-add-full-loc-390-${mode}.png`),
      );

      await page.evaluate(({ prop, text }) => {
        window.__tabE2e.openInventoryConfirmFixture(prop, text);
      }, { prop: JSON.parse(JSON.stringify(pShort)), text: saidShort });
      await confirm.waitFor({ timeout: 15000 });
      await confirm.locator('[name="placeName"]').fill("");
      await confirm.locator('[name="containerName"]').fill("Ele");
      await confirm.locator('.inv-suggest-list:not([hidden])').waitFor({ timeout: 5000 });
      await shotConfirmViewport(
        page,
        confirm,
        join(shotDir, `inventory-suggest-ele-390-${mode}.png`),
      );
      await confirm.locator('[data-action="inv-suggest-pick"]').first().tap();
      assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "Workshop");
      assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "Electrical spares box");
      await shotConfirmViewport(
        page,
        confirm,
        join(shotDir, `inventory-suggest-picked-390-${mode}.png`),
      );

      await page.evaluate(() => {
        window.__tabE2e.openInventoryItemEdit("legacy-screws");
      });
      const itemForm = page.locator("#inv-item-form");
      await itemForm.waitFor({ timeout: 10000 });
      assert.equal(await itemForm.locator('[name="placeName"]').inputValue(), "Workshop");
      assert.equal(await itemForm.locator('[name="containerName"]').inputValue(), "Electrical spares box");
      await page.evaluate(() => window.scrollTo(0, 0));
      await itemForm.locator("fieldset.inv-room-box").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: join(shotDir, `inventory-edit-legacy-split-390-${mode}.png`),
        fullPage: false,
      });
      assert.equal(await itemForm.locator('input[name="location"]').count(), 0);
    } finally {
      await browser.close();
    }
  }

  server.close();
});