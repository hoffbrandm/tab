#!/usr/bin/env node
/**
 * Smart-add kitchen cabinet feet bug: before/after × light, dark, Noir (390×844).
 * npm run stage && node test/capture-cabinet-feet-qty.mjs
 */
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { syncItemLocationFields } from "../inventory-places.js";
import { emptyInventory } from "../inventory.js";
import { openLocalWorkbook, startStaticServer } from "./sheet-save-e2e-harness.mjs";
import {
  assertNoirLooksDark,
  ensureNoirPresentation,
  launchBrowserForNoir,
  noirContextOptions,
} from "./noir-emulation.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const at = "2026-12-06T00:00:00.000Z";

export const SAID_CABINET_FEET =
  "Kitchen cabinet feet 12 in the wheels and feet box in the Workshop";

export const CABINET_FEET_SHOTS = [
  "inv-cabinet-feet-qty-390-light-before.png",
  "inv-cabinet-feet-qty-390-light-after.png",
  "inv-cabinet-feet-qty-390-dark-before.png",
  "inv-cabinet-feet-qty-390-dark-after.png",
  "inv-cabinet-feet-qty-390-noir-before.png",
  "inv-cabinet-feet-qty-390-noir-after.png",
];

function seedInventory() {
  const inv = emptyInventory();
  inv.places.push(
    { id: "p-w", name: "Workshop", createdAt: at, updatedAt: at },
    { id: "p-wi", name: "Walk-in", createdAt: at, updatedAt: at },
  );
  inv.containers.push(
    {
      id: "c-wf",
      name: "Wheels and feet box",
      placeId: "p-w",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "c-eth",
      name: "Ethernet box",
      placeId: "p-wi",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
  );
  syncItemLocationFields(inv);
  return inv;
}

function afterProposal(inv) {
  const p = buildRulesAddProposal(SAID_CABINET_FEET, inv);
  p.pickId = "new";
  return p;
}

/** Pre-fix smart-add card Matthew saw on iPhone (for before screenshots only). */
function beforeProposal(inv) {
  const p = afterProposal(inv);
  return {
    ...p,
    name: "Kitchen cabinet feet 12",
    count: null,
    stock: p.stock || "plenty",
    showContainerPicker: true,
    showPlacePicker: false,
    pickContainerId: "c-eth",
    containerId: "c-eth",
    containerCandidates: [
      { id: "c-eth", name: "Ethernet box", place: "Walk-in", score: 0.81 },
      { id: "c-wf", name: "Wheels and feet box", place: "Workshop", score: 0.55 },
    ],
    containerText: "Wheels and feet box",
    placeText: "Workshop",
  };
}

async function scrollConfirm(confirm) {
  await confirm.evaluate((form) => {
    form.scrollTop = 0;
    form.querySelector(".inv-said")?.scrollIntoView({ block: "start", behavior: "instant" });
    form.querySelector('input[name="name"]')?.scrollIntoView({ block: "center", behavior: "instant" });
    form.querySelector("fieldset.inv-room-box")?.scrollIntoView({ block: "nearest", behavior: "instant" });
    form.querySelector("fieldset.inv-stock-field")?.scrollIntoView({ block: "end", behavior: "instant" });
  });
}

async function shotConfirm(page, proposal, path, { injectLegacyContainer = false } = {}) {
  const confirm = page.locator("#inv-quick-confirm-form");
  await page.evaluate(({ prop, text }) => {
    window.__tabE2e.openInventoryConfirmFixture(prop, text);
  }, { prop: JSON.parse(JSON.stringify(proposal)), text: SAID_CABINET_FEET });
  await confirm.waitFor({ timeout: 15000 });
  if (injectLegacyContainer) {
    await page.evaluate(() => {
      const where = document.querySelector("#inv-quick-confirm-form .inv-where-confirm");
      if (where?.querySelector(".inv-legacy-container-pick")) return;
      where?.insertAdjacentHTML(
        "beforeend",
        `<div class="inv-where-picks inv-legacy-container-pick"><div class="inv-pick" role="radiogroup">
          <p class="inv-pick-label">Container</p>
          <button type="button" class="inv-pick-row on" role="radio" aria-checked="true">
            <span class="inv-pick-title">Ethernet box</span>
            <span class="inv-pick-meta">Walk-in</span>
          </button>
        </div></div>`,
      );
    });
  }
  await scrollConfirm(confirm);
  await page.screenshot({ path, fullPage: false });
}

export async function captureCabinetFeetQtyShots() {
  mkdirSync(shotDir, { recursive: true });
  const playwright = await import("playwright");
  const { webkit } = playwright;
  const inv = seedInventory();
  const server = await startStaticServer(join(root, "_site"));
  const port = server.address().port;

  const seedPayload = {
    version: 2,
    places: inv.places,
    containers: inv.containers,
    items: [],
    deleted: [],
    notDuplicates: [],
  };

  async function themeCapture({ colorScheme, noir, beforePath, afterPath }) {
    let browser;
    let context;
    if (noir) {
      const launched = await launchBrowserForNoir(playwright);
      browser = launched.browser;
      context = await browser.newContext(noirContextOptions());
    } else {
      browser = await webkit.launch();
      context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        colorScheme,
      });
    }
    await context.addInitScript((seed) => {
      sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
    }, seedPayload);
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await openLocalWorkbook(page, port);
    if (noir) await ensureNoirPresentation(page);
    await page.goto(`http://127.0.0.1:${port}/#/inventory`, { waitUntil: "domcontentloaded" });
    if (noir) {
      await ensureNoirPresentation(page);
      await assertNoirLooksDark(page);
    }

    const bug = beforeProposal(inv);
    bug.showContainerPicker = true;
    await shotConfirm(page, bug, join(shotDir, beforePath), { injectLegacyContainer: true });
    if (noir) await ensureNoirPresentation(page);

    const fixed = afterProposal(inv);
    await shotConfirm(page, fixed, join(shotDir, afterPath));
    await browser.close();
  }

  await themeCapture({
    colorScheme: "light",
    noir: false,
    beforePath: CABINET_FEET_SHOTS[0],
    afterPath: CABINET_FEET_SHOTS[1],
  });
  await themeCapture({
    colorScheme: "dark",
    noir: false,
    beforePath: CABINET_FEET_SHOTS[2],
    afterPath: CABINET_FEET_SHOTS[3],
  });
  await themeCapture({
    colorScheme: "light",
    noir: true,
    beforePath: CABINET_FEET_SHOTS[4],
    afterPath: CABINET_FEET_SHOTS[5],
  });

  server.close();
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  captureCabinetFeetQtyShots().then(
    () => console.log("Wrote", CABINET_FEET_SHOTS.length, "shots to", shotDir),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}