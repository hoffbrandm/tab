import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { DUP_SUGGESTIONS_SEED } from "./inventory-dup-suggestions-seed.mjs";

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

function srgbToLin(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb) {
  const [r, g, b] = rgb;
  return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
}

function contrastRatio(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

async function openInventory(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  const local = page.getByRole("button", { name: /local workbook/i });
  if (await local.isVisible().catch(() => false)) await local.click();
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.waitForSelector(".inv-near-dup", { state: "attached", timeout: 15000 });
  await page.locator(".inv-near-dup-summary").click();
  await page.waitForSelector(".inv-dup-pair", { timeout: 5000 });
}

async function webkitPage(width, height, colorScheme, { noir = false } = {}) {
  const { webkit } = await import("playwright");
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    colorScheme: colorScheme || "light",
  });
  await context.addInitScript(({ seed, noir: useNoir }) => {
    sessionStorage.setItem("tab.test.inventory", JSON.stringify(seed));
    if (useNoir) {
      const style = document.createElement("style");
      style.id = "tab-test-noir";
      style.textContent = "html { filter: invert(1) hue-rotate(180deg); background: #fff !important; }";
      document.documentElement.appendChild(style);
    }
  }, { seed: DUP_SUGGESTIONS_SEED, noir });
  const page = await context.newPage();
  return { browser, page };
}

test("duplicate pair cards at 390 WebKit light + dark viewport", async () => {
  mkdirSync(artifacts, { recursive: true });
  mkdirSync(shotDir, { recursive: true });
  const port = 17765 + Math.floor(Math.random() * 1000);
  const server = await startStaticServer(root, port);

  for (const mode of ["light", "dark"]) {
    const { browser, page } = await webkitPage(390, 844, mode);
    try {
      await openInventory(page, port);
      assert.ok(await page.locator(".inv-dup-mini").count() >= 2);
      const maleFemale = await page.locator('.inv-dup-mini:has-text("Male")').count();
      assert.equal(maleFemale, 0);

      const contrast = await page.evaluate(() => {
        const parse = (v) => {
          const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
        };
        const name = document.querySelector(".inv-dup-mini-name");
        const mini = name?.closest(".inv-dup-mini");
        const btn = document.querySelector(".inv-dup-pair-actions .secondary");
        const sn = getComputedStyle(name);
        const sm = getComputedStyle(mini);
        const sb = btn ? getComputedStyle(btn) : null;
        return {
          nameFg: parse(sn.color),
          nameBg: parse(sm.backgroundColor),
          btnFg: sb ? parse(sb.color) : null,
          btnBg: sb ? parse(sb.backgroundColor) : null,
        };
      });
      const nameRatio = contrastRatio(contrast.nameFg, contrast.nameBg);
      assert.ok(nameRatio >= 4.5, `mini-card name contrast ${nameRatio.toFixed(2)}`);
      if (contrast.btnFg && contrast.btnBg) {
        const btnRatio = contrastRatio(contrast.btnFg, contrast.btnBg);
        assert.ok(btnRatio >= 4.5, `Not the same button contrast ${btnRatio.toFixed(2)}`);
      }

      const dockBox = await page.locator(".dock").boundingBox();
      const vp = page.viewportSize();
      assert.ok(dockBox, "dock present");
      assert.ok(dockBox.y + dockBox.height >= vp.height - 4, "dock pinned to viewport bottom");

      await page.screenshot({
        path: join(shotDir, `inventory-dup-suggestions-390-${mode}-viewport.png`),
      });
      await page.screenshot({
        path: join(artifacts, `inventory-dup-suggestions-390-${mode}-viewport.png`),
      });

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(200);
      const dockAfterScroll = await page.locator(".dock").boundingBox();
      assert.ok(dockAfterScroll.y + dockAfterScroll.height >= vp.height - 4, "dock stays at bottom after scroll");
      await page.screenshot({
        path: join(shotDir, `inventory-dup-suggestions-390-${mode}-scrolled-viewport.png`),
      });
    } finally {
      await browser.close();
    }
  }

  server.close();
});

test("duplicate cards readable under Smart Invert style (Noir-like)", async () => {
  const port = 17765 + Math.floor(Math.random() * 1000);
  const server = await startStaticServer(root, port);
  const { browser, page } = await webkitPage(390, 844, "light", { noir: true });
  try {
    await openInventory(page, port);
    const contrast = await page.evaluate(() => {
      const parse = (v) => {
        const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
      };
      const name = document.querySelector(".inv-dup-mini-name");
      const mini = name?.closest(".inv-dup-mini");
      const sn = getComputedStyle(name);
      const sm = getComputedStyle(mini);
      return { nameFg: parse(sn.color), nameBg: parse(sm.backgroundColor) };
    });
    const nameRatio = contrastRatio(contrast.nameFg, contrast.nameBg);
    assert.ok(nameRatio >= 4.5, `Noir-like invert name contrast ${nameRatio.toFixed(2)}`);
    await page.screenshot({ path: join(shotDir, "inventory-dup-suggestions-390-noir-viewport.png") });
  } finally {
    await browser.close();
    server.close();
  }
});