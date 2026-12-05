import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney } from "../calculations.js";
import {
  ANI_LIMIT_PENCE,
  builtinPayslipCategory,
  outBreakdownForMonth,
  resolvedPayslipReading,
  payslipAsRead,
  payslipMonthsForNewSlip,
  payslipDerivedLandingMonth,
  payslipHasNonStandardLanding,
  payslipMoneyLandsMonthForSave,
  monthsBetween,
  payslipIsNetOnly,
  payslipNeedsGross,
  payslipUsesStatedNet,
  payslipHasEnteredAmounts,
  payslipHasDetail,
  payslipSaysNothing,
  canonicalPayslipCategoryLabel,
  normalizePayslipSlip,
  payslipLabelMatchKey,
  parsePayslipLineAmountInput,
  payslipParseCategoryLineAmount,
  payslipCategorySignIsFlipped,
  payslipTaxNetEffect,
  payslipFillFromPrevious,
  payslipWithFills,
  withPayslipCategoryAmount,
  payslipAmountForCategory,
  grossIsSalaryOverTwelve,
  benefitsArePaid,
  payslipNetAsReadPence,
  payslipReadingSummary,
  looksLikeDailyEnvelope,
  perDiemDailyPence,
  perDiemSoFarPence,
  perDiemTotalPence,
  payslipGrossReadingWarning,
  aniFromHousehold,
  aniProjection,
  annualReservePence,
  addPendingRow,
  assertWeeklyRuleAmount,
  cashflowForMonth,
  clearPendingsForMonth,
  coerceMonthKey,
  currentPeriodHint,
  currentUkTaxYear,
  datesOfWeekdayInMonth,
  defaultCategoriesForNewPayslip,
  DEFAULT_PAYSLIP_CATEGORIES,
  effectiveDueDate,
  emptyHousehold,
  extraSacrificeRatio,
  giftAidGrossPence,
  householdHasData,
  incomeFromPayslipsPence,
  isCurrentMonth,
  isParentalPayLabel,
  jumpToCurrentMonthLabel,
  keepPayslipFormRows,
  monthlyIsAllowed,
  monthlyDueLabel,
  DUE_ROLLS,
  payslipAniPence,
  payslipCategoriesOf,
  payslipIsConfirmed,
  payslipNetPence,
  payslipNetCheck,
  payslipNetHints,
  payslipGrossPaidPence,
  payslipDeductionsPence,
  payslipTaxablePayPence,
  basicRateGrossUpPence,
  payslipNetReadings,
  payslipRecordLabels,
  pendingListTotalPence,
  pendingsForMonth,
  potsNeedCurrentMonthLog,
  rememberPayslipCategories,
  resetMonthTicks,
  savingLine,
  spendVerdict,
  spentSoFarForMonth,
  toggleWeeklySlotTick,
  ukTaxYearFromDate,
  viewPeriodLabel,
  weekliesForMonth,
  WEEKLY_CADENCE_OPTIONS,
  WEEKLY_CADENCES,
  weeklyCadenceLabel,
  weeklySlotKeysForRule,
  weeklySlotsForMonth,
  weeklySlotDueDay,
  weeklySlotIsDue,
  monthStatementRows,
  setAsidesForMonth,
  setAsidesOutsideMonth,
  setAsideTotalPence,
  fromSavingsForMonth,
  fromSavingsOutsideMonth,
  extraFromSavingsPence,
  weeklyPaidFrom,
  normalizeWeeklyCadence,
  oneOffsForMonth,
  oneOffsOutsideMonth,
  oneOffPaidFrom,
  oneOffIsAllowed,
  oneOffDueLabel,
  plannedMonthTotals,
  exceptionsForMonth,
  exceptionsOutsideMonth,
  exceptionsTotalPence,
} from "../household.js";

const household = {
  ...emptyHousehold(),
  people: [
    { id: "you", name: "You" },
    { id: "partner", name: "Partner" },
  ],
  incomes: [
    { id: "in-1", personId: "you", label: "Stale typed income", amountPence: 999999 },
    { id: "in-2", personId: "partner", label: "Stale typed income", amountPence: 888888 },
  ],
  payslips: [
    slipFor("you", "2026-08", 300000),
    slipFor("partner", "2026-08", 200000),
  ],
  bills: [
    { id: "b-1", name: "Mortgage", amountPence: 120000, dueDay: 1, paidMonths: ["2026-08"] },
    { id: "b-2", name: "Council tax", amountPence: 20000, dueDay: 10, paidMonths: [] },
  ],
  envelopes: [
    { id: "e-1", name: "Food shop", weeklyPence: 7000, happenedDates: ["2026-08-03"] },
  ],
  cards: [
    { id: "c-1", name: "Card one", balancePence: 80000, updatedOn: "2026-08-10" },
    { id: "c-2", name: "Card two", balancePence: 20000, updatedOn: "2026-08-10" },
  ],
  cardSubs: [
    { id: "s-1", name: "Phone", amountPence: 2000, dueDay: 5, paidMonths: [] },
    { id: "s-2", name: "Later sub", amountPence: 9000, dueDay: 28, paidMonths: [] },
  ],
  oneOffs: [
    { id: "o-1", name: "MOT", month: "2026-08", estimatePence: 40000, purchased: false },
    { id: "o-2", name: "Holiday", month: "2026-12", estimatePence: 80000, purchased: false },
  ],
  annualBills: [
    { id: "a-1", name: "Insurance", amountPence: 120000, month: 3 },
  ],
};

test("empty household templates are not treated as live data", () => {
  assert.equal(householdHasData(emptyHousehold()), false);
  assert.equal(householdHasData(household), true);
  assert.deepEqual(emptyHousehold().perDiem, { amountPence: 0 });
});

test("cashflow income is net pay from payslips that land in the month", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const flow = cashflowForMonth(household, "2026-08", today);
  assert.equal(flow.incomePence, 500000);
  assert.equal(flow.incomeLines.length, 2);
  assert.equal(incomeFromPayslipsPence(household, "2026-08"), 500000);

  const twoForYou = {
    ...household,
    payslips: [
      slipFor("you", "2026-08", 120000, { id: "s-a" }),
      slipFor("you", "2026-08", 80000, { id: "s-b", periodMonth: "2026-07" }),
      slipFor("partner", "2026-09", 200000),
    ],
  };
  const august = cashflowForMonth(twoForYou, "2026-08", today);
  assert.equal(august.incomePence, 200000);
  assert.equal(august.incomeLines.length, 2);
  const july = cashflowForMonth(twoForYou, "2026-07", today);
  assert.equal(july.incomePence, 0);
});

test("cashflow In / Out / Left is a month statement, not allowed-so-far", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const flow = cashflowForMonth(household, "2026-08", today);
  assert.equal(flow.incomePence, 500000);
  assert.equal(flow.billsPence, 140000);
  assert.equal(flow.annualReservePence, 10000);
  assert.equal(flow.oneOffsPence, 40000);
  assert.equal(flow.oneOffs.map((item) => item.name).join(), "MOT");
  assert.equal(flow.envelopesMonthlyPence, 28000);
  assert.equal(flow.cardOutPence, 11000);
  assert.equal(flow.outPence, 229000);
  assert.equal(flow.leftPence, 271000);
  // Allowed follows the calendar, on-cards follows what was recorded. Four
  // weekly slots in a 31-day August fall due on the 1st, 8th, 16th and 24th, so
  // two of the four are allowed by the 10th; one of them is ticked.
  assert.equal(flow.dueWeeklyPence, 14000);
  assert.equal(flow.tickedWeeklyPence, 7000);
  assert.equal(flow.dueCardMonthliesPence, 2000);
  // A one-off is planned for the month, not for a day of it, so the whole
  // month is when it may be bought.
  assert.equal(flow.plannedAllowedPence, 40000);
  assert.equal(flow.purchasedOneOffsPence, 0);
  assert.equal(flow.reserveSpentPence, 0);
  assert.equal(flow.allowanceSoFarPence, 56000);
  assert.equal(flow.onCardsSoFarPence, 9000);
  assert.equal(flow.actualOnCardsPence, 100000);
  // The check is what the cards are carrying that nothing accounts for. £90 of
  // the £1,000 is recorded; the rest of the plan is still to come on top of it.
  assert.equal(flow.cardCheckPence, -91000);
  assert.equal(flow.daysInMonth, 31);
  assert.equal(annualReservePence(household.annualBills), 10000);

  const reserved = cashflowForMonth({
    ...household,
    perDiem: { amountPence: 90000 },
  }, "2026-08", today);
  assert.equal(reserved.reservePence, 90000);
  assert.equal(reserved.outPence, 319000);
  assert.equal(reserved.leftPence, 181000);
  // The per diem is the month's spending money, allowed a day at a time.
  // On the 10th of a 31-day month, 10/31 of the £900 is allowed.
  assert.equal(reserved.reserveSpentPence, Math.round((90000 * 10) / 31));
  assert.equal(reserved.onCardsSoFarPence, flow.onCardsSoFarPence + reserved.reserveSpentPence);
  assert.equal(reserved.cardCheckPence, flow.cardCheckPence + reserved.reserveSpentPence);

  const future = cashflowForMonth(household, "2026-09", today);
  assert.equal(future.billsPence, 140000);
  assert.equal(future.envelopesMonthlyPence, 28000);
  assert.equal(spendVerdict(future.overUnderPence, formatMoney, { month: "2026-09", today }), "");
});

test("a monthly due on the 21st counts as allowed on or after the 21st", () => {
  const item = { id: "m-1", name: "Card due", amountPence: 5000, dueDay: 21, paidMonths: [], paidFrom: "card" };
  assert.equal(monthlyIsAllowed(item, "2026-08", 20), false);
  assert.equal(monthlyIsAllowed(item, "2026-08", 21), true);
  assert.equal(monthlyIsAllowed(item, "2026-08", 22), true);
  const leftoverTick = { ...item, paidMonths: ["2026-08"] };
  assert.equal(monthlyIsAllowed(leftoverTick, "2026-08", 10), false);
  const before = cashflowForMonth({
    ...emptyHousehold(),
    monthlies: [item],
    cards: [{ id: "c-1", name: "Card", balancePence: 5000, pendingPence: 0, updatedOn: "2026-08-20" }],
  }, "2026-08", new Date("2026-08-20T12:00:00Z"));
  assert.equal(before.dueCardMonthliesPence, 0);
  assert.equal(before.overUnderPence, -5000);
  const onDay = cashflowForMonth({
    ...emptyHousehold(),
    monthlies: [item],
    cards: [{ id: "c-1", name: "Card", balancePence: 5000, pendingPence: 0, updatedOn: "2026-08-21" }],
  }, "2026-08", new Date("2026-08-21T12:00:00Z"));
  assert.equal(onDay.dueCardMonthliesPence, 5000);
  assert.equal(onDay.overUnderPence, 0);
});

test("a weekend due day can roll to the next UK working day", () => {
  const item = { id: "m-1", name: "Card due", amountPence: 5000, dueDay: 21, dueRoll: "nextWorking", paidMonths: [], paidFrom: "card" };
  assert.equal(effectiveDueDate(item, "2026-02"), "2026-02-23");
  assert.equal(monthlyIsAllowed(item, "2026-02", 21), false);
  assert.equal(monthlyIsAllowed(item, "2026-02", 22), false);
  assert.equal(monthlyIsAllowed(item, "2026-02", 23), true);
  const calendar = { ...item, dueRoll: "calendar" };
  assert.equal(effectiveDueDate(calendar, "2026-02"), "2026-02-21");
  assert.equal(monthlyIsAllowed(calendar, "2026-02", 21), true);
  const sundayEnd = { ...item, dueDay: 31 };
  assert.equal(effectiveDueDate(sundayEnd, "2026-05"), "2026-06-01");
  assert.equal(monthlyIsAllowed(sundayEnd, "2026-05", 31), false);
});

test("first working day skips a weekend 1st", () => {
  const item = { id: "m-1", name: "Mortgage", amountPence: 1000, dueDay: 1, dueRoll: "firstWorking", paidMonths: [], paidFrom: "card" };
  assert.equal(effectiveDueDate(item, "2026-08"), "2026-08-03");
  assert.equal(monthlyIsAllowed(item, "2026-08", 1), false);
  assert.equal(monthlyIsAllowed(item, "2026-08", 2), false);
  assert.equal(monthlyIsAllowed(item, "2026-08", 3), true);
  assert.equal(effectiveDueDate(item, "2026-05"), "2026-05-01");
  assert.equal(monthlyIsAllowed(item, "2026-05", 1), true);
});

test("card subs sit in Out for the month and paidMonths is not a tick", () => {
  const leftover = {
    ...household,
    cardSubs: [{ id: "s-2", name: "Later sub", amountPence: 9000, dueDay: 28, paidMonths: ["2026-08"] }],
  };
  const flow = cashflowForMonth(leftover, "2026-08", new Date("2026-08-10T12:00:00Z"));
  assert.equal(flow.dueCardMonthliesPence, 0);
  assert.equal(flow.cardOutPence, 9000);
  assert.equal(flow.outPence, leftover.bills.reduce((total, item) => total + item.amountPence, 0) + 9000 + 10000 + 40000 + 28000);
});

test("pending amounts sit with card balances against the allowed-so-far", () => {
  const withPending = {
    ...household,
    cards: household.cards.map((card, index) => (index === 0 ? { ...card, pendingPence: 5000 } : card)),
    pendings: [{ id: "p-1", name: "Flight hold", amountPence: 3000 }],
  };
  const flow = cashflowForMonth(withPending, "2026-08", new Date("2026-08-10T12:00:00Z"));
  assert.equal(flow.pendingPence, 8000);
  assert.equal(flow.cardSidePence, 108000);
  assert.equal(flow.actualOnCardsPence, 108000);
  assert.equal(flow.onCardsSoFarPence, 9000);
  // A pending amount is money on the card like any other, so it counts against
  // the £90 recorded exactly as a settled balance does.
  assert.equal(flow.cardCheckPence, -99000);
  assert.equal(flow.overUnderPence, flow.cardCheckPence);
});

test("a new-month reset clears ticks for that month only", () => {
  const copy = structuredClone(household);
  resetMonthTicks(copy, "2026-08");
  assert.deepEqual(copy.bills[0].paidMonths, ["2026-08"]);
  assert.deepEqual(copy.envelopes[0].happenedDates, []);
  assert.equal(copy.envelopes[0].name, "Food shop");
  assert.equal(copy.envelopes[0].weeklyPence, 7000);
  const today = new Date("2026-08-10T12:00:00Z");
  const over = cashflowForMonth(household, "2026-08", today);
  assert.equal(over.leftPence > 0, true);
  assert.equal(savingLine(over, today), "This month can save.");
  const short = cashflowForMonth({
    ...emptyHousehold(),
    monthlies: [{ id: "m-1", name: "Rent", amountPence: 300000, dueDay: 1, paidMonths: [], paidFrom: "cash" }],
    payslips: [slipFor("you", "2026-08", 200000)],
    people: [{ id: "you", name: "You" }],
  }, "2026-08", today);
  assert.equal(savingLine(short, today), "This month does not balance yet.");
});

