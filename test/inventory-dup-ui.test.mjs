import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { DUP_SUGGESTIONS_SEED } from "./inventory-dup-suggestions-seed.mjs";
import {
  assertInventoryToastContrast,
  auditModalContrast,
  auditPageContrast,
  contrastRatio,
  waitForInventoryToastReady,
} from "./theme-contrast-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const artifacts = join(root, "test-artifacts");
const shotDir = "/opt/cursor/artifacts";

function startStaticServer(dir, port) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = req.url?.split("?")[0] || "/";
      const file = path === "/" ? "/index.html" : path;
      try {
        const full = join(dir, decodeURIComponent(file));
        const ext = full.slice(full.lastIndexOf("."));
        const types = {
          ".js": "application/javascript",
          ".css": "text/css",
          ".html": "text/html",
        };
        res.writeHead(200, { "content-type": types[ext] || "text/plain" });
        res.end(readFileSync(full));
      } catch {
        res.writeHead(404).end();
      }
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

const md5 = (path) => createHash("md5").update(readFileSync(path)).digest("hex");

async function openInventory(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) await local.click();
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-switch", { timeout: 15000 });
  await page.locator(".inv-near-dup-summary").click();
  await page.waitForSelector(".inv-dup-pair", { timeout: 5000 });
}

async function webkitPage(colorScheme) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme,
  });
  await context.addInitScript((seed) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
  }, DUP_SUGGESTIONS_SEED);
  const page = await context.newPage();
  return { browser, page };
}

test("inventory duplicate UI viewport screenshots + contrast (light, dark, Noir)", async () => {
  mkdirSync(artifacts, { recursive: true });
  mkdirSync(shotDir, { recursive: true });
  const port = 17765 + Math.floor(Math.random() * 1000);
  const server = await startStaticServer(root, port);

  const lightPath = join(shotDir, "inventory-dup-suggestions-390-light-viewport.png");
  const darkPath = join(shotDir, "inventory-dup-suggestions-390-dark-viewport.png");
  const noirPath = join(shotDir, "inventory-dup-suggestions-390-noir-viewport.png");

  for (const [mode, path] of [["light", lightPath], ["dark", darkPath]]) {
    const { browser, page } = await webkitPage(mode);
    try {
      await openInventory(page, port);
      await auditPageContrast(page, `dup cards ${mode}`);
      await page.locator('button.inv-dup-mini', { hasText: "Small picture hook" }).first().click();
      await page.waitForSelector("#inv-item-form");
      await auditModalContrast(page, `dup edit ${mode}`);
      await page.locator('#modal-root .sheet-save-bar [data-action="close-modal"]').first().click();
      await page.waitForSelector("#inv-item-form", { state: "hidden" });
      const dockBox = await page.locator(".dock").boundingBox();
      const vp = page.viewportSize();
      assert.ok(dockBox.y + dockBox.height >= vp.height - 4, "dock pinned to viewport bottom");
      await page.screenshot({ path, fullPage: false });
      await page.screenshot({ path: join(artifacts, `inventory-dup-suggestions-390-${mode}-viewport.png`), fullPage: false });
    } finally {
      await browser.close();
    }
  }

  const { browser, page } = await webkitPage("light");
  try {
    await openInventory(page, port);
    await page.evaluate(() => {
      const html = document.documentElement;
      html.style.filter = "invert(1) hue-rotate(180deg)";
      html.style.backgroundColor = "#ffffff";
      document.body.style.backgroundColor = "#ffffff";
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: noirPath, fullPage: false });
    const contrast = await page.evaluate(() => {
      const parse = (v) => {
        const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
      };
      const dock = document.querySelector(".dock-item.active");
      const merge = document.querySelector(".inv-dup-pair-actions .primary");
      const tabOn = document.querySelector(".inv-switch button.on");
      return {
        dock: dock ? { fg: parse(getComputedStyle(dock).color), bg: parse(getComputedStyle(dock).backgroundColor) } : null,
        merge: merge ? { fg: parse(getComputedStyle(merge).color), bg: parse(getComputedStyle(merge).backgroundColor) } : null,
        tab: tabOn ? { fg: parse(getComputedStyle(tabOn).color), bg: parse(getComputedStyle(tabOn).backgroundColor) } : null,
      };
    });
    if (contrast.merge) {
      assert.ok(contrastRatio(contrast.merge.fg, contrast.merge.bg) >= 4.5, "merge button");
    }
  } finally {
    await browser.close();
  }

  assert.notEqual(md5(lightPath), md5(noirPath), "Noir invert screenshot must differ from light");
  assert.notEqual(md5(darkPath), md5(noirPath), "Noir invert screenshot must differ from dark");

  server.close();
});

for (const mode of ["light", "dark"]) {
  test(`duplicate section stays open after edit (${mode})`, async () => {
    mkdirSync(shotDir, { recursive: true });
    const port = 17790 + Math.floor(Math.random() * 500);
    const server = await startStaticServer(root, port);
    const { browser, page } = await webkitPage(mode);
    try {
      await openInventory(page, port);
      const scrollY = await page.evaluate(() => {
        window.scrollTo(0, 400);
        return window.scrollY;
      });
      await page.locator('button.inv-dup-mini', { hasText: "Small picture hook" }).first().click();
      await page.waitForSelector("#inv-item-form", { timeout: 10000 });
      await page.locator('#inv-item-form input[name="name"]').fill("Small picture hook (edited)");
      await page.locator("#inv-item-form button.primary").click();
      await page.waitForSelector(".inv-near-dup[open]", { timeout: 10000 });
      const yAfter = await page.evaluate(() => window.scrollY);
      assert.ok(Math.abs(yAfter - scrollY) < 80, "scroll position roughly preserved");
      await waitForInventoryToastReady(page);
      await assertInventoryToastContrast(page, `dup toast ${mode}`);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      await page.waitForFunction(() => {
        const toast = document.querySelector("#toast.show");
        const dock = document.querySelector(".dock");
        if (!toast || !dock) return false;
        return dock.getBoundingClientRect().top - toast.getBoundingClientRect().bottom >= 8;
      }, { timeout: 3000 });
      const toastText = await page.locator("#toast .toast-text").textContent();
      assert.match(toastText, /^Saved · /);
      assert.ok(toastText.length < 48, "toast stays one short line");
      const layout = await page.evaluate(() => {
        const toast = document.querySelector("#toast.show");
        const dock = document.querySelector(".dock");
        const toastRect = toast.getBoundingClientRect();
        const dockRect = dock.getBoundingClientRect();
        return {
          toastBottom: toastRect.bottom,
          dockTop: dockRect.top,
          gap: dockRect.top - toastRect.bottom,
        };
      });
      assert.ok(layout.gap >= 6, `toast above dock (gap ${layout.gap}px)`);
      await auditPageContrast(page, `dup after save toast ${mode}`);
      await page.screenshot({ path: join(shotDir, `inventory-dup-toast-390-${mode}.png`), fullPage: false });
      await page.screenshot({ path: join(shotDir, `inventory-dup-after-save-390-${mode}.png`), fullPage: false });
    } finally {
      await browser.close();
    }
    server.close();
  });
}