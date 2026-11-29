/**
 * One-box intent classification and parsed preview fields (rules path).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { parseInventory } from "../inventory.js";
import { describeInventoryUtterance } from "../inventory-intent.js";

const at = "2026-11-29T12:00:00.000Z";

function workshopInv() {
  return parseInventory({
    version: 2,
    places: [
      { id: "walk", name: "Walk-in cupboard", createdAt: at, updatedAt: at },
      { id: "garage", name: "Garage", createdAt: at, updatedAt: at },
    ],
    containers: [
      {
        id: "eth",
        name: "Ethernet box",
        placeId: "walk",
        needsPlace: false,
        createdAt: at,
        updatedAt: at,
      },
      {
        id: "elec",
        name: "Electrical spares box",
        placeId: "garage",
        needsPlace: false,
        createdAt: at,
        updatedAt: at,
      },
    ],
    items: [
      {
        id: "i1",
        name: "RJ45 plug",
        stock: "plenty",
        count: 12,
        containerId: "eth",
        placeId: "walk",
        location: "Walk-in cupboard › Ethernet box",
        createdAt: at,
        updatedAt: at,
      },
      {
        id: "i2",
        name: "Picture hook",
        stock: "low",
        count: 2,
        placeId: "walk",
        location: "Walk-in cupboard",
        createdAt: at,
        updatedAt: at,
      },
    ],
    deleted: [],
  });
}

/** @type {[string, Partial<ReturnType<typeof describeInventoryUtterance>>][]} */
const MATRIX = [
  ["where are the RJ45 plugs", { intent: "search" }],
  ["have we got any picture hooks", { intent: "search" }],
  ["how many hooks", { intent: "search" }],
  ["do we still have ethernet cable", { intent: "search" }],
  ["what's in the garage", { intent: "search" }],
  ["looking for a timer plug", { intent: "search" }],
  ["find superglue", { intent: "search" }],
  ["RJ45", { intent: "ambiguous" }],
  ["picture hooks", { intent: "ambiguous" }],
  ["nappies", { intent: "ambiguous" }],
  [
    "I've got 3 RJ45 plugs in the Ethernet box in the walk-in",
    { intent: "add", item: /rj45/i, box: /Ethernet box/i },
  ],
  [
    "put two sockets in the electrical spares box",
    { intent: "add", box: /Electrical spares box/i },
  ],
  [
    "we have five RJ45 connectors in the network box",
    { intent: "add", count: 5, item: /rj45/i },
  ],
  [
    "2.5 mm electrical cable in the workshop",
    { intent: "add", item: /cable/i, room: /New room/i },
  ],
  [
    "Male plug socket, three in the electrical box",
    { intent: "add", count: 3, box: /Electrical spares box|New box/i },
  ],
  [
    "Running out of nappies",
    { intent: "add", item: /napp/i, stock: "out" },
  ],
  [
    "Picture hooks here, we've got loads",
    { intent: "add", item: /hook/i, stock: "plenty" },
  ],
  [
    "Put the nappies back, only 3 left",
    { intent: "add", count: 3, item: /napp/i },
  ],
  [
    "half a box of screws in the garage",
    { intent: "add", item: /screw/i, room: /Garage/i },
  ],
  [
    "Spare batteries, about 8 left, in the blue box",
    { intent: "add", count: 8, box: /New box: blue box/i },
  ],
  [
    "where did I put the glue",
    { intent: "search", searchQuery: /glue/i },
  ],
  [
    "something to hang a picture",
    { intent: "search" },
  ],
  [
    "switched plug socket in the electrical spare box",
    { intent: "add", box: /Electrical spares box/i },
  ],
  [
    "is there any sellotape left",
    { intent: "search" },
  ],
];

const inv = workshopInv();

for (const [said, expect] of MATRIX) {
  test(`intent: ${said.slice(0, 58)}${said.length > 58 ? "…" : ""}`, () => {
    const got = describeInventoryUtterance(said, inv);
    if (expect.intent) assert.equal(got.intent, expect.intent, `intent for "${said}"`);
    for (const key of ["count", "stock"]) {
      if (expect[key] !== undefined) assert.equal(got[key], expect[key], key);
    }
    for (const key of ["item", "room", "box", "searchQuery"]) {
      if (expect[key] instanceof RegExp) assert.match(String(got[key] || ""), expect[key], key);
      else if (expect[key] !== undefined) assert.equal(got[key], expect[key], key);
    }
  });
}

test("matrix has at least 20 utterances", () => {
  assert.ok(MATRIX.length >= 20);
});