test("viewing the current month leaves previous-month ticks and the card picture alone", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{
      id: "food",
      name: "Food shop",
      amountPence: 7000,
      cadence: "weekday",
      weekday: 2,
      tickedKeys: ["2026-07:2026-07-07", "2026-07:2026-07-14"],
    }],
    monthlies: [{
      id: "phone",
      name: "Phone",
      amountPence: 2000,
      dueDay: 21,
      dueRoll: "calendar",
      paidMonths: ["2026-07"],
      paidFrom: "card",
    }],
    cards: [{
      id: "c-1",
      name: "Card",
      balancePence: 9000,
      pendingPence: 0,
      updatedOn: "2026-08-10",
      snapshots: [
        { month: "2026-07", amountPence: 2000, pendingPence: 0, updatedOn: "2026-07-31" },
        { month: "2026-08", amountPence: 9000, pendingPence: 0, updatedOn: "2026-08-10" },
      ],
    }],
  };
  const julyTicks = [...hh.weeklyRules[0].tickedKeys];
  const today = new Date("2026-08-10T12:00:00Z");
  const august = cashflowForMonth(hh, "2026-08", today);
  const july = cashflowForMonth(hh, "2026-07", today);

  assert.deepEqual(hh.weeklyRules[0].tickedKeys, julyTicks);
  assert.deepEqual(hh.monthlies[0].paidMonths, ["2026-07"]);
  assert.equal(july.weeklySlots.filter((slot) => slot.ticked).length, 2);
  assert.equal(august.weeklySlots.filter((slot) => slot.ticked).length, 0);
  assert.ok(august.weeklySlots.length > 0);
  assert.ok(august.weeklySlots.every((slot) => slot.ticked === false));
  assert.equal(july.dueCardMonthliesPence, 2000);
  // A month gone by is allowed all four of its Tuesdays; two were ticked.
  assert.equal(july.dueWeeklyPence, 28000);
  assert.equal(july.tickedWeeklyPence, 14000);
  assert.equal(july.onCardsSoFarPence, 16000);
  assert.equal(july.cardBalancesPence, 2000);
  assert.equal(july.cardCheckPence, 28000);
  assert.equal(august.cardBalancesPence, 9000);
  assert.equal(august.dueCardMonthliesPence, 0);
  // In August the Tuesday the 4th has come round by the 10th but nothing is
  // ticked, so nothing is recorded and the whole £300 plan is still to come.
  // The £90 on the card is £90 nothing accounts for.
  assert.equal(august.dueWeeklyPence, 7000);
  assert.equal(august.onCardsSoFarPence, 0);
  assert.equal(august.cardCheckPence, -9000);

  toggleWeeklySlotTick(hh, august.weeklySlots[0].id, "2026-08");
  assert.deepEqual(
    hh.weeklyRules[0].tickedKeys.filter((key) => String(key).startsWith("2026-07:")),
    julyTicks,
  );
  assert.ok(hh.weeklyRules[0].tickedKeys.some((key) => String(key).startsWith("2026-08:")));
  const julyAgain = cashflowForMonth(hh, "2026-07", today);
  assert.equal(julyAgain.weeklySlots.filter((slot) => slot.ticked).length, 2);
});

test("a Tuesday rule makes one slot per Tuesday in the cashflow month", () => {
  const rule = { id: "food", name: "Food shop", amountPence: 7000, cadence: "weekday", weekday: 2, tickedKeys: [] };
  assert.deepEqual(datesOfWeekdayInMonth("2026-08", 2), ["2026-08-04", "2026-08-11", "2026-08-18", "2026-08-25"]);
  const keys = weeklySlotKeysForRule(rule, "2026-08");
  assert.equal(keys.length, 4);
  const slots = weeklySlotsForMonth({ weeklyRules: [rule], weeklyExtras: [] }, "2026-08");
  assert.equal(slots.length, 4);
  assert.ok(slots.every((slot) => slot.name === "Food shop" && slot.ticked === false));
});

test("every week on a weekday uses that weekday’s count in the viewed month", () => {
  const rule = { id: "food", name: "Food shop", amountPence: 7000, cadence: "weekday", weekday: 2, tickedKeys: [] };
  assert.equal(weeklyCadenceLabel(rule), "Every week on Tuesday");
  assert.equal(weeklySlotKeysForRule(rule, "2026-08").length, 4);
  assert.deepEqual(datesOfWeekdayInMonth("2026-09", 2), [
    "2026-09-01", "2026-09-08", "2026-09-15", "2026-09-22", "2026-09-29",
  ]);
  assert.equal(weeklySlotKeysForRule(rule, "2026-09").length, 5);
  assert.equal(weeklySlotsForMonth({ weeklyRules: [rule], weeklyExtras: [] }, "2026-09").length, 5);
});

test("a Friday rule in a five-Friday month makes five slots", () => {
  const rule = { id: "amazon", name: "Amazon", amountPence: 2000, cadence: "weekday", weekday: 5, tickedKeys: [] };
  const keys = weeklySlotKeysForRule(rule, "2026-05");
  assert.deepEqual(keys, ["2026-05-01", "2026-05-08", "2026-05-15", "2026-05-22", "2026-05-29"]);
  assert.equal(weeklySlotsForMonth({ weeklyRules: [rule], weeklyExtras: [] }, "2026-05").length, 5);
});

test("a once-a-month weekly rule makes one slot", () => {
  const legacy = { id: "litter", name: "Cat litter", amountPence: 1200, cadence: "once", tickedKeys: [] };
  const nTimes = { id: "litter", name: "Cat litter", amountPence: 1200, cadence: "times", timesPerMonth: 1, tickedKeys: [] };
  assert.deepEqual(normalizeWeeklyCadence(legacy), { cadence: "times", timesPerMonth: 1 });
  assert.deepEqual(weeklySlotKeysForRule(legacy, "2026-08"), ["1"]);
  assert.deepEqual(weeklySlotKeysForRule(nTimes, "2026-08"), ["1"]);
  assert.equal(weeklySlotsForMonth({ weeklyRules: [nTimes], weeklyExtras: [] }, "2026-08").length, 1);
  assert.equal(weeklySlotsForMonth({ weeklyRules: [nTimes], weeklyExtras: [] }, "2026-05").length, 1);
  assert.equal(weeklyCadenceLabel(nTimes), "Once a month");
});

test("cadence options are N times a month and every week on a chosen weekday", () => {
  assert.deepEqual(WEEKLY_CADENCES, ["times", "weekday"]);
  assert.deepEqual(WEEKLY_CADENCE_OPTIONS.map((item) => item.value), ["times", "weekday"]);
  assert.equal(WEEKLY_CADENCE_OPTIONS.some((item) => /once a month/i.test(item.label)), false);
  assert.equal(WEEKLY_CADENCE_OPTIONS.some((item) => item.label === "Every weekday"), false);
  assert.equal(WEEKLY_CADENCE_OPTIONS.find((item) => item.value === "weekday").label, "Every week on a chosen weekday");
  assert.deepEqual(normalizeWeeklyCadence({}), { cadence: "times", timesPerMonth: 1 });
});

test("a weekly rule requires a typical amount", () => {
  assert.throws(() => assertWeeklyRuleAmount(0), /Typical amount is required/);
  assert.throws(() => assertWeeklyRuleAmount(null), /Typical amount is required/);
  assert.equal(assertWeeklyRuleAmount(5000), 5000);
});

test("an N-times-a-month rule makes that many slots, not five dummy copies", () => {
  const rule = { id: "deliveroo", name: "Deliveroo", amountPence: 2500, cadence: "times", timesPerMonth: 2, tickedKeys: [] };
  assert.deepEqual(weeklySlotKeysForRule(rule, "2026-08"), ["1", "2"]);
  assert.equal(weeklySlotsForMonth({ weeklyRules: [rule], weeklyExtras: [] }, "2026-08").length, 2);
});

test("an extra weekly this month does not change the rule", () => {
  const rule = { id: "food", name: "Food shop", amountPence: 7000, cadence: "weekday", weekday: 2, tickedKeys: [] };
  const extra = { id: "extra-1", name: "Extra shop", amountPence: 4000, month: "2026-08", happened: false };
  const august = weeklySlotsForMonth({ weeklyRules: [rule], weeklyExtras: [extra] }, "2026-08");
  const september = weeklySlotsForMonth({ weeklyRules: [rule], weeklyExtras: [extra] }, "2026-09");
  assert.equal(august.length, 5);
  assert.equal(august.filter((slot) => slot.adHoc).length, 1);
  assert.equal(september.length, 5);
  assert.equal(september.filter((slot) => slot.adHoc).length, 0);
});

test("a new month regenerates weekly slots, all unticked", () => {
  const householdWithRules = {
    weeklyRules: [{
      id: "food",
      name: "Food shop",
      amountPence: 7000,
      cadence: "weekday",
      weekday: 2,
      tickedKeys: ["2026-08:2026-08-04", "2026-08:2026-08-11"],
    }],
    weeklyExtras: [],
  };
  const august = weeklySlotsForMonth(householdWithRules, "2026-08");
  const september = weeklySlotsForMonth(householdWithRules, "2026-09");
  assert.equal(august.filter((slot) => slot.ticked).length, 2);
  assert.ok(september.length > 0);
  assert.ok(september.every((slot) => slot.ticked === false));
  assert.ok(september.every((slot) => slot.name === "Food shop"));
});

test("weekly lines are a template: a new month is the same lines, unticked", () => {
  const august = weekliesForMonth(household, "2026-08");
  const september = weekliesForMonth(household, "2026-09");
  assert.equal(august.length, 1);
  assert.equal(september.length, 1);
  assert.equal(august[0].id, september[0].id);
  assert.equal(august[0].name, september[0].name);
  assert.equal(august[0].weeklyPence, september[0].weeklyPence);
  assert.equal(august[0].ticked, true);
  assert.equal(september[0].ticked, false);
  assert.deepEqual(september[0].happenedDates, []);
});

test("historical month labels stay historical", () => {
  const today = new Date("2026-08-26T12:00:00Z");
  assert.equal(viewPeriodLabel("2026-03"), "March 2026");
  assert.equal(currentPeriodHint("2026-03", today), "March 2026");
  assert.equal(currentPeriodHint("2026-08", today), "This month");
  const labels = payslipRecordLabels({
    periodMonth: "2026-03",
    moneyLandsMonth: "2026-04",
    taxYear: "2025-26",
  });
  assert.equal(labels.period, "March 2026");
  assert.equal(labels.lands, "April 2026");
  assert.equal(labels.taxYear, "2025-26");
  const past = cashflowForMonth({ ...emptyHousehold(), annualBills: [] }, "2026-03", today);
  assert.equal(savingLine({ ...past, leftPence: -100 }, today), "March 2026 does not balance yet.");
});

test("September 2026 is not this month on 26 August 2026", () => {
  const today = new Date("2026-08-26T12:00:00Z");
  assert.equal(isCurrentMonth("2026-09", today), false);
  assert.equal(isCurrentMonth("2026-08", today), true);
  assert.equal(currentPeriodHint("2026-09", today), "September 2026");
  assert.equal(jumpToCurrentMonthLabel("2026-09", today), "Back to August");
  assert.equal(jumpToCurrentMonthLabel("2026-08", today), "");
  const september = cashflowForMonth({ ...emptyHousehold(), annualBills: [] }, "2026-09", today);
  assert.equal(savingLine({ ...september, leftPence: -100 }, today), "September 2026 does not balance yet.");
  assert.equal(spendVerdict(0, formatMoney, { month: "2026-09", today }), "");
  assert.equal(spendVerdict(0, formatMoney, { month: "2026-08", today }), "");
});

test("annual bills become the cashflow monthly reserve", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const one = cashflowForMonth({
    ...emptyHousehold(),
    annualBills: [{ id: "a-1", name: "Insurance", amountPence: 120000, month: 3 }],
  }, "2026-08", today);
  assert.equal(one.annualReservePence, 10000);
  assert.equal(annualReservePence([{ amountPence: 120000 }]), 10000);
  const edited = cashflowForMonth({
    ...emptyHousehold(),
    annualBills: [{ id: "a-1", name: "Insurance", amountPence: 240000, month: 3 }],
  }, "2026-08", today);
  assert.equal(edited.annualReservePence, 20000);
});

test("the over-allowed headline is gone", () => {
  const today = new Date("2026-08-26T12:00:00Z");
  assert.equal(spendVerdict(2000, formatMoney), "");
  assert.equal(spendVerdict(-4500, formatMoney), "");
  assert.equal(spendVerdict(0, formatMoney), "");
  assert.equal(spendVerdict(0, formatMoney, { month: "2026-09", today }), "");
});

test("UK tax year starts on 6 April", () => {
  assert.equal(ukTaxYearFromDate("2026-04-05"), "2025-26");
  assert.equal(ukTaxYearFromDate("2026-04-06"), "2026-27");
  assert.equal(ukTaxYearFromDate("2026-03-31"), "2025-26");
  assert.equal(currentUkTaxYear(new Date("2026-08-26T12:00:00Z")), "2026-27");
});

test("Gift Aid adds 25% to the donation", () => {
  assert.equal(giftAidGrossPence(10000, true), 12500);
  assert.equal(giftAidGrossPence(8000, true), 10000);
  assert.equal(giftAidGrossPence(10000, false), 10000);
});

test("£100k helper projects remaining months and extra salary sacrifice", () => {
  const slips = [
    slip("2026-04", 900000),
    slip("2026-05", 900000),
    slip("2026-06", 900000),
    slip("2026-07", 900000),
    slip("2026-08", 900000),
    slip("2026-09", 900000, { forecast: true }),
  ];
  const result = aniProjection({
    payslips: slips,
    personId: "you",
    taxYear: "2026-27",
    today: new Date("2026-08-26T12:00:00Z"),
  });
  assert.equal(result.confirmedCount, 5);
  assert.equal(result.remainingMonths, 7);
  assert.equal(result.ytdPence, 4500000);
  assert.equal(result.projectedRestPence, 6300000);
  assert.equal(result.projectedPence, 10800000);
  assert.equal(result.extraSacrificePence, 800000);
  assert.equal(result.extraPerRemainingMonthPence, Math.round(800000 / 7));
  assert.equal(result.extraSacrificeOfRemaining, 800000 / 6300000);
  assert.equal(extraSacrificeRatio(result), 800000 / 6300000);
  assert.equal(result.overLimit, true);
  assert.ok(result.projectedPence > ANI_LIMIT_PENCE);
});

test("£100k helper ignores forecast rows and can stay under the cliff", () => {
  const confirmed = [
    slip("2026-04", 800000),
    slip("2026-05", 800000),
    slip("2026-06", 800000),
    slip("2026-07", 800000),
    slip("2026-08", 800000),
    slip("2026-09", 800000),
    slip("2026-10", 800000),
    slip("2026-11", 800000),
    slip("2026-12", 800000),
    slip("2027-01", 800000),
    slip("2027-02", 800000),
    slip("2027-03", 800000, { forecast: true }),
  ];
  const result = aniProjection({
    payslips: confirmed,
    personId: "you",
    taxYear: "2026-27",
    today: new Date("2027-02-10T12:00:00Z"),
  });
  assert.equal(result.confirmedCount, 11);
  assert.equal(result.remainingMonths, 1);
  assert.equal(result.ytdPence, 8800000);
  assert.equal(result.projectedPence, 9600000);
  assert.equal(result.extraSacrificePence, 0);
  assert.equal(result.underByPence, 400000);
  assert.equal(result.overLimit, false);
});

test("grossed-up Gift Aid comes off adjusted net income", () => {
  const donations = [{
    id: "d-1",
    who: "you",
    charity: "Example",
    date: "2026-05-01",
    amountPence: 80000,
    giftAid: true,
  }];
  const result = aniFromHousehold({
    people: [{ id: "you", name: "You" }],
    payslips: [slip("2026-04", 900000)],
    donations,
  }, {
    personId: "you",
    taxYear: "2026-27",
    today: new Date("2026-08-26T12:00:00Z"),
  });
  // £800 given with Gift Aid is £1,000 gross, and adjusted net income is net
  // income less the gross donation — so it takes £1,000 off, not £200 on.
  assert.equal(result.giftAidReliefPence, 100000);
  assert.equal(result.ytdPence, 900000);
  assert.equal(result.projectedPence, result.ytdPence + result.projectedRestPence - 100000);
});

test("Gift Aid relief is off unless the planner asks for it", () => {
  const donations = [{
    id: "d-1",
    who: "You",
    charity: "Example",
    date: "2026-05-01",
    amountPence: 80000,
    giftAid: true,
  }];
  const slips = [slip("2026-04", 9000000)];
  const off = aniProjection({
    payslips: slips,
    donations,
    personId: "you",
    personName: "You",
    taxYear: "2026-27",
    includeGiftAid: false,
    today: new Date("2026-08-26T12:00:00Z"),
  });
  const on = aniProjection({
    payslips: slips,
    donations,
    personId: "you",
    personName: "You",
    taxYear: "2026-27",
    includeGiftAid: true,
    today: new Date("2026-08-26T12:00:00Z"),
  });
  assert.equal(off.giftAidReliefPence, 0);
  assert.equal(on.giftAidReliefPence, 100000);
  assert.equal(on.projectedPence, off.projectedPence - 100000);
  assert.ok(on.extraSacrificePence < off.extraSacrificePence);
});

