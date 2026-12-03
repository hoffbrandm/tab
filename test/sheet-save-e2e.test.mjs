import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import {
  root,
  startStaticServer,
  launchWebKitPage,
  assertSheetClosed,
  assertLocationsManagerOpen,
  tapStickySave,
  openHomeWithHousehold,
  seedFriend,
  ensureTabE2e,
} from "./sheet-save-e2e-harness.mjs";

let server;
let port;

test.before(async () => {
  server = await startStaticServer(join(root, "_site"));
  port = server.address().port;
});

test.after(() => {
  server?.close();
});

async function ctx(t) {
  const launched = await launchWebKitPage(port);
  if (!launched) {
    t.skip("playwright not installed");
    return null;
  }
  return launched;
}

test("WebKit 390px: friend form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/tabs`);
  await page.locator('[data-action="add-friend"]').filter({ hasText: /Add a friend/i }).tap();
  await page.fill('#friend-form input[name="name"]', "Sam");
  await tapStickySave(page, "friend-form");
  await assertSheetClosed(page);
  assert.ok(await page.locator(".friend-card").filter({ hasText: "Sam" }).count());
  assert.ok((await page.evaluate(() => window.__tabE2e.store().friends)).some((f) => f.name === "Sam"));
  await browser.close();
});

test("WebKit 390px: expense and repayment forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  const friendId = await seedFriend(page, port, "Pat");
  await page.evaluate((fid) => window.__tabE2e.openSheet("transaction-expense", fid), friendId);
  await page.waitForSelector("#transaction-form .sheet-save-bar");
  await page.fill('#transaction-form input[name="description"]', "Lunch");
  await page.fill('#transaction-form input[name="amount"]', "24.50");
  await tapStickySave(page, "transaction-form");
  await assertSheetClosed(page);
  let tx = await page.evaluate(() => window.__tabE2e.store().transactions);
  assert.ok(tx.some((row) => row.description === "Lunch" && row.type === "expense"));

  await page.evaluate((fid) => window.__tabE2e.openSheet("transaction-repayment", fid), friendId);
  await page.waitForSelector("#transaction-form .sheet-save-bar");
  await page.fill('#transaction-form input[name="description"]', "Paid back");
  await page.fill('#transaction-form input[name="amount"]', "10");
  await tapStickySave(page, "transaction-form");
  await assertSheetClosed(page);
  tx = await page.evaluate(() => window.__tabE2e.store().transactions);
  assert.ok(tx.some((row) => row.description === "Paid back" && row.type === "repayment"));
  await browser.close();
});

test("WebKit 390px: person form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/more`);
  await page.locator('[data-action="add-person"]').tap();
  await page.fill('#person-form input[name="name"]', "Alex");
  await tapStickySave(page, "person-form");
  await assertSheetClosed(page);
  const people = await page.evaluate(() => window.__tabE2e.household().people);
  assert.ok(people.some((p) => p.name === "Alex"));
  await browser.close();
});

test("WebKit 390px: monthly form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/monthlies`);
  await page.locator('[data-action="add-monthly"]').filter({ hasText: /monthly/i }).first().tap();
  await page.fill('#monthly-form input[name="name"]', "Council tax");
  await page.fill('#monthly-form input[name="amount"]', "150");
  await tapStickySave(page, "monthly-form");
  await assertSheetClosed(page);
  const hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.monthlies.some((m) => m.name === "Council tax"));
  await browser.close();
});

test("WebKit 390px: weekly rule and extra forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/weeklies`);
  await page.locator('[data-action="add-weekly-rule"]').filter({ hasText: /weekly rule/i }).first().tap();
  await page.fill('#weekly-rule-form input[name="name"]', "Food shop");
  await page.fill('#weekly-rule-form input[name="amount"]', "80");
  await tapStickySave(page, "weekly-rule-form");
  await assertSheetClosed(page);
  let hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.weeklyRules.some((r) => r.name === "Food shop"));

  await ensureTabE2e(page, port);
  await page.evaluate(() => window.__tabE2e.openSheet("weekly-extra"));
  await page.waitForSelector("#weekly-extra-form .sheet-save-bar");
  await page.fill('#weekly-extra-form input[name="name"]', "Big shop");
  await page.fill('#weekly-extra-form input[name="amount"]', "120");
  await tapStickySave(page, "weekly-extra-form");
  await page.waitForFunction(() => window.__tabE2e.household().weeklyExtras.some((r) => r.name === "Big shop"));
  await assertSheetClosed(page);
  hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.weeklyExtras.some((r) => r.name === "Big shop"));
  await browser.close();
});

