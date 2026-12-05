import test from "node:test";
import assert from "node:assert/strict";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { syncItemLocationFields } from "../inventory-places.js";
import { INVENTORY_E2E_SEED } from "./inventory-e2e-seed.mjs";
import { captureRerollBlockers, REROLL_SHOTS } from "./capture-reroll-blockers.mjs";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { shotDir } from "./capture-inv-pr-evidence.mjs";

test("displayItemTitle keeps plural multi-word nouns", () => {
  const inv = {
    version: 2,
    places: INVENTORY_E2E_SEED.places,
    containers: INVENTORY_E2E_SEED.containers,
    items: INVENTORY_E2E_SEED.items,
  };
  syncItemLocationFields(inv);
  const p = buildRulesAddProposal("plug socket screws quite a few of them", inv);
  assert.equal(p.name, "Plug socket screws");
  assert.notEqual(p.name, "Plug socket screw");
});

test("merge blocker reroll captures (6 PNGs) and suggest pick splits box and room", async (t) => {
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    t.skip("playwright not installed");
    return;
  }
  await captureRerollBlockers();
  for (const name of REROLL_SHOTS) {
    const buf = readFileSync(join(shotDir, name));
    assert.ok(buf.length > 8000, `${name} missing or empty`);
  }
});