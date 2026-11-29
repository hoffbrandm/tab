/**
 * Synthetic stock-take utterances (not live household data).
 * Mirrors shapes from parse-results.json without copying real labels.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { understandUpdate, parseInventory } from "../inventory.js";
import { formatDisplayName } from "../inventory-text.js";

const empty = () => parseInventory({});

const MATRIX = [
  ["2.5 mm electrical cable in the workshop", { name: /2\.5 mm electrical cable/i, containerText: "", placeText: /workshop/i }],
  ["we have five RJ45 connectors in the network box", { count: 5, note: "" }],
  ["four of them RJ45 patch cables in the loft", { count: 4, name: /rj45 patch cable/i }],
  ["one of them in the cupboard", { count: 1 }],
  ["two of them in the garage", { count: 2, name: "", pronoun: true }],
  ["Plug in RJ40 connecters in the electrical box", { name: /rj45 connector/i, containerText: /electrical box/i }],
  ["ethernet switch in the cupboard, we've got loads", { stock: "plenty", note: /loads/i }],
  ["timer plug in the kitchen, lots left", { stock: "plenty", note: /lots/i }],
  ["Cat 5 cable in the office", { name: /cat 5 cable/i }],
  ["Male plug socket, three in the electrical box", { count: 3, name: /male plug socket/i }],
  ["Switched plug socket in the electrical spare box", { name: /switched plug socket/i }],
  ["Fused spur in the garage", { name: /fused spur/i }],
  ["Powerline adapter in the loft", { name: /powerline adapter/i }],
  ["single gang backing box in the workshop", { name: /single gang backing box/i }],
  ["Ethanet switch in the E ethanet box", { name: /ethernet switch/i }],
  ["timing sockets in the kitchen drawer", { name: /timer plug/i }],
  ["Mail plug socket in the bathroom", { name: /male plug socket/i }],
  ["we've only got a couple left, hooks in the drawer", { stock: "low" }],
  ["Picture hooks here, we've got loads", { locationIsHere: true, stock: "plenty", note: /loads/i }],
  ["half a box of screws in the garage", { stock: "plenty", name: /screw/i }],
  ["Running out of nappies", { stock: "out", name: /napp/i }],
  ["Spare batteries, about 8 left, in the blue box", { count: 8, stock: "plenty", note: "" }],
];

for (const [said, expect] of MATRIX) {
  test(`parse: ${said.slice(0, 55)}…`, () => {
    const got = understandUpdate(said, empty());
    if (expect.name !== undefined) {
      if (expect.name === "") assert.equal(got.name, "");
      else if (expect.name instanceof RegExp) assert.match(got.name, expect.name);
      else assert.equal(got.name, expect.name);
    }
    for (const key of ["count", "stock", "pronoun", "locationIsHere"]) {
      if (expect[key] !== undefined) assert.equal(got[key], expect[key], key);
    }
    if (expect.note !== undefined) {
      if (expect.note instanceof RegExp) assert.match(got.note || "", expect.note);
      else assert.equal(got.note, expect.note);
    }
    if (expect.containerText instanceof RegExp) {
      assert.match(`${got.containerText} ${got.location}`, expect.containerText);
    }
    if (expect.placeText instanceof RegExp) {
      assert.match(`${got.placeText} ${got.location}`, expect.placeText);
    }
  });
}

test("formatDisplayName casing matrix", () => {
  assert.equal(formatDisplayName("rj45 plug"), "RJ45 plug");
  assert.equal(formatDisplayName("cat 6 cable"), "Cat 6 cable");
});