test("WebKit 390px: home card inline form and card modal save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/home`);
  await page.locator('details[data-home-section="cards"] summary').tap();
  await page.fill("#home-card-name", "Visa");
  await page.fill("#home-card-balance", "200");
  await page.waitForSelector("#home-card-form .sheet-save-bar");
  await tapStickySave(page, "home-card-form");
  await page.waitForFunction(() => window.__tabE2e.household().cards.some((c) => c.name === "Visa"));
  assert.equal(await page.evaluate(() => window.__tabE2e.scrollLocked()), false);

  await page.evaluate(() => window.__tabE2e.openSheet("card"));
  await page.fill('#card-form input[name="name"]', "Amex");
  await page.fill('#card-form input[name="amount"]', "50");
  await tapStickySave(page, "card-form");
  await assertSheetClosed(page);
  const cards = await page.evaluate(() => window.__tabE2e.household().cards);
  assert.ok(cards.some((c) => c.name === "Amex"));
  await browser.close();
});

test("WebKit 390px: sub and pending modal forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.evaluate(() => window.__tabE2e.openSheet("sub"));
  await page.fill('#sub-form input[name="name"]', "Streaming");
  await page.fill('#sub-form input[name="amount"]', "15.99");
  await tapStickySave(page, "sub-form");
  await assertSheetClosed(page);
  let hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.cardSubs.some((s) => s.name === "Streaming"));

  await page.evaluate(() => window.__tabE2e.openSheet("pending"));
  await page.fill('#pending-form input[name="amount"]', "-5");
  await page.fill('#pending-form input[name="note"]', "Refund");
  await tapStickySave(page, "pending-form");
  await assertSheetClosed(page);
  hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.pendings.some((p) => (p.note || "").includes("Refund")));
  await browser.close();
});

test("WebKit 390px: per diem form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.locator('[data-action="edit-per-diem"]').first().tap();
  await page.fill('#per-diem-form input[name="amount"]', "900");
  await tapStickySave(page, "per-diem-form");
  await assertSheetClosed(page);
  assert.equal(await page.evaluate(() => window.__tabE2e.household().perDiem.amountPence), 90000);
  await browser.close();
});

test("WebKit 390px: payslip category and payslip forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/more`);
  await page.locator('[data-action="add-payslip-category-master"]').tap();
  await page.fill('#payslip-category-form input[name="label"]', "Gym");
  await tapStickySave(page, "payslip-category-form");
  await assertSheetClosed(page);
  let hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.payslipCategories.some((c) => c.label === "Gym"));

  await page.evaluate(() => window.__tabE2e.openSheet("payslip"));
  await page.fill('#payslip-form input[name="periodMonth"]', "2026-11");
  await page.fill('#payslip-form input[name="statedNet"]', "2500");
  await tapStickySave(page, "payslip-form");
  await assertSheetClosed(page);
  hh = await page.evaluate(() => window.__tabE2e.household());
  const slip = hh.payslips.find((p) => p.statedNetPence === 250000);
  assert.ok(slip);
  assert.equal(slip.periodMonth, "2026-11");
  assert.equal(slip.moneyLandsMonth, "2026-12");
  await browser.close();
});

test("WebKit 390px: planned one-off form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/planned`);
  await page.locator('[data-action="add-oneoff"]').tap();
  await page.fill('#oneoff-form input[name="name"]', "MOT");
  await page.fill('#oneoff-form input[name="amount"]', "55");
  await tapStickySave(page, "oneoff-form");
  await assertSheetClosed(page);
  const hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.oneOffs.some((o) => o.name === "MOT"));
  await browser.close();
});

