/**
 * One-box intent classification and parsed preview fields (rules path).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { parseInventory } from "../inventory.js";
import { describeInventoryUtterance } from "../inventory-intent.js";
import { UNIFIED_LAYOUT_SEED } from "./inventory-unified-seed.mjs";

const inv = parseInventory(UNIFIED_LAYOUT_SEED);

/** @type {[string, Partial<ReturnType<typeof describeInventoryUtterance>>][]} */
const MATRIX = [
  ["where are the RJ45 plugs", { intent: "search" }],
  ["have we got any picture hooks", { intent: "search" }],
  ["how many hooks", { intent: "search" }],
  ["do we still have ethernet cable", { intent: "search" }],
  ["what's in the workshop", { intent: "search" }],
  ["looking for a timer plug", { intent: "search" }],
  ["find superglue", { intent: "search" }],
  ["RJ45", { intent: "ambiguous", item: /RJ45/i, room: "Walk-in", box: "Ethernet box" }],
  ["picture hooks", { intent: "ambiguous", item: /hook/i, room: "Walk-in", box: "not set" }],
  ["nappies", { intent: "ambiguous", item: /napp/i, room: "not set", box: "not set" }],
  [
    "put 2 RJ45 plugs in the ethernet box",
    { intent: "add", item: "RJ45 plug", count: 2, room: "Walk-in", box: "Ethernet box" },
  ],
  [
    "put 2 RJ45 plugs in the ethernet box in the walk-in",
    { intent: "add", item: "RJ45 plug", count: 2, room: "Walk-in", box: "Ethernet box" },
  ],
  [
    "I've got 3 RJ45 plugs in the Ethernet box in the walk-in",
    { intent: "add", item: /RJ45 plug/i, count: 3, room: "Walk-in", box: "Ethernet box" },
  ],
  [
    "put two sockets in the electrical spares box",
    { intent: "add", item: /socket/i, count: 2, room: "Workshop", box: "Electrical spares box" },
  ],
  [
    "we have five RJ45 connectors in the network box",
    { intent: "add", item: /rj45/i, count: 5, room: "not set", box: /New box: network box/i },
  ],
  [
    "2.5 mm electrical cable in the workshop",
    { intent: "add", item: "2.5 mm electrical cable", room: "Workshop", box: "not set", count: null, stock: "plenty" },
  ],
  [
    "half a box of screws in the workshop",
    { intent: "add", item: "Screw", room: "Workshop", box: "not set", count: null, stock: "plenty", note: /half/i },
  ],
  [
    "Male plug socket, three in the electrical box",
    { intent: "add", item: /plug socket/i, count: 3, room: "Workshop", box: "Electrical spares box" },
  ],
  [
    "Running out of nappies",
    { intent: "add", item: /napp/i, stock: "out", room: "not set", box: "not set", count: null },
  ],
  [
    "Picture hooks here, we've got loads",
    { intent: "add", item: "Picture hook", room: "not set", box: "not set", count: null, stock: "plenty", note: /loads/i },
  ],
  [
    "Put the nappies back, only 3 left",
    { intent: "add", item: /napp/i, count: 3, room: "not set", box: "not set" },
  ],
  [
    "Spare batteries, about 8 left, in the blue box",
    { intent: "add", item: /batter/i, count: 8, room: "not set", box: "New box: Blue box" },
  ],
  ["where did I put the glue", { intent: "search", searchQuery: /glue/i }],
  ["something to hang a picture", { intent: "search" }],
  [
    "switched plug socket in the electrical spare box",
    { intent: "add", item: /plug socket/i, room: "Workshop", box: "Electrical spares box", count: null },
  ],
  ["is there any sellotape left", { intent: "search" }],
];

const ADD_FIELD_KEYS = ["item", "room", "box"];

for (const [said, expect] of MATRIX) {
  test(`intent: ${said.slice(0, 58)}${said.length > 58 ? "…" : ""}`, () => {
    const got = describeInventoryUtterance(said, inv);
    if (expect.intent) assert.equal(got.intent, expect.intent, `intent for "${said}"`);
    if (got.intent === "add") {
      for (const key of ADD_FIELD_KEYS) {
        assert.ok(String(got[key] ?? "").length > 0, `${key} for add phrase "${said}"`);
      }
    }
    for (const key of ["count", "stock"]) {
      if (expect[key] !== undefined) assert.equal(got[key], expect[key], key);
    }
    if (expect.note instanceof RegExp) assert.match(got.note || "", expect.note, "note");
    else if (expect.note !== undefined) assert.equal(got.note, expect.note, "note");
    for (const key of ["item", "room", "box", "searchQuery"]) {
      if (expect[key] instanceof RegExp) assert.match(String(got[key] || ""), expect[key], key);
      else if (expect[key] !== undefined) assert.equal(got[key], expect[key], key);
    }
  });
}

test("matrix has at least 20 utterances", () => {
  assert.ok(MATRIX.length >= 20);
});