test("pots remind quietly when this calendar month has no snapshot", () => {
  const pots = [{
    id: "p-1",
    name: "Emergency",
    amountPence: 100000,
    updatedOn: "2026-07-02",
    snapshots: [{ month: "2026-07", amountPence: 100000, updatedOn: "2026-07-02" }],
  }];
  assert.equal(potsNeedCurrentMonthLog(pots, new Date("2026-08-26T12:00:00Z")), true);
  assert.equal(potsNeedCurrentMonthLog(pots, new Date("2026-07-26T12:00:00Z")), false);
  assert.equal(potsNeedCurrentMonthLog([], new Date("2026-08-26T12:00:00Z")), false);
  const logged = [{
    ...pots[0],
    snapshots: [
      ...pots[0].snapshots,
      { month: "2026-08", amountPence: 110000, updatedOn: "2026-08-10" },
    ],
  }];
  assert.equal(potsNeedCurrentMonthLog(logged, new Date("2026-08-26T12:00:00Z")), false);
});

test("payslip categories stay available after a later slip leaves them unused", () => {
  const hh = {
    payslips: [{
      bonusPence: 25000,
      benefitsPence: 0,
      salarySacrificePensionPence: 0,
      otherDeductions: [{ id: "d-1", label: "Cycle scheme", amountPence: 4000 }],
    }],
    payslipCategories: [],
  };
  rememberPayslipCategories(hh, payslipCategoriesOf(hh));
  assert.ok(hh.payslipCategories.some((item) => item.kind === "bonus"));
  assert.ok(hh.payslipCategories.some((item) => item.label === "Cycle scheme"));
  const later = payslipCategoriesOf({
    payslipCategories: hh.payslipCategories,
    payslips: [{ bonusPence: 0, otherDeductions: [] }],
  });
  assert.ok(later.some((item) => item.kind === "bonus"));
  assert.ok(later.some((item) => item.label === "Cycle scheme"));
});

test("payslip net is the slip's own arithmetic: gross paid less deductions", () => {
  assert.equal(isParentalPayLabel("SMP"), true);
  assert.equal(isParentalPayLabel("Enhanced maternity"), true);
  assert.equal(isParentalPayLabel("OSPP"), true);
  assert.equal(isParentalPayLabel("Jury service"), false);
  const slip = {
    grossPence: 400000,
    bonusPence: 20000,
    benefitsPence: 5000,
    salarySacrificePensionPence: 30000,
    taxPence: -60000,
    niPence: -20000,
    otherDeductions: [
      { id: "gym", label: "Gym flex", amountPence: 4000 },
      { id: "cycle", label: "Cycle scheme", amountPence: 8000 },
      { id: "jury", label: "Jury service", amountPence: 2000 },
      { id: "smp", label: "SMP", amountPence: 15000 },
      { id: "mat", label: "Enhanced maternity", amountPence: 80000, inNet: false },
    ],
  };
  // Gross is the Payments total, so the bonus is already inside it. The salary
  // sacrifice reduced gross before it was struck, so it is not a deduction.
  // 4000 gross + 50 benefits − (600 tax + 200 NI + 40 gym + 80 cycle + 20 jury)
  // = 3110. A payslip's "Benefits" is money in the pay unless the slip's own net
  // says it is notional, which is what benefitsPaid: false records.
  assert.equal(payslipGrossPaidPence(slip), 400000);
  assert.equal(payslipDeductionsPence(slip), 94000);
  assert.equal(payslipNetPence(slip), 311000);
  assert.equal(payslipNetPence({ ...slip, benefitsPaid: false }), 306000);

  // The same slip, but the gross typed in is the figure before the sacrifice.
  assert.equal(payslipNetPence({ ...slip, grossBeforeSacrifice: true }), 281000);
  assert.equal(payslipNetPence({
    grossPence: 400000,
    netPence: 999999,
    otherDeductions: [{ id: "smp", label: "SMP", amountPence: 15000 }],
  }), 400000);
});

test("Home In uses calculated payslip net, not a typed take-home leftover", () => {
  const hh = {
    ...emptyHousehold(),
    people: [{ id: "you", name: "You" }],
    payslips: [slipFor("you", "2026-08", 999999, {
      grossPence: 300000,
      taxPence: -40000,
      niPence: -20000,
      netPence: 999999,
    })],
  };
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-10T12:00:00Z"));
  assert.equal(flow.incomePence, 240000);
});

test("weekly ticks and purchased one-offs do not move Out", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{
      id: "food",
      name: "Food shop",
      amountPence: 7000,
      cadence: "times",
      timesPerMonth: 4,
      tickedKeys: [],
    }],
    oneOffs: [{ id: "o-1", name: "MOT", month: "2026-08", estimatePence: 40000, purchased: false }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const before = cashflowForMonth(hh, "2026-08", today);
  assert.equal(before.outPence, 68000);
  toggleWeeklySlotTick(hh, before.weeklySlots[0].id, "2026-08");
  const afterTick = cashflowForMonth(hh, "2026-08", today);
  assert.equal(afterTick.outPence, before.outPence);
  assert.equal(afterTick.incomePence, before.incomePence);
  assert.equal(afterTick.weeklySlots.filter((slot) => slot.ticked).length, 1);
  hh.oneOffs[0].purchased = true;
  const afterBuy = cashflowForMonth(hh, "2026-08", today);
  assert.equal(afterBuy.outPence, before.outPence);
  assert.equal(afterBuy.oneOffsPence, 40000);
});

test("the date allows a weekly; ticking it records it on the cards", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{
      id: "amazon",
      name: "Amazon",
      amountPence: 10000,
      cadence: "times",
      timesPerMonth: 1,
      tickedKeys: [],
    }],
    cards: [{
      id: "c-1",
      name: "Card",
      balancePence: 25000,
      pendingPence: 4000,
      updatedOn: "2026-08-26",
    }],
    pendings: [{ id: "p-1", amountPence: 1500, note: "hold", month: "2026-08" }],
  };
  const today = new Date("2026-08-26T12:00:00Z");
  const before = cashflowForMonth(hh, "2026-08", today);
  assert.equal(before.incomePence, 0);
  assert.equal(before.outPence, 10000);
  assert.equal(before.spentSoFarPence, 0);
  assert.equal(before.actualOnCardsPence, 30500);
  // The one slot of a once-a-month rule falls due on the 1st, so by the 26th
  // the cards are allowed to be carrying it whether or not it was ticked. Being
  // allowed is not being spent, though: nothing is ticked, so the whole £100 is
  // still to come and all £305 on the card is unaccounted for.
  assert.equal(before.dueWeeklyPence, 10000);
  assert.equal(before.cardCheckPence, -30500);
  assert.equal(before.weeklySlots[0].paidFrom, "card");

  toggleWeeklySlotTick(hh, before.weeklySlots[0].id, "2026-08");
  const after = cashflowForMonth(hh, "2026-08", today);
  assert.equal(after.incomePence, before.incomePence);
  assert.equal(after.outPence, before.outPence);
  assert.equal(after.actualOnCardsPence, before.actualOnCardsPence);
  // A tick says the shop happened, so the month stops expecting it and £100 of
  // what the card is carrying is explained. The check improves by exactly that
  // — never by more, because a card cannot be carrying less than what has been
  // recorded against it, only a balance behind the statement can say so.
  assert.equal(after.spentSoFarPence, 10000);
  assert.equal(after.cardCheckPence, before.cardCheckPence + 10000);
  toggleWeeklySlotTick(hh, before.weeklySlots[0].id, "2026-08");
  const undone = cashflowForMonth(hh, "2026-08", today);
  assert.equal(undone.cardCheckPence, before.cardCheckPence);
  assert.equal(undone.spentSoFarPence, 0);
});

test("a ticked cash weekly still counts in spent so far", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{
      id: "food",
      name: "Food shop",
      amountPence: 7000,
      cadence: "times",
      timesPerMonth: 1,
      paidFrom: "cash",
      tickedKeys: ["2026-08:1"],
    }],
  };
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z"));
  assert.equal(weeklyPaidFrom({}), "card");
  assert.equal(weeklyPaidFrom({ paidFrom: "cash" }), "cash");
  assert.equal(flow.weeklySlots[0].paidFrom, "cash");
  assert.equal(flow.spentSoFarPence, 7000);
  assert.equal(flow.outPence, 7000);
});

test("a card monthly due on day 1 enters spent so far on the 1st without a tick", () => {
  const hh = {
    ...emptyHousehold(),
    monthlies: [{
      id: "netflix",
      name: "Netflix",
      amountPence: 1599,
      dueDay: 1,
      paidFrom: "card",
    }],
  };
  const before = cashflowForMonth(hh, "2026-09", new Date("2026-08-26T12:00:00Z"));
  assert.equal(before.spentSoFarPence, 0);
  assert.equal(before.outPence, 1599);
  const onDay = cashflowForMonth(hh, "2026-09", new Date("2026-09-01T12:00:00Z"));
  assert.equal(onDay.spentSoFarPence, 1599);
  assert.equal(onDay.outPence, 1599);
  assert.equal(onDay.dueCardMonthliesPence, 1599);
});

test("a card monthly due on day 6 is out of spent so far on the 5th and in on the 6th", () => {
  const hh = {
    ...emptyHousehold(),
    monthlies: [{
      id: "netflix",
      name: "Netflix",
      amountPence: 1599,
      dueDay: 6,
      paidFrom: "card",
    }],
    cards: [{
      id: "c-1",
      name: "Card",
      balancePence: 8000,
      pendingPence: 0,
      updatedOn: "2026-08-05",
    }],
  };
  const fifth = cashflowForMonth(hh, "2026-08", new Date("2026-08-05T12:00:00Z"));
  assert.equal(fifth.incomePence, 0);
  assert.equal(fifth.outPence, 1599);
  assert.equal(fifth.spentSoFarPence, 0);
  assert.equal(fifth.dueCardMonthliesPence, 0);
  assert.equal(fifth.actualOnCardsPence, 8000);
  assert.equal(fifth.cardCheckPence, -8000);
  const sixth = cashflowForMonth(hh, "2026-08", new Date("2026-08-06T12:00:00Z"));
  assert.equal(sixth.incomePence, fifth.incomePence);
  assert.equal(sixth.outPence, fifth.outPence);
  assert.equal(sixth.actualOnCardsPence, fifth.actualOnCardsPence);
  assert.equal(sixth.spentSoFarPence, 1599);
  assert.equal(sixth.dueCardMonthliesPence, 1599);
  assert.equal(sixth.cardCheckPence, fifth.cardCheckPence + 1599);
  const later = cashflowForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z"));
  assert.equal(later.spentSoFarPence, 1599);
  assert.equal(later.outPence, fifth.outPence);
  assert.equal(later.cardCheckPence, sixth.cardCheckPence);
});

test("a standing cash monthly sits in Out and never in spent so far", () => {
  const hh = {
    ...emptyHousehold(),
    monthlies: [{
      id: "mortgage",
      name: "Mortgage",
      amountPence: 120000,
      dueDay: 1,
      paidFrom: "cash",
      paidMonths: ["2026-08"],
    }],
  };
  const first = cashflowForMonth(hh, "2026-08", new Date("2026-08-01T12:00:00Z"));
  const late = cashflowForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z"));
  assert.equal(first.outPence, 120000);
  assert.equal(late.outPence, 120000);
  assert.equal(first.spentSoFarPence, 0);
  assert.equal(late.spentSoFarPence, 0);
  assert.equal(first.dueCardMonthliesPence, 0);
  assert.equal(late.billsPence, 120000);
  assert.equal(spentSoFarForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z")).spentSoFarPence, 0);
});

test("the month allows its planned; purchasing one records it on the cards", () => {
  const hh = {
    ...emptyHousehold(),
    oneOffs: [{ id: "o-1", name: "MOT", month: "2026-08", estimatePence: 40000, purchased: false }],
    cards: [{
      id: "c-1",
      name: "Card",
      balancePence: 5000,
      pendingPence: 0,
      updatedOn: "2026-08-10",
    }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const before = cashflowForMonth(hh, "2026-08", today);
  assert.equal(before.outPence, 40000);
  assert.equal(before.spentSoFarPence, 0);
  // Planned for August, so August is when it may be bought: the whole £400 is
  // allowed from the first, and only £50 has reached the card.
  assert.equal(before.plannedAllowedPence, 40000);
  // Allowed is not bought. Until it is, the £400 is still to come and the £50
  // on the card is £50 nothing accounts for.
  assert.equal(before.cardCheckPence, -5000);
  hh.oneOffs[0].purchased = true;
  const after = cashflowForMonth(hh, "2026-08", today);
  assert.equal(after.incomePence, before.incomePence);
  assert.equal(after.outPence, before.outPence);
  assert.equal(after.actualOnCardsPence, before.actualOnCardsPence);
  assert.equal(after.purchasedOneOffsPence, 40000);
  assert.equal(after.spentSoFarPence, 40000);
  // Buying it does not change what August allowed — it changes what the plan
  // says has landed on the cards, which is the other column. The month stops
  // expecting the £400, and the £50 already on the card is now accounted for,
  // so the check clears rather than turning into a £350 windfall.
  assert.equal(after.cardCheckPence, 0);
  assert.equal(after.onCardsSoFarPence, before.onCardsSoFarPence + 40000);
});

test("a future month date-gates spent so far and has no this-month verdict", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{
      id: "amazon",
      name: "Amazon",
      amountPence: 10000,
      cadence: "times",
      timesPerMonth: 1,
      tickedKeys: [],
    }],
    monthlies: [{
      id: "phone",
      name: "Phone",
      amountPence: 4500,
      dueDay: 1,
      paidFrom: "card",
    }],
    oneOffs: [{ id: "o-1", name: "MOT", month: "2026-09", estimatePence: 20000, purchased: false }],
  };
  const today = new Date("2026-08-26T12:00:00Z");
  const september = cashflowForMonth(hh, "2026-09", today);
  assert.equal(september.dayOfMonth, 0);
  assert.equal(september.outPence, 34500);
  assert.equal(september.dueCardMonthliesPence, 0);
  assert.equal(september.spentSoFarPence, 0);
  assert.equal(september.cardCheckPence, 0);
  assert.equal(spendVerdict(september.overUnderPence, formatMoney, { month: "2026-09", today }), "");
  assert.equal(savingLine(september, today).includes("This month"), false);
  assert.equal(currentPeriodHint("2026-09", today), "September 2026");
  toggleWeeklySlotTick(hh, september.weeklySlots[0].id, "2026-09");
  hh.oneOffs[0].purchased = true;
  const after = cashflowForMonth(hh, "2026-09", today);
  assert.equal(after.outPence, september.outPence);
  assert.equal(after.incomePence, september.incomePence);
  assert.equal(after.dueCardMonthliesPence, 0);
  assert.equal(after.spentSoFarPence, 30000);
  // A month that has not started allows nothing, so ticking ahead cannot make
  // it read as under. It records what the plan says will be on the cards.
  assert.equal(after.dueWeeklyPence, 0);
  assert.equal(after.plannedAllowedPence, 0);
  assert.equal(after.cardCheckPence, 0);
  assert.equal(after.onCardsSoFarPence, 30000);
});

test("the settings category list keeps the sheet column set after a slip is saved", () => {
  const hh = {
    ...emptyHousehold(),
    payslips: [{
      taxPence: -4000,
      niPence: -2000,
      otherDeductions: [{ id: "smp", label: "SMP", amountPence: 5000, inNet: false }],
    }],
  };
  rememberPayslipCategories(hh, []);
  const labels = hh.payslipCategories.map((item) => item.label);
  assert.ok(DEFAULT_PAYSLIP_CATEGORIES.every((item) => labels.includes(item.label)));
  assert.ok(hh.payslipCategories.some((item) => item.kind === "pay" && item.label === "Statutory maternity (SMP)"));
  assert.ok(hh.payslipCategories.some((item) => item.label === "Jury service"));
});

test("a new payslip defaults to the previous month’s used categories", () => {
  const hh = {
    ...emptyHousehold(),
    people: [{ id: "you", name: "You" }],
    payslipCategories: [
      { id: "bonus", label: "Bonus", kind: "bonus" },
      { id: "tax", label: "Tax", kind: "tax" },
      { id: "gym", label: "Gym", kind: "deduction" },
      { id: "cycle", label: "Cycle", kind: "deduction" },
    ],
    payslips: [{
      id: "aug",
      personId: "you",
      periodMonth: "2026-08",
      bonusPence: 25000,
      taxPence: -60000,
      otherDeductions: [{ id: "gym", label: "Gym", amountPence: 4000 }],
    }],
  };
  const defaults = defaultCategoriesForNewPayslip(hh, "you");
  assert.deepEqual(defaults.map((item) => item.id).sort(), ["bonus", "gym", "tax"]);
  assert.equal(defaults.some((item) => item.id === "cycle"), false);
});

