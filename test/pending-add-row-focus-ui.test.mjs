import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer, openLocalWorkbook, goToHashScreen } from "./sheet-save-e2e-harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shotDir = "/opt/cursor/artifacts";

test("pending Add row focuses amount input (390 dark)", async (t) => {
  mkdirSync(shotDir, { recursive: true });
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    t.skip("playwright not installed");
    return;
  }
  const server = await startStaticServer(join(root, "_site"));
  const port = server.address().port;
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  const page = await context.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await openLocalWorkbook(page, port);
    await page.evaluate(() => {
      window.__tabE2e.patchLocalHousehold((h) => {
        h.pendings = [];
        h.perDiem = { amountPence: 40000 };
        h.monthlies = [{ id: "m-seed", name: "Seed bill", amountPence: 1000, paidFrom: "bank", dueDay: 1 }];
      });
    });
    await goToHashScreen(page, "home");
    await page.evaluate(() => {
      const d = document.querySelector('details[data-home-section="pending"]');
      if (d) d.open = true;
    });
    await page.locator('[data-action="add-pending-row"]').tap();
    const amount = page.locator('input[data-action="pending-amount"]').last();
    await amount.waitFor({ state: "visible", timeout: 5000 });
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      return el?.getAttribute("data-action") === "pending-amount";
    });
    assert.equal(focused, true, "amount field should be focused after Add row");
    assert.equal(await amount.getAttribute("inputmode"), "decimal");
    await page.screenshot({
      path: join(shotDir, "pending-add-row-focus-390-dark.png"),
      fullPage: false,
    });
  } finally {
    await browser.close();
    server.close();
  }
});