test("WebKit 390px: home exception, set-aside, and from-savings forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/home`);

  await page.locator('details[data-home-section="exceptions"] summary').tap();
  await page.locator('[data-action="add-exception"]').tap();
  await page.fill('#exception-form input[name="name"]', "School trip");
  await page.fill('#exception-form input[name="amount"]', "40");
  await tapStickySave(page, "exception-form");
  await assertSheetClosed(page);

  await page.locator('details[data-home-section="setasides"] summary').tap();
  await page.locator('[data-action="add-setaside"]').tap();
  await page.fill('#setaside-form input[name="name"]', "Holiday fund");
  await page.fill('#setaside-form input[name="amount"]', "200");
  await tapStickySave(page, "setaside-form");
  await assertSheetClosed(page);

  await page.locator('details[data-home-section="fromsavings"] summary').tap();
  await page.locator('[data-action="add-fromsavings"]').tap();
  await page.fill('#fromsavings-form input[name="name"]', "Top-up");
  await page.fill('#fromsavings-form input[name="amount"]', "100");
  await tapStickySave(page, "fromsavings-form");
  await assertSheetClosed(page);

  const hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.exceptions.some((e) => e.name === "School trip"));
  assert.ok(hh.setAsides.some((e) => e.name === "Holiday fund"));
  assert.ok(hh.fromSavings.some((e) => e.name === "Top-up"));
  await browser.close();
});

test("WebKit 390px: annual bill and pot forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/annual`);
  await page.locator('[data-action="add-annual"]').filter({ hasText: /annual/i }).first().tap();
  await page.fill('#annual-form input[name="name"]', "Car insurance");
  await page.fill('#annual-form input[name="amount"]', "600");
  await page.fill('#annual-form input[name="supplier"]', "Example Insurer");
  await page.fill('#annual-form input[name="policyNumber"]', "POL-123456");
  await tapStickySave(page, "annual-form");
  await page.waitForFunction(() => window.__tabE2e.household().annualBills.some((b) => b.name === "Car insurance"));
  await assertSheetClosed(page);

  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/pots`);
  await page.locator('[data-action="add-pot"]').filter({ hasText: /pot/i }).first().tap();
  await page.fill('#pot-form input[name="name"]', "Emergency");
  await page.fill('#pot-form input[name="amount"]', "5000");
  await tapStickySave(page, "pot-form");
  await page.waitForFunction(() => window.__tabE2e.household().pots.some((p) => p.name === "Emergency"));
  await assertSheetClosed(page);

  const hh = await page.evaluate(() => window.__tabE2e.household());
  const annual = hh.annualBills.find((b) => b.name === "Car insurance");
  assert.ok(annual);
  assert.equal(annual.supplier, "Example Insurer");
  assert.equal(annual.policyNumber, "POL-123456");
  assert.ok(hh.pots.some((p) => p.name === "Emergency"));
  await browser.close();
});

test("WebKit 390px: pension and pension value forms save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/pots`);
  await page.locator('[data-action="add-pension"]').filter({ hasText: /pension/i }).first().tap();
  await page.fill('#pension-form input[name="name"]', "Workplace");
  await page.fill('#pension-form input[name="amount"]', "12000");
  await tapStickySave(page, "pension-form");
  await assertSheetClosed(page);
  let hh = await page.evaluate(() => window.__tabE2e.household());
  const pension = hh.pensions.find((p) => p.name === "Workplace");
  assert.ok(pension);

  await page.locator(`[data-action="edit-pension"][data-id="${pension.id}"]`).tap();
  await page.locator('[data-action="edit-pension-value"]').first().tap();
  await page.fill('#pension-value-form input[name="amount"]', "12500");
  const valueDate = await page.inputValue('#pension-value-form input[name="valueOn"]');
  if (!valueDate) {
    const today = new Date().toISOString().slice(0, 10);
    await page.fill('#pension-value-form input[name="valueOn"]', today);
  }
  await tapStickySave(page, "pension-value-form");
  await page.waitForSelector("#pension-form .sheet-save-bar");
  await page.locator('.modal [data-action="close-modal"]').tap();
  await assertSheetClosed(page);
  hh = await page.evaluate(() => window.__tabE2e.household());
  const again = hh.pensions.find((p) => p.id === pension.id);
  assert.ok((again.snapshots || []).length >= 1);
  await browser.close();
});

