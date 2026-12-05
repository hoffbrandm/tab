import test from "node:test";
import assert from "node:assert/strict";
import { captureAllInvEvidence, EVIDENCE_SHOTS, shotDir } from "./capture-inv-pr-evidence.mjs";
import { join } from "node:path";
import { readFileSync } from "node:fs";

test("inventory PR evidence screenshots (10 × 390 dark/noir)", async (t) => {
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    t.skip("playwright not installed");
    return;
  }
  await captureAllInvEvidence();
  for (const name of EVIDENCE_SHOTS) {
    const buf = readFileSync(join(shotDir, name));
    assert.ok(buf.length > 8000, `${name} should be a non-trivial PNG`);
  }
});