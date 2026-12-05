#!/usr/bin/env node
/**
 * Regenerate Planned tick box screenshots for PR review.
 * Usage: npm run stage && node test/capture-home-planned-tick-shots.mjs
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  capturePlannedTicksShot,
  sha1File,
  stageMainSite,
} from "./home-planned-ticks-capture.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";
const contactDir = join(shotDir, "night-contact-sheet-390");
const contactReviewDir = join(shotDir, "night-contact-review");

const shots = [
  { name: "home-planned-ticks-390-dark-before.png", site: "main", mode: "dark" },
  { name: "home-planned-ticks-390-dark-after.png", site: "branch", mode: "dark" },
  { name: "home-planned-ticks-390-light-after.png", site: "branch", mode: "light" },
  { name: "home-planned-ticks-390-noir-after.png", site: "branch", mode: "noir" },
];

const contactPicks = [
  "dark-home.png",
  "dark-planned.png",
  "dark-inventory.png",
  "dark-monthlies.png",
  "noir-home.png",
  "noir-planned.png",
];

mkdirSync(shotDir, { recursive: true });
mkdirSync(contactReviewDir, { recursive: true });

const branchSite = join(root, "_site");
const mainSite = stageMainSite();

for (const { name, site, mode } of shots) {
  const siteDir = site === "main" ? mainSite : branchSite;
  const outPath = join(shotDir, name);
  console.log(`Capturing ${name} (${site}, ${mode})…`);
  await capturePlannedTicksShot({ siteDir, outPath, mode });
  console.log(`  sha1 ${sha1File(outPath)}`);
}

const before = sha1File(join(shotDir, shots[0].name));
const afterDark = sha1File(join(shotDir, shots[1].name));
if (before === afterDark) {
  console.error("ERROR: before and dark-after PNGs are still identical");
  process.exit(1);
}
console.log("OK: before and dark-after differ");

for (const file of contactPicks) {
  const src = join(contactDir, file);
  try {
    copyFileSync(src, join(contactReviewDir, file));
    console.log(`Copied contact sheet ${file}`);
  } catch {
    console.warn(`Skip missing contact sheet ${file} (run test/night-mode-full.test.mjs first)`);
  }
}