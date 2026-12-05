import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = req.url?.split("?")[0] || "/";
      const file = path === "/" ? "/index.html" : path;
      try {
        const full = join(dir, decodeURIComponent(file));
        const ext = full.slice(full.lastIndexOf("."));
        const types = { ".js": "application/javascript", ".css": "text/css", ".html": "text/html" };
        res.writeHead(200, { "content-type": types[ext] || "text/plain" });
        res.end(readFileSync(full));
      } catch {
        if (!res.headersSent) res.writeHead(404).end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

/** Wait for sign-in gate after async boot, then open an in-memory workbook (127.0.0.1 only). */
/** Client-side route without reloading (keeps in-memory local workbook). */
export async function goToHashScreen(page, screen = "home") {
  await page.evaluate((name) => {
    const hash = `#/${name}`;
    history.pushState(null, "", hash);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, screen);
  await page.waitForFunction(
    (name) => document.querySelector(".app-shell") && location.hash.includes(name),
    screen,
    { timeout: 15000 },
  );
}

export async function openLocalWorkbook(page, port) {
  await page.waitForSelector('[data-action="local-workbook"]', { timeout: 20000 });
  await page.locator('[data-action="local-workbook"]').tap();
  await page.waitForFunction(() => typeof window.__tabE2e?.household === "function", {
    timeout: 20000,
  });
}

export async function ensureTabE2e(page, port) {
  const ready = await page.evaluate(() => typeof window.__tabE2e?.household === "function");
  if (ready) return;
  await page.goto(`http://127.0.0.1:${port}/`);
  await openLocalWorkbook(page, port);
}

export async function launchWebKitPage(port) {
  let webkit;
  try {
    ({ webkit } = await import("playwright"));
  } catch {
    return null;
  }
  const browser = await webkit.launch();
  const page = await (await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })).newPage();
  await page.goto(`http://127.0.0.1:${port}/`);
  await openLocalWorkbook(page, port);
  return { browser, page, webkit };
}

export async function assertSheetClosed(page) {
  await page.waitForFunction(() => !window.__tabE2e?.modalOpen(), { timeout: 12000 });
  assert.equal(await page.evaluate(() => window.__tabE2e.scrollLocked()), false, "body scroll lock should release");
}

/** Room/box saves return to the locations manager sheet, not home. */
export async function assertLocationsManagerOpen(page) {
  await page.waitForSelector("#inv-locations-form", { timeout: 12000 });
  await page.evaluate(() => requestAnimationFrame(() => {}));
}

/** Tap the sticky-bar primary submit (or wide Done). */
export async function tapStickySave(page, formId) {
  const bar = `#${formId} .sheet-save-bar`;
  await page.waitForSelector(bar, { timeout: 12000 });
  const submit = page.locator(`${bar} button[type="submit"]`).first();
  if (await submit.count()) {
    await submit.tap();
    return;
  }
  await page.locator(`${bar} button.primary.wide`).first().tap();
}

export async function openHomeWithHousehold(page, port) {
  await page.goto(`http://127.0.0.1:${port}/#/monthlies`);
  await ensureTabE2e(page, port);
  const hasData = await page.evaluate(() => {
    const h = window.__tabE2e.household();
    return (h.monthlies?.length || 0) > 0 || (h.payslips?.length || 0) > 0 || (h.perDiem?.amountPence || 0) > 0;
  });
  if (hasData) return;
  await page.locator('[data-action="add-monthly"]').filter({ hasText: /monthly/i }).first().tap();
  await page.waitForSelector("#monthly-form .sheet-save-bar", { timeout: 12000 });
  await page.fill('#monthly-form input[name="name"]', "E2E seed monthly");
  await page.fill('#monthly-form input[name="amount"]', "10");
  await tapStickySave(page, "monthly-form");
  await assertSheetClosed(page);
}

export async function seedFriend(page, port, name = "E2E Friend") {
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/tabs`);
  await page.locator('[data-action="add-friend"]').filter({ hasText: /Add a friend/i }).tap();
  await page.waitForSelector("#friend-form .sheet-save-bar", { timeout: 12000 });
  await page.fill('#friend-form input[name="name"]', name);
  await tapStickySave(page, "friend-form");
  await assertSheetClosed(page);
  const friends = await page.evaluate(() => window.__tabE2e.store().friends);
  assert.ok(friends.some((f) => f.name === name));
  return friends.find((f) => f.name === name).id;
}