test("WebKit 390px: donation form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await openHomeWithHousehold(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/giving`);
  await page.locator('[data-action="add-donation"]').filter({ hasText: /donation/i }).first().tap();
  await page.fill('#donation-form input[name="charity"]', "Oxfam");
  await page.fill('#donation-form input[name="amount"]', "20");
  await tapStickySave(page, "donation-form");
  await assertSheetClosed(page);
  const hh = await page.evaluate(() => window.__tabE2e.household());
  assert.ok(hh.donations.some((d) => d.charity === "Oxfam"));
  await browser.close();
});

test("WebKit 390px: inventory item, room, box, locations done, and smart settings save", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.getByRole("button", { name: /Add manually/i }).tap();
  await page.fill('#inv-item-form input[name="name"]', "Tape");
  await tapStickySave(page, "inv-item-form");
  await assertSheetClosed(page);
  let inv = await page.evaluate(() => window.__tabE2e.inventory());
  assert.ok(inv.items.some((i) => i.name === "Tape"));

  await page.evaluate(() => window.__tabE2e.openSheet("inv-locations"));
  await page.locator('[data-action="inv-add-place"]').tap();
  await page.fill('#inv-place-form input[name="name"]', "Loft");
  await tapStickySave(page, "inv-place-form");
  await assertLocationsManagerOpen(page);
  inv = await page.evaluate(() => window.__tabE2e.inventory());
  assert.ok(inv.places.some((p) => p.name === "Loft"));
  const placeId = inv.places.find((p) => p.name === "Loft").id;

  await page.locator(`[data-action="inv-add-container"][data-extra="${placeId}"]`).tap();
  await page.fill('#inv-container-form input[name="name"]', "Red box");
  await tapStickySave(page, "inv-container-form");
  await assertLocationsManagerOpen(page);
  inv = await page.evaluate(() => window.__tabE2e.inventory());
  assert.ok(inv.containers.some((b) => b.name === "Red box"));

  await page.evaluate(() => window.__tabE2e.openSheet("inv-locations"));
  await page.locator('#inv-locations-form [data-action="modal-close"]').tap();
  await assertSheetClosed(page);

  await page.locator('[data-action="inv-ai-settings"]').tap();
  await page.locator('#inv-ai-settings-form input[name="apiKey"]').fill("e2e-test-key-not-real");
  await tapStickySave(page, "inv-ai-settings-form");
  await assertSheetClosed(page);
  const ai = await page.evaluate(() => window.__tabE2e.aiSettings());
  assert.equal(ai.apiKey, "e2e-test-key-not-real");
  await browser.close();
});

test("WebKit 390px: inventory edit item form saves", async (t) => {
  const c = await ctx(t);
  if (!c) return;
  const { page, browser } = c;
  await ensureTabE2e(page, port);
  await page.goto(`http://127.0.0.1:${port}/#/inventory`);
  await page.getByRole("button", { name: /Add manually/i }).tap();
  await page.fill('#inv-item-form input[name="name"]', "Glue");
  await tapStickySave(page, "inv-item-form");
  await assertSheetClosed(page);
  await page.locator('.inv-item-row', { hasText: "Glue" }).tap();
  await page.fill('#inv-item-form input[name="name"]', "Superglue");
  await tapStickySave(page, "inv-item-form");
  await page.waitForFunction(() => window.__tabE2e.inventory().items.some((i) => i.name === "Superglue"));
  await assertSheetClosed(page);
  const inv = await page.evaluate(() => window.__tabE2e.inventory());
  assert.ok(inv.items.some((i) => i.name === "Superglue"));
  assert.ok(await page.locator(".inv-item-row", { hasText: "Superglue" }).count());
  await browser.close();
});