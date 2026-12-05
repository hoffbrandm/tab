import test from "node:test";
import assert from "node:assert/strict";
import { captureAllInvEvidence, EVIDENCE_SHOTS, shotDir } from "./capture-inv-pr-evidence.mjs";
import { join } from "node:path";
import { readFileSync, statSync } from "node:fs";

test("inventory PR evidence PNGs on disk (regenerate via capture script)", () => {
  for (const name of EVIDENCE_SHOTS) {
    const p = join(shotDir, name);
    const st = statSync(p);
    assert.ok(st.size > 8000, `${name} should exist (npm run stage && node test/capture-inv-pr-evidence.mjs)`);
  }
});

test("full inventory evidence capture", { timeout: 300_000, skip: !process.env.FULL_INV_EVIDENCE }, async () => {
  await captureAllInvEvidence();
  for (const name of EVIDENCE_SHOTS) {
    readFileSync(join(shotDir, name));
  }
});