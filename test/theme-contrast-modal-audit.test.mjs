import test from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, parseOpaqueRgb } from "./theme-contrast-lib.mjs";

test("contrast audit catches light gray secondary with light ink (broken dark cascade)", () => {
  const fg = parseOpaqueRgb("rgb(245, 245, 242)");
  const bg = parseOpaqueRgb("rgb(232, 232, 227)");
  assert.ok(fg && bg);
  const ratio = contrastRatio(fg, bg);
  assert.ok(ratio < 4.5, `expected fail, got ${ratio.toFixed(2)}:1`);
});