test("a just-added payslip row is kept even when the label is still empty", () => {
  const added = { id: "new-row", label: "", kind: "deduction" };
  assert.equal(payslipCategoriesOf({ payslipCategories: [added] }).length, 0);
  assert.deepEqual(keepPayslipFormRows([added, { id: "", label: "Ghost" }]).map((item) => item.id), ["new-row"]);
});

test("pending amounts do not list on a future month when they belong to this month", () => {
  const today = new Date("2026-08-26T12:00:00Z");
  const hh = {
    ...emptyHousehold(),
    pendings: [{ id: "p-1", note: "hold", amountPence: 6000, month: "2026-08" }],
  };
  const august = pendingsForMonth(hh, "2026-08", today);
  const september = pendingsForMonth(hh, "2026-09", today);
  assert.equal(august.length, 1);
  assert.equal(pendingListTotalPence(august), 6000);
  assert.equal(september.length, 0);
  assert.equal(pendingListTotalPence(september), 0);
  assert.equal(cashflowForMonth(hh, "2026-09", today).pendingPence, 0);
});

test("clearing pending empties the table and pending total without touching cards", () => {
  const today = new Date("2026-08-26T12:00:00Z");
  const hh = {
    ...emptyHousehold(),
    cards: [{ id: "c-1", name: "Card one", balancePence: 80000, pendingPence: 1200, updatedOn: "2026-08-10" }],
    pendings: [
      { id: "p-1", amountPence: 2500, note: "hold", month: "2026-08" },
      { id: "p-2", amountPence: 1750, note: "", month: "2026-08" },
      { id: "p-3", amountPence: 900, note: "later", month: "2026-09" },
    ],
  };
  const before = cashflowForMonth(hh, "2026-08", today);
  assert.equal(before.pendingRows.length, 2);
  assert.equal(pendingListTotalPence(before.pendingRows), 4250);
  clearPendingsForMonth(hh, "2026-08", today);
  const after = cashflowForMonth(hh, "2026-08", today);
  assert.equal(after.pendingRows.length, 0);
  assert.equal(pendingListTotalPence(after.pendingRows), 0);
  assert.equal(hh.pendings.length, 1);
  assert.equal(hh.pendings[0].id, "p-3");
  assert.equal(hh.cards[0].balancePence, 80000);
  assert.equal(hh.cards[0].pendingPence, 1200);
});

test("one-offs for month X appear on Home for viewMonth X and sit in Out", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const hh = {
    ...emptyHousehold(),
    oneOffs: [
      { id: "o-1", name: "MOT", month: "August 2026", estimatePence: 40000, purchased: false },
      { id: "o-2", name: "Holiday", month: "2026-12-01", estimatePence: 80000, purchased: false },
      { id: "o-3", name: "Sofa", month: "2026-8", estimatePence: 120000, purchased: true },
    ],
  };
  hh.oneOffs = hh.oneOffs.map((item) => ({ ...item, month: coerceMonthKey(item.month) }));
  const august = oneOffsForMonth(hh, "2026-08");
  assert.deepEqual(august.map((item) => item.name).sort(), ["MOT", "Sofa"]);
  assert.deepEqual(oneOffsOutsideMonth(hh, "2026-08").map((item) => item.name), ["Holiday"]);
  const flow = cashflowForMonth(hh, "2026-08", today);
  assert.deepEqual(flow.oneOffs.map((item) => item.name).sort(), ["MOT", "Sofa"]);
  assert.equal(flow.oneOffsPence, 160000);
  assert.equal(flow.outPence, 160000);
  hh.oneOffs.find((item) => item.id === "o-1").purchased = true;
  const afterTick = cashflowForMonth(hh, "2026-08", today);
  assert.equal(afterTick.outPence, 160000);
  assert.equal(afterTick.oneOffs.every((item) => item.id !== "o-2"), true);
});

test("pending table rows add to the total without a per-row modal", () => {
  const hh = { ...emptyHousehold(), pendings: [] };
  addPendingRow(hh, { id: "p-1", amountPence: 2500, note: "", month: "2026-08" });
  addPendingRow(hh, { id: "p-2", amountPence: 1750, note: "hold", month: "2026-08" });
  assert.equal(hh.pendings.length, 2);
  assert.equal(pendingListTotalPence(hh.pendings), 4250);
  assert.equal(pendingsForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z")).length, 2);
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z"));
  assert.equal(flow.pendingPence, 4250);
});

test("payslip ANI is taxable pay plus taxable benefits", () => {
  // Gross is already after the sacrifice, so taking it off again here would
  // understate adjusted net income — the direction that hides a £100k breach.
  assert.equal(payslipAniPence({
    grossPence: 900000,
    benefitsPence: 10000,
    salarySacrificePensionPence: 50000,
  }), 910000);
  assert.equal(payslipAniPence({
    grossPence: 900000,
    benefitsPence: 10000,
    salarySacrificePensionPence: 50000,
    grossBeforeSacrifice: true,
  }), 860000);
  // With no gross typed, salary is contractual and so sits before the sacrifice.
  assert.equal(payslipAniPence({
    salaryPence: 800000,
    bonusPence: 100000,
    benefitsPence: 10000,
    salarySacrificePensionPence: 50000,
  }), 860000);
  assert.equal(payslipIsConfirmed({
    forecast: false,
    moneyLandsMonth: "2026-09",
    periodMonth: "2026-09",
  }, new Date("2026-08-26T12:00:00Z")), false);
  assert.equal(payslipIsConfirmed({
    forecast: false,
    moneyLandsMonth: "2026-08",
    periodMonth: "2026-08",
  }, new Date("2026-08-26T12:00:00Z")), true);
});

function slipFor(personId, landsMonth, netPence, extra = {}) {
  return slip(extra.periodMonth || landsMonth, netPence, {
    personId,
    netPence,
    moneyLandsMonth: landsMonth,
    ...extra,
  });
}

function slip(periodMonth, aniPence, extra = {}) {
  return {
    id: extra.id || `slip-${periodMonth}-${extra.personId || "you"}`,
    personId: "you",
    taxYear: "2026-27",
    periodMonth,
    salaryPence: aniPence,
    grossPence: aniPence,
    bonusPence: 0,
    benefitsPence: 0,
    salarySacrificePensionPence: 0,
    otherDeductions: [],
    taxPence: 0,
    niPence: 0,
    netPence: aniPence,
    note: "",
    moneyLandsMonth: periodMonth,
    forecast: false,
    ...extra,
  };
}

test("Savings is In minus Out and Total savings adds the card under/overspend", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const flow = cashflowForMonth(household, "2026-08", today);
  assert.equal(flow.incomePence, 500000);
  assert.equal(flow.outPence, 229000);
  assert.equal(flow.savingsPence, 271000);
  assert.equal(flow.savingsPence, flow.leftPence);
  assert.equal(flow.allowanceSoFarPence, 56000);
  assert.equal(flow.actualOnCardsPence, 100000);
  assert.equal(flow.overUnderPence, -91000);
  assert.equal(flow.overspendPence, 91000);
  assert.equal(flow.underspendPence, 0);
  assert.equal(flow.totalSavingsPence, 271000 - 91000);
});

test("a card balance lowers Total savings pound for pound above what is recorded", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const before = cashflowForMonth({ ...household, cards: [] }, "2026-08", today);
  const after = cashflowForMonth({
    ...household,
    cards: [{ id: "card-1", name: "Amex", balancePence: 25000, updatedOn: "2026-08-01" }],
  }, "2026-08", today);
  assert.equal(after.savingsPence, before.savingsPence);
  // £90 of the £250 is the shop and the phone the month already knows about, so
  // only the £160 beyond them is news. A balance below what has been recorded
  // is a balance behind the statement, and the month is not better off for it.
  assert.equal(before.onCardsSoFarPence, 9000);
  assert.equal(after.totalSavingsPence, before.totalSavingsPence - (25000 - 9000));
});

test("an exception raises the card allowance without moving Savings", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const base = { ...household, cards: [{ id: "card-1", name: "Amex", balancePence: 65000, updatedOn: "2026-08-01" }], pendings: [] };
  const before = cashflowForMonth(base, "2026-08", today);
  const withException = cashflowForMonth({
    ...base,
    exceptions: [{ id: "x-1", name: "Travel insurance", month: "2026-08", amountPence: 56000 }],
  }, "2026-08", today);
  assert.equal(withException.exceptionsPence, 56000);
  assert.equal(withException.allowanceSoFarPence, before.allowanceSoFarPence + 56000);
  assert.equal(withException.savingsPence, before.savingsPence);
  assert.equal(withException.overUnderPence, before.overUnderPence + 56000);
  assert.equal(withException.totalSavingsPence, before.totalSavingsPence + 56000);

  const otherMonth = cashflowForMonth({
    ...base,
    exceptions: [{ id: "x-1", name: "Travel insurance", month: "2026-07", amountPence: 56000 }],
  }, "2026-08", today);
  assert.equal(otherMonth.exceptionsPence, 0);
  assert.equal(otherMonth.totalSavingsPence, before.totalSavingsPence);
});

test("exceptions are read for the month on screen", () => {
  const hh = {
    ...emptyHousehold(),
    exceptions: [
      { id: "x-1", name: "Travel insurance", month: "2026-08", amountPence: 56000 },
      { id: "x-2", name: "School trip", month: "2026-08", amountPence: 4000 },
      { id: "x-3", name: "Ski hire", month: "2026-09", amountPence: 12000 },
    ],
  };
  assert.deepEqual(exceptionsForMonth(hh, "2026-08").map((item) => item.name), ["Travel insurance", "School trip"]);
  assert.equal(exceptionsTotalPence(hh, "2026-08"), 60000);
  assert.equal(exceptionsTotalPence(hh, "2026-10"), 0);
  assert.deepEqual(exceptionsOutsideMonth(hh, "2026-08").map((item) => item.id), ["x-3"]);

  // A month written the sheet's way still lands in August.
  const loose = { ...emptyHousehold(), exceptions: [{ id: "x-4", name: "Travel insurance", month: "August 2026", amountPence: 56000 }] };
  assert.equal(exceptionsTotalPence(loose, "2026-08"), 56000);
});

test("the card check needs a balance recorded for the month on screen", () => {
  const today = new Date("2026-08-26T12:00:00Z");
  const hh = {
    ...emptyHousehold(),
    payslips: [slipFor("you", "2026-08", 300000)],
    people: [{ id: "you", name: "You" }],
    weeklyRules: [{ id: "food", name: "Food shop", amountPence: 7000, cadence: "times", timesPerMonth: 2, tickedKeys: ["2026-07:1", "2026-07:2", "2026-08:1"] }],
    cards: [{ id: "c-1", name: "Card", balancePence: 9000, pendingPence: 0, updatedOn: "2026-08-10" }],
  };

  // August has a snapshot seeded from updatedOn, so the check is live.
  const august = cashflowForMonth(hh, "2026-08", today);
  assert.equal(august.cardCheckKnown, true);
  assert.equal(august.cardBalancesPence, 9000);
  // Twice a month falls due on the 1st and the 16th, so by the 26th both are
  // allowed — but only one is ticked, so £70 is still to come and £20 of the
  // £90 on the card is unaccounted for.
  assert.equal(august.overUnderPence, -2000);
  assert.equal(august.totalSavingsPence, august.savingsPence - 2000);

  // July has none. Reading the missing balance as £0 would have reported the
  // whole £140 allowance as underspend.
  const july = cashflowForMonth(hh, "2026-07", today);
  assert.equal(july.cardCheckKnown, false);
  assert.deepEqual(july.cardsMissingSnapshot.map((card) => card.id), ["c-1"]);
  assert.equal(july.allowanceSoFarPence, 14000);
  assert.equal(july.cardCheckPence, 14000);
  assert.equal(july.overUnderPence, 0);
  assert.equal(july.totalSavingsPence, july.savingsPence);

  // No cards at all is a knowable check, not a missing one.
  const noCards = cashflowForMonth({ ...hh, cards: [] }, "2026-07", today);
  assert.equal(noCards.cardCheckKnown, true);
  assert.equal(noCards.overUnderPence, 14000);
});

test("pending splits into the table and anything left on the cards", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const hh = {
    ...emptyHousehold(),
    cards: [{ id: "c-1", name: "Card", balancePence: 50000, pendingPence: 3000, updatedOn: "2026-08-10" }],
    pendings: [{ id: "p-1", note: "Coffee", amountPence: 500, month: "2026-08" }],
  };
  const flow = cashflowForMonth(hh, "2026-08", today);
  assert.equal(flow.cardPendingPence, 3000);
  assert.equal(flow.pendingTablePence, 500);
  assert.equal(flow.pendingPence, 3500);
  assert.equal(flow.actualOnCardsPence, 53500);
});

test("the net on the slip is checked against the net these figures produce", () => {
  const base = {
    grossPence: 350000,
    salarySacrificePensionPence: 20000,
    taxPence: -60000,
    niPence: -28000,
    otherDeductions: [{ id: "cycle", label: "Cycle scheme", amountPence: 4000 }],
  };
  assert.equal(payslipNetPence(base), 258000);
  assert.equal(payslipNetCheck(base), null, "no stated net means nothing to check");

  const matching = { ...base, statedNetPence: 258000 };
  assert.equal(payslipNetCheck(matching).matches, true);
  assert.deepEqual(payslipNetHints(matching), []);

  // Out by exactly the sacrifice: the gross typed in is the before figure.
  const preSacrifice = { ...base, statedNetPence: 238000 };
  const check = payslipNetCheck(preSacrifice);
  assert.equal(check.matches, false);
  assert.equal(check.differencePence, 20000);
  assert.match(payslipNetHints(preSacrifice)[0], /exactly the salary sacrifice/);
  assert.match(payslipNetHints(preSacrifice)[0], /before salary sacrifice/);

  // Ticking the box resolves it.
  assert.equal(payslipNetCheck({ ...preSacrifice, grossBeforeSacrifice: true }).matches, true);

  // Taking it off twice is named too.
  const doubled = { ...base, statedNetPence: 258000, grossBeforeSacrifice: true };
  assert.match(payslipNetHints(doubled)[0], /taken off twice/);

  // Out by exactly the bonus: gross was typed as basic pay only.
  const missingBonus = { ...base, bonusPence: 50000, statedNetPence: 308000 };
  assert.match(payslipNetHints(missingBonus)[0], /exactly the bonus/);

  // Anything else falls back to naming the direction.
  const other = { ...base, statedNetPence: 250000 };
  assert.match(payslipNetHints(other)[0], /a deduction is probably missing/);
});

test("a notional benefit counts for the £100k line and never for take-home", () => {
  const slip = { grossPence: 400000, benefitsPence: 60000, taxPence: -80000, niPence: -20000, benefitsPaid: false };
  // A benefit in kind is notional. It is taxed but never paid.
  assert.equal(payslipNetPence(slip), 300000);
  assert.equal(payslipTaxablePayPence(slip), 400000);
  assert.equal(payslipAniPence(slip), 460000);
  // A cash benefit is the same line on the payslip and is money in the pay, so
  // it lands in net as well. It is taxable either way.
  const cash = { ...slip, benefitsPaid: true };
  assert.equal(payslipNetPence(cash), 360000);
  assert.equal(payslipAniPence(cash), 460000);
});

test("a relief-at-source pension comes off pay, and off ANI grossed up", () => {
  const slip = {
    grossPence: 500000,
    taxPence: -80000,
    niPence: -30000,
    reliefAtSourcePensionPence: -20000,
  };
  // It is paid out of pay, unlike a sacrifice, so take-home drops by the £200.
  assert.equal(payslipNetPence(slip), 370000);
  // The provider reclaims basic rate, so £200 in is £250 of pension.
  assert.equal(basicRateGrossUpPence(20000), 25000);
  assert.equal(payslipAniPence(slip), 500000 - 25000);

  // A sacrifice of the same size never reached taxable pay, so it needs no
  // second deduction — the two must not be modelled the same way.
  const sacrificed = { grossPence: 500000, taxPence: -80000, niPence: -30000, salarySacrificePensionPence: 20000 };
  assert.equal(payslipNetPence(sacrificed), 390000);
  assert.equal(payslipAniPence(sacrificed), 500000);
});

