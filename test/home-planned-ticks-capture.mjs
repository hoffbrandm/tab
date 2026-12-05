/**
 * Home · Planned list tick screenshots (390×844 viewport).
 */
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { openLocalWorkbook, goToHashScreen, startStaticServer } from "./sheet-save-e2e-harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export const MONTH = "2026-12";

export const PLANNED_SEED_ONEOFFS = [
  { id: "o-b1", name: "Transport day", month: MONTH, estimatePence: 1500, purchased: true, paidFrom: "card", dueDay: 5 },
  { id: "o-b2", name: "Postage stamps", month: MONTH, estimatePence: 800, purchased: true, paidFrom: "cash", dueDay: 8 },
  { id: "o-u1", name: "Winter boots", month: MONTH, estimatePence: 8500, purchased: false, paidFrom: "card", dueDay: 15 },
  { id: "o-u2", name: "Demo planned item", month: MONTH, estimatePence: 2500, purchased: false, paidFrom: "cash", dueDay: 20 },
];

export async function seedPlannedHome(page) {
  await page.evaluate((oneOffs) => {
    window.__tabE2e.patchLocalHousehold((h) => {
      h.perDiem = { amountPence: 42000 };
      h.monthlies = [{ id: "m-rent", name: "Rent", amountPence: 88000, paidFrom: "bank", dueDay: 1 }];
      h.oneOffs = oneOffs;
    });
  }, PLANNED_SEED_ONEOFFS);
}

/** Open Planned · {month} and centre the tick rows in the 390×844 viewport. */
export async function scrollPlannedListIntoViewport(page) {
  await page.waitForSelector('details[data-home-section="planned"]', { timeout: 20000 });
  await page.evaluate(() => {
    const section = document.querySelector('details[data-home-section="planned"]');
    if (!section) throw new Error("Planned accordion missing on Home");
    section.open = true;
    const lines = section.querySelectorAll(".line");
    const mid = lines[Math.min(1, lines.length - 1)] || section;
    mid.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await page.waitForFunction(() => {
    const section = document.querySelector('details[data-home-section="planned"]');
    if (!section?.open) return false;
    const title = section.querySelector("summary")?.textContent || "";
    if (!/Planned ·/.test(title)) return false;
    const boxes = [...section.querySelectorAll(".tick-box")];
    if (boxes.length < 4) return false;
    return boxes.every((box) => {
      const r = box.getBoundingClientRect();
      return r.top >= 24 && r.bottom <= window.innerHeight - 8 && r.width > 0;
    });
  }, { timeout: 20000 });
}

export async function plannedTicksViewportMeta(page) {
  return page.evaluate(() => {
    const section = document.querySelector('details[data-home-section="planned"]');
    const title = section?.querySelector("summary")?.textContent?.trim() || "";
    const rows = section
      ? [...section.querySelectorAll(".line")].map((line) => {
          const tick = line.querySelector(".tick");
          const box = line.querySelector(".tick-box");
          const name = line.querySelector(".line-copy strong")?.textContent?.trim() || "";
          const cs = box ? getComputedStyle(box) : null;
          return {
            name,
            ticked: tick?.classList.contains("on") ?? false,
            boxBg: cs?.backgroundColor,
            boxBorder: cs?.borderTopColor,
            boxColor: cs?.color,
            inView: (() => {
              const r = box?.getBoundingClientRect();
              return Boolean(r && r.top >= 24 && r.bottom <= window.innerHeight);
            })(),
          };
        })
      : [];
    const statementTop = document.querySelector(".statement-line")?.getBoundingClientRect().top ?? -999;
    return { title, rows, statementTableInView: statementTop >= 0 && statementTop < 120 };
  });
}

export async function assertPlannedScreenshotFraming(page) {
  const meta = await plannedTicksViewportMeta(page);
  assert.match(meta.title, /Planned · December 2026/, `accordion title: ${meta.title}`);
  assert.equal(meta.rows.length, 4, "expected four planned rows");
  assert.equal(meta.rows.filter((r) => r.ticked).length, 2, "expected two bought rows");
  assert.equal(meta.rows.filter((r) => !r.ticked).length, 2, "expected two open rows");
  assert.ok(meta.rows.every((r) => r.inView), "every planned tick box should be in the viewport");
  assert.equal(meta.statementTableInView, false, "shortfall summary table should be scrolled off the top");
  return meta;
}

export function sha1File(path) {
  return createHash("sha1").update(readFileSync(path)).digest("hex");
}

export function stageMainSite() {
  const work = join(tmpdir(), `tab-main-shot-${process.pid}`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  execSync("git fetch origin main", { cwd: root, stdio: "pipe" });
  execSync(`git archive origin/main | tar -x -C '${work.replace(/'/g, "'\\''")}'`, {
    cwd: root,
    shell: "/bin/bash",
  });
  execSync("npm run stage", { cwd: work, stdio: "pipe" });
  return join(work, "_site");
}

/**
 * @param {object} opts
 * @param {string} opts.siteDir staged `_site` directory
 * @param {string} opts.outPath full path to PNG
 * @param {"dark"|"light"|"noir"} opts.mode
 */
export async function capturePlannedTicksShot({ siteDir, outPath, mode }) {
  mkdirSync(dirname(outPath), { recursive: true });
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    throw new Error("playwright not installed");
  }
  const server = await startStaticServer(siteDir);
  const port = server.address().port;
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: mode === "light" || mode === "noir" ? "light" : "dark",
  });
  const page = await context.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await openLocalWorkbook(page, port);
    await seedPlannedHome(page);
    if (mode === "noir") {
      await page.evaluate(() => {
        document.documentElement.classList.add("noir");
        document.documentElement.style.filter = "invert(1) hue-rotate(180deg)";
        document.documentElement.style.backgroundColor = "#ffffff";
        document.body.style.backgroundColor = "#ffffff";
      });
    }
    await goToHashScreen(page, "home");
    await scrollPlannedListIntoViewport(page);
    await assertPlannedScreenshotFraming(page);
    await page.screenshot({ path: outPath, fullPage: false });
  } finally {
    await browser.close();
    server.close();
  }
}