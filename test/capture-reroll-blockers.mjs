#!/usr/bin/env node
/**
 * Re-capture up to 6 PNGs after merge blockers (inv-said, plural names, suggest pick, Noir).
 * npm run stage && node test/capture-reroll-blockers.mjs
 */
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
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
import {
  assertPlannedScreenshotFraming,
  scrollPlannedListIntoViewport,
  seedPlannedHome,
} from "./home-planned-ticks-capture.mjs";
import { goToHashScreen, startStaticServer } from "./sheet-save-e2e-harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";

export const REROLL_SHOTS = [
  "inv-evidence-smart-add-plug-screws-workshop-390-dark.png",
  "inv-evidence-pick-separate-line-390-dark.png",
  "inv-evidence-box-suggest-ele-picked-390-dark.png",
  "inv-evidence-smart-add-plug-screws-workshop-390-noir.png",
  "inv-evidence-how-many-left-segmented-390-noir.png",
  "home-planned-ticks-390-noir-after.png",
];

async function scrollConfirmForSmartAdd(confirm) {
  await confirm.evaluate((form) => {
    form.scrollTop = 0;
    form.querySelector(".inv-said")?.scrollIntoView({ block: "start", behavior: "instant" });
    form.querySelector("fieldset.inv-room-box")?.scrollIntoView({ block: "nearest", behavior: "instant" });
    form.querySelector("fieldset.inv-stock-field")?.scrollIntoView({ block: "end", behavior: "instant" });
  });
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

export async function captureRerollBlockers() {
  mkdirSync(shotDir, { recursive: true });
  const playwright = await import("playwright");
  const { webkit } = playwright;

  const inv = invLike();
  const saidFull =
    "Plug socket screws, quite a few of them, in the electrical spares box in the workshop";
  const pFull = buildRulesAddProposal(saidFull.toLowerCase(), inv);
  pFull.pickId = "new";
  const saidPick = "plug socket screws quite a few of them";
  const pPick = buildRulesAddProposal(saidPick, inv);
  pPick.pickId = "new";

  assert.equal(pFull.name, "Plug socket screws");
  assert.match(pPick.name, /Plug Socket Screws/i);

  const server = await startStaticServer(join(root, "_site"));
  const port = server.address().port;

  // —— Dark (3) ——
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
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await openLocalWorkbook(page, port);
    await page.goto(`http://127.0.0.1:${port}/#/inventory`, { waitUntil: "domcontentloaded" });
    const confirm = page.locator("#inv-quick-confirm-form");

    await page.evaluate(({ prop, text }) => {
      window.__tabE2e.openInventoryConfirmFixture(prop, text);
    }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
    await confirm.waitFor({ timeout: 15000 });
    await scrollConfirmForSmartAdd(confirm);
    await page.screenshot({
      path: join(shotDir, "inv-evidence-smart-add-plug-screws-workshop-390-dark.png"),
      fullPage: false,
    });

    await page.evaluate(({ prop, text }) => {
      window.__tabE2e.openInventoryConfirmFixture(prop, text);
    }, { prop: JSON.parse(JSON.stringify(pPick)), text: saidPick });
    await confirm.waitFor({ timeout: 15000 });
    const addNewTitle = await confirm.locator('[data-action="inv-pick"][data-id="new"] .inv-pick-title').textContent();
    assert.match(addNewTitle || "", /Plug Socket Screws/i);
    assert.doesNotMatch(addNewTitle || "", /Plug Socket Screw[^s]/i);
    await confirm.locator('[data-action="inv-pick"][data-id="new"]').tap();
    await confirm.locator(".inv-said").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: join(shotDir, "inv-evidence-pick-separate-line-390-dark.png"),
      fullPage: false,
    });

    await page.evaluate(({ prop, text }) => {
      window.__tabE2e.openInventoryConfirmFixture(prop, text);
    }, { prop: JSON.parse(JSON.stringify(pPick)), text: saidPick });
    await confirm.waitFor({ timeout: 15000 });
    await confirm.locator('[name="containerName"]').fill("");
    await confirm.locator('[name="placeName"]').fill("");
    await confirm.locator('[name="containerName"]').fill("Ele");
    await confirm.locator('.inv-suggest-list[data-inv-suggest-list="container"]:not([hidden])').waitFor({ timeout: 8000 });
    await confirm.locator('[data-action="inv-suggest-pick"]').first().tap();
    assert.equal(await confirm.locator('[name="containerName"]').inputValue(), "Electrical spares box");
    assert.equal(await confirm.locator('[name="placeName"]').inputValue(), "Workshop");
    assert.ok(!(await confirm.locator('[name="containerName"]').inputValue()).includes("·"));
    await confirm.locator("fieldset.inv-room-box").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: join(shotDir, "inv-evidence-box-suggest-ele-picked-390-dark.png"),
      fullPage: false,
    });

    await browser.close();
  }

  // —— Noir (3) ——
  const { browser: noirBrowser, engine } = await launchBrowserForNoir(playwright);
  const noirContext = await noirBrowser.newContext(noirContextOptions());
  await noirContext.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, INVENTORY_E2E_SEED);
  const noirPage = await noirContext.newPage();
  await noirPage.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  await openLocalWorkbook(noirPage, port);
  await ensureNoirPresentation(noirPage, engine);
  await noirPage.goto(`http://127.0.0.1:${port}/#/inventory`, { waitUntil: "domcontentloaded" });
  await ensureNoirPresentation(noirPage, engine);

  const nConfirm = noirPage.locator("#inv-quick-confirm-form");
  await noirPage.evaluate(({ prop, text }) => {
    window.__tabE2e.openInventoryConfirmFixture(prop, text);
  }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
  await nConfirm.waitFor({ timeout: 15000 });
  await scrollConfirmForSmartAdd(nConfirm);
  await ensureNoirPresentation(noirPage, engine);
  await assertNoirLooksDark(noirPage);
  await noirPage.screenshot({
    path: join(shotDir, "inv-evidence-smart-add-plug-screws-workshop-390-noir.png"),
    fullPage: false,
  });

  await ensureNoirPresentation(noirPage, engine);
  await noirPage.evaluate(({ prop, text }) => {
    window.__tabE2e.openInventoryConfirmFixture(prop, text);
  }, { prop: JSON.parse(JSON.stringify(pFull)), text: saidFull });
  await nConfirm.waitFor({ timeout: 15000 });
  await nConfirm.locator("fieldset.inv-stock-field").scrollIntoViewIfNeeded();
  await ensureNoirPresentation(noirPage, engine);
  await assertNoirLooksDark(noirPage);
  await noirPage.screenshot({
    path: join(shotDir, "inv-evidence-how-many-left-segmented-390-noir.png"),
    fullPage: false,
  });

  await ensureNoirPresentation(noirPage, engine);
  await seedPlannedHome(noirPage);
  await goToHashScreen(noirPage, "home");
  await scrollPlannedListIntoViewport(noirPage);
  await ensureNoirPresentation(noirPage, engine);
  await assertNoirLooksDark(noirPage);
  await assertPlannedScreenshotFraming(noirPage);
  await noirPage.screenshot({
    path: join(shotDir, "home-planned-ticks-390-noir-after.png"),
    fullPage: false,
  });

  await noirBrowser.close();
  server.close();
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  captureRerollBlockers().then(
    () => console.log("Wrote", REROLL_SHOTS.length, "reroll shots to", shotDir),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}