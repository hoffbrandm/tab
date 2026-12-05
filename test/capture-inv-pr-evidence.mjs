/**
 * PR evidence: inventory smart-add / location / contrast (390×844, synthetic only).
 * At most 10 PNGs in /opt/cursor/artifacts. Regenerate: npm run stage && node test/capture-inv-pr-evidence.mjs
 */
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { syncItemLocationFields } from "../inventory-places.js";
import { INVENTORY_E2E_SEED } from "./inventory-e2e-seed.mjs";
import { openLocalWorkbook } from "./sheet-save-e2e-harness.mjs";
import {
  assertNoirLooksDark,
  ensureNoirPresentation,
  launchBrowserForNoir,
  noirContextOptions,
} from "./noir-emulation.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const shotDir = "/opt/cursor/artifacts";

export const EVIDENCE_SHOTS = [
  "inv-evidence-smart-add-plug-screws-workshop-390-dark.png",
  "inv-evidence-smart-add-plug-screws-workshop-390-noir.png",
  "inv-evidence-box-suggest-ele-390-dark.png",
  "inv-evidence-box-suggest-ele-picked-390-dark.png",
  "inv-evidence-pick-separate-line-390-dark.png",
  "inv-evidence-edit-temp-location-collapsed-390-dark.png",
  "inv-evidence-edit-temp-location-expanded-390-dark.png",
  "inv-evidence-how-many-left-segmented-390-dark.png",
  "inv-evidence-how-many-left-segmented-390-noir.png",
  "inv-evidence-no-place-aa-batteries-390-dark.png",
  "inv-evidence-no-place-aa-batteries-390-noir.png",
];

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
        if (!res.headersSent) res.writeHead(404).end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function viewportShot(page, path) {
  await page.screenshot({ path, fullPage: false });
}

async function scrollConfirmBlock(page, confirm, selector) {
  await confirm.locator(selector).scrollIntoViewIfNeeded();
  await confirm.evaluate((form, sel) => {
    const el = form.querySelector(sel);
    el?.scrollIntoView({ block: "center", behavior: "instant" });
  }, selector);
}


function invLike() {
  const inv = {
    version: 2,
    places: INVENTORY_E2E_SEED.places,
    containers: INVENTORY_E2E_SEED.containers,
    items: INVENTORY_E2E_SEED.items,
  };
  syncItemLocationFields(inv);
  return inv;
}

async function bootInventory(context, port) {
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  await openLocalWorkbook(page, port);
  await page.waitForFunction(
    () => typeof window.__tabE2e?.openInventoryConfirmFixture === "function",
    { timeout: 20000 },
  );
  await page.goto(`http://127.0.0.1:${port}/#/inventory`, { waitUntil: "domcontentloaded" });
  return page;
}

/**
 * @param {{ noir?: boolean }} theme
 */