test("the sacrifice category says which pension it is", () => {
  const labels = DEFAULT_PAYSLIP_CATEGORIES.map((item) => item.label);
  assert.ok(labels.includes("Salary sacrifice pension"));
  assert.ok(labels.includes("Pension (relief at source)"));
  assert.equal(labels.includes("Pensions"), false);
});

test("every way of reading Gross is offered with its own net", () => {
  const slip = {
    grossPence: 350000,
    bonusPence: 50000,
    salarySacrificePensionPence: 20000,
    taxPence: -60000,
    niPence: -28000,
    statedNetPence: 242000,
  };
  const readings = payslipNetReadings(slip);
  const byId = Object.fromEntries(readings.map((item) => [item.id, item]));
  assert.equal(readings.length, 4, "two independent facts about Gross, so four readings");
  // 3500 − 880 of deductions.
  assert.equal(byId["post-sacrifice-with-bonus"].netPence, 262000);
  // …plus the bonus that sits outside a basic-pay gross.
  assert.equal(byId["post-sacrifice-without-bonus"].netPence, 312000);
  // …less the sacrifice a pre-sacrifice gross has not yet had taken off.
  assert.equal(byId["pre-sacrifice-with-bonus"].netPence, 242000);
  assert.equal(byId["pre-sacrifice-without-bonus"].netPence, 292000);

  // The stated net picks one out, and the slip's own flags mark the current one.
  assert.equal(byId["pre-sacrifice-with-bonus"].matchesStated, true);
  assert.equal(byId["post-sacrifice-with-bonus"].matchesStated, false);
  assert.equal(byId["post-sacrifice-with-bonus"].current, true);
  assert.equal(byId["pre-sacrifice-with-bonus"].current, false);

  // Nothing ambiguous to offer when there is no bonus and no sacrifice.
  assert.equal(payslipNetReadings({ grossPence: 350000, taxPence: -60000 }).length, 1);
  // One fact in play means one either-or.
  assert.equal(payslipNetReadings({ grossPence: 350000, salarySacrificePensionPence: 20000 }).length, 2);
});

test("a gross that leaves the bonus out counts it once, in net and in ANI", () => {
  const slip = {
    grossPence: 350000,
    bonusPence: 50000,
    taxPence: -60000,
    niPence: -28000,
    grossExcludesBonus: true,
  };
  assert.equal(payslipGrossPaidPence(slip), 400000);
  assert.equal(payslipNetPence(slip), 312000);
  assert.equal(payslipTaxablePayPence(slip), 400000);
  assert.equal(payslipAniPence(slip), 400000);
});

test("the per diem is allowed a day at a time, not all at once", () => {
  const hh = { ...emptyHousehold(), perDiem: { amountPence: 93000 } };
  const day = (n) => spentSoFarForMonth(hh, "2026-08", new Date(`2026-08-${String(n).padStart(2, "0")}T12:00:00Z`));
  assert.equal(day(1).reserveSpentPence, 3000);
  assert.equal(day(10).reserveSpentPence, 30000);
  assert.equal(day(31).reserveSpentPence, 93000);
  assert.equal(day(10).spentSoFarPence, 30000);

  // A month already gone is allowed in full; one still ahead is allowed none.
  const today = new Date("2026-08-10T12:00:00Z");
  assert.equal(spentSoFarForMonth(hh, "2026-07", today).reserveSpentPence, 93000);
  assert.equal(spentSoFarForMonth(hh, "2026-09", today).reserveSpentPence, 0);
});

test("Out splits by where the money leaves, and the per diem leaves by card", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  // The fixture has no per diem, so give it one: it is spent on the cards, and
  // counting it as bank money in the plan and card money in the check would be
  // the same £1,000 twice.
  const withReserve = { ...household, perDiem: { amountPence: 100000 } };
  const flow = cashflowForMonth(withReserve, "2026-08", today);
  assert.equal(flow.reservePence, 100000);

  // Cash is only what leaves the bank: standing cash monthlies + annual saving.
  assert.equal(flow.cashOutPence, flow.billsPence + flow.annualReservePence);
  // Card commitments are what is going to be paid; the per diem rides on top.
  assert.equal(flow.cardCommitmentsPence, flow.cardOutPence + flow.oneOffsPence + flow.envelopesMonthlyPence);
  assert.equal(flow.cardPlanPence, flow.cardCommitmentsPence + flow.reservePence);
  assert.equal(flow.cashOutPence + flow.cardPlanPence, flow.outPence);

  // Moving it changes the split, never the totals: Out and the saving hold.
  const before = cashflowForMonth(household, "2026-08", today);
  assert.equal(flow.outPence, before.outPence + 100000);
  assert.equal(flow.savingsPence, before.savingsPence - 100000);

  // The plan's card side and the check's card side are now the same money: the
  // whole month's allowance is the card plan plus exceptions, nothing re-added.
  assert.equal(flow.fullMonthAllowancePence, flow.cardPlanPence + flow.exceptionsPence - flow.setAsidePence);
});

test("the month knows what is left to spend and where it lands", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const flow = cashflowForMonth(household, "2026-08", today);

  // The allowance on the last day is the whole card plan, the whole reserve,
  // and exceptions. Today's allowance is that same total pro-rated, so the gap
  // between them is what the month still has left to spend.
  assert.equal(flow.fullMonthAllowancePence, flow.cardPlanPence + flow.exceptionsPence);
  assert.equal(flow.remainingPlanPence, flow.fullMonthAllowancePence - flow.allowanceSoFarPence);
  assert.equal(flow.monthPhase, "current");
  assert.equal(flow.daysLeft, 21);

  // What is still to come splits into money that is going to be paid whatever
  // happens and money that is actually chosen, and the halves add back exactly.
  // A commitment is still to come until it is recorded as done — not until the
  // calendar has passed it. A shop the month reached but nobody went to is
  // late, not saved, and the month should still expect the money.
  assert.equal(
    flow.committedToComePence,
    flow.cardCommitmentsPence - (flow.tickedWeeklyPence + flow.dueCardMonthliesPence + flow.purchasedOneOffsPence),
  );
  assert.equal(flow.reserveLeftPence, flow.reservePence - flow.reserveSpentPence);
  assert.equal(
    flow.committedToComePence + flow.reserveLeftPence - flow.setAsidePence,
    flow.stillToComePence,
  );
  // Only the chosen half gets a per-day figure; a committed bill is not a rate.
  assert.equal(flow.perDayReserveLeftPence, flow.reserveLeftPence > 0 ? Math.round(flow.reserveLeftPence / 21) : 0);

  // Everything still to come lands on top of what the cards have taken, and the
  // gap against the plan's card side is the ahead/behind figure.
  assert.equal(flow.forecastCardsPence, Math.max(flow.actualOnCardsPence, flow.onCardsSoFarPence) + flow.stillToComePence);
  assert.equal(flow.cardPlanPence + flow.exceptionsPence - flow.forecastCardsPence, flow.overUnderPence);

  // The headline is the plan's saving carried forward with how today stands.
  assert.equal(flow.forecastSavingPence, flow.savingsPence + flow.overUnderPence);
  assert.equal(flow.forecastSavingPence, flow.totalSavingsPence);
});

