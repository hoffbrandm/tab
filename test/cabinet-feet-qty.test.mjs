import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  peelStandaloneQuantityFromItemName,
  extractQuantityCount,
  stripQuantityPhrasesFromName,
} from "../inventory-name-cleanup.js";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { syncItemLocationFields } from "../inventory-places.js";
import { emptyInventory } from "../inventory.js";
import { captureCabinetFeetQtyShots, CABINET_FEET_SHOTS, SAID_CABINET_FEET } from "./capture-cabinet-feet-qty.mjs";
import { shotDir } from "./capture-inv-pr-evidence.mjs";

const at = "2026-12-06T00:00:00.000Z";

function kitchenFeetInventory() {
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

test("Matthew iPhone sentence: kitchen cabinet feet qty and location", () => {
  const inv = kitchenFeetInventory();
  const p = buildRulesAddProposal(SAID_CABINET_FEET, inv);
  p.pickId = "new";
  assert.equal(p.name, "Kitchen cabinet feet");
  assert.equal(p.count, 12);
  assert.equal(p.containerText, "Wheels and feet box");
  assert.match(p.placeText, /workshop/i);
  assert.equal(p.showContainerPicker, false);
  assert.equal(p.showPlacePicker, false);
});

test("peelStandaloneQuantityFromItemName: trailing, leading, x12, twelve", () => {
  assert.deepEqual(peelStandaloneQuantityFromItemName("Kitchen cabinet feet 12"), {
    count: 12,
    name: "Kitchen cabinet feet",
  });
  assert.deepEqual(peelStandaloneQuantityFromItemName("12 kitchen cabinet feet"), {
    count: 12,
    name: "Kitchen cabinet feet",
  });
  assert.deepEqual(peelStandaloneQuantityFromItemName("pack x12"), { count: 12, name: "Pack" });
  assert.deepEqual(peelStandaloneQuantityFromItemName("12x hooks"), { count: 12, name: "Hooks" });
  assert.equal(extractQuantityCount("twelve of them in the drawer"), 12);
  assert.equal(extractQuantityCount("we have 12 of them"), 12);
});

test("peelStandaloneQuantityFromItemName keeps model and size tokens in the name", () => {
  for (const name of ["M4 screws", "2.5mm cable", "13A fuse", "Cat6 cable", "12V adapter"]) {
    const { count, name: peeled } = peelStandaloneQuantityFromItemName(name);
    assert.equal(count, null, name);
    assert.match(peeled, new RegExp(name.split(" ")[0], "i"), name);
  }
});

test("quite a few still means plenty with no numeric count", () => {
  const inv = kitchenFeetInventory();
  const p = buildRulesAddProposal("plug socket screws quite a few of them", inv);
  assert.equal(p.name, "Plug socket screws");
  assert.equal(p.stock, "plenty");
  assert.equal(p.count, null);
});

test("number before location phrase in utterance", () => {
  const inv = kitchenFeetInventory();
  const p = buildRulesAddProposal("cabinet feet 12 in the wheels and feet box", inv);
  assert.equal(p.name, "Cabinet feet");
  assert.equal(p.count, 12);
});

test("cabinet feet qty screenshots exist", async (t) => {
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    t.skip("playwright not installed");
    return;
  }
  await captureCabinetFeetQtyShots();
  for (const name of CABINET_FEET_SHOTS) {
    const st = statSync(join(shotDir, name));
    assert.ok(st.size > 8000, `${name} missing or empty`);
  }
});