export async function captureAllInvEvidence({ siteDir = join(root, "_site") } = {}) {
  mkdirSync(shotDir, { recursive: true });
  let webkit;
  let playwright;
  try {
    playwright = await import("playwright");
    ({ webkit } = playwright);
  } catch {
    throw new Error("playwright not installed");
  }

  const server = await startStaticServer(siteDir);
  const port = server.address().port;
  const inv = invLike();

  const saidFull =
    "Plug socket screws, quite a few of them, in the electrical spares box in the workshop";
  const pFull = buildRulesAddProposal(saidFull.toLowerCase(), inv);
  pFull.pickId = "new";

  const saidPick = "plug socket screws quite a few of them";
  const pPick = buildRulesAddProposal(saidPick, inv);
  pPick.pickId = "new";

  const saidAa = "aa batteries, loads";
  const pAa = buildRulesAddProposal(saidAa, inv);
  pAa.pickId = "new";

  assert.equal(pFull.name, "Plug socket screws");
  assert.equal(pFull.stock, "plenty");
  assert.equal(pFull.stockPhrase, "quite a few");
  assert.equal(pAa.name, "AA batteries");

  {
    const browser = await webkit.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      colorScheme: "dark",
    });
    await context.addInitScript((seed) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
    }, INVENTORY_E2E_SEED);
    const page = await bootInventory(context, port);
    const mode = "dark";

    const confirm = page.locator("#inv-quick-confirm-form");

    // 1–2 Smart add full location
    await page.evaluate(({ prop, text }) => {
      window.__tabE2e.openInventoryConfirmFixture(prop, text);
    }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
    await confirm.waitFor({ timeout: 15000 });
    assert.equal(await confirm.locator('[name="name"]').inputValue(), "Plug socket screws");
    assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "Electrical spares box");
    assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "Workshop");
    assert.match(await confirm.locator('[name="name"]').inputValue(), /^Plug socket screws$/);
    await confirm.locator('input[name="stock"][value="plenty"]').isChecked();
    await confirm.evaluate((form) => {
      form.scrollTop = 0;
      form.querySelector(".inv-said")?.scrollIntoView({ block: "start", behavior: "instant" });
      form.querySelector("fieldset.inv-room-box")?.scrollIntoView({ block: "nearest", behavior: "instant" });
      form.querySelector("fieldset.inv-stock-field")?.scrollIntoView({ block: "end", behavior: "instant" });
    });
    await viewportShot(
      page,
      join(shotDir, `inv-evidence-smart-add-plug-screws-workshop-390-${mode}.png`),
    );

    if (mode === "dark") {
      // 3 Box suggest Ele
      await page.evaluate(({ prop, text }) => {
        window.__tabE2e.openInventoryConfirmFixture(prop, text);
      }, { prop: JSON.parse(JSON.stringify(pPick)), text: saidPick });
      await confirm.waitFor({ timeout: 15000 });
      await confirm.locator('[name="containerName"]').fill("");
      await confirm.locator('[name="placeName"]').fill("");
      await confirm.locator('[name="containerName"]').fill("Ele");
      await confirm.locator('.inv-suggest-list[data-inv-suggest-list="container"]:not([hidden])').waitFor({ timeout: 8000 });
      await scrollConfirmBlock(page, confirm, '.inv-suggest-list[data-inv-suggest-list="container"]');
      await viewportShot(page, join(shotDir, "inv-evidence-box-suggest-ele-390-dark.png"));

      await confirm.locator('[data-action="inv-suggest-pick"]').first().tap();
      assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "Electrical spares box");
      assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "Workshop");
      await scrollConfirmBlock(page, confirm, "fieldset.inv-room-box");
      await viewportShot(page, join(shotDir, "inv-evidence-box-suggest-ele-picked-390-dark.png"));

      // 4 Separate line selected
      await page.evaluate(({ prop, text }) => {
        window.__tabE2e.openInventoryConfirmFixture(prop, text);
      }, { prop: JSON.parse(JSON.stringify(pPick)), text: saidPick });
      await confirm.waitFor({ timeout: 15000 });
      await confirm.locator('[data-action="inv-pick"][data-id="new"]').tap();
      const separate = confirm.locator('[data-action="inv-pick"][data-id="new"]');
      assert.ok(await separate.evaluate((el) => el.classList.contains("on")));
      await scrollConfirmBlock(page, confirm, ".inv-pick");
      await viewportShot(page, join(shotDir, "inv-evidence-pick-separate-line-390-dark.png"));

      // 5–6 Edit temp location
      await page.evaluate(() => window.__tabE2e.openInventoryItemEdit("legacy-screws"));
      const itemForm = page.locator("#inv-item-form");
      await itemForm.waitFor({ timeout: 15000 });
      const away = itemForm.locator("details.inv-away-accordion");
      await away.evaluate((el) => {
        el.open = false;
      });
      await scrollConfirmBlock(page, itemForm, "details.inv-away-accordion");
      await viewportShot(
        page,
        join(shotDir, "inv-evidence-edit-temp-location-collapsed-390-dark.png"),
      );
      await away.evaluate((el) => {
        el.open = true;
      });
      await scrollConfirmBlock(page, itemForm, "details.inv-away-accordion");
      await viewportShot(
        page,
        join(shotDir, "inv-evidence-edit-temp-location-expanded-390-dark.png"),
      );
    }

    // 7–8 How many left (confirm with stock plenty)
    await page.evaluate(({ prop, text }) => {
      window.__tabE2e.openInventoryConfirmFixture(prop, text);
    }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
    await confirm.waitFor({ timeout: 15000 });
    await scrollConfirmBlock(page, confirm, "fieldset.inv-stock-field");
    await viewportShot(
      page,
      join(shotDir, `inv-evidence-how-many-left-segmented-390-${mode}.png`),
    );

    // 9–10 No place AA batteries
    await page.evaluate(({ prop, text }) => {
      window.__tabE2e.openInventoryConfirmFixture(prop, text);
    }, { prop: JSON.parse(JSON.stringify(pAa)), text: saidAa });
    await confirm.waitFor({ timeout: 15000 });
    assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "");
    assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "");
    await scrollConfirmBlock(page, confirm, "fieldset.inv-room-box");
    await viewportShot(
      page,
      join(shotDir, `inv-evidence-no-place-aa-batteries-390-${mode}.png`),
    );

    await browser.close();
  }

  const { browser: noirBrowser, engine } = await launchBrowserForNoir(playwright);
  const noirContext = await noirBrowser.newContext(noirContextOptions());
  await noirContext.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, INVENTORY_E2E_SEED);
  const noirPage = await bootInventory(noirContext, port);
  await ensureNoirPresentation(noirPage, engine);
  const nConfirm = noirPage.locator("#inv-quick-confirm-form");
  await noirPage.evaluate(({ prop, text }) => {
    window.__tabE2e.openInventoryConfirmFixture(prop, text);
  }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
  await nConfirm.waitFor({ timeout: 15000 });
  await nConfirm.evaluate((form) => {
    form.querySelector("fieldset.inv-stock-field")?.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await ensureNoirPresentation(noirPage, engine);
  await assertNoirLooksDark(noirPage);
  await noirPage.screenshot({
    path: join(shotDir, "inv-evidence-smart-add-plug-screws-workshop-390-noir.png"),
    fullPage: false,
  });
  await noirPage.evaluate(({ prop, text }) => {
    window.__tabE2e.openInventoryConfirmFixture(prop, text);
  }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
  await nConfirm.waitFor({ timeout: 15000 });
  await scrollConfirmBlock(noirPage, nConfirm, "fieldset.inv-stock-field");
  await ensureNoirPresentation(noirPage, engine);
  await assertNoirLooksDark(noirPage);
  await noirPage.screenshot({
    path: join(shotDir, "inv-evidence-how-many-left-segmented-390-noir.png"),
    fullPage: false,
  });
  await noirBrowser.close();

  server.close();
  assert.equal(EVIDENCE_SHOTS.length, 11);
  for (const name of EVIDENCE_SHOTS) {
    const p = join(shotDir, name);
    readFileSync(p);
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  captureAllInvEvidence().then(
    () => console.log("Wrote", EVIDENCE_SHOTS.length, "inventory PR evidence shots to", shotDir),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}