test("the Out breakdown names every line and ties to the totals", () => {
  const hh = {
    ...emptyHousehold(),
    monthlies: [
      { id: "m1", name: "Mortgage", amountPence: 120000, dueDay: 1, paidFrom: "cash" },
      { id: "m2", name: "Netflix", amountPence: 1500, dueDay: 6, paidFrom: "card" },
    ],
    weeklyRules: [{ id: "w", name: "Food shop", amountPence: 40000, cadence: "times", timesPerMonth: 4, tickedKeys: [] }],
    oneOffs: [{ id: "o", name: "MOT", month: "2026-08", estimatePence: 20000 }],
    perDiem: { amountPence: 93000 },
    exceptions: [{ id: "x", name: "Travel insurance", month: "2026-08", amountPence: 9700 }],
    annualBills: [{ id: "a", name: "Insurance", amountPence: 120000, month: 3 }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const flow = cashflowForMonth(hh, "2026-08", today);
  const out = outBreakdownForMonth(hh, "2026-08", today);

  // The whole point: the rows add up to the figures on the statement, so a
  // total that looks wrong can be checked against its lines instead of trusted.
  assert.equal(out.cashTotalPence, flow.cashOutPence);
  assert.equal(out.cardTotalPence, flow.cardPlanPence + flow.exceptionsPence);
  assert.equal(out.cashTotalPence + out.cardTotalPence, flow.outPence);

  // Cash is the bank side only: the mortgage and the annual saving.
  assert.deepEqual(out.cash.map((row) => row.name), ["Mortgage", "Annual bills, saved monthly"]);
  // The card side carries the per diem, because that is where it is spent, and
  // the exceptions, which are spending like any other.
  assert.deepEqual(out.card.map((row) => row.name), ["Netflix", "Food shop", "MOT", "Per diem", "Travel insurance"]);
  assert.equal(out.card.find((row) => row.name === "Per diem").amountPence, 93000);
  assert.equal(out.card.at(-1).amountPence, 9700);

  // Four identical slots collapse to one row that still shows the working.
  const food = out.card.find((row) => row.name === "Food shop");
  assert.equal(food.count, 4);
  assert.equal(food.eachPence, 40000);
  assert.equal(food.amountPence, 160000);
});

test("every built-in category maps to its own kind, whatever the order", () => {
  // These were positional lookups, so adding a category in the middle shifted
  // every one after it: a salary sacrifice registered as the new category and
  // tax as the pension. Nothing about the list's order may matter again.
  const slip = {
    bonusPence: 7, benefitsPence: 5, salarySacrificePensionPence: 100,
    reliefAtSourcePensionPence: -400, taxPence: -200, niPence: -300,
  };
  const byKind = Object.fromEntries(payslipCategoriesOf({ payslips: [slip] }).map((c) => [c.kind, c.label]));
  assert.deepEqual(byKind, {
    bonus: "Bonus",
    benefits: "Benefits",
    sacrifice: "Salary sacrifice pension",
    pension: "Pension (relief at source)",
    tax: "Tax",
    ni: "NI",
  });
  for (const kind of ["bonus", "benefits", "sacrifice", "pension", "tax", "ni"]) {
    assert.equal(builtinPayslipCategory(kind).kind, kind);
  }
});

test("a benefit is taxed either way; the payslip's net says if it is money", () => {
  // Nobody should have to know "benefit in kind" from "cash allowance" to enter
  // their own pay. Both are the payslip's "Benefits"; the net settles which.
  const base = { salaryPence: 11657300, grossPence: 971442, taxPence: -302445, niPence: -37290, benefitsPence: 60953 };
  const notional = { ...base, benefitsPaid: false };
  const paid = { ...base, benefitsPaid: true };
  // A payslip that prints "Benefits" is nearly always printing money that was
  // paid, so that is what an unmarked slip reads as; the net corrects it.
  assert.equal(benefitsArePaid(base), true);
  assert.equal(benefitsArePaid(notional), false);
  assert.equal(payslipNetPence(base), payslipNetPence(paid));

  assert.equal(payslipNetPence(paid) - payslipNetPence(notional), 60953);
  assert.equal(payslipNetPence(paid), 971442 + 60953 - 302445 - 37290);
  // Taxable either way, so the £100k line does not care which it is.
  assert.equal(payslipAniPence(paid), payslipAniPence(notional));
  assert.equal(payslipAniPence(paid), 971442 + 60953);
});

test("a funded cashplan goes on and straight back off, netting to nothing", () => {
  // The payslip shows it twice — added to the payments, then deducted — so the
  // app takes it as two lines rather than making anyone net it off by hand.
  const slip = {
    salaryPence: 12000000, grossPence: 1000000, salarySacrificePensionPence: 151700,
    taxPence: -234806, niPence: -33716, statedNetPence: 579778,
    otherDeductions: [
      { id: "cf", label: "Cashplan funded", amountPence: 652, extra: true },
      { id: "cd", label: "Cashplan deducted", amountPence: 652 },
    ],
  };
  assert.equal(payslipNetAsReadPence(slip), 579778);
  // Both lines are offered by name, so neither has to be typed as a custom one.
  const labels = DEFAULT_PAYSLIP_CATEGORIES.map((c) => c.label);
  assert.ok(labels.includes("Cashplan funded"));
  assert.ok(labels.includes("Cashplan deducted"));
  assert.equal(DEFAULT_PAYSLIP_CATEGORIES.find((c) => c.label === "Cashplan funded").kind, "pay");
  assert.equal(DEFAULT_PAYSLIP_CATEGORIES.find((c) => c.label === "Cashplan funded").onTop, true);
  assert.equal(DEFAULT_PAYSLIP_CATEGORIES.find((c) => c.label === "Cashplan deducted").kind, "deduction");
});

test("payslip landing month is derived as the month after the pay period", () => {
  assert.equal(payslipDerivedLandingMonth("2026-11"), "2026-12");
  assert.equal(payslipDerivedLandingMonth("2026-12"), "2027-01");
  assert.equal(payslipDerivedLandingMonth(""), "");

  const people = [{ id: "m", name: "M" }];
  const none = { ...emptyHousehold(), people };
  assert.deepEqual(payslipMonthsForNewSlip(none, "m", "2026-09"), {
    periodMonth: "2026-08",
    moneyLandsMonth: "2026-09",
  });
  const followOn = {
    ...none,
    payslips: [{ id: "a", personId: "m", periodMonth: "2026-07", moneyLandsMonth: "2026-08" }],
  };
  assert.deepEqual(payslipMonthsForNewSlip(followOn, "m", "2026-09"), {
    periodMonth: "2026-08",
    moneyLandsMonth: "2026-09",
  });
});

test("legacy payslip landing timing is preserved on save", () => {
  const standard = { id: "s", personId: "m", periodMonth: "2026-07", moneyLandsMonth: "2026-08" };
  assert.equal(payslipHasNonStandardLanding(standard), false);
  assert.equal(payslipMoneyLandsMonthForSave(standard, "2026-08"), "2026-09");

  const sameMonth = { id: "s", personId: "m", periodMonth: "2026-08", moneyLandsMonth: "2026-08" };
  assert.equal(payslipHasNonStandardLanding(sameMonth), true);
  assert.equal(payslipMoneyLandsMonthForSave(sameMonth, "2026-09"), "2026-08");

  const noLands = { id: "s", personId: "m", periodMonth: "2026-08" };
  assert.equal(payslipHasNonStandardLanding(noLands), true);
  assert.equal(payslipMoneyLandsMonthForSave(noLands, "2026-09"), "2026-08");

  assert.equal(payslipMoneyLandsMonthForSave(null, "2026-11"), "2026-12");
});

test("a slip with only its net typed is still the month's income", () => {
  // Entering a whole payslip is a job; knowing what lands in the bank is not,
  // and the second should not wait on the first.
  const netOnly = {
    id: "n", personId: "m", periodMonth: "2026-07", moneyLandsMonth: "2026-08",
    confirmed: true, statedNetPence: 579778,
  };
  assert.equal(payslipIsNetOnly(netOnly), true);
  assert.equal(payslipHasDetail(netOnly), false);
  assert.equal(payslipNetAsReadPence(netOnly), 579778);
  const flow = cashflowForMonth(
    { ...emptyHousehold(), people: [{ id: "m", name: "M" }], payslips: [netOnly] },
    "2026-08",
    new Date("2026-08-26T12:00:00Z"),
  );
  assert.equal(flow.incomePence, 579778);

  // A gross on the slip means there is arithmetic to do, so the net is worked
  // out rather than taken on trust.
  const detailed = { ...netOnly, grossPence: 1000000, taxPence: -234806, niPence: -33716 };
  assert.equal(payslipIsNetOnly(detailed), false);
  assert.equal(payslipHasDetail(detailed), true);
  assert.equal(payslipNetAsReadPence(detailed), 1000000 - 234806 - 33716);
  // And a slip with neither is not net-only either; it is simply empty.
  assert.equal(payslipIsNetOnly({ statedNetPence: 0 }), false);

  // A salary is the contractual annual figure, not a payment: no net is ever
  // worked out of it. Reading it as detail meant a slip carrying a salary and
  // the net it prints ignored the net and reported £0 — which looks exactly
  // like a slip that failed to save, and was reported as one.
  const withSalary = { ...netOnly, salaryPence: 6600000 };
  assert.equal(payslipIsNetOnly(withSalary), true);
  assert.equal(payslipNetAsReadPence(withSalary), 579778);
  // Taxable pay is a different question, and it does fall back to salary — so
  // the same slip is still detail enough for the £100k line.
  assert.equal(payslipHasDetail(withSalary), true);
  // Whatever the gross is written as, it is the gross paid that decides.
  const sacrificeCancelsGross = {
    ...netOnly, grossPence: 10, grossBeforeSacrifice: true, salarySacrificePensionPence: 10,
  };
  assert.equal(payslipUsesStatedNet(sacrificeCancelsGross), true);
  assert.equal(payslipIsNetOnly(sacrificeCancelsGross), false);
  assert.equal(payslipNetAsReadPence(sacrificeCancelsGross), 579778);

  const detailNoGross = {
    ...netOnly,
    taxPence: -12000,
    niPence: -800,
    otherDeductions: [{ id: "smp", label: "SMP", amountPence: 50000, kind: "pay" }],
  };
  assert.equal(payslipIsNetOnly(detailNoGross), false);
  assert.equal(payslipNeedsGross(detailNoGross), false);
  assert.equal(payslipGrossPaidPence(detailNoGross), 50000);
  assert.equal(payslipNetAsReadPence(detailNoGross), 50000 - 12000 - 800);
  const deductionsOnly = { ...netOnly, taxPence: -12000, niPence: -800 };
  assert.equal(payslipNeedsGross(deductionsOnly), true);
});

test("payslip category aliases merge synonyms without changing net", () => {
  assert.equal(
    canonicalPayslipCategoryLabel("Statutory Maternity Pay").label,
    "Statutory maternity (SMP)",
  );
  assert.equal(canonicalPayslipCategoryLabel("Enhanced Maternity").label, "Enhanced maternity");
  assert.notEqual(
    payslipLabelMatchKey("Statutory maternity (SMP)"),
    payslipLabelMatchKey("Enhanced maternity"),
  );
  const slip = normalizePayslipSlip({
    statedNetPence: 100000,
    reliefAtSourcePensionPence: 1000,
    otherDeductions: [
      { id: "a", label: "SMP", amountPence: 2000, inNet: false },
      { id: "b", label: "statutory maternity (SMP)", amountPence: 3000, inNet: false },
      { id: "c", label: "Non Salary Sacrifice Pension", amountPence: 500 },
      { id: "d", label: "Enhanced Maternity", amountPence: 7000, inNet: false },
    ],
  });
  assert.equal(slip.otherDeductions.length, 2);
  assert.equal(slip.otherDeductions.find((row) => row.label === "Statutory maternity (SMP)").amountPence, 5000);
  assert.equal(slip.otherDeductions.find((row) => row.label === "Enhanced maternity").amountPence, 7000);
  assert.equal(slip.reliefAtSourcePensionPence, -1500);
});

test("pay lines with blank gross, options off, and tax refund match stated net", () => {
  const rows = [
    { id: "a", label: "Statutory maternity (SMP)", kind: "pay", amountPence: 85501 },
    { id: "b", label: "Dental", kind: "deduction", amountPence: 3520 },
    { id: "c", label: "Critical illness EE", kind: "deduction", amountPence: 685 },
    { id: "d", label: "Critical illness DP", kind: "deduction", amountPence: 1206 },
  ];
  const legacy = normalizePayslipSlip({
    grossPence: 0,
    statedNetPence: 184857,
    benefitsPence: 60953,
    taxPence: 46713,
    taxRefund: true,
    niPence: -2899,
    otherDeductions: rows,
  });
  assert.equal(payslipGrossPaidPence(legacy), 146454);
  assert.equal(payslipTaxNetEffect(legacy), 46713);
  assert.equal(payslipNetPence(legacy), 184857);
  assert.equal(payslipNetCheck(legacy)?.matches, true);
  assert.equal(parsePayslipLineAmountInput("+467.13", "out"), 46713);
  assert.equal(parsePayslipLineAmountInput("467.13-", "out"), 46713);
  assert.equal(parsePayslipLineAmountInput("467.13", "out"), -46713);
  const fromPlus = applySignedFixtureTax("+467.13", rows);
  const fromTrailing = applySignedFixtureTax("467.13-", rows);
  assert.equal(payslipNetPence(fromPlus), 184857);
  assert.equal(payslipNetPence(fromTrailing), 184857);
  const taxCat = { id: "tax", kind: "tax", label: "Tax" };
  assert.equal(payslipParseCategoryLineAmount("467.13", taxCat), -46713);
  assert.equal(payslipParseCategoryLineAmount("467.13", taxCat, { signFlipped: true }), 46713);
  assert.equal(payslipCategorySignIsFlipped(taxCat, 46713), true);
  assert.equal(payslipCategorySignIsFlipped(taxCat, -46713), false);
  const fromFlip = applySignedFixtureTaxFlip(rows);
  assert.equal(payslipNetPence(fromFlip), 184857);
});

test("payslip tax refund keeps its sign through repeated normalize", () => {
  const slip = normalizePayslipSlip({
    grossPence: 410000,
    statedNetPence: 312000,
    niPence: -8000,
    taxPence: 9000,
    taxRefund: true,
  });
  assert.equal(slip.taxPence, 9000);
  assert.equal(slip.taxRefund, true);
  assert.equal(payslipTaxNetEffect(slip), 9000);
  const again = normalizePayslipSlip(slip);
  assert.equal(again.taxPence, 9000);
  assert.equal(again.taxRefund, true);
});

test("legacy positive tax without taxRefund is stored as a deduction", () => {
  const slip = normalizePayslipSlip({ taxPence: 9000 });
  assert.equal(slip.taxPence, -9000);
  assert.equal(slip.taxRefund, undefined);
});

test("NI and pension sign flip and normalize match signed storage", () => {
  const niCat = { id: "ni", kind: "ni", label: "NI" };
  assert.equal(payslipParseCategoryLineAmount("88.50", niCat), -8850);
  assert.equal(payslipParseCategoryLineAmount("88.50", niCat, { signFlipped: true }), 8850);
  const penCat = { id: "pen", kind: "pension", label: "Pension" };
  assert.equal(payslipParseCategoryLineAmount("42.00", penCat, { signFlipped: true }), 4200);
  const normalized = normalizePayslipSlip({
    niPence: 8850,
    reliefAtSourcePensionPence: 4200,
  });
  assert.equal(normalized.niPence, -8850);
  assert.equal(normalized.reliefAtSourcePensionPence, -4200);
});

function applySignedFixtureTaxFlip(otherDeductions) {
  const taxCat = { id: "tax", kind: "tax", label: "Tax" };
  const taxPence = payslipParseCategoryLineAmount("467.13", taxCat, { signFlipped: true });
  const normalizedRows = normalizePayslipSlip({ grossPence: 0, otherDeductions }).otherDeductions;
  return {
    grossPence: 0,
    statedNetPence: 184857,
    benefitsPence: 60953,
    taxPence,
    niPence: -2899,
    otherDeductions: normalizedRows,
  };
}

function applySignedFixtureTax(taxInput, otherDeductions) {
  const taxPence = parsePayslipLineAmountInput(taxInput, "out");
  const normalizedRows = normalizePayslipSlip({ grossPence: 0, otherDeductions }).otherDeductions;
  return {
    grossPence: 0,
    statedNetPence: 184857,
    benefitsPence: 60953,
    taxPence,
    niPence: -2899,
    otherDeductions: normalizedRows,
  };
}

test("a slip that says nothing about what landed says so", () => {
  // £0 on Home is indistinguishable from a slip that never saved, so the list
  // names the one thing that would fix it rather than leaving it to be guessed.
  assert.equal(payslipSaysNothing({}), true);
  assert.equal(payslipSaysNothing({ salaryPence: 6600000 }), true, "a salary alone is not a payment");
  assert.equal(payslipSaysNothing({ taxPence: -1000, niPence: -500 }), true, "deductions alone are not either");
  assert.equal(payslipSaysNothing({ statedNetPence: 64010 }), false);
  assert.equal(payslipSaysNothing({ grossPence: 64010 }), false);
  assert.equal(payslipSaysNothing({ salaryPence: 6600000, statedNetPence: 64010 }), false);
});

test("the £100k line leaves net-only slips out and says how many", () => {
  // A net-only slip has no taxable pay on it. Left in, it reads as a £0 month
  // and drags the whole run-rate down — worse than saying it is not counted.
  const hh = {
    ...emptyHousehold(),
    people: [{ id: "m", name: "M" }],
    payslips: [
      { id: "a", personId: "m", taxYear: "2026-27", periodMonth: "2026-05", moneyLandsMonth: "2026-06", grossPence: 800000 },
      { id: "b", personId: "m", taxYear: "2026-27", periodMonth: "2026-06", moneyLandsMonth: "2026-07", statedNetPence: 602000 },
    ],
  };
  const result = aniFromHousehold(hh, { personId: "m", taxYear: "2026-27", today: new Date("2026-08-29T12:00:00Z") });
  assert.equal(result.confirmedCount, 1);
  assert.equal(result.netOnlyCount, 1);
  assert.equal(result.ytdPence, 800000);
  // The run-rate is the detailed slip's, not an average dragged to nothing.
  assert.equal(result.lastMonthlyPence, 800000);
});

test("last month's figures are borrowed only where this month's are blank", () => {
  // A figure you did not type looks exactly like one you did, so filling over
  // anything typed would mean checking every field to find what was decided
  // for you. Nothing is overwritten, ever.
  const categories = [
    { id: "tax", kind: "tax", label: "Tax" },
    { id: "ni", kind: "ni", label: "NI" },
    { id: "gym", kind: "deduction", label: "Gym flex" },
  ];
  const previous = {
    salaryPence: 9600000, grossPence: 800000, taxPence: -168000, niPence: -30000, taxCode: "1257L",
    otherDeductions: [{ id: "gym", label: "Gym flex", amountPence: 4000 }],
  };
  const current = { grossPence: 812000, niPence: -31000, otherDeductions: [] };
  const { fills } = payslipFillFromPrevious(current, previous, categories);
  assert.deepEqual(fills.map((fill) => fill.field || fill.category.label), ["salaryPence", "Tax", "Gym flex", "taxCode"]);

  const filled = payslipWithFills(current, fills);
  assert.equal(filled.grossPence, 812000, "a typed gross is left alone");
  assert.equal(filled.niPence, -31000, "a typed NI is left alone");
  assert.equal(filled.salaryPence, 9600000);
  assert.equal(filled.taxPence, -168000);
  assert.equal(filled.taxCode, "1257L");
  assert.equal(payslipAmountForCategory(filled, categories[2]), 4000);

  // Nothing to borrow from, and nothing happens.
  assert.deepEqual(payslipFillFromPrevious(current, null, categories).fills, []);
  // Everything already typed, and there is nothing left to fill.
  assert.deepEqual(payslipFillFromPrevious(payslipWithFills(current, fills), previous, categories).fills, []);
});

test("a category's amount can be written back in, the way it is read out", () => {
  const categories = [
    { id: "tax", kind: "tax", label: "Tax" },
    { id: "gym", kind: "deduction", label: "Gym flex" },
    { id: "smp", kind: "pay", label: "SMP" },
    { id: "cf", kind: "pay", label: "Cashplan funded", onTop: true },
  ];
  let slip = {};
  for (const category of categories) slip = withPayslipCategoryAmount(slip, category, 1234);
  for (const category of categories) assert.equal(payslipAmountForCategory(slip, category), 1234);
  assert.equal(slip.otherDeductions.find((row) => row.label === "SMP").kind, "pay");
  assert.equal(slip.otherDeductions.find((row) => row.label === "Cashplan funded").onTop, true);
  // Writing the same category again replaces it rather than adding a second.
  slip = withPayslipCategoryAmount(slip, categories[1], 99);
  assert.equal(slip.otherDeductions.filter((row) => row.label === "Gym flex").length, 1);
  assert.equal(payslipAmountForCategory(slip, categories[1]), 99);
});

test("writing a category's amount never leaves two rows sharing an id", () => {
  // A row is found by its label, so its own id is the one that stays. Stamping
  // the category's id over it collided with whatever other row already held
  // that id, and the store refused every save from then on.
  const dental = { id: "dental", kind: "deduction", label: "Dental" };
  const existing = { otherDeductions: [{ id: "dental", label: "Gym flex", amountPence: 4000 }] };

  // The label is already there under a different id: keep the row's own id.
  const matched = withPayslipCategoryAmount(
    { otherDeductions: [...existing.otherDeductions, { id: "x1", label: "Dental", amountPence: 1800 }] },
    dental,
    2000,
  );
  assert.deepEqual(matched.otherDeductions.map((row) => row.id), ["dental", "x1"]);
  assert.equal(payslipAmountForCategory(matched, dental), 2000);

  // The label is new but the category's id is taken: take the next one free.
  const added = withPayslipCategoryAmount(existing, dental, 1800);
  assert.deepEqual(added.otherDeductions.map((row) => row.id), ["dental", "dental-2"]);
  assert.equal(payslipAmountForCategory(added, dental), 1800);

  // Which is what the fill does, so filling a slip cannot produce the clash.
  const filled = payslipWithFills(existing, payslipFillFromPrevious(
    existing,
    { otherDeductions: [{ id: "dental", label: "Dental", amountPence: 1800 }] },
    [dental],
  ).fills);
  const ids = filled.otherDeductions.map((row) => row.id);
  assert.equal(ids.length, new Set(ids).size);
});

test("a payslip form never lists the same category twice", () => {
  // Two rows for one figure would take two amounts and keep whichever was read
  // last, so the list is deduplicated where it is built rather than at each
  // caller — the fill merges two lists and would otherwise double every row.
  const rows = [{ id: "tax", label: "Tax" }, { id: "ni", label: "NI" }, { id: "tax", label: "Tax" }, { id: "" }, null];
  assert.deepEqual(keepPayslipFormRows(rows).map((row) => row.id), ["tax", "ni"]);
});

test("a stored slip is read the way its own net says, without being reopened", () => {
  // The form resolves while it is open, but a slip saved before that — or saved
  // with the wrong flag — would stay wrong everywhere else. The payslip's net
  // is the authority wherever the slip is used.
  const slip = {
    id: "m", personId: "m", periodMonth: "2026-07", moneyLandsMonth: "2026-08", confirmed: true,
    salaryPence: 12000000, grossPence: 1000000, salarySacrificePensionPence: 151700,
    taxPence: -234806, niPence: -33716, statedNetPence: 579778,
    grossBeforeSacrifice: false, // saved wrong: reads £1,517 a month too high
  };
  assert.equal(payslipNetPence(slip), 731478);
  assert.equal(payslipNetAsReadPence(slip), 579778);
  assert.equal(payslipAsRead(slip).grossBeforeSacrifice, true);

  // Home's income uses the corrected figure without anyone opening the slip.
  const flow = cashflowForMonth(
    { ...emptyHousehold(), people: [{ id: "m", name: "Matthew" }], payslips: [slip] },
    "2026-08",
    new Date("2026-08-26T12:00:00Z"),
  );
  assert.equal(flow.incomePence, 579778);
  // The £100k line reads it the same way, since gross feeds taxable pay.
  assert.equal(payslipAniPence(slip), 1000000 - 151700);

  // With no net typed, gross written as salary ÷ 12 is still read as the
  // contractual monthly figure it is — that is before any salary sacrifice by
  // definition — so the slip does not read a whole sacrifice too high.
  const unstated = { ...slip, statedNetPence: 0 };
  assert.equal(payslipAsRead(unstated).grossBeforeSacrifice, true);
  assert.equal(payslipNetAsReadPence(unstated), 579778);
  assert.equal(grossIsSalaryOverTwelve(unstated), true);

  // A gross that is not salary ÷ 12 says nothing about itself, so nothing is
  // inferred: the slip is left exactly as it is.
  const other = { ...unstated, grossPence: 984300, grossBeforeSacrifice: undefined };
  assert.equal(grossIsSalaryOverTwelve(other), false);
  assert.equal(payslipAsRead(other), other);
});

test("typing the payslip's net settles every reading at once", () => {
  const slip = {
    salaryPence: 11657300, grossPence: 971442, taxPence: -302445, niPence: -37290,
    benefitsPence: 60953, otherDeductions: [{ id: "d", label: "Dental", amountPence: 5411 }],
  };
  // Two readings exist because there is a benefit; the stated net picks one.
  assert.equal(payslipNetReadings(slip).length, 2);
  assert.equal(resolvedPayslipReading(slip), null);

  const stated = { ...slip, statedNetPence: 971442 + 60953 - 302445 - 37290 - 5411 };
  const reading = resolvedPayslipReading(stated);
  assert.equal(reading.benefitsPaid, true);
  assert.match(payslipReadingSummary(reading), /money you actually receive/);

  // And the other way: a net without the benefit reads it as notional.
  const notional = { ...slip, statedNetPence: 971442 - 302445 - 37290 - 5411 };
  assert.equal(resolvedPayslipReading(notional).benefitsPaid, false);
  assert.match(payslipReadingSummary(resolvedPayslipReading(notional)), /taxed but never paid to you/);

  // A net that matches nothing resolves to nothing, rather than guessing.
  assert.equal(resolvedPayslipReading({ ...slip, statedNetPence: 1 }), null);
});

test("gross typed as salary ÷ 12 with an untaken sacrifice is called out", () => {
  // Nothing catches this unless a net is typed, and left alone it overstates
  // net by the whole sacrifice every month.
  const slip = { salaryPence: 12000000, grossPence: 1000000, salarySacrificePensionPence: 151700, taxPence: -234806, niPence: -33716 };
  assert.match(payslipGrossReadingWarning(slip), /salary ÷ 12/);
  assert.equal(payslipNetPence(slip), 731478);
  // Either fix silences it, and both land on the same net.
  assert.equal(payslipGrossReadingWarning({ ...slip, grossBeforeSacrifice: true }), "");
  assert.equal(payslipNetPence({ ...slip, grossBeforeSacrifice: true }), 579778);
  assert.equal(payslipGrossReadingWarning({ ...slip, grossPence: 848300 }), "");
  assert.equal(payslipNetPence({ ...slip, grossPence: 848300 }), 579778);
  // No sacrifice, or no salary to compare against, means nothing to warn about.
  assert.equal(payslipGrossReadingWarning({ ...slip, salarySacrificePensionPence: 0 }), "");
  assert.equal(payslipGrossReadingWarning({ ...slip, salaryPence: 0 }), "");
  // And a net that settles the reading has already answered it.
  assert.equal(payslipGrossReadingWarning({ ...slip, statedNetPence: 579778 }), "");
});

test("the per diem is one figure for the month, spread over its days", () => {
  const hh = { ...emptyHousehold(), perDiem: { amountPence: 100000 } };
  // £1,000 over a 30-day month is £33.33 a day, and what it allows by today is
  // the days gone by at that rate: on the 10th, ten of them.
  assert.equal(perDiemTotalPence(hh), 100000);
  assert.equal(perDiemDailyPence(hh, "2026-09"), 3333);
  assert.equal(perDiemSoFarPence(hh, "2026-09", new Date("2026-09-10T12:00:00Z")), 33333);
  assert.equal(perDiemSoFarPence(hh, "2026-09", new Date("2026-09-30T12:00:00Z")), 100000);
  // A month already gone is allowed in full; one still ahead is allowed none.
  assert.equal(perDiemSoFarPence(hh, "2026-08", new Date("2026-09-10T12:00:00Z")), 100000);
  assert.equal(perDiemSoFarPence(hh, "2026-10", new Date("2026-09-10T12:00:00Z")), 0);
  // Nothing set is nothing allowed, and a nonsense figure is not spending money.
  assert.equal(perDiemTotalPence(emptyHousehold()), 0);
  assert.equal(perDiemTotalPence({ perDiem: { amountPence: -500 } }), 0);
  assert.equal(perDiemDailyPence(emptyHousehold(), "2026-09"), 0);
});

test("an old cash-in-reserve name says which line was the day money", () => {
  // The only thing this decides now is which of those rows becomes the per diem
  // when an older household is read; the rest were standing cash costs.
  assert.equal(looksLikeDailyEnvelope("£30 a day"), true);
  assert.equal(looksLikeDailyEnvelope("Daily float"), true);
  assert.equal(looksLikeDailyEnvelope("Cleaner"), false);
  assert.equal(looksLikeDailyEnvelope("Nails"), false);
});

test("the per diem is card money; standing cash costs are not", () => {
  // The sheet pro-rates its "£30 a day" row into Allowed Expenses and leaves
  // cleaner and nails out of it, because those are not card spending. Pro-rating
  // all three put the card allowance ~£197 over the sheet's on day 26 of 31.
  const hh = {
    ...emptyHousehold(),
    perDiem: { amountPence: 100000 },
    monthlies: [
      { id: "cleaner", name: "Cleaner", amountPence: 20000, dueDay: 1, paidFrom: "cash" },
      { id: "nails", name: "Nails", amountPence: 3500, dueDay: 1, paidFrom: "cash" },
    ],
  };
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z"));

  // All three still leave the household, so Out and the saving carry all three.
  assert.equal(flow.outPence, 123500);
  assert.equal(flow.savingsPence, -123500);
  // But only the per diem is card money, and only it pro-rates.
  assert.equal(flow.reservePence, 100000);
  assert.equal(flow.cardReservePence, 100000);
  assert.equal(flow.cashOutPence, 23500);
  assert.equal(flow.cardPlanPence, 100000);
  assert.equal(flow.reserveSpentPence, Math.round((100000 * 26) / 31));
  assert.equal(flow.allowanceSoFarPence, 83871);

  // The breakdown puts each on the side it is actually spent from.
  const out = outBreakdownForMonth(hh, "2026-08", new Date("2026-08-26T12:00:00Z"));
  assert.deepEqual(out.cash.map((r) => r.name), ["Cleaner", "Nails"]);
  assert.deepEqual(out.card.map((r) => r.name), ["Per diem"]);
  assert.equal(out.cashTotalPence, flow.cashOutPence);
  assert.equal(out.cardTotalPence, flow.cardPlanPence);
});

test("a weekly slot falls due on a date, and that date is what allows it", () => {
  // A rule set to a weekday says its own dates. A rule set to N times a month
  // has none, so its slots are spread evenly and each falls due at the start of
  // its own slice — the week-by-week shape the rule stands in for.
  assert.equal(weeklySlotDueDay("2026-08-20", 2, 4, "2026-08"), 20);
  assert.deepEqual([0, 1, 2, 3].map((i) => weeklySlotDueDay("2", i, 4, "2026-08")), [1, 8, 16, 24]);
  assert.deepEqual([0, 1].map((i) => weeklySlotDueDay("1", i, 2, "2026-09")), [1, 16]);
  // One slot a month is due from the first; the last never falls off the end.
  assert.equal(weeklySlotDueDay("1", 0, 1, "2026-08"), 1);
  assert.equal(weeklySlotDueDay("1", 3, 4, "2026-02"), 22);

  assert.equal(weeklySlotIsDue({ dueDay: 16 }, 15), false);
  assert.equal(weeklySlotIsDue({ dueDay: 16 }, 16), true);
  // An extra was added because it happened, so it is due the moment it is there.
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{ id: "w", name: "Deliveroo", amountPence: 3500, cadence: "weekday", weekday: 5, tickedKeys: [] }],
    weeklyExtras: [{ id: "e", name: "Birthday lunch", month: "2026-08", amountPence: 6500 }],
  };
  const slots = weeklySlotsForMonth(hh, "2026-08");
  assert.deepEqual(slots.filter((slot) => !slot.adHoc).map((slot) => slot.dueDay), [7, 14, 21, 28]);
  assert.equal(slots.find((slot) => slot.adHoc).dueDay, 1);

  // Nothing ticked, and the month still allows the Fridays it has reached.
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-20T12:00:00Z"));
  assert.equal(flow.dueWeeklyPence, 6500 + 3500 * 2);
  assert.equal(flow.tickedWeeklyPence, 0);
});

test("an exception is spending, and the month draws in what pays for it", () => {
  // An exception used to be a positive row the savings total stepped over — an
  // asterisk on the one line that broke the rule. It is spending now, and what
  // funds it is a transfer in of the same size, so the two cancel exactly and
  // the statement's month column simply totals.
  const base = {
    ...emptyHousehold(),
    people: [{ id: "p", name: "P" }],
    payslips: [slipFor("p", "2026-08", 500000)],
    perDiem: { amountPence: 100000 },
    // Kept above what the month has recorded, so the card balance is the live
    // figure rather than one the statement has not caught up with.
    cards: [{ id: "c", name: "Card", balancePence: 96000, pendingPence: 0, updatedOn: "2026-08-10" }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const plain = cashflowForMonth(base, "2026-08", today);
  const withException = cashflowForMonth({
    ...base,
    exceptions: [{ id: "x", name: "Travel", month: "2026-08", amountPence: 56000 }],
  }, "2026-08", today);

  assert.equal(withException.exceptionsPence, 56000);
  // It is in Out, and it is in In, so the saving does not move.
  assert.equal(withException.outPence, plain.outPence + 56000);
  assert.equal(withException.fromSavingsPence, 56000);
  assert.equal(withException.inPence, plain.inPence + 56000);
  assert.equal(withException.savingsPence, plain.savingsPence);
  // And it still lets the cards carry that much more.
  assert.equal(withException.allowanceSoFarPence, plain.allowanceSoFarPence + 56000);
  assert.equal(withException.totalSavingsPence, plain.totalSavingsPence + 56000);
});

test("money drawn in from savings raises what the month ends up with", () => {
  const base = {
    ...emptyHousehold(),
    people: [{ id: "p", name: "P" }],
    payslips: [slipFor("p", "2026-08", 500000)],
    perDiem: { amountPence: 100000 },
    exceptions: [{ id: "x", name: "Travel", month: "2026-08", amountPence: 56000 }],
    cards: [{ id: "c", name: "Card", balancePence: 40000, pendingPence: 0, updatedOn: "2026-08-10" }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const before = cashflowForMonth(base, "2026-08", today);
  const drawn = cashflowForMonth({
    ...base,
    fromSavings: [{ id: "f", name: "Cover the shortfall", month: "2026-08", amountPence: 100000 }],
  }, "2026-08", today);

  // The exceptions are carried in on their own; what is typed lands on top.
  assert.equal(before.fromSavingsPence, 56000);
  assert.equal(drawn.extraFromSavingsPence, 100000);
  assert.equal(drawn.fromSavingsPence, 156000);
  // Nothing is spent, so Out does not move — the month simply ends up with more.
  assert.equal(drawn.outPence, before.outPence);
  assert.equal(drawn.savingsPence, before.savingsPence + 100000);
  assert.equal(drawn.totalSavingsPence, before.totalSavingsPence + 100000);
  // But it is not spending money: the cards are allowed no more than before.
  assert.equal(drawn.allowanceSoFarPence, before.allowanceSoFarPence);
  assert.equal(drawn.fullMonthAllowancePence, before.fullMonthAllowancePence);
  // And it belongs to one month, like an exception does.
  const otherMonth = { ...base, fromSavings: [{ id: "f", name: "x", month: "2026-07", amountPence: 100000 }] };
  assert.equal(cashflowForMonth(otherMonth, "2026-08", today).extraFromSavingsPence, 0);
  assert.equal(extraFromSavingsPence(otherMonth, "2026-07"), 100000);
  assert.equal(fromSavingsForMonth(otherMonth, "2026-07").length, 1);
  assert.equal(fromSavingsOutsideMonth(otherMonth, "2026-08").length, 1);
});

test("a planned one-off says which side it comes out of", () => {
  // Card unless it says otherwise, which is what an older record means.
  assert.equal(oneOffPaidFrom({}), "card");
  assert.equal(oneOffPaidFrom({ paidFrom: "card" }), "card");
  assert.equal(oneOffPaidFrom({ paidFrom: "cash" }), "cash");
  assert.equal(oneOffPaidFrom({ paidFrom: "nonsense" }), "card");

  // No day means the whole month is when it may be bought; a day means from
  // then. A month that has not started allows neither.
  assert.equal(oneOffIsAllowed({}, 1), true);
  assert.equal(oneOffIsAllowed({}, 0), false);
  assert.equal(oneOffIsAllowed({ dueDay: 20 }, 19), false);
  assert.equal(oneOffIsAllowed({ dueDay: 20 }, 20), true);
  assert.equal(oneOffIsAllowed({ dueDay: 99 }, 1), true, "a nonsense day is no day at all");

  assert.equal(oneOffDueLabel({}), "Planned");
  assert.equal(oneOffDueLabel({ dueDay: 1 }), "Planned · due 1st");
  assert.equal(oneOffDueLabel({ dueDay: 22 }), "Planned · due 22nd");
  assert.equal(oneOffDueLabel({ dueDay: 11 }), "Planned · due 11th");
});

test("a cash planned expense leaves the bank and never reaches the cards", () => {
  const base = {
    ...emptyHousehold(),
    people: [{ id: "p", name: "P" }],
    payslips: [slipFor("p", "2026-08", 500000)],
    cards: [{ id: "c", name: "Card", balancePence: 0, pendingPence: 0, updatedOn: "2026-08-10" }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const onCard = cashflowForMonth({
    ...base,
    oneOffs: [{ id: "o", name: "Sofa", month: "2026-08", estimatePence: 60000, paidFrom: "card" }],
  }, "2026-08", today);
  const inCash = cashflowForMonth({
    ...base,
    oneOffs: [{ id: "o", name: "Dentist", month: "2026-08", estimatePence: 60000, paidFrom: "cash" }],
  }, "2026-08", today);

  // Money out is money out, so Out and the saving do not care which side it is.
  assert.equal(inCash.outPence, onCard.outPence);
  assert.equal(inCash.savingsPence, onCard.savingsPence);
  // But only the card one is card money.
  assert.equal(onCard.cashOutPence, 0);
  assert.equal(onCard.oneOffsPence, 60000);
  assert.equal(onCard.plannedAllowedPence, 60000);
  assert.equal(inCash.cashOutPence, 60000);
  assert.equal(inCash.cashOneOffsPence, 60000);
  assert.equal(inCash.oneOffsPence, 0);
  assert.equal(inCash.plannedAllowedPence, 0);
  assert.equal(inCash.allowanceSoFarPence, 0, "a cash line never moves what the cards may carry");
  // Buying a cash one does not put it on the cards either.
  const bought = cashflowForMonth({
    ...base,
    oneOffs: [{ id: "o", name: "Dentist", month: "2026-08", estimatePence: 60000, paidFrom: "cash", purchased: true }],
  }, "2026-08", today);
  assert.equal(bought.purchasedOneOffsPence, 0);
  assert.equal(bought.onCardsSoFarPence, 0);
  // It gets its own statement row rather than disappearing into Cash out —
  // it is a thing decided on for this month, not a standing cost — and it sits
  // above the card rows, because that is when it leaves. The column still adds.
  const table = monthStatementRows({
    ...base,
    oneOffs: [{ id: "o", name: "Dentist", month: "2026-08", estimatePence: 60000, paidFrom: "cash" }],
  }, "2026-08", today);
  const ids = table.rows.map((row) => row.id);
  assert.equal(table.rows.find((row) => row.id === "cashplanned").flowPence, -60000);
  assert.equal(table.rows.find((row) => row.id === "cash").flowPence, 0, "standing cash is its own row");
  assert.equal(table.rows.find((row) => row.id === "planned").flowPence, 0, "and the card planned row is empty");
  assert.ok(ids.indexOf("cashplanned") > ids.indexOf("cash"));
  assert.ok(ids.indexOf("cashplanned") < ids.indexOf("cardout"));
  assert.equal(table.rows.reduce((total, row) => total + (row.flowPence || 0), 0), table.savingsPence);
  // With nothing planned in cash the row is not there at all.
  assert.equal(
    monthStatementRows(base, "2026-08", today).rows.some((row) => row.id === "cashplanned"),
    false,
  );
});

test("a card one-off with a day is not allowed until the month reaches it", () => {
  const hh = {
    ...emptyHousehold(),
    oneOffs: [
      { id: "a", name: "MOT", month: "2026-08", estimatePence: 22000, paidFrom: "card" },
      { id: "b", name: "Sofa", month: "2026-08", estimatePence: 60000, paidFrom: "card", dueDay: 20 },
    ],
  };
  const on = (day) => cashflowForMonth(hh, "2026-08", new Date(`2026-08-${day}T12:00:00Z`));
  // The undated one is allowed all month; the dated one waits for its day.
  assert.equal(on("10").plannedAllowedPence, 22000);
  assert.equal(on("19").plannedAllowedPence, 22000);
  assert.equal(on("20").plannedAllowedPence, 82000);
  // Neither is in the plan any less for it: Out is the whole month's.
  assert.equal(on("10").oneOffsPence, 82000);
  // And the breakdown says which day each lands on.
  const out = outBreakdownForMonth(hh, "2026-08", new Date("2026-08-10T12:00:00Z"));
  assert.deepEqual(out.card.map((row) => row.detail), ["Planned", "Planned · due 20th"]);
});

test("money held back takes the card allowance down and nothing else", () => {
  const base = {
    ...emptyHousehold(),
    perDiem: { amountPence: 100000 },
    cards: [{ id: "c", name: "Card", balancePence: 40000, pendingPence: 0, updatedOn: "2026-08-10" }],
  };
  const today = new Date("2026-08-10T12:00:00Z");
  const before = cashflowForMonth(base, "2026-08", today);
  const held = cashflowForMonth({
    ...base,
    setAsides: [{ id: "s", name: "Car service", month: "2026-08", amountPence: 50000 }],
  }, "2026-08", today);

  assert.equal(held.setAsidePence, 50000);
  // Nothing is spent, so the plan and its saving do not move.
  assert.equal(held.outPence, before.outPence);
  assert.equal(held.savingsPence, before.savingsPence);
  // The cards are allowed to carry £500 less, today and for the whole month.
  assert.equal(held.allowanceSoFarPence, before.allowanceSoFarPence - 50000);
  assert.equal(held.fullMonthAllowancePence, before.fullMonthAllowancePence - 50000);
  // Which is the mirror of an exception: it is the one part of the plan the
  // month stops expecting to go out, so the month-end saving is that much
  // bigger. Every other pound still to come is spending that is going to
  // happen; this is spending that has been decided against.
  assert.equal(held.overUnderPence, before.overUnderPence + 50000);
  assert.equal(held.totalSavingsPence, before.totalSavingsPence + 50000);
  assert.equal(held.stillToComePence, before.stillToComePence - 50000);
  // And the halves of what is left still add back exactly.
  assert.equal(
    held.committedToComePence + held.reserveLeftPence - held.setAsidePence,
    held.stillToComePence,
  );

  // It belongs to one month, like an exception does.
  const otherMonth = { ...base, setAsides: [{ id: "s", name: "Car service", month: "2026-07", amountPence: 50000 }] };
  assert.equal(cashflowForMonth(otherMonth, "2026-08", today).setAsidePence, 0);
  assert.equal(setAsideTotalPence(otherMonth, "2026-07"), 50000);
  assert.equal(setAsidesForMonth(otherMonth, "2026-07").length, 1);
  assert.equal(setAsidesOutsideMonth(otherMonth, "2026-08").length, 1);
});

test("the statement's Allowed and On cards columns each foot to their total", () => {
  // The rows are the plan read against the calendar; the two figures under them
  // are their sums. If a row is added and the total is not, they drift — so the
  // test adds them up rather than restating them.
  const hh = {
    ...emptyHousehold(),
    perDiem: { amountPence: 93000 },
    monthlies: [
      { id: "m1", name: "Mortgage", amountPence: 120000, dueDay: 1, paidFrom: "cash" },
      { id: "m2", name: "Netflix", amountPence: 1500, dueDay: 6, paidFrom: "card" },
    ],
    weeklyRules: [{ id: "w", name: "Food shop", amountPence: 40000, cadence: "times", timesPerMonth: 4, tickedKeys: ["2026-08:1"] }],
    oneOffs: [{ id: "o", name: "MOT", month: "2026-08", estimatePence: 20000, purchased: true }],
    exceptions: [{ id: "x", name: "Travel", month: "2026-08", amountPence: 9700 }],
    setAsides: [{ id: "s", name: "Car service", month: "2026-08", amountPence: 50000 }],
  };
  const table = monthStatementRows(hh, "2026-08", new Date("2026-08-10T12:00:00Z"));
  const sum = (key) => table.rows.reduce((total, row) => total + (row[key] || 0), 0);
  assert.equal(sum("allowedPence"), table.allowedPence);
  assert.equal(sum("cardPence"), table.onCardsPence);
  // And the month column adds up the same way, down to what the month ends up
  // with: every row is signed, and the over/underspend is a term in the sum.
  assert.equal(sum("flowPence"), table.savingsPence);
  assert.equal(table.savingsPence + table.overUnderPence, table.totalSavingsPence);

  // Allowed follows the calendar and On cards follows the record, so the two
  // come apart exactly on the weeklies and the planned.
  const byId = Object.fromEntries(table.rows.map((row) => [row.id, row]));
  assert.equal(byId.weekly.allowedPence, 80000);
  assert.equal(byId.weekly.cardPence, 40000);
  assert.equal(byId.planned.allowedPence, 20000);
  assert.equal(byId.planned.cardPence, 20000);
  // The per diem and card monthlies have nothing to tick, so both carry them.
  assert.equal(byId.perdiem.allowedPence, byId.perdiem.cardPence);
  assert.equal(byId.cardout.allowedPence, byId.cardout.cardPence);
  // Set aside is the only row that takes the allowance down, and it never
  // reaches a card.
  assert.equal(byId.setaside.allowedPence, -50000);
  assert.equal(byId.setaside.cardPence, undefined);
  // What the cards really say is kept apart from the plan's own rows.
  assert.deepEqual(table.actualRows.map((row) => row.id), ["pending", "cards"]);

  // With nothing held back the row is not there at all.
  const noneHeld = monthStatementRows({ ...hh, setAsides: [] }, "2026-08", new Date("2026-08-10T12:00:00Z"));
  assert.equal(noneHeld.rows.some((row) => row.id === "setaside"), false);
});

test("a weekly the month has reached but nobody has done is not an underspend", () => {
  // The reported bug. Allowed follows the calendar, so by the 20th four shops
  // and the monthly had been "allowed" — and the check read the gap between
  // that and the card balance as money saved, lifting the month-end figure by
  // hundreds. Nothing had been saved: the shops had not happened yet, and the
  // money was still going to go out.
  const hh = {
    ...emptyHousehold(),
    people: [{ id: "p", name: "P" }],
    payslips: [slipFor("p", "2026-08", 500000)],
    weeklyRules: [{ id: "food", name: "Food shop", amountPence: 20000, cadence: "times", timesPerMonth: 4, tickedKeys: [] }],
    monthlies: [{ id: "m-1", name: "Subs", amountPence: 10000, dueDay: 1, paidFrom: "card" }],
    cards: [{ id: "c", name: "Card", balancePence: 10000, pendingPence: 0, updatedOn: "2026-08-20" }],
  };
  const today = new Date("2026-08-20T12:00:00Z");
  const flow = cashflowForMonth(hh, "2026-08", today);

  // Three of the four shops have come round, and the monthly went out on the
  // 1st: £700 the calendar allows against £100 on the card.
  assert.equal(flow.dueWeeklyPence, 60000);
  assert.equal(flow.allowanceSoFarPence, 70000);
  assert.equal(flow.actualOnCardsPence, 10000);
  // But only the monthly has actually happened, so the other £800 of plan is
  // still to come and the card is carrying nothing unaccounted for.
  assert.equal(flow.onCardsSoFarPence, 10000);
  assert.equal(flow.stillToComePence, 80000);
  assert.equal(flow.overUnderPence, 0);
  assert.equal(flow.underspendPence, 0);
  assert.equal(flow.totalSavingsPence, flow.savingsPence);
  // The cards are forecast to take the whole plan, because the whole plan is
  // still going to be spent.
  assert.equal(flow.forecastCardsPence, flow.cardPlanPence);

  // Tick every shop and the plan is done. Still nothing saved — the money went
  // out exactly as planned, which the card balance will show once it catches up.
  const done = { ...hh, weeklyRules: [{ ...hh.weeklyRules[0], tickedKeys: ["2026-08:1", "2026-08:2", "2026-08:3", "2026-08:4"] }] };
  const after = cashflowForMonth(done, "2026-08", today);
  assert.equal(after.stillToComePence, 0);
  assert.equal(after.overUnderPence, 0);
  assert.equal(after.totalSavingsPence, after.savingsPence);

  // Spend £150 the plan knows nothing about and that is real, and immediate.
  const over = { ...done, cards: [{ ...hh.cards[0], balancePence: 105000 }] };
  assert.equal(cashflowForMonth(over, "2026-08", today).overUnderPence, -15000);
});

test("only a month that has ended can show an underspend", () => {
  // Mid-month an underspend is a plan not yet carried out; at the end of the
  // month it is money that was never spent. So the same household reads as on
  // budget in August and as £200 under once August is over.
  const hh = {
    ...emptyHousehold(),
    people: [{ id: "p", name: "P" }],
    payslips: [slipFor("p", "2026-08", 500000)],
    weeklyRules: [{ id: "food", name: "Food shop", amountPence: 20000, cadence: "times", timesPerMonth: 1, tickedKeys: [] }],
    cards: [{ id: "c", name: "Card", balancePence: 0, pendingPence: 0, updatedOn: "2026-08-31" }],
  };
  const during = cashflowForMonth(hh, "2026-08", new Date("2026-08-31T12:00:00Z"));
  assert.equal(during.monthPhase, "current");
  assert.equal(during.stillToComePence, 20000);
  assert.equal(during.overUnderPence, 0);

  const ended = cashflowForMonth(hh, "2026-08", new Date("2026-09-01T12:00:00Z"));
  assert.equal(ended.monthPhase, "past");
  assert.equal(ended.stillToComePence, 0);
  assert.equal(ended.overUnderPence, 20000);
  assert.equal(ended.underspendPence, 20000);
  assert.equal(ended.totalSavingsPence, ended.savingsPence + 20000);
});

test("a weekly not yet ticked is money owed, not room to spend", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{ id: "food", name: "Food shop", amountPence: 40000, cadence: "times", timesPerMonth: 4, tickedKeys: ["2026-08:1"] }],
    monthlies: [{ id: "m-1", name: "Subs", amountPence: 10000, dueDay: 25, paidFrom: "card" }],
    perDiem: { amountPence: 93000 },
  };
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-10T12:00:00Z"));
  // Two of the four shops have come round by the 10th but only one was ticked,
  // and the monthly is not due till the 25th. So three shops and the monthly —
  // £1,300 — are still ahead, the shop the month reached but nobody went to
  // included. It is going to be paid whatever happens, so none of it is
  // spending room, and none of it is a saving either.
  assert.equal(flow.dueWeeklyPence, 80000);
  assert.equal(flow.tickedWeeklyPence, 40000);
  assert.equal(flow.committedToComePence, 130000);
  // The per diem is the half that is actually chosen: 21 of 31 days to go.
  assert.equal(flow.reserveSpentPence, 30000);
  assert.equal(flow.reserveLeftPence, 63000);
  assert.equal(flow.perDayReserveLeftPence, 3000);
  assert.equal(flow.committedToComePence + flow.reserveLeftPence, flow.stillToComePence);
});

test("a card carrying no figure at all reads as nothing, never as NaN", () => {
  const hh = { ...emptyHousehold(), cards: [{ id: "c-1", name: "Card one" }] };
  const flow = cashflowForMonth(hh, "2026-08", new Date("2026-08-10T12:00:00Z"));
  assert.equal(flow.cardBalancesPence, 0);
  assert.equal(flow.actualOnCardsPence, 0);
  assert.equal(formatMoney(flow.totalSavingsPence), "£0.00");
});

test("a month gone has nothing left to spend; one ahead has all of it", () => {
  const today = new Date("2026-08-10T12:00:00Z");
  const gone = cashflowForMonth(household, "2026-07", today);
  assert.equal(gone.monthPhase, "past");
  assert.equal(gone.daysLeft, 0);
  assert.equal(gone.perDayReserveLeftPence, 0);
  // A month gone has had its whole reserve allowed, so none of it is left.
  assert.equal(gone.reserveLeftPence, 0);

  const ahead = cashflowForMonth(household, "2026-09", today);
  assert.equal(ahead.monthPhase, "future");
  assert.equal(ahead.daysLeft, 30);
  // Nothing has happened yet, so the whole month's allowance is still to come.
  assert.equal(ahead.allowanceSoFarPence, 0);
  assert.equal(ahead.remainingPlanPence, ahead.fullMonthAllowancePence);
});

test("the calendar takes a weekly off what is left to spend, not the tick", () => {
  const hh = {
    ...emptyHousehold(),
    weeklyRules: [{
      id: "food",
      name: "Food shop",
      amountPence: 7000,
      cadence: "times",
      timesPerMonth: 4,
      tickedKeys: [],
    }],
  };
  // Four slots in a 31-day August fall due on the 1st, 8th, 16th and 24th.
  const today = new Date("2026-08-10T12:00:00Z");
  const before = cashflowForMonth(hh, "2026-08", today);
  assert.deepEqual(before.weeklySlots.map((slot) => slot.dueDay), [1, 8, 16, 24]);
  assert.equal(before.remainingPlanPence, 14000);

  // Ticking says the shop happened. It was already allowed on its date, so what
  // is left to spend does not move — otherwise the same £70 counted twice.
  toggleWeeklySlotTick(hh, before.weeklySlots[0].id, "2026-08");
  const after = cashflowForMonth(hh, "2026-08", today);
  assert.equal(after.remainingPlanPence, before.remainingPlanPence);
  assert.equal(after.fullMonthAllowancePence, before.fullMonthAllowancePence);

  // Reaching the next slot's date is what moves it.
  const later = cashflowForMonth(hh, "2026-08", new Date("2026-08-16T12:00:00Z"));
  assert.equal(later.remainingPlanPence, 7000);
});

test("first working day is day 1 rolled forward, not a rule of its own", () => {
  assert.deepEqual(DUE_ROLLS, ["calendar", "nextWorking"]);
  // 2026-08-01 is a Saturday, so both spellings land on Monday the 3rd.
  const legacy = { id: "m-1", name: "Mortgage", amountPence: 1000, dueRoll: "firstWorking", dueDay: 1 };
  const same = { id: "m-2", name: "Mortgage", amountPence: 1000, dueRoll: "nextWorking", dueDay: 1 };
  assert.equal(effectiveDueDate(legacy, "2026-08"), "2026-08-03");
  assert.equal(effectiveDueDate(same, "2026-08"), "2026-08-03");
  assert.equal(monthlyDueLabel(legacy, "2026-08"), monthlyDueLabel(same, "2026-08"));
});

test("planned totals per month cover this month and the ones ahead", () => {
  const hh = {
    ...emptyHousehold(),
    oneOffs: [
      { id: "o-1", name: "MOT", month: "2026-08", estimatePence: 40000 },
      { id: "o-2", name: "Flights", month: "2026-10", estimatePence: 120000 },
      { id: "o-3", name: "Hotel", month: "2026-10", estimatePence: 80000 },
      { id: "o-4", name: "Ski hire", month: "2026-12", estimatePence: 30000 },
      { id: "o-5", name: "Gone by", month: "2026-05", estimatePence: 99900 },
    ],
  };
  assert.deepEqual(plannedMonthTotals(hh, "2026-08"), [
    { month: "2026-08", totalPence: 40000, count: 1 },
    { month: "2026-10", totalPence: 200000, count: 2 },
    { month: "2026-12", totalPence: 30000, count: 1 },
  ]);
  // Months already gone are not something to plan around.
  assert.equal(plannedMonthTotals(hh, "2026-08").some((row) => row.month === "2026-05"), false);
  assert.deepEqual(plannedMonthTotals(hh, "2026-11").map((row) => row.month), ["2026-12"]);
  assert.deepEqual(plannedMonthTotals({ ...emptyHousehold() }, "2026-08"), []);
});
