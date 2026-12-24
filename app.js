import { balanceFor, balanceText, formatMoney, parseMoneyToPence, resolveSplit, runningBalances, splitByPeople, splitExact, splitExpense } from "./calculations.js";
import { createGistStore, GistError, isDefiniteGitHubAuthRejection } from "./gist-store.js";
import {
  addMonths,
  addPendingRow,
  aniFromHousehold,
  assertWeeklyRuleAmount,
  clearPendingsForMonth,
  ANI_LIMIT_PENCE,
  cardsForMonth,
  coerceMonthKey,
  cashflowForMonth,
  currentUkTaxYear,
  defaultCategoriesForNewPayslip,
  donationGrossPence,
  keepPayslipFormRows,
  emptyHousehold,
  exceptionsForMonth,
  exceptionsOutsideMonth,
  householdHasData,
  setAsidesForMonth,
  setAsidesOutsideMonth,
  fromSavingsForMonth,
  fromSavingsOutsideMonth,
  exceptionsTotalPence,
  giftAidGrossPence,
  isCurrentMonth,
  jumpToCurrentMonthLabel,
  monthKey,
  monthLabel,
  monthName,
  monthlyDueLabel,
  monthliesOf,
  normalizeDueRoll,
  dueDayOf,
  normalizeWeeklyCadence,
  oneOffsForMonth,
  oneOffsOutsideMonth,
  oneOffPaidFrom,
  oneOffDueLabel,
  resolvedPayslipReading,
  payslipReadingSummary,
  outBreakdownForMonth,
  monthStatementRows,
  daysInMonthKey,
  perDiemTotalPence,
  perDiemDailyPence,
  perDiemSoFarPence,
  proRateDay,
  plannedMonthTotals,
  payslipAmountForCategory,
  masterPayslipCategories,
  payslipIsConfirmed,
  payslipNetPence,
  payslipNetAsReadPence,
  payslipIsNetOnly,
  payslipNeedsGross,
  payslipSaysNothing,
  canonicalPayslipCategoryLabel,
  migratePayslipCategoryKind,
  payslipCategoryDisplaySide,
  payslipCategoryOnTop,
  parsePayslipLineAmountInput,
  payslipParseCategoryLineAmount,
  payslipLineHasExplicitSign,
  payslipCategorySignIsFlipped,
  payslipCategorySupportsSignFlip,
  payslipCategorySide,
  payslipCategorySignedEffectPence,
  payslipNetCheck,
  payslipNetHints,
  payslipGrossPaidPence,
  payslipDeductionsPence,
  payslipNetReadings,
  payslipRecordLabels,
  payslipDerivedLandingMonth,
  payslipHasNonStandardLanding,
  payslipLandingHelperText,
  payslipMoneyLandsMonthForSave,
  payslipMonthsForNewSlip,
  previousPayslipForPerson,
  usedPayslipCategories,
  payslipFillFromPrevious,
  payslipWithFills,
  pendingListTotalPence,
  pendingsForMonth,
  potHistorySeries,
  potsNeedCurrentMonthLog,
  pensionHistoryRows,
  pensionLatest,
  pensionsTotalPence,
  pensionsWithValues,
  removePensionValue,
  setPensionValue,
  rememberPayslipCategories,
  unusedMasterPayslipCategories,
  upsertMonthSnapshot,
  PENSION_STATUSES,
  taxYearOptionsFor,
  toggleWeeklySlotTick,
  ukTaxYearFromDate,
  WEEKDAYS,
  WEEKLY_CADENCE_OPTIONS,
  weeklyCadenceLabel,
  weeklyRulesOf,
  weeklySlotsForMonth,
} from "./household.js";
import { readHomeSectionState, writeHomeSectionOpen } from "./home-sections.js";
import { createPersistQueue } from "./persist-queue.js";
import {
  createPersistentSession,
  dismissSafariHomeHint,
  requestPersistentStorage,
  shouldShowSafariHomeHint,
} from "./session.js";
import { emptyStore, parseStore } from "./store.js";
import { enhanceAllSheetSaves } from "./sheet-save.js";
import { lockBodyScroll, unlockBodyScroll } from "./sheet-body-lock.js";
import { SWIPE_DELETE_WIDTH, swipeAxis, swipeOffset, swipeShouldOpen } from "./swipe-row.js";
import {
  applyProposalLocationPick,
  applyUpdate,
  countContainersForPlace,
  countItemsForContainer,
  countItemsForPlace,
  consolidateInventory,
  dedupeInventoryLocations,
  deleteContainer,
  deletePlace,
  ensurePlace,
  ensureContainer,
  emptyInventory,
  parseInventory,
  applyPickId,
  finalizeInventoryProposal,
  findContainer,
  findExistingByName,
  findPlace,
  formatItemLocation,
  distinctPlaces,
  itemsInPlace,
  knownLocations,
  listPlaceNames,
  locationFilterOptions,
  moveContainerToPlace,
  renameContainerRecord,
  renamePlace,
  resolveLocationOnProposal,
  suggestContainersForInput,
  suggestPlacesForInput,
  locationNamesFromProposal,
  clearResolvedLocationFromProposal,
  proposalHadSpokenLocation,
  syncItemLocationFields,
  mergeInventories,
  duplicateDisplayMeta,
  mergeTwoItems,
  nearDuplicatePairs,
  normaliseItemKey,
  recordNotDuplicate,
  removeItem,
  restoreItem,
  searchItems,
  awayDisplayLabel,
  clearItemAway,
  daysUntilExpiry,
  itemExpiringSoon,
  itemIsAway,
  itemsAway,
  itemsExpiringSoon,
  itemsLent,
  inventoryValueTotals,
  shoppingList,
  splitSearchResults,
  strongNameMatchIds,
  STOCK_LABELS,
  STOCK_LEVELS,
  suggestItemNames,
  understandSearch,
  understandUpdate,
} from "./inventory.js";
import { createInventoryStore, createMemoryInventoryStore } from "./inventory-store.js";
import {
  compressImageFile,
  compressImageForScan,
  compressScanThumb,
  emptyMediaStore,
  INVENTORY_SCANS_FILENAME,
  mediaDataUrl,
} from "./inventory-media.js";
import { createMediaStore, createMemoryMediaStore } from "./inventory-media-store.js";
import { buildInsuranceReportHtml } from "./inventory-insurance-report.js";
import { readOfflineSnapshot, writeOfflineSnapshot } from "./inventory-offline-cache.js";
import { loadSemantic, onSemanticState, semanticScores, semanticState } from "./inventory-semantic.js";
import { listen, speechErrorMessage, speechSupported } from "./inventory-speech.js";
import {
  AI_MODEL_IDS,
  displayGeminiModel,
  INV_AI_STORAGE_KEY,
  photoScanEnabled,
  priceEstimatesEnabled,
  readAiSettings,
  smartUnderstandingAvailable,
  writeAiSettings,
} from "./inventory-ai-settings.js";
import { testInventoryAiKey, understandSearchSmart, understandUpdateSmart } from "./inventory-ai.js";
import { lookupUkPriceEstimate } from "./inventory-price-ai.js";
import {
  buildRunOutUpdate,
  runOutPriceToastMessage,
  shouldAutoFetchPriceOnRunOut,
} from "./inventory-run-out.js";
import {
  ESTIMATE_SOURCE_MANUAL,
  estimateNeedsRefresh,
  formatEstimateChip,
  formatEstimateDetail,
  formatGbp,
  parseGbpField,
  parsePriceEstimate,
  shoppingEstimateTotal,
} from "./inventory-price-estimate.js";
import { scanInventoryPhoto } from "./inventory-photo-scan-ai.js";
import {
  applyScanRowsToInventory,
  buildScanReviewRows,
  parseScanCorrectionInName,
  rowsFromFormData,
  scanNameParseHint,
  splitScanLocationGuess,
  validatePhotoScanPayload,
} from "./inventory-scan-review.js";
import { inventoryClickRoutedGlobally } from "./inventory-ui-actions.js";
import {
  buildRulesAddProposal,
  classifyInventoryIntent,
  polishRulesProposal,
  previewBoxForProposal,
  previewRoomForProposal,
} from "./inventory-intent.js";
import { emptyQuickUpdateState, INV_UNIFIED_PLACEHOLDER } from "./inventory-quick-update.js";

const LOCAL_KEY = "tab.personal.v1";
const INV_BROWSER_MIC_KEY = "tab.inventory.browserMic";
const SCREENS = ["home", "weeklies", "monthlies", "planned", "annual", "pots", "payslips", "ani", "giving", "more", "tabs", "inventory"];
const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const sessionStore = createPersistentSession({
  localStorage: window.localStorage,
  sessionStorage: window.sessionStorage,
});

let session = null;
let gist = null;
let store = emptyStore();
let gistId = null;
let screen = parseHash();
let modal = null;
let boot = { name: "loading" };
let sync = { name: "saved" };
let storeGeneration = 0;
let localImportOffered = false;
let localSession = false;
let viewMonth = monthKey();
let aniPersonId = null;
let aniTaxYear = null;
let payslipTaxYear = null;
let lastDeleted = null;
let swipeState = null;
let suppressClick = false;
let inventory = emptyInventory();
let inventoryState = { name: "idle" };
let inventoryClient = null;
let inventoryMedia = emptyMediaStore();
let mediaClient = null;
/** Photo-scan thumbnails: inventory-scans.json, separate from items and item photos. */
let scanMedia = emptyMediaStore();
let scanMediaClient = null;
let mediaSync = { name: "saved" };
let invSync = { name: "saved" };
let invGeneration = 0;
// The list view and its filter outlive a sheet, a re-render and an app
// switch: editing an item and coming back used to drop you on Everything.
const INV_VIEW_KEY = "tab.inventory.view.v1";
function readInventoryViewState() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(INV_VIEW_KEY) || "{}");
    return {
      view: raw.view === "shop" ? "shop" : "items",
      filter: typeof raw.filter === "string" ? raw.filter.slice(0, 120) : "",
    };
  } catch { return { view: "items", filter: "" }; }
}
function writeInventoryViewState() {
  try { sessionStorage.setItem(INV_VIEW_KEY, JSON.stringify({ view: inventoryView, filter: inventoryBrowse.filter || "" })); } catch { /* private mode */ }
}
const savedInventoryView = readInventoryViewState();
let inventoryView = savedInventoryView.view;
let inventoryBrowse = { filter: savedInventoryView.filter };
/** Where to put you back after an item sheet closes: that row, where it was. */
let inventoryReturnTo = null;
let inventoryDupUi = { open: false, scrollY: 0 };
let inventoryPriceBusy = false;
let inventoryRunOutBusy = false;
let invRowPhotoTargetId = null;

function parseLocationFilter(filter) {
  if (!filter) return { placeId: "", containerId: "", view: "" };
  const [kind, id] = String(filter).split(":");
  if (kind === "view" && id) return { placeId: "", containerId: "", view: id };
  if (kind === "place" && id) return { placeId: id, containerId: "", view: "" };
  if (kind === "container" && id) return { placeId: "", containerId: id, view: "" };
  return { placeId: "", containerId: "", view: "" };
}
let inventorySearch = { text: "", found: null };
let inventoryInlineUpdate = emptyQuickUpdateState();
let inlineProposeTicket = 0;

function invBrowserMicOn() {
  try { return localStorage.getItem(INV_BROWSER_MIC_KEY) === "1"; } catch { return false; }
}
let lastInventoryItemId = null;
let lastInventoryUndo = null;

const persistQueue = createPersistQueue({
  persist: () => persist(),
  debounceMs: 400,
});

const inventoryQueue = createPersistQueue({
  persist: () => persistInventory(),
  debounceMs: 300,
});

const mediaQueue = createPersistQueue({
  persist: () => persistMedia(),
  debounceMs: 400,
});

const scanMediaQueue = createPersistQueue({
  persist: () => persistScanMedia(),
  debounceMs: 600,
});

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, queryString] = raw.split("?");
  const query = queryString ? new URLSearchParams(queryString) : null;
  const match = path.match(/^friend\/([\w-]+)$/);
  if (match) return { name: "friend", friendId: match[1], query };
  const base = path.split("/")[0];
  if (SCREENS.includes(base)) return { name: base, query };
  return { name: "home", query };
}

function hashFor(next) {
  return next.name === "friend" ? `#/friend/${next.friendId}` : `#/${next.name}`;
}

function setScreen(next, replace = false) {
  screen = next;
  const hash = hashFor(next);
  if (location.hash === hash) {
    render();
    return;
  }
  if (replace) history.replaceState(null, "", hash);
  else history.pushState(null, "", hash);
  render();
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function household() {
  if (!store.household) store.household = emptyHousehold();
  return store.household;
}

function personById(id) {
  return household().people.find((person) => person.id === id);
}

function byId(id) { return store.friends.find((friend) => friend.id === id); }

function esc(value = "") {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

/** The days of the month on screen a rule's slots fall due, as "1st, 8th…". */
function dueDaysLabel(rule) {
  const days = weeklySlotsForMonth({ weeklyRules: [rule] }, viewMonth).map((slot) => slot.dueDay);
  return days.length ? days.map(ordinalDay).join(", ") : "no slots this month";
}

function ordinalDay(day) {
  const rest = day % 100;
  if (rest >= 11 && rest <= 13) return `${day}th`;
  return `${day}${["th", "st", "nd", "rd"][day % 10] || "th"}`;
}

function dateLabel(value) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function signedBalanceClass(pence) { return pence > 0 ? "positive" : pence < 0 ? "negative" : "neutral"; }

function moneyFieldValue(pence) {
  if (!pence) return "";
  return (pence / 100).toFixed(2).replace(/\.00$/, "");
}

function formatExtraPercent(result) {
  const ratio = Number(result?.extraSacrificeOfRemaining) || 0;
  if (ratio <= 0) return "";
  return ` (${(ratio * 100).toFixed(1)}% of remaining pay)`;
}

function parseMoneyAllowZero(value) {
  const input = String(value || "").trim();
  if (!input) return 0;
  return parseMoneyToPence(input);
}

function readLocalStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_KEY));
    if (saved?.version === 1 && Array.isArray(saved.friends) && Array.isArray(saved.transactions)) return saved;
  } catch { /* Ignore a leftover browser copy. */ }
  return null;
}

function clearLocalStore() {
  try { localStorage.removeItem(LOCAL_KEY); } catch { /* Private mode can refuse this. */ }
}

function openWithToken(token, login = "") {
  gist = createGistStore({ token });
  inventoryClient = createInventoryStore({ token });
  mediaClient = createMediaStore({ token });
  scanMediaClient = createMediaStore({ token, filename: INVENTORY_SCANS_FILENAME });
  session = { login, token };
}

async function bootApp() {
  boot = { name: "loading" };
  render();
  await requestPersistentStorage();
  const saved = await sessionStore.read();
  if (!saved) {
    boot = { name: "signed-out", showHomeScreenHint: shouldShowSafariHomeHint() };
    render();
    return;
  }
  try {
    openWithToken(saved.token, saved.login);
    const identity = await gist.identify();
    session.login = identity.login;
    await sessionStore.write({ token: saved.token, login: identity.login });
    const payload = await gist.read();
    store = payload.store;
    gistId = payload.gistId;
    boot = { name: "ready" };
    maybeOfferLocalImport();
    render();
    loadInventory();
    if (payload.oneOffsRewritten || payload.payslipsRewritten) persist().catch(() => {});
  } catch (error) {
    if (isDefiniteGitHubAuthRejection(error)) {
      await sessionStore.clear();
      session = null;
      gist = null;
      boot = { name: "signed-out", reason: "token", showHomeScreenHint: shouldShowSafariHomeHint() };
      render();
      return;
    }
    boot = { name: "error", message: error.message };
    render();
  }
}

function maybeOfferLocalImport() {
  if (localImportOffered) return;
  const leftover = readLocalStore();
  if (!leftover || leftover.friends.length + leftover.transactions.length === 0) {
    if (leftover) clearLocalStore();
    return;
  }
  localImportOffered = true;
  if (store.friends.length || store.transactions.length) return;
  modal = { kind: "import-local", leftover };
}

async function persist() {
  sync = { name: "saving" };
  updateSyncChip();
  const generation = storeGeneration;
  try {
    const payload = await gist.write(store, gistId);
    gistId = payload.gistId;
    if (storeGeneration === generation) store = payload.store;
    sync = { name: "saved" };
    updateSyncChip();
  } catch (error) {
    sync = { name: "error", message: error.message };
    updateSyncChip();
    throw error;
  }
}

/**
 * Modal saves flip in memory, close, and write to the gist in the background —
 * the same path ticks and table edits already take. Holding the form open on a
 * round trip made every add and edit feel slow. A write that fails shows on the
 * sync chip with a retry, and the queue keeps the change until it lands.
 */
async function withStoreUpdate(mutator) {
  const previous = structuredClone(store);
  try {
    mutator();
  } catch {
    store = previous;
    return false;
  }
  storeGeneration += 1;
  persistQueue.schedule();
  return true;
}

function applyLocal(mutator, { render: shouldRender = true } = {}) {
  persistQueue.applyLocal(() => {
    mutator();
    storeGeneration += 1;
  }, { render: shouldRender ? render : undefined });
}

function render() {
  const keepInvSearchFocus = boot.name === "ready" && screen.name === "inventory"
    && document.activeElement?.id === "inv-quick-said";
  const invInput = keepInvSearchFocus ? {
    value: document.activeElement.value,
    start: document.activeElement.selectionStart,
    end: document.activeElement.selectionEnd,
  } : null;
  if (boot.name === "loading") app.innerHTML = `<section class="busy"><p>Opening your household…</p></section>`;
  else if (boot.name === "error") app.innerHTML = errorScreen(boot.message, "Try again", "reload");
  else if (boot.name === "signed-out") app.innerHTML = signInScreen();
  else app.innerHTML = readyScreen();
  document.body.classList.toggle("inventory-screen", boot.name === "ready" && screen.name === "inventory");
  if (boot.name === "ready" && screen.name === "inventory") writeInventoryViewState();
  renderModal();
  if (!modal && inventoryReturnTo && boot.name === "ready" && screen.name === "inventory") returnToInventoryRow();
  if (boot.name === "ready" && screen.name === "inventory" && inventoryReady()) maybeLoadSemantic();
  requestAnimationFrame(() => {
    enhanceAllSheetSaves();
    if (invInput) {
      const input = document.querySelector("#inv-quick-said");
      if (input) {
        input.value = invInput.value;
        input.focus({ preventScroll: true });
        try { input.setSelectionRange(invInput.start, invInput.end); } catch { /* iOS */ }
      }
    }
  });
}

function readyScreen() {
  if (screen.name === "friend") return friendScreen(byId(screen.friendId));
  if (screen.name === "weeklies") return weekliesScreen();
  if (screen.name === "monthlies") return monthliesScreen();
  if (screen.name === "planned") return plannedScreen();
  if (screen.name === "annual") return annualScreen();
  if (screen.name === "pots") return potsScreen();
  if (screen.name === "payslips") return payslipsScreen();
  if (screen.name === "ani") return aniScreen();
  if (screen.name === "giving") return givingScreen();
  if (screen.name === "more") return moreScreen();
  if (screen.name === "tabs") return tabsScreen();
  if (screen.name === "inventory") return inventoryScreen();
  return cashflowScreen();
}

function updateSyncChip() {
  const chip = document.querySelector("[data-sync-chip]");
  if (chip) chip.outerHTML = syncChip();
}

function isLocalHost() {
  return location.hostname === "127.0.0.1" || location.hostname === "localhost";
}

/**
 * Status, not reassurance. "Saved to a private gist" took a row of its own on
 * every screen to say that nothing had happened; at rest the chip is a quiet
 * word in the top bar, and it only grows when there is something to say.
 */
function syncChip() {
  if (invSync.name === "error" && sync.name !== "error") {
    return `<button class="status-chip error" data-sync-chip data-action="retry-inventory-sync" type="button">${esc(invSync.message || "Could not save")}</button>`;
  }
  if (invSync.name === "saving" && sync.name !== "error") return `<span class="status-chip saving" data-sync-chip>Saving…</span>`;
  if (sync.name === "saving") return `<span class="status-chip saving" data-sync-chip>Saving…</span>`;
  if (sync.name === "error") {
    return `<button class="status-chip error" data-sync-chip data-action="retry-sync" type="button">${esc(sync.message || "Could not save")}</button>`;
  }
  if (localSession) return `<span class="status-chip quiet" data-sync-chip title="This session only. Nothing is written to a gist.">Local</span>`;
  return `<span class="status-chip quiet" data-sync-chip title="Saved to your private gist.">Saved</span>`;
}

function errorScreen(message, actionLabel, action) {
  return `<section class="shell gate">
    <header class="topbar"><span class="wordmark">TAB</span></header>
    <div class="intro"><h1>Couldn’t open the household.</h1><p class="lede">${esc(message)}</p></div>
    <button class="primary wide" data-action="${action}">${esc(actionLabel)}</button>
  </section>`;
}

function signInScreen() {
  const reason = boot.reason === "token"
    ? "That GitHub token was rejected. Create a new gist-only token and try again."
    : "";
  const homeHint = boot.showHomeScreenHint ? `<details class="gate-hint" open>
    <summary>Keep your token on iPhone</summary>
    <p class="helper">Safari tabs can forget sign-in after about a week. Open Tab from your <strong>Home Screen</strong> (Share → Add to Home Screen) so this phone remembers your token.</p>
    <button type="button" class="text-button" data-action="dismiss-home-hint">Got it</button>
  </details>` : "";
  return `<section class="shell gate">
    <header class="topbar"><span class="wordmark">TAB</span></header>
    <div class="intro"><p class="eyebrow">Private household</p><h1>One workbook. A private gist.</h1>
      <p class="lede">Cashflow, pots, payslips, the £100k childcare helper, giving, and friend tabs. This site is only the app. After a reset, paste the same token and the same household comes back.</p>
    </div>
    <div class="gate-card">
      ${reason ? `<p class="form-error">${esc(reason)}</p>` : ""}
      <form id="login-form">
        <label class="visually-hidden" for="github-user">GitHub user</label>
        <input id="github-user" name="username" value="tab" autocomplete="username" class="visually-hidden" />
        <label>GitHub token
          <input type="password" name="token" required autocomplete="current-password" spellcheck="false" />
        </label>
        <p class="helper">Use a fine-grained token with <strong>Gists: Read and write</strong> only. Tab stores it on this device only (never in your gist). A password manager can fill it too.</p>
        ${homeHint}
        <p class="form-error" id="form-error"></p>
        <button class="primary wide" type="submit">Sign in</button>
      </form>
      <a class="text-button token-link" href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noreferrer">Create a token on GitHub</a>
      ${isLocalHost() ? `<button class="secondary wide" type="button" form="" data-action="local-workbook">Open a local workbook</button><p class="helper">This machine only. Nothing is written to a gist or to localStorage. Close the tab and it is gone.</p>` : ""}
    </div>
  </section>`;
}

/**
 * Every room opened with an eyebrow, a title that mostly repeated it, and a
 * paragraph of documentation — read once, then noise on every visit after. One
 * title now, named the same as the room's tab so the header and the bar agree,
 * one short line, and the detail behind "How this works".
 */
function shell({ title, lede, help = "", extra = "", body, month = false, back = "" }) {
  return `<section class="shell app-shell">
    <header class="topbar">
      ${back ? `<button class="back" data-action="go" data-screen="${back}" aria-label="Back">‹</button>` : `<a class="wordmark" href="#/home" data-action="go" data-screen="home">TAB</a>`}
      ${back ? `<a class="wordmark" href="#/home" data-action="go" data-screen="home">TAB</a>` : `<span></span>`}
      ${syncChip()}
    </header>
    ${month ? monthSwitcher() : ""}
    ${title ? `<div class="intro compact">
      <h1>${esc(title)}</h1>
      ${lede ? `<p class="lede">${lede}</p>` : ""}
      ${help ? `<details class="room-help"><summary>How this works</summary><p>${help}</p></details>` : ""}
    </div>` : ""}
    ${extra}
    ${body}
    ${dock()}
  </section>`;
}

/**
 * Forward only. A month gone by is not something the tracker can act on: card
 * balances do not belong to a month the way the plan does, they are simply what
 * the cards say now. So Tab opens on this month, and ‹ is only ever the way
 * back from a month you walked forward into.
 */
function monthSwitcher() {
  const now = new Date();
  const jump = jumpToCurrentMonthLabel(viewMonth, now);
  const atThisMonth = viewMonth <= monthKey(now);
  return `<div class="month-switch">
    <button type="button" class="month-nav" data-action="month-prev" aria-label="Previous month"${atThisMonth ? " disabled" : ""}>‹</button>
    <div><strong>${esc(monthLabel(viewMonth))}</strong>${jump ? `<button type="button" class="text-button" data-action="month-now">${esc(jump)}</button>` : ""}</div>
    <button type="button" class="month-nav" data-action="month-next" aria-label="Next month">›</button>
  </div>`;
}

/**
 * Four destinations, one row. There were eleven across three rows, then five;
 * of those five, Weeklies and Monthlies are config that barely changes once it
 * is right, so they are places you visit now and then rather than places the
 * month runs through. Home, what is coming, and who owes what.
 */
const DOCK = [
  ["home", "Home"],
  ["planned", "Planned"],
  ["tabs", "Tabs"],
  ["inventory", "Inventory"],
];

/** The rooms More lists, with a line each saying what they are for. */
const MORE_ROOMS = [
  ["weeklies", "Weeklies", "The rules that make the slots you tick on Home"],
  ["monthlies", "Monthlies", "Standing bills, and the month's per diem"],
  ["annual", "Annual", "Renewals and once-a-year bills, saved monthly"],
  ["pots", "Pots", "What you hold, and your pensions over time"],
  ["payslips", "Payslips", "Net pay per person, per month"],
  ["ani", "£100k", "Adjusted net income against the childcare cliff"],
  ["giving", "Giving", "Donations and Gift Aid"],
];

function dockIsMore(name) {
  return MORE_ROOMS.some(([route]) => route === name) || name === "more";
}

function dock() {
  const item = (name, label, active) =>
    `<a class="dock-item${active ? " active" : ""}" href="#/${name}" data-action="go" data-screen="${name}">${label}</a>`;
  return `<nav class="dock" aria-label="App">
    ${DOCK.map(([name, label]) => item(name, label, screen.name === name || (name === "tabs" && screen.name === "friend"))).join("")}
    ${item("more", "More", dockIsMore(screen.name))}
  </nav>`;
}
function sectionHead(title, action, addLabel) {
  return `<div class="section-heading"><h2>${esc(title)}</h2>${action ? `<button class="text-button" type="button" data-action="${action}">${esc(addLabel)}</button>` : ""}</div>`;
}

function homeSectionState() {
  return readHomeSectionState(window.sessionStorage);
}

function homeAccordion(id, title, inner) {
  const open = homeSectionState()[id] === true;
  return `<details class="home-section" data-home-section="${esc(id)}" ${open ? "open" : ""}>
    <summary>${esc(title)}</summary>
    ${inner}
  </details>`;
}

function moneyControl({ id = "", name = "", pence = 0, value, extra = "", required = false, placeholder = "0.00" } = {}) {
  const shown = value != null ? value : moneyFieldValue(pence);
  return `<div class="money-input"><span class="money-prefix" aria-hidden="true">£</span><input${id ? ` id="${esc(id)}"` : ""}${name ? ` name="${esc(name)}"` : ""}${required ? " required" : ""} inputmode="decimal" value="${esc(shown)}" placeholder="${esc(placeholder)}" autocomplete="off"${extra ? ` ${extra}` : ""} /></div>`;
}

function lineRow({ edit, id, title, detail, detail2, amount, tickAction, ticked, tickLabel, tickId, removeAction, removeLabel = "Delete" }) {
  const doneClass = tickAction && ticked ? " line-done" : "";
  const inner = `${tickAction ? `<button class="tick${ticked ? " on" : ""}" type="button" data-action="${tickAction}" data-id="${esc(tickId || id)}" aria-pressed="${ticked ? "true" : "false"}" aria-label="${esc(tickLabel || (ticked ? "Done" : "Not done"))}"><span class="tick-box" aria-hidden="true">${ticked ? "✓" : ""}</span></button>` : ""}
    <button class="line-main" type="button" data-action="${edit}" data-id="${esc(id)}">
      <span class="line-copy"><strong>${esc(title)}</strong>${detail ? `<small>${esc(detail)}</small>` : ""}${detail2 ? `<small>${esc(detail2)}</small>` : ""}</span>
      <span class="line-amount">${amount}</span>
    </button>`;
  if (!removeAction) return `<article class="line${doneClass}">${inner}</article>`;
  return `<div class="swipe-row" data-swipe>
    <div class="swipe-row-actions">
      <button class="swipe-delete" type="button" data-action="${removeAction}" data-id="${esc(id)}">${esc(removeLabel)}</button>
    </div>
    <article class="line swipe-row-front${doneClass}">${inner}</article>
  </div>`;
}

function emptyLines(text, action, label) {
  return `<div class="empty-lines"><p>${esc(text)}</p>${action ? `<button class="text-button" type="button" data-action="${action}">${esc(label)}</button>` : ""}</div>`;
}


function moneyClass(pence) {
  return pence < 0 ? "negative" : "neutral";
}

/** Ahead is worth seeing as good news and behind as bad, so these two colour. */
function trackClass(pence, known = true) {
  if (!known) return "neutral";
  if (pence < 0) return "negative";
  if (pence > 0) return "positive";
  return "neutral";
}

/**
 * What is still to come is two kinds of money, and one row called "left to
 * spend" made them look like one. Weeklies and monthlies are expected to be
 * paid, so counting them as spending room says the month has more slack in it
 * than it has; the per diem is the half that is actually chosen day by day.
 */
function committedLabel(flow) {
  if (flow.committedToComePence < 0) return "Paid beyond the plan";
  return flow.monthPhase === "past" ? "Never came out" : "Still to be paid";
}

function committedAmount(flow) {
  return formatMoney(Math.abs(flow.committedToComePence));
}

function reserveLeftLabel(flow) {
  return flow.reserveLeftPence < 0 ? "Per diem overspent" : "Per diem left";
}

function reserveLeftAmount(flow) {
  return formatMoney(Math.abs(flow.reserveLeftPence));
}

/** A household with no per diem set has no spending money to talk about. */
function hasDayMoney(flow) {
  return flow.reserveTotalPence > 0;
}

function todayHeading(flow) {
  if (flow.monthPhase === "past") return "How it went";
  return `Where you are · day ${flow.dayOfMonth} of ${flow.daysInMonth}`;
}

function allowedLabel(flow) {
  return flow.monthPhase === "past" ? "The plan allowed" : "Plan allows by today";
}

function cardsNowLabel(flow) {
  return flow.monthPhase === "past" ? "Ended up on the cards" : "On the cards now";
}

/**
 * The headline is the answer to the question the month is actually asking, so
 * it says which question in words rather than leaving a bare total to read.
 */
function forecastEyebrow(flow) {
  const label = monthName(flow.month);
  if (flow.forecastSavingPence < 0) {
    if (flow.monthPhase === "past") return `${label} came up short by`;
    return `${label} is heading for a shortfall of`;
  }
  if (flow.monthPhase === "past") return `${label} saved`;
  if (flow.monthPhase === "future") return `${label} plans to save`;
  // "On track" is a claim about the plan, not about the sign of the number. A
  // month £1,229 above what the plan allows is still saving, but it is not on
  // track, and saying so over a green figure read as everything being fine.
  if (flow.cardCheckKnown && flow.overUnderPence < 0) return `${label} is set to save`;
  return `${label} is on track to save`;
}

/**
 * Where today stands, as a chip rather than a clause. The position was buried
 * three sentences into a paragraph that then repeated the same figure twice,
 * so the one thing worth seeing first was the last thing read.
 *
 * Mid-month this is either "on plan" or an overspend, and that is the honest
 * pair: money already gone beyond the plan is real today, while spending the
 * plan expects and has not seen yet is late rather than saved. An underspend
 * belongs to a month that has finished.
 */
function positionChip(flow) {
  if (flow.monthPhase === "future") return { label: "Not started", tone: "neutral" };
  if (!flow.cardCheckKnown) return { label: "No card balance yet", tone: "neutral" };
  const past = flow.monthPhase === "past";
  if (flow.overUnderPence < 0) {
    return { label: `${formatMoney(-flow.overUnderPence)} over plan`, tone: "negative" };
  }
  if (flow.overUnderPence > 0) {
    return { label: `${formatMoney(flow.overUnderPence)} under plan`, tone: "positive" };
  }
  return { label: past ? "Finished on plan" : "On plan", tone: "neutral" };
}

function forecastAmount(flow) {
  return formatMoney(Math.abs(flow.forecastSavingPence));
}

function daysLeftPhrase(flow) {
  if (flow.daysLeft <= 0) return "Last day";
  if (flow.daysLeft === 1) return "1 day left";
  return `${flow.daysLeft} days left`;
}

/**
 * The one sentence Home exists for: how today stands against the plan, how much
 * of the plan is still there to spend, and what the month ends up saving if the
 * rest of it goes to plan.
 */
function positionSummary(flow) {
  const label = monthName(flow.month);
  const forecast = formatMoney(flow.forecastSavingPence);
  const planned = formatMoney(flow.savingsPence);
  // A month that has not started has no balance yet by definition, so it is
  // answered as "not started" rather than as a card waiting to be filled in.
  // "Saves -£7,036.67" is not a sentence anyone reads twice. A plan that does
  // not balance is short, and says so.
  const onThePlan = flow.savingsPence < 0
    ? `is ${formatMoney(-flow.savingsPence)} short`
    : `saves ${planned}`;
  if (flow.monthPhase === "future") {
    return `${label} has not started. On the plan it ${onThePlan}.`;
  }
  if (!flow.cardCheckKnown) {
    const names = flow.cardsMissingSnapshot.map((card) => card.name).join(", ");
    return `No ${label} balance on ${names}, so there is nothing to measure today against yet. On the plan alone ${label} ${onThePlan}.`;
  }
  // How far over or under is on the chip now, so the sentence says the thing
  // the chip cannot: what is left to come, and what to do about it.
  if (flow.monthPhase === "past") {
    return `Against a plan that ${onThePlan}, ${label} came in at ${forecast}.`;
  }
  const lever = hasDayMoney(flow) && flow.reserveLeftPence > 0;
  const close = nothingLeftToCome(flow)
    ? `Nothing more is due, so ${label} lands on ${forecast}.`
    : lever
      ? `Hold that and ${label} lands on ${forecast}.`
      : `If that is all that lands, ${label} saves ${forecast}.`;
  return `${stillToComeSentence(flow)} ${close}`;
}

function nothingLeftToCome(flow) {
  return flow.committedToComePence <= 0 && (!hasDayMoney(flow) || flow.reserveLeftPence <= 0);
}

/**
 * The middle sentence, and the point of the whole screen: the weeklies and
 * monthlies still to come are going to be paid whatever happens, so the only
 * figure worth acting on is the day money left. Saying "keep the rest under
 * £496.77" put the two together and made a committed bill look like room.
 */
function stillToComeSentence(flow) {
  const committed = flow.committedToComePence > 0
    ? `${formatMoney(flow.committedToComePence)} of weeklies and monthlies is still expected to be paid`
    : "";
  if (!hasDayMoney(flow)) {
    return committed ? `${committed[0].toUpperCase()}${committed.slice(1)}.` : "Everything planned has been paid.";
  }
  const perDay = flow.daysLeft > 0 && flow.perDayReserveLeftPence > 0
    ? ` (about ${formatMoney(flow.perDayReserveLeftPence)} a day)`
    : "";
  const day = flow.reserveLeftPence > 0
    ? `the ${formatMoney(flow.reserveLeftPence)} of per diem left${perDay} is the part you choose`
    : flow.reserveLeftPence < 0
      ? `the per diem is ${formatMoney(-flow.reserveLeftPence)} overspent already`
      : `the day money for the month is gone`;
  if (!committed) return `Everything planned has been paid, and ${day}.`;
  return `${committed[0].toUpperCase()}${committed.slice(1)}; ${day}.`;
}

/**
 * What makes up "the plan allows by today", so both sides of the check can be
 * trusted, and where the cards land if the rest of the month goes to plan.
 */
function statementNote(flow) {
  if (!flow.cardCheckKnown) {
    const names = flow.cardsMissingSnapshot.map((card) => card.name).join(", ");
    return `Add a card balance for ${monthName(flow.month)} on ${names} to turn the check on.`;
  }
  const parts = [];
  if (flow.reserveSpentPence) {
    parts.push(`${formatMoney(flow.reserveSpentPence)} of the ${formatMoney(flow.reserveTotalPence)} per diem (${flow.dayOfMonth}/${flow.daysInMonth} of the way through)`);
  }
  if (flow.dueWeeklyPence) {
    parts.push(`${formatMoney(flow.dueWeeklyPence)} of weekly slots the month has reached`);
  }
  if (flow.exceptionsPence) parts.push(`${formatMoney(flow.exceptionsPence)} of exceptions`);
  const listed = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
  // A set-aside is the one thing that comes off the allowance, so it is said
  // separately rather than buried in a list of what makes it up.
  const held = flow.setAsidePence
    ? `${formatMoney(flow.setAsidePence)} is held back and comes off it.`
    : "";
  const made = [parts.length ? `The allowance includes ${listed}.` : "", held].filter(Boolean).join(" ");
  if (flow.monthPhase !== "current" || flow.remainingPlanPence <= 0) return made;
  const lands = `Spend the rest of the plan and the cards finish ${monthName(flow.month)} at ${formatMoney(flow.forecastCardsPence)}.`;
  // Money moved in from savings is not money earned, so a total that leans on
  // one says so rather than reading as a month that simply went well.
  const drawn = flow.extraFromSavingsPence
    ? ` ${formatMoney(flow.extraFromSavingsPence)} of the total came in from savings.`
    : "";
  return `${made ? `${made} ` : ""}${lands}${drawn}`;
}

/**
 * The month in the shape the household is actually read in: the source
 * spreadsheet's Main Table, one row per category across its three columns.
 * A rearrangement of the same figures was harder to trust than the layout
 * they have been read in for years, so Home shows that layout instead.
 */
function statementRow(row) {
  return `<div class="statement-line${row.aside ? " aside" : ""}">
    <span class="statement-cell name">${esc(row.label)}${row.note ? `<small>${esc(row.note)}</small>` : ""}</span>
    ${statementCell(row.flowPence, row.flowPence < 0 ? " negative" : "")}
    ${statementCell(row.allowedPence, row.allowedPence < 0 ? " negative" : "")}
    ${statementCell(row.cardPence)}
  </div>`;
}

function statementCell(pence, extra = "") {
  return pence == null || pence === 0
    ? `<span class="statement-cell empty">—</span>`
    : `<span class="statement-cell${extra}">${formatMoney(pence)}</span>`;
}

function statementSection(flow) {
  const table = monthStatementRows(household(), viewMonth, new Date());
  // The check belongs in the month column, signed, because it is a term in the
  // sum rather than a note beside it: the column runs Income to Total savings
  // and adds up on the way down. It sits directly under what the cards actually
  // say because that is what it measures: the plan against where the cards are
  // going to end up, not against an allowance the calendar has handed out.
  const checkName = table.overUnderPence < 0
    ? { label: "Overspend", note: "on the cards, past the plan" }
    : table.overUnderPence > 0
      ? { label: "Underspend", note: "the month never spent" }
      : { label: "On budget", note: "nothing unaccounted for" };
  const check = table.cardCheckKnown
    ? `<div class="statement-line check">
        <span class="statement-cell name">${esc(checkName.label)}<small>${esc(checkName.note)}</small></span>
        <span class="statement-cell ${trackClass(table.overUnderPence)}">${formatMoney(table.overUnderPence)}</span>
        <span class="statement-cell empty">—</span>
        <span class="statement-cell empty">—</span>
      </div>`
    : "";
  return `<section class="statement" aria-label="Month statement" data-statement>
        <div class="statement-hero">
          <p class="statement-eyebrow" data-statement-eyebrow>${esc(forecastEyebrow(flow))}</p>
          <strong class="${trackClass(flow.forecastSavingPence)}" data-statement-forecast>${forecastAmount(flow)}</strong>
          <p class="statement-chips" data-statement-chips>
            <span class="chip ${positionChip(flow).tone}">${esc(positionChip(flow).label)}</span>
            ${flow.monthPhase === "current" ? `<span class="chip quiet">${esc(daysLeftPhrase(flow))}</span>` : ""}
          </p>
          <p class="statement-summary" data-statement-summary>${esc(positionSummary(flow))}</p>
        </div>
        <div class="statement-table" data-statement-table>
          <div class="statement-line head">
            <span class="statement-cell name">${esc(table.monthPhase === "future" ? "Not started" : `Day ${table.dayOfMonth} of ${table.daysInMonth}`)}</span>
            <span class="statement-cell">The month</span>
            <span class="statement-cell">Allowed</span>
            <span class="statement-cell">On cards</span>
          </div>
          ${table.rows.map(statementRow).join("")}
          <div class="statement-line total">
            <span class="statement-cell name">The plan saves</span>
            <span class="statement-cell ${moneyClass(table.savingsPence)}">${formatMoney(table.savingsPence)}</span>
            <span class="statement-cell">${formatMoney(table.allowedPence)}</span>
            <span class="statement-cell">${formatMoney(table.onCardsPence)}</span>
          </div>
          <div class="statement-line caption">
            <span class="statement-cell name">What the cards actually say</span>
          </div>
          ${table.actualRows.map(statementRow).join("")}
          ${check}
          <div class="statement-line grand">
            <span class="statement-cell name">Ends up saving</span>
            <span class="statement-cell ${trackClass(table.totalSavingsPence)}">${formatMoney(table.totalSavingsPence)}</span>
            <span class="statement-cell empty">—</span>
            <span class="statement-cell empty">—</span>
          </div>
        </div>
        <p class="statement-note" data-statement-note>${esc(statementNote(flow))}</p>
      </section>`;
}

/**
 * Card balances, pending rows and exception amounts are typed into inputs that
 * stay on screen, and a full render would take the caret with it. The statement
 * holds no inputs of its own, so it is re-rendered whole rather than patched
 * cell by cell — one source of truth for the markup, and no hook to go stale.
 */
function refreshStatement() {
  const section = document.querySelector("[data-statement]");
  if (!section) return;
  const flow = cashflowForMonth(household(), viewMonth, new Date());
  section.outerHTML = statementSection(flow);
}

/**
 * The statement's two Out halves, itemised. Every figure on Home should be
 * walkable back to the lines that make it, so a total that looks too good can
 * be checked against the rows rather than taken on trust.
 */
function breakdownRow(item) {
  const detail = item.count
    ? `${item.count} × ${formatMoney(item.eachPence)}`
    : item.dailyPence ? `${formatMoney(item.dailyPence)} a day` : item.detail;
  return `<p><span>${esc(item.name)}${detail ? ` <small>${esc(detail)}</small>` : ""}</span><strong>${formatMoney(item.amountPence)}</strong></p>`;
}

function breakdownHalf(title, rows, totalPence, note) {
  return `<div class="breakdown-half">
    <h3>${esc(title)}<strong>${formatMoney(totalPence)}</strong></h3>
    ${rows.length ? rows.map(breakdownRow).join("") : `<p class="helper">Nothing here yet.</p>`}
    ${note ? `<p class="helper">${esc(note)}</p>` : ""}
  </div>`;
}

function breakdownSection(flow, breakdown) {
  return `<div class="breakdown">
    <p class="helper">In ${formatMoney(flow.incomePence)} less everything below is the planned saving of ${formatMoney(flow.savingsPence)}. Every line the month expects to pay is here, once.</p>
    ${breakdownHalf("Out of the bank", breakdown.cash, breakdown.cashTotalPence, "Cash monthlies and the monthly share of the annual bills. None of this touches the cards.")}
    ${breakdownHalf("On to the cards", breakdown.card, breakdown.cardTotalPence, "Card monthlies on their due date, every weekly slot, this month's planned, and the per diem — all of it expected on a card by month end.")}
  </div>`;
}

function cashflowScreen() {
  const hh = household();
  const now = new Date();
  const flow = cashflowForMonth(hh, viewMonth, now);
  const period = monthLabel(viewMonth);
  const weeklySlots = flow.weeklySlots || weeklySlotsForMonth(hh, viewMonth);
  const cards = cardsForMonth(hh, viewMonth, now);
  const pendingRows = flow.pendingRows || pendingsForMonth(hh, viewMonth, now);
  const planned = plannedForViewedMonth(hh);
  const exceptions = exceptionsForMonth(hh, viewMonth);
  const otherExceptionCount = exceptionsOutsideMonth(hh, viewMonth).length;
  const setAsides = setAsidesForMonth(hh, viewMonth);
  const otherSetAsideCount = setAsidesOutsideMonth(hh, viewMonth).length;
  const fromSavings = fromSavingsForMonth(hh, viewMonth);
  const otherFromSavingsCount = fromSavingsOutsideMonth(hh, viewMonth).length;
  const otherPlannedCount = oneOffsOutsideMonth(hh, viewMonth).length;
  const incomeLines = flow.incomeLines || [];

  // A household with nothing in it produced a full statement of em-dashes under
  // "on track to save £0.00", which is a confident answer to a question nobody
  // has asked yet. Say what the month needs instead.
  if (!householdHasData(hh)) {
    return shell({
      title: "Home.",
      lede: "Nothing in the household yet.",
      month: true,
      body: `
        <section class="block">
          ${sectionHead("Start here")}
          <p class="helper">Three things make a month. Add them in any order and Home fills itself in.</p>
          ${lineRow({ edit: "add-payslip", id: "start-payslip", title: "A payslip", detail: "Net pay that lands this month is the month's income", amount: `<span class="line-chevron" aria-hidden="true">›</span>` })}
          ${lineRow({ edit: "add-monthly", id: "start-monthly", title: "Your standing bills", detail: "Mortgage, council tax, subscriptions — cash or card", amount: `<span class="line-chevron" aria-hidden="true">›</span>` })}
          ${lineRow({ edit: "edit-per-diem", id: "start-perdiem", title: "The per diem", detail: "The month's spending money, as one figure", amount: `<span class="line-chevron" aria-hidden="true">›</span>` })}
        </section>
      `,
    });
  }

  return shell({
    title: "",
    month: true,
    extra: statementSection(flow),
    body: `
      ${homeAccordion("breakdown", "How this adds up", breakdownSection(flow, outBreakdownForMonth(hh, viewMonth, now)))}
      ${homeAccordion("income", "Income", `
        ${incomeLines.length ? incomeLines.map((line) => lineRow({
          edit: "edit-payslip",
          id: line.id,
          title: line.personName || "Payslip",
          detail: line.forecast ? "Forecast" : "Lands this month",
          amount: formatMoney(line.amountPence),
        })).join("") : `<p class="helper">Payslips that land in ${esc(period)} make In.</p>`}
        <button class="primary home-add-payslip" type="button" data-action="add-payslip">Add payslip</button>
      `)}
      ${homeAccordion("cards", "Cards", `
        ${cards.length ? cards.map(homeCardRow).join("") : `<p class="helper">Add each card and keep the balance here.</p>`}
        <form class="home-add-card" id="home-card-form">
          <label class="visually-hidden" for="home-card-name">Card name</label>
          <input id="home-card-name" name="home-card-name" maxlength="80" placeholder="Card name" autocomplete="off" />
          <label class="visually-hidden" for="home-card-balance">Balance</label>
          ${moneyControl({ id: "home-card-balance", name: "home-card-balance" })}
          <button class="text-button" type="submit">Add card</button>
        </form>
      `)}
      ${homeAccordion("pending", "Pending", `
        <p class="helper">Amounts from the statement. Total <strong data-pending-total>${formatMoney(pendingListTotalPence(pendingRows))}</strong>.${flow.cardPendingPence ? ` A further <strong>${formatMoney(flow.cardPendingPence)}</strong> is typed as pending on the cards themselves, and both count. Keep each amount in one place only.` : ""}</p>
        <div class="pending-table" role="table" aria-label="Pending amounts">
          <div class="pending-head" role="row">
            <span role="columnheader">Amount</span>
            <span role="columnheader">Note</span>
          </div>
          ${pendingRows.map(pendingTableRow).join("")}
        </div>
        <div class="home-section-actions">
          <button class="text-button" type="button" data-action="add-pending-row">Add a row</button>
          <button class="text-button" type="button" data-action="clear-pending">Clear all</button>
        </div>
      `)}
      ${homeAccordion("exceptions", `Exceptions · ${period}`, `
        <p class="helper">Spending that came from another pot. The card is allowed to be this much higher, and it does not change Savings.</p>
        ${exceptions.length ? exceptions.map((item) => lineRow({
          edit: "edit-exception",
          id: item.id,
          title: item.name,
          detail: `Not from the normal amount`,
          amount: formatMoney(item.amountPence),
          removeAction: "remove-exception",
          removeLabel: "Delete",
        })).join("") : `<p class="helper">No exceptions in ${esc(period)}.</p>`}
        ${otherExceptionCount ? `<p class="helper">${otherExceptionCount} exception${otherExceptionCount === 1 ? "" : "s"} in other months.</p>` : ""}
        <button class="text-button" type="button" data-action="add-exception">Add an exception</button>
      `)}
      ${homeAccordion("fromsavings", `From savings · ${period}`, `
        <p class="helper">Money drawn in from savings to cover the month. Every exception is already money out of another pot, so ${exceptions.length ? `the ${formatMoney(exceptionsTotalPence(hh, viewMonth))} of exceptions is` : "any exception is"} carried here on its own. Add to it when the month needs more than the pay covers.</p>
        ${fromSavings.length ? fromSavings.map((item) => lineRow({
          edit: "edit-fromsavings",
          id: item.id,
          title: item.name,
          detail: "Drawn in on top of the exceptions",
          amount: formatMoney(item.amountPence),
          removeAction: "remove-fromsavings",
          removeLabel: "Delete",
        })).join("") : `<p class="helper">Nothing extra drawn in for ${esc(period)}.</p>`}
        ${otherFromSavingsCount ? `<p class="helper">${otherFromSavingsCount} in other months.</p>` : ""}
        <button class="text-button" type="button" data-action="add-fromsavings">Draw in from savings</button>
      `)}
      ${homeAccordion("setasides", `Don't spend this · ${period}`, `
        <p class="helper">Money you have decided not to spend. The cards are allowed to carry this much less, so holding it is what turns it into a saving. It does not change the plan or what you are owed.</p>
        ${setAsides.length ? setAsides.map((item) => lineRow({
          edit: "edit-setaside",
          id: item.id,
          title: item.name,
          detail: "Kept off the cards",
          amount: formatMoney(item.amountPence),
          removeAction: "remove-setaside",
          removeLabel: "Delete",
        })).join("") : `<p class="helper">Nothing held back in ${esc(period)}.</p>`}
        ${otherSetAsideCount ? `<p class="helper">${otherSetAsideCount} in other months.</p>` : ""}
        <button class="text-button" type="button" data-action="add-setaside">Hold something back</button>
      `)}
      ${homeAccordion("weeklies", "Weeklies", `
        ${weeklySlots.length ? weeklySlots.map((slot) => lineRow({
          edit: slot.adHoc ? "edit-weekly-extra" : "edit-weekly-rule",
          id: slot.adHoc ? slot.extraId : slot.ruleId,
          title: slot.name,
          detail: slot.adHoc
            ? `Extra in ${period}`
            : `${slot.date ? dateLabel(slot.date) : `Due the ${ordinalDay(slot.dueDay)}`}${slot.dueDay <= flow.dayOfMonth ? "" : " · not yet allowed"}`,
          amount: formatMoney(slot.amountPence),
          tickAction: "tick-weekly-slot",
          tickId: slot.id,
          ticked: slot.ticked,
          tickLabel: slot.ticked ? `Happened in ${period}` : `Not yet in ${period}`,
          ...(slot.adHoc ? { removeAction: "remove-weekly-extra", removeLabel: "Delete" } : {}),
        })).join("") : emptyLines(`Rules live under Weeklies. ${period} gets one slot per weekday in that month.`, "go-weeklies", "Open Weeklies")}
        <div class="home-section-actions">
          <button class="text-button" type="button" data-action="go-weeklies">Rules</button>
          <button class="text-button" type="button" data-action="add-weekly-extra">Add extra this month</button>
        </div>
      `)}
      ${homeAccordion("planned", `Planned · ${period}`, `
        ${planned.length ? planned.map((item) => lineRow({
          edit: "edit-oneoff",
          id: item.id,
          title: item.name,
          detail: `${oneOffPaidFrom(item) === "cash" ? "Cash" : oneOffDueLabel(item).replace("Planned", "Card")} · ${item.purchased ? "Bought" : "not bought yet"}`,
          amount: formatMoney(item.estimatePence),
          tickAction: "toggle-oneoff",
          ticked: item.purchased,
          tickLabel: item.purchased ? "Purchased" : "Not purchased",
          removeAction: "remove-oneoff",
          removeLabel: "Delete",
        })).join("") : homePlannedEmpty(period, otherPlannedCount)}
        <button class="text-button" type="button" data-action="add-oneoff">Add</button>
      `)}
    `,
  });
}

function homeCardRow(item) {
  const period = monthLabel(viewMonth);
  return `<article class="card-balance-row">
    <button class="line-main" type="button" data-action="edit-card" data-id="${esc(item.id)}">
      <span class="line-copy"><strong>${esc(item.name)}</strong>
        <small>${item.missingSnapshot ? `No snapshot for ${period}` : `Balance · ${period}`}</small>
      </span>
    </button>
    <label class="visually-hidden" for="card-balance-${esc(item.id)}">Balance for ${esc(item.name)}</label>
    ${moneyControl({ id: `card-balance-${item.id}`, pence: item.balancePence, extra: `data-action="card-balance" data-id="${esc(item.id)}"` })}
  </article>`;
}

function pendingTableRow(item) {
  return `<div class="swipe-row" data-swipe>
    <div class="swipe-row-actions">
      <button class="swipe-delete" type="button" data-action="remove-pending-row" data-id="${esc(item.id)}">Delete</button>
    </div>
    <div class="pending-row swipe-row-front" role="row" data-pending-id="${esc(item.id)}">
      ${moneyControl({ pence: item.amountPence, value: signedFieldValue(item.amountPence), extra: `data-action="pending-amount" data-id="${esc(item.id)}"`, placeholder: "0.00 or -0.00" })}
      <input data-action="pending-note" data-id="${esc(item.id)}" maxlength="80" value="${esc(item.note || "")}" placeholder="Note" autocomplete="off" />
    </div>
  </div>`;
}

function sumTicked(slots) {
  return slots.filter((slot) => slot.ticked).reduce((total, slot) => total + slot.amountPence, 0);
}

function sumAll(slots) {
  return slots.reduce((total, slot) => total + slot.amountPence, 0);
}

function weekliesScreen() {
  const hh = household();
  const period = monthLabel(viewMonth);
  const slots = weeklySlotsForMonth(hh, viewMonth);
  return shell({
    title: "Weeklies.",
    lede: "The rules that make the slots. Tick the slots on Home.",
    help: "Enter a food shop once — every week on a chosen weekday, so four Tuesdays in the month on screen means four slots. Each slot falls due on its own date, and the cards are allowed to be carrying it from that day whether or not it has been ticked. A rule set to N times a month spreads its slots evenly across the month instead.",
    month: true,
    body: `
      <section class="block">
        ${sectionHead("Rules", "add-weekly-rule", "Add")}
        ${weeklyRulesOf(hh).length ? weeklyRulesOf(hh).map((rule) => lineRow({
          edit: "edit-weekly-rule",
          id: rule.id,
          title: rule.name,
          // The date is what allows a slot on the cards now, so a rule says
          // which days of the month on screen it lands on.
          detail: `${weeklyCadenceLabel(rule)} · ${dueDaysLabel(rule)}`,
          amount: formatMoney(rule.amountPence),
          removeAction: "remove-weekly-rule",
          removeLabel: "Delete",
        })).join("") : emptyLines("Food shop every week on Tuesday. Amazon every week on Friday. Cat litter once a month.", "add-weekly-rule", "Add a weekly rule")}
      </section>
      <section class="block">
        ${sectionHead(`${period}`, "go-home", "Tick on Home")}
        <p class="helper">${slots.length
          ? `${slots.filter((slot) => slot.ticked).length} of ${slots.length} slots ticked, ${formatMoney(sumTicked(slots))} of ${formatMoney(sumAll(slots))}. Ticking happens on Home, so it is in one place only.`
          : `No slots in ${esc(period)} yet. Add a rule above.`}</p>
      </section>
    `,
  });
}

function monthliesScreen() {
  const hh = household();
  const items = monthliesOf(hh);
  const perDiemPence = perDiemTotalPence(hh);
  const dailyPence = perDiemDailyPence(hh, viewMonth);
  return shell({
    title: "Monthlies.",
    lede: "Standing bills, and the month's spending money.",
    help: "Name, amount, and due day, on the calendar day or rolled to the next working day. These are config — they are not ticked. Cash lines and card lines both count in Out for the whole month on screen. Cash lines do not move the card allowance. Card lines do, on the due date.",
    month: true,
    body: `
      <section class="block">
        ${sectionHead("Monthlies", "add-monthly", "Add")}
        ${items.length ? items.map((item) => lineRow({
          edit: "edit-monthly",
          id: item.id,
          title: item.name,
          detail: `${item.paidFrom === "cash" ? "Cash" : "Card"} · ${monthlyDueLabel(item, viewMonth)}`,
          amount: formatMoney(item.amountPence),
          removeAction: "remove-monthly",
          removeLabel: "Delete",
        })).join("") : emptyLines("Phone on the 21st. Mortgage on the 1st. Due date only — no ticks.", "add-monthly", "Add a monthly")}
      </section>
      <section class="block">
        ${sectionHead("Per diem", "edit-per-diem", perDiemPence ? "Change" : "Set")}
        <p class="helper">The month's spending money as one figure. It is divided by the ${daysInMonthKey(viewMonth)} days in ${esc(monthName(viewMonth))} to give a daily rate, and the days gone by decide how much of it the cards are allowed to carry so far.</p>
        ${perDiemPence ? lineRow({
          edit: "edit-per-diem",
          id: "per-diem",
          title: `${formatMoney(perDiemPence)} a month`,
          detail: `${formatMoney(dailyPence)} a day · ${formatMoney(perDiemSoFarPence(hh, viewMonth))} allowed by day ${proRateDay(viewMonth)}`,
          amount: formatMoney(perDiemPence),
        }) : emptyLines("No per diem set. Put the whole month's spending money in and the app spreads it over the days.", "edit-per-diem", "Set the per diem")}
      </section>
    `,
  });
}

function plannedForViewedMonth(hh = household()) {
  return [...oneOffsForMonth(hh, viewMonth)].sort((a, b) => a.name.localeCompare(b.name));
}

function homePlannedEmpty(period, otherCount) {
  const empty = emptyLines(`Nothing planned for ${period}.`);
  if (!otherCount) return empty;
  return `${empty}<p class="helper"><button class="text-button" type="button" data-action="go-planned">${otherCount} planned in other months</button></p>`;
}

function plannedScreen() {
  const hh = household();
  const thisMonth = plannedForViewedMonth(hh);
  return shell({
    title: "Planned.",
    lede: `One-offs for ${monthLabel(viewMonth)} and the months ahead.`,
    help: "A planned one-off is planned for a month rather than for a day of it, so the whole month is when it may be bought: it is in Out, and allowed on the cards, from the first. Ticking it records that it has landed.",
    month: true,
    body: `
      <section class="block">
        ${sectionHead(monthLabel(viewMonth), "add-oneoff", "Add")}
        ${thisMonth.length ? thisMonth.map(oneOffRow).join("") : emptyLines(`Nothing planned for ${monthLabel(viewMonth)}.`)}
      </section>
      ${plannedByMonthTable(hh)}
    `,
  });
}

/**
 * What each month ahead is carrying, so a month quietly filling up with plans
 * is visible before it arrives rather than when it lands in Out.
 */
function plannedByMonthTable(hh) {
  const rows = plannedMonthTotals(hh, monthKey());
  if (!rows.length) return "";
  const most = Math.max(...rows.map((row) => row.totalPence));
  return `<section class="block">
    ${sectionHead("Every month ahead")}
    <p class="helper">Tap a month to open it. Its items are listed at the top.</p>
    <div class="planned-months">
      ${rows.map((row) => `<div class="planned-month${row.month === viewMonth ? " on" : ""}">
        <button class="planned-month-main" type="button" data-action="go-month" data-month="${esc(row.month)}">
          <span class="planned-month-name">${esc(monthLabel(row.month))}</span>
          <span class="planned-month-count">${row.count} item${row.count === 1 ? "" : "s"}</span>
        </button>
        <span class="planned-month-bar" aria-hidden="true"><i style="width:${most > 0 ? Math.round((row.totalPence / most) * 100) : 0}%"></i></span>
        <strong class="planned-month-total">${formatMoney(row.totalPence)}</strong>
      </div>`).join("")}
    </div>
  </section>`;
}

function oneOffRow(item) {
  return lineRow({
    edit: "edit-oneoff",
    id: item.id,
    title: item.name,
    // The section heading is already the month, so the row says the things the
    // heading cannot: which side it comes out of, and whether it has landed.
    detail: `${oneOffPaidFrom(item) === "cash" ? "Cash" : oneOffDueLabel(item).replace("Planned", "Card")} · ${item.purchased ? "Bought" : "not bought yet"}`,
    amount: formatMoney(item.estimatePence),
    tickAction: "toggle-oneoff",
    ticked: item.purchased,
    tickLabel: item.purchased ? "Purchased" : "Not purchased",
    removeAction: "remove-oneoff",
    removeLabel: "Delete",
  });
}

function annualBillMeta(item) {
  const parts = [item.supplier, item.policyNumber].map((value) => String(value || "").trim()).filter(Boolean);
  return parts.join(" · ");
}

function annualScreen() {
  const items = household().annualBills;
  const reserve = items.length ? Math.round(items.reduce((sum, item) => sum + item.amountPence, 0) / 12) : 0;
  const monthName = (month) => new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date(2026, month - 1, 1));
  return shell({
    title: "Annual.",
    lede: "Once-a-year bills, saved for monthly.",
    help: "Renewals and once-a-year bills. Home carries the total divided by 12 as a cash line in Out every month. Edit a line here and Home updates.",
    back: "",
    extra: items.length ? `<div class="dash single"><div class="stat"><span>Saved each month</span><strong>${formatMoney(reserve)}</strong></div></div>` : "",
    body: `
      <section class="block">
        ${sectionHead("Annual bills", "add-annual", "Add")}
        ${items.length ? items.map((item) => lineRow({
          edit: "edit-annual",
          id: item.id,
          title: item.name,
          detail: item.month ? `Usually ${monthName(item.month)}` : "Any month",
          detail2: annualBillMeta(item),
          amount: formatMoney(item.amountPence),
          removeAction: "remove-annual",
          removeLabel: "Delete",
        })).join("") : emptyLines("Insurance, MOT, memberships — add each line.", "add-annual", "Add an annual bill")}
      </section>
    `,
  });
}

function potsScreen() {
  const hh = household();
  const total = hh.pots.reduce((sum, pot) => sum + pot.amountPence, 0);
  const reminder = potsNeedCurrentMonthLog(hh.pots)
    ? `<p class="helper pot-reminder">Log this month’s figures when you have them.</p>`
    : "";
  return shell({
    title: "Pots.",
    lede: "What you hold today, and your pensions.",
    help: "Named pots and pensions with today’s figure, logged month by month so the line can be drawn. Updating a figure keeps the earlier months. No policy or NI numbers.",
    back: "",
    extra: hh.pots.length ? `<div class="dash single"><div class="stat"><span>Pots total</span><strong>${formatMoney(total)}</strong></div></div>${potHistoryGraphic(hh.pots)}${reminder}` : "",
    body: `
      <section class="block">
        ${sectionHead("Pots", "add-pot", "Add")}
        ${hh.pots.length ? hh.pots.map((item) => lineRow({
          edit: "edit-pot",
          id: item.id,
          title: item.name,
          detail: item.updatedOn ? `Updated ${dateLabel(item.updatedOn)}` : "Update today’s figure",
          amount: formatMoney(item.amountPence),
        })).join("") : emptyLines("Emergency, bills, holiday — whatever you actually hold.", "add-pot", "Add a pot")}
      </section>
      <section class="block">
        ${sectionHead("Pensions", "add-pension", "Add")}
        ${pensionsSummary(hh.pensions)}
        ${hh.pensions.length ? hh.pensions.map((item) => {
          const latest = pensionLatest(item);
          return lineRow({
            edit: "edit-pension",
            id: item.id,
            title: item.name,
            detail: [
              pensionLabel(item.status),
              latest ? `Updated ${dateLabel(latest.updatedOn || `${latest.month}-01`)}` : "Add today’s value",
              item.note,
            ].filter(Boolean).join(" · "),
            amount: latest ? formatMoney(latest.amountPence) : "",
          });
        }).join("") : emptyLines("Optional. Add each pension and today’s value.", "add-pension", "Add a pension")}
      </section>
    `,
  });
}

function pensionLabel(status) {
  return { active: "Active", deferred: "Deferred", drawing: "Drawing", other: "Other" }[status] || status;
}

function potHistoryGraphic(pots) {
  return historyGraphic(potHistorySeries(pots), {
    label: "Pot values over time",
    empty: "A line appears here once a pot has more than one month logged.",
    caption: "Increase and decrease across logged months.",
  });
}

/**
 * Pensions draw on the same chart as pots. A pension added later than another
 * has no figure for the earlier months, so its line starts at its first entry
 * instead of climbing from £0, and a key names each line when there are several.
 */
function pensionsSummary(pensions) {
  const valued = pensionsWithValues(pensions);
  if (!valued.length) return "";
  const stat = `<div class="dash single"><div class="stat"><span>Pensions total</span><strong>${formatMoney(pensionsTotalPence(pensions))}</strong></div></div>`;
  return `${stat}${historyGraphic(potHistorySeries(valued), {
    label: "Pension values over time",
    empty: "A line appears here once a pension has more than one month logged.",
    caption: "Latest value each month.",
    skipMissing: true,
    legend: valued.length > 1,
  })}`;
}

function historyGraphic(series, { label, empty, caption, skipMissing = false, legend = false }) {
  const months = series[0]?.points.map((point) => point.month) || [];
  if (months.length < 2) {
    return `<p class="helper">${esc(empty)}</p>`;
  }
  const values = series.flatMap((item) => item.points.map((point) => point.amountPence).filter((value) => value != null));
  const max = Math.max(1, ...values);
  const width = 320;
  const height = 120;
  const pad = { left: 8, right: 8, top: 10, bottom: 22 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const xFor = (index) => pad.left + (months.length === 1 ? innerW / 2 : (index / (months.length - 1)) * innerW);
  const yFor = (value) => pad.top + innerH - ((value || 0) / max) * innerH;
  const colors = ["#16715c", "#ad4e42", "#3d4f8c", "#8a5a1f", "#5b4b8a", "#2f6f7a"];
  const polylines = series.map((item, seriesIndex) => {
    const color = colors[seriesIndex % colors.length];
    const drawn = item.points
      .map((point, index) => ({ point, index }))
      .filter(({ point }) => !skipMissing || point.amountPence != null);
    const points = drawn
      .map(({ point, index }) => `${xFor(index).toFixed(1)},${yFor(point.amountPence).toFixed(1)}`)
      .join(" ");
    const dots = skipMissing
      ? drawn.filter(({ point }) => point.recorded)
        .map(({ point, index }) => `<circle cx="${xFor(index).toFixed(1)}" cy="${yFor(point.amountPence).toFixed(1)}" r="2.6" fill="${color}"></circle>`).join("")
      : "";
    return `<polyline fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${points}"></polyline>${dots}`;
  }).join("");
  const first = months[0];
  const last = months[months.length - 1];
  const key = legend
    ? `<ul class="chart-key">${series.map((item, index) => `<li><span class="chart-key-swatch" style="background:${colors[index % colors.length]}"></span>${esc(item.name)}</li>`).join("")}</ul>`
    : "";
  return `<figure class="pot-chart">
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">${polylines}
      <text x="${pad.left}" y="${height - 6}" class="pot-chart-label">${esc(monthLabel(first))}</text>
      <text x="${width - pad.right}" y="${height - 6}" text-anchor="end" class="pot-chart-label">${esc(monthLabel(last))}</text>
    </svg>${key}
    <figcaption class="helper">${esc(caption)}</figcaption>
  </figure>`;
}

function payslipsScreen() {
  const hh = household();
  const year = payslipTaxYear || currentUkTaxYear();
  const rows = hh.payslips
    .filter((slip) => slip.taxYear === year)
    .sort((a, b) => b.periodMonth.localeCompare(a.periodMonth) || a.personId.localeCompare(b.personId));
  return shell({
    title: "Payslips.",
    lede: "Net pay per person, per pay period.",
    help: "Pick the pay period shown on the slip (the month it covers). Money landing in the bank is taken as the following month unless an older slip already saved a different timing.",
    back: "",
    extra: `<label class="inline-label">Tax year
      <select data-action="payslip-year">${taxYearOptionsFor(year).map((item) => `<option value="${item}" ${item === year ? "selected" : ""}>${item}</option>`).join("")}</select>
    </label>`,
    body: `
      <section class="block">
        ${sectionHead(year, "add-payslip", "Add")}
        ${rows.length ? rows.map((slip) => {
          const confirmed = payslipIsConfirmed(slip);
          const labels = payslipRecordLabels(slip);
          const landsTag = payslipHasNonStandardLanding(slip)
            ? `lands ${labels.lands} (custom timing)`
            : `lands ${labels.lands}`;
          const status = `${confirmed ? "Confirmed" : "Forecast"} · ${landsTag}`;
          return lineRow({
            edit: "edit-payslip",
            id: slip.id,
            title: `${personById(slip.personId)?.name || "Person"} · ${labels.period}`,
            // Net is the figure the month is actually built on, so it is the
            // one in the amount column; gross moves into the detail line.
            detail: payslipSaysNothing(slip)
              ? `${status} · nothing to work a net out from — add the net it prints`
              : payslipIsNetOnly(slip)
                ? `${status} · net only, no detail yet`
                : payslipNeedsGross(slip)
                  ? `${status} · add the gross the payslip shows${payslipNetCheck(slip)?.matches === false ? " · does not match the slip" : ""}`
                  : `${status} · pay total ${formatMoney(payslipGrossPaidPence(slip))}${payslipNetCheck(slip)?.matches === false ? " · does not match the slip" : ""}`,
            amount: formatMoney(payslipNetAsReadPence(slip)),
          });
        }).join("") : emptyLines("Add a month when you have a slip — or a forecast row you do not treat as fact.", "add-payslip", "Add a payslip")}
      </section>
    `,
  });
}

function aniScreen() {
  const hh = household();
  const personId = aniPersonId || hh.people[0]?.id;
  const year = aniTaxYear || currentUkTaxYear();
  const result = aniFromHousehold(hh, {
    personId,
    taxYear: year,
    today: new Date(),
  });
  return shell({
    title: "£100k.",
    lede: "Adjusted net income against the childcare cliff.",
    help: "Stay at or under £100,000 adjusted net income. YTD and the projection come from payslips. Grossed-up Gift Aid from giving in this tax year comes off automatically.",
    back: "",
    extra: `
      <div class="ani-controls">
        <label>Person
          <select data-action="ani-person">${hh.people.map((item) => `<option value="${item.id}" ${item.id === personId ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select>
        </label>
        <label>Tax year
          <select data-action="ani-year">${taxYearOptionsFor(year).map((item) => `<option value="${item}" ${item === year ? "selected" : ""}>${item}</option>`).join("")}</select>
        </label>
      </div>
      <p class="helper">Giving and payslips feed this helper. There is nothing to re-type.</p>
    `,
    body: `
      <div class="dash">
        <div class="stat"><span>YTD</span><strong>${formatMoney(result.ytdPence)}</strong></div>
        <div class="stat"><span>Projected</span><strong class="${result.overLimit ? "negative" : "positive"}">${formatMoney(result.projectedPence)}</strong></div>
        <div class="stat"><span>Limit</span><strong>${formatMoney(ANI_LIMIT_PENCE)}</strong></div>
      </div>
      <section class="verdict ${result.overLimit ? "negative" : "positive"}">
        ${result.confirmedCount === 0
          ? "<p>Add a confirmed payslip to project the rest of the tax year.</p>"
          : result.overLimit
            ? `<p>Sacrifice another ${formatMoney(result.extraSacrificePence)} this tax year${formatExtraPercent(result)} to stay at £100k.${result.remainingMonths ? ` That’s ${formatMoney(result.extraPerRemainingMonthPence)} in each of the ${result.remainingMonths} remaining months.` : ""}</p>`
            : `<p>On this projection you’re ${formatMoney(result.underByPence)} under the £100k cliff.</p>`}
        <p class="helper">${result.confirmedCount} confirmed month${result.confirmedCount === 1 ? "" : "s"}, ${result.remainingMonths} remaining at ${formatMoney(result.lastMonthlyPence)} each. Forecast rows are not counted. Grossed-up Gift Aid taken off: ${formatMoney(result.giftAidReliefPence)}.${result.netOnlyCount ? ` ${result.netOnlyCount} slip${result.netOnlyCount === 1 ? " has" : "s have"} only a net typed, so ${result.netOnlyCount === 1 ? "it is" : "they are"} not in this figure — add the gross to count ${result.netOnlyCount === 1 ? "it" : "them"}.` : ""}</p>
      </section>
    `,
  });
}

function givingScreen() {
  const items = [...household().donations].sort((a, b) => b.date.localeCompare(a.date));
  const year = currentUkTaxYear();
  const thisYear = items.filter((item) => ukTaxYearFromDate(item.date) === year);
  const gross = thisYear.reduce((sum, item) => sum + donationGrossPence(item), 0);
  return shell({
    title: "Giving.",
    lede: "Donations, and the Gift Aid on them.",
    help: "Who, charity, date, amount, Gift Aid. Gross is 25% extra when Gift Aid is on. Tax year follows 6 April. Gift Aid in a tax year feeds the £100k helper.",
    back: "",
    extra: thisYear.length ? `<div class="dash single"><div class="stat"><span>Gross ${year}</span><strong>${formatMoney(gross)}</strong></div></div>` : "",
    body: `
      <section class="block">
        ${sectionHead("Donations", "add-donation", "Add")}
        ${items.length ? items.map((item) => lineRow({
          edit: "edit-donation",
          id: item.id,
          title: item.charity,
          detail: `${item.who} · ${dateLabel(item.date)} · ${ukTaxYearFromDate(item.date)}${item.giftAid ? " · Gift Aid" : ""}`,
          amount: formatMoney(item.giftAid ? giftAidGrossPence(item.amountPence, true) : item.amountPence),
          removeAction: "remove-donation",
          removeLabel: "Delete",
        })).join("") : emptyLines("Add a donation when you give.", "add-donation", "Add a donation")}
      </section>
    `,
  });
}

function moreScreen() {
  const categories = masterPayslipCategories(household());
  return shell({
    title: "More.",
    lede: "The rooms you visit now and then, and your account.",
    body: `
      <section class="block">
        ${sectionHead("Rooms")}
        ${MORE_ROOMS.map(([route, label, what]) => lineRow({
          edit: "go-room",
          id: route,
          title: label,
          detail: what,
          amount: "<span class=\"line-chevron\" aria-hidden=\"true\">›</span>",
        })).join("")}
      </section>
      <section class="account-card">
        <div>
          <strong>${localSession ? "Local workbook" : `Signed in as ${esc(session.login)}`}</strong>
          <p class="helper account-copy">${localSession
            ? "This session only. Nothing is written to a gist."
            : `Private gist${gistId && gistId !== "local" ? ` · ${esc(gistId)}` : ""}. Household is not in this browser.`}</p>
        </div>
        <button class="secondary wide" data-action="sign-out">Sign out</button>
      </section>
      <section class="block">
        ${sectionHead("People", "add-person", "Add")}
        ${household().people.map((person) => lineRow({
          edit: "edit-person",
          id: person.id,
          title: person.name,
          detail: "Rename this person",
          amount: "",
        })).join("")}
      </section>
      <section class="block">
        ${sectionHead("Inventory")}
        ${lineRow({
          edit: "inv-locations-manage",
          id: "",
          title: "Rooms & boxes",
          detail: "Rooms, storage boxes, and counts",
          amount: "<span class=\"line-chevron\" aria-hidden=\"true\">›</span>",
        })}
        ${lineRow({
          edit: "inv-ai-settings",
          id: "",
          title: "Smart understanding",
          detail: (() => {
            const ai = readAiSettings(localStorage);
            if (!smartUnderstandingAvailable(ai)) return "Paste a free Gemini key for natural-language updates";
            if (ai.provider === "anthropic") return `Anthropic — ${AI_MODEL_IDS.anthropic}`;
            return `Google Gemini — ${displayGeminiModel(ai)}`;
          })(),
          amount: "<span class=\"line-chevron\" aria-hidden=\"true\">›</span>",
        })}
      </section>
      <section class="block">
        ${sectionHead("Payslip categories", "add-payslip-category-master", "Add")}
        <p class="helper">Names for pay and deduction lines on your slip.</p>
        <details class="room-help">
          <summary>${categories.length} categor${categories.length === 1 ? "y" : "ies"}</summary>
          ${categories.length ? categories.map((item) => lineRow({
            edit: "edit-payslip-category",
            id: item.id,
            title: item.label,
            detail: payslipKindLabel(item.kind, item),
            amount: "",
          })).join("") : emptyLines("The usual slip columns live here. Add another if a new one appears.", "add-payslip-category-master", "Add a category")}
        </details>
      </section>
    `,
  });
}

function payslipKindLabel(kind, category = {}) {
  return payslipCategoryDisplaySide(kind, category) === "pay" ? "In" : "Out";
}

function tabsScreen() {
  const friends = [...store.friends].sort((a, b) => a.name.localeCompare(b.name));
  return `<section class="shell app-shell">
    <header class="topbar"><a class="wordmark" href="#/home" data-action="go" data-screen="home">TAB</a><span></span><span class="topbar-end">${syncChip()}<button class="text-button" data-action="add-friend">Add friend</button></span></header>
    <div class="intro compact"><h1>Tabs.</h1><p class="lede">Shared costs with friends, without the maths.</p></div>
    <div class="friend-list">${friends.length ? friends.map(friendCard).join("") : emptyHome()}</div>
    ${friends.length ? `<button class="primary floating" data-action="add-expense">Add expense</button>` : ""}
    ${dock()}
  </section>`;
}

function emptyHome() {
  return `<div class="empty-state"><div class="empty-mark">+</div><h2>Your first tab starts here.</h2><p>Add a friend to keep track of the little things you share.</p><button class="primary" data-action="add-friend">Add a friend</button></div>`;
}

function friendCard(friend) {
  const balance = balanceFor(store.transactions, friend.id);
  return `<button class="friend-card" data-action="open-friend" data-id="${friend.id}">
    <span class="avatar">${esc(friend.name.slice(0, 1).toUpperCase())}</span>
    <span class="friend-main"><strong>${esc(friend.name)}</strong><small class="${signedBalanceClass(balance)}">${esc(balanceText(friend.name, balance))}</small></span>
    <span class="chevron">›</span>
  </button>`;
}

function friendScreen(friend) {
  if (!friend) {
    queueMicrotask(() => setScreen({ name: "tabs" }, true));
    return tabsScreen();
  }
  const entries = runningBalances(store.transactions, friend.id);
  const balance = balanceFor(store.transactions, friend.id);
  return `<section class="shell app-shell detail">
    <header class="topbar">
      <button class="back" data-action="go" data-screen="tabs" aria-label="Back to your tabs">‹</button>
      <a class="wordmark" href="#/home" data-action="go" data-screen="home">TAB</a>
      <span class="topbar-end">${syncChip()}<button class="text-button" data-action="edit-friend" data-id="${friend.id}">Edit</button></span>
    </header>
    <section class="friend-hero">
      <h1>${esc(friend.name)}</h1>
      ${friend.email ? `<p class="lede">${esc(friend.email)}</p>` : ""}
      <p class="balance-label">Current balance</p>
      <p class="balance-value ${signedBalanceClass(balance)}">${esc(balanceText(friend.name, balance))}</p>
    </section>
    <div class="quick-actions">
      <button class="secondary" data-action="add-expense" data-id="${friend.id}">Add expense</button>
      <button class="secondary" data-action="add-repayment" data-id="${friend.id}">Record transfer</button>
    </div>
    <section class="history">
      <div class="section-heading"><h2>History</h2><span>${entries.length} ${entries.length === 1 ? "entry" : "entries"}</span></div>
      ${entries.length ? entries.map((entry) => transactionRow(entry, friend)).join("") : `<div class="empty-history"><p>No expenses yet.</p><button class="text-button" data-action="add-expense" data-id="${friend.id}">Add the first one</button></div>`}
    </section>
    ${dock()}
  </section>`;
}

/**
 * The running total after this entry. It used to repeat the row's own sentence
 * word for word — "Ben owes you £42.00" beside "Ben owes £42.00" — so the two
 * read as the same fact twice rather than as an entry and where it left things.
 */
function runningBalanceLabel(balancePence) {
  if (!balancePence) return "square";
  return `runs to ${formatMoney(Math.abs(balancePence))}`;
}

function transactionRow({ transaction, balancePence }, friend) {
  const isExpense = transaction.type === "expense";
  const headline = transaction.description || (isExpense ? "Expense" : "Transfer");
  let detail;
  if (isExpense) {
    const split = resolveSplit(transaction);
    detail = transaction.paidBy === "me"
      ? `You paid ${formatMoney(transaction.amountPence)} · ${friend.name} owes ${formatMoney(split.friendSharePence)}`
      : `${friend.name} paid ${formatMoney(transaction.amountPence)} · You owe ${formatMoney(split.mySharePence)}`;
  } else {
    detail = transaction.paidBy === "me"
      ? `You paid ${friend.name} ${formatMoney(transaction.amountPence)}`
      : `${friend.name} paid you ${formatMoney(transaction.amountPence)}`;
  }
  return `<article class="transaction"><button class="transaction-button" data-action="edit-transaction" data-id="${transaction.id}">
    <div><p class="transaction-title">${esc(headline)}</p><p class="transaction-detail">${esc(detail)}</p><p class="transaction-date">${dateLabel(transaction.date)}</p></div>
    <div class="transaction-side"><strong>${formatMoney(transaction.amountPence)}</strong><small class="${signedBalanceClass(balancePence)}">${esc(runningBalanceLabel(balancePence))}</small></div>
  </button></article>`;
}

function renderModal({ focus: shouldFocus = true } = {}) {
  const root = document.getElementById("modal-root") || document.body;
  root.querySelector(".modal-layer")?.remove();
  if (!modal) {
    document.body.classList.remove("modal-open");
    unlockBodyScroll();
    return;
  }
  document.body.classList.add("modal-open");
  lockBodyScroll();
  const layer = document.createElement("div");
  layer.className = "modal-layer";
  layer.innerHTML = `<div class="scrim" data-action="close-modal"></div><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">${modalMarkup()}</section>`;
  root.append(layer);
  // Focus the sheet's title, not its first box: the X used to take focus
  // first, and a text box taking it instead throws the iPhone keyboard up
  // over every sheet the moment it opens.
  const title = layer.querySelector("#modal-title");
  if (title) title.setAttribute("tabindex", "-1");
  const focus = title || layer.querySelector("button");
  requestAnimationFrame(() => {
    enhanceAllSheetSaves();
    if (shouldFocus) focus?.focus();
  });
}

function modalMarkup() {
  const kinds = {
    friend: friendForm,
    transaction: transactionForm,
    delete: deleteForm,
    "import-local": importForm,
    person: personForm,
    bill: billForm,
    monthly: monthlyForm,
    envelope: envelopeForm,
    "weekly-rule": weeklyRuleForm,
    "weekly-extra": weeklyExtraForm,
    card: cardForm,
    sub: subForm,
    pending: pendingForm,
    "per-diem": perDiemForm,
    "payslip-category": payslipCategoryForm,
    oneoff: oneOffForm,
    exception: exceptionForm,
    setaside: setAsideForm,
    fromsavings: fromSavingsForm,
    annual: annualForm,
    pot: potForm,
    pension: pensionForm,
    "pension-value": pensionValueForm,
    payslip: payslipForm,
    donation: donationForm,
    "inv-update": inventoryUpdateForm,
    "inv-item": inventoryItemForm,
    "inv-container": inventoryContainerForm,
    "inv-container-delete": inventoryContainerDeleteForm,
    "inv-locations": inventoryLocationsForm,
    "inv-place": inventoryPlaceForm,
    "inv-place-delete": inventoryPlaceDeleteForm,
    "inv-ai-settings": inventoryAiSettingsForm,
    "inv-dup-merge": inventoryDupMergeForm,
    "inv-dup-dismiss-all": inventoryDupDismissAllForm,
    "inv-row-photo": inventoryRowPhotoViewForm,
    "inv-photo-scan-busy": inventoryPhotoScanBusyForm,
    "inv-photo-scan-review": inventoryPhotoScanReviewForm,
  };
  return kinds[modal.kind] ? kinds[modal.kind]() : "";
}

/**
 * One title, the way a room has one. Every sheet led with an eyebrow that said
 * the same thing as the title underneath it — "NEW MONTHLY" over "Add a
 * monthly" — which is a line of furniture per modal saying nothing.
 */
function modalHead(title) {
  // No X in the corner: every sheet ends in Save and Discard side by side (or
  // Close when there is nothing to save), so there is one way out, at the foot.
  return `<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2></div>`;
}

/**
 * The rules behind a field, folded away. A form's explanation is read once and
 * then re-read every time the sheet opens; the rooms already fold theirs, so
 * the sheets do it the same way rather than stacking paragraphs above the
 * submit button.
 */
function formHelp(html) {
  return `<details class="room-help form-help"><summary>How this works</summary><p>${html}</p></details>`;
}

/**
 * `optional` marks a field you can leave out. It is separate from `required`
 * because one field is neither: the net can carry a slip on its own, so calling
 * it optional undersells it, but requiring it would block a slip built from its
 * gross and deductions instead.
 */
function moneyLabel(label, name, pence, { required = false, optional = !required, placeholder = "0.00" } = {}) {
  return `<label>${esc(label)}${optional ? ' <span class="optional">optional</span>' : ""}${moneyControl({ name, pence, required, placeholder })}</label>`;
}

function friendForm() {
  const friend = modal.friend || {};
  return `<form id="friend-form">${modalHead(friend.id ? "Edit friend" : "Add a friend")}
    <label>Name<input required maxlength="60" name="name" value="${esc(friend.name)}" placeholder="e.g. Ben" autocomplete="name" /></label>
    <label>Email <span class="optional">optional</span><input type="email" maxlength="120" name="email" value="${esc(friend.email)}" placeholder="ben@example.com" autocomplete="email" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${friend.id ? "Save changes" : "Add friend"}</button>
    ${friend.id ? '<button class="danger-link" type="button" data-action="confirm-delete-friend">Delete friend and history</button>' : ""}
  </form>`;
}

/** How a stored transaction's split reads back into the form's radio choice. An old
 * transaction with a nonzero adjustment shows as "exact", so simply editing and
 * resaving it moves it onto the new model. */
function initialSplitMode(transaction) {
  if (transaction.splitMode === "shares") return "shares";
  if (transaction.splitMode === "exact" || transaction.myShareAdjustmentPence) return "exact";
  return "even";
}

function initialMySharePence(transaction) {
  if (transaction.splitMode === "exact" && Number.isInteger(transaction.mySharePence)) return transaction.mySharePence;
  try {
    return splitExpense(transaction.amountPence, transaction.myShareAdjustmentPence || 0).mySharePence;
  } catch {
    return Math.floor((transaction.amountPence || 0) / 2);
  }
}

/** The exact-amount field always names whichever side did not pay — the figure
 * people actually say out loud, like "you owe me 40". */
function exactShareLabel(paidBy, friendName) {
  return paidBy === "friend" ? "Your share" : `${friendName ? esc(friendName) + "’s" : "Their"} share`;
}

function transactionForm() {
  const transaction = modal.transaction || {};
  const friendId = transaction.friendId || modal.friendId || store.friends[0]?.id;
  const isExpense = (transaction.type || modal.type) === "expense";
  const friend = byId(friendId);
  const amount = transaction.amountPence ? (transaction.amountPence / 100).toFixed(2).replace(/\.00$/, "") : "";
  const paidBy = transaction.paidBy === "friend" ? "friend" : "me";
  const splitMode = isExpense ? initialSplitMode(transaction) : "even";
  const mySharePence = isExpense && transaction.amountPence ? initialMySharePence(transaction) : 0;
  const owedPence = paidBy === "friend" ? mySharePence : (transaction.amountPence || 0) - mySharePence;
  const owedValue = transaction.amountPence ? (owedPence / 100).toFixed(2).replace(/\.00$/, "") : "";
  const myUnits = transaction.splitMode === "shares" ? transaction.myShareUnits : 1;
  const friendUnits = transaction.splitMode === "shares" ? transaction.friendShareUnits : 1;
  return `<form id="transaction-form">${modalHead(isExpense ? "Add expense" : "Record transfer")}
    <label>With<select name="friendId" required ${modal.friendId ? "disabled" : ""}>${store.friends.map((item) => `<option value="${item.id}" ${item.id === friendId ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></label>
    <label>Amount${moneyControl({ name: "amount", value: amount, required: true })}</label>
    <fieldset><legend>Who paid?</legend><div class="segmented">
      <label><input type="radio" name="paidBy" value="me" ${paidBy === "me" ? "checked" : ""}/><span>I paid</span></label>
      <label><input type="radio" name="paidBy" value="friend" ${paidBy === "friend" ? "checked" : ""}/><span>${esc(friend?.name || "Friend")} paid</span></label>
    </div></fieldset>
    ${isExpense ? `
    <fieldset><legend>Split</legend><div class="segmented segmented-3">
      <label><input type="radio" name="splitMode" value="even" ${splitMode === "even" ? "checked" : ""}/><span>Evenly</span></label>
      <label><input type="radio" name="splitMode" value="exact" ${splitMode === "exact" ? "checked" : ""}/><span>Exact amount</span></label>
      <label><input type="radio" name="splitMode" value="shares" ${splitMode === "shares" ? "checked" : ""}/><span>By people</span></label>
    </div></fieldset>
    <label class="split-field ${splitMode === "exact" ? "" : "hidden"}" id="owed-field">
      <span id="owed-label">${exactShareLabel(paidBy, friend?.name)}</span>${moneyControl({ name: "owed", value: owedValue, placeholder: "0.00" })}
    </label>
    <div class="split-field ${splitMode === "shares" ? "" : "hidden"}" id="shares-field">
      <p class="split-hint">How many people are on each side of this one.</p>
      <div class="split-shares-row">
        <label>Your people<input type="number" name="myUnits" min="0" step="1" inputmode="numeric" value="${esc(myUnits ?? 1)}" /></label>
        <label id="friend-units-label">${esc(friend?.name || "Friend")}’s people<input type="number" name="friendUnits" min="0" step="1" inputmode="numeric" value="${esc(friendUnits ?? 1)}" /></label>
      </div>
    </div>` : ""}
    <label>${isExpense ? "What was it for" : "Note"} <span class="optional">optional</span><input maxlength="100" name="description" value="${esc(transaction.description)}" placeholder="${isExpense ? "Dinner" : "Transfer"}" /></label>
    <label>Date<input required type="date" name="date" value="${transaction.date || today()}" /></label>
    <div class="live-split" id="live-split"></div>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${transaction.id ? "Save changes" : isExpense ? "Add expense" : "Record transfer"}</button>
    ${transaction.id ? '<button class="danger-link" type="button" data-action="confirm-delete-transaction">Delete entry</button>' : ""}
  </form>`;
}

function deleteForm() {
  const clearingPending = modal.target === "pending-all";
  return `<div class="delete-confirm">${modalHead(`${clearingPending ? "Clear" : "Delete"} ${modal.label || (modal.target === "friend" ? "friend and history" : "this entry")}?`)}
    <p>${esc(modal.copy || (modal.target === "friend" ? "This will permanently remove this friend and every transaction in their tab." : "This cannot be undone."))}</p>
    <div class="confirm-actions"><button class="secondary" data-action="close-modal">Keep it</button><button class="danger" data-action="delete-confirmed">${clearingPending ? "Clear" : "Delete"}</button></div></div>`;
}

function importForm() {
  return `<div class="delete-confirm">${modalHead("Import the old local tab?")}
    <p>This browser still has friends and expenses from before Tab saved to a private gist. Import them once, then they leave this device.</p>
    <div class="confirm-actions">
      <button class="secondary" data-action="discard-local">Leave them</button>
      <button class="primary" data-action="import-local">Import</button>
    </div></div>`;
}

function personForm() {
  const person = modal.person || {};
  return `<form id="person-form">${modalHead(person.id ? "Edit name" : "Add a person")}
    <label>Name<input required maxlength="80" name="name" value="${esc(person.name)}" placeholder="e.g. Alex" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${person.id ? "Save name" : "Add person"}</button>
    ${person.id ? '<button class="danger-link" type="button" data-action="confirm-delete-person">Remove person</button>' : ""}
  </form>`;
}

function billForm() {
  return monthlyForm();
}

function monthlyForm() {
  const item = modal.item || {};
  const dueRoll = normalizeDueRoll(item.dueRoll);
  return `<form id="monthly-form">${modalHead(item.id ? "Edit monthly" : "Add a monthly")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Phone, mortgage…" /></label>
    ${moneyLabel("Expected amount", "amount", item.amountPence)}
    <label>Due<select name="dueRoll">
      <option value="calendar" ${dueRoll === "calendar" ? "selected" : ""}>On this calendar day</option>
      <option value="nextWorking" ${dueRoll === "nextWorking" ? "selected" : ""}>This day, or the next working day if it is a weekend</option>
    </select></label>
    <label data-due-day>Day of month<input type="number" name="dueDay" min="1" max="31" value="${dueDayOf(item) || 1}" /></label>

    <label>Paid from<select name="paidFrom">
      <option value="card" ${item.paidFrom !== "cash" ? "selected" : ""}>Card — due date only, not ticked</option>
      <option value="cash" ${item.paidFrom === "cash" ? "selected" : ""}>Cash — standing out for the whole month</option>
    </select></label>
    ${formHelp("For the first working day of the month, pick day 1 with the next-working-day rule — that is the same thing. UK weekdays are Monday to Friday. Cash and card lines count in Out for the whole viewed month, and there is nothing to tick.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save monthly" : "Add monthly"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-monthly">Delete monthly</button>' : ""}
  </form>`;
}

function envelopeForm() {
  return weeklyRuleForm();
}

function weeklyRuleForm() {
  const item = modal.item || {};
  const cadence = normalizeWeeklyCadence(item);
  return `<form id="weekly-rule-form">${modalHead(item.id ? "Edit rule" : "Add a rule")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Food shop, Amazon, cat litter…" /></label>
    ${moneyLabel("Typical amount", "amount", item.amountPence, { required: true })}
    <label>Cadence<select name="cadence" data-action="weekly-cadence">
      ${WEEKLY_CADENCE_OPTIONS.map((option) => `<option value="${option.value}" ${cadence.cadence === option.value ? "selected" : ""}>${option.label}</option>`).join("")}
    </select></label>
    <label data-weekly-field="weekday" class="${cadence.cadence === "weekday" ? "" : "hidden"}">Weekday<select name="weekday">${WEEKDAYS.map((day) => `<option value="${day.value}" ${Number(item.weekday || 2) === day.value ? "selected" : ""}>${day.label}</option>`).join("")}</select></label>
    <label data-weekly-field="times" class="${cadence.cadence === "times" ? "" : "hidden"}">Times a month<input type="number" name="timesPerMonth" min="1" max="12" value="${cadence.timesPerMonth || 1}" /></label>
    ${formHelp("N times a month with N=1 is once a month, and its slots are spread evenly across the month. Every week on a chosen weekday makes one slot for each of that day in the month on screen. Each slot is allowed on the cards from its own date. Ticks stay on that month; a new month starts unticked.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save rule" : "Add rule"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-weekly-rule">Delete rule</button>' : ""}
  </form>`;
}

function weeklyExtraForm() {
  const item = modal.item || {};
  return `<form id="weekly-extra-form">${modalHead(item.id ? "Edit extra" : "Add an extra")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Extra food shop…" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence)}
    <p class="helper">This is only for ${monthLabel(item.month || viewMonth)}. It does not change the rule.</p>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save extra" : "Add extra"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-weekly-extra">Delete extra</button>' : ""}
  </form>`;
}

function cardForm() {
  const item = modal.item || {};
  return `<form id="card-form">${modalHead(item.id ? "Update card" : "Add a card")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name || "Card one")}" placeholder="Card one" /></label>
    ${moneyLabel("Balance", "amount", item.balancePence)}
    ${moneyLabel("Pending", "pending", item.pendingPence)}
    <p class="helper">Saves the card picture for ${monthLabel(viewMonth)}.</p>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Update figure" : "Add card"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-card">Delete card</button>' : ""}
  </form>`;
}

function subForm() {
  const item = modal.item || {};
  return `<form id="sub-form">${modalHead(item.id ? "Edit subscription" : "Add a subscription")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Phone, streaming…" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence)}
    <label>Due day<input required type="number" name="dueDay" min="1" max="31" value="${item.dueDay || 1}" /></label>
    ${household().cards.length ? `<label>Card <span class="optional">optional</span><select name="cardId"><option value="">Any card</option>${household().cards.map((card) => `<option value="${card.id}" ${card.id === item.cardId ? "selected" : ""}>${esc(card.name)}</option>`).join("")}</select></label>` : ""}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save subscription" : "Add subscription"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-sub">Delete subscription</button>' : ""}
  </form>`;
}

function pendingForm() {
  const item = modal.item || {};
  return `<form id="pending-form">${modalHead(item.id ? "Edit pending" : "Add pending")}
    <label>Amount${moneyControl({ name: "amount", value: signedFieldValue(item.amountPence), placeholder: "0.00 or -0.00" })}</label>
    <p class="helper">A refund or a credit on the statement goes in as a minus, so it comes off the card side.</p>
    <label>Note <span class="optional">optional</span><input maxlength="80" name="note" value="${esc(item.note || item.name || "")}" placeholder="Optional" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save pending" : "Add pending"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-pending">Delete pending</button>' : ""}
  </form>`;
}

function perDiemForm() {
  const hh = household();
  const pence = perDiemTotalPence(hh);
  const days = daysInMonthKey(viewMonth);
  return `<form id="per-diem-form">${modalHead(pence ? "Change the per diem" : "Set the per diem")}
    ${moneyLabel("Whole month", "amount", pence, { required: true })}
    <p class="helper">Over ${days} days in ${esc(monthName(viewMonth))} that is <strong data-per-diem-rate>${formatMoney(days ? Math.round(pence / days) : 0)}</strong> a day.</p>
    ${formHelp("The cards are allowed a day of it for every day gone by — on the 10th of a 30-day month, a third. It is spent on the cards, so it sits on the card side of Out. Standing costs that leave the bank — a cleaner, nails — belong in Monthlies as cash lines.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">Save per diem</button>
  </form>`;
}

function payslipCategoryForm() {
  const item = modal.item || {};
  const side = payslipCategoryDisplaySide(item.kind || "deduction", item);
  const builtin = ["bonus", "benefits", "sacrifice", "pension", "tax", "ni"].includes(item.kind);
  return `<form id="payslip-category-form">${modalHead(item.id ? "Edit category" : "Add a category")}
    <label>Name<input required maxlength="80" name="label" value="${esc(item.label)}" placeholder="Bonus, tax, gym…" /></label>
    ${builtin ? `<p class="helper">Built-in line — its type is fixed.</p>` : `<label>Type<select name="side" data-action="payslip-cat-side">
      <option value="pay" ${side === "pay" ? "selected" : ""}>Pay</option>
      <option value="deduction" ${side === "deduction" ? "selected" : ""}>Deduction</option>
    </select></label>
    <label class="check-row payslip-cat-ontop ${side === "pay" ? "" : "hidden"}" data-payslip-cat-ontop>
      <input type="checkbox" name="onTop" ${item.onTop ? "checked" : ""} />
      <span>Sits on top of the main pay total (e.g. cashplan funded)</span>
    </label>`}
    <p class="helper">Pay lines add up to gross. Deductions come off pay to give net.</p>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save category" : "Add category"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-payslip-category">Delete category</button>' : ""}
  </form>`;
}

function oneOffForm() {
  const item = modal.item || {};
  const paidFrom = oneOffPaidFrom(item);
  return `<form id="oneoff-form">${modalHead(item.id ? "Edit one-off" : "Add a one-off")}
    <label>Item<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="MOT, sofa, flight…" /></label>
    <label>Month<input required type="month" name="month" value="${item.month || viewMonth}" /></label>
    ${moneyLabel("Estimate", "amount", item.estimatePence)}
    <label>Paid from<select name="paidFrom" data-action="oneoff-paid-from">
      <option value="card" ${paidFrom === "card" ? "selected" : ""}>A card</option>
      <option value="cash" ${paidFrom === "cash" ? "selected" : ""}>Cash — straight out of the bank</option>
    </select></label>
    <label data-oneoff-field="dueDay" class="${paidFrom === "card" ? "" : "hidden"}">Due day <span class="optional">optional</span><input type="number" name="dueDay" min="1" max="31" value="${item.dueDay || ""}" placeholder="Any day" /></label>
    <label class="check-row"><input type="checkbox" name="purchased" ${item.purchased ? "checked" : ""} /><span>Bought</span></label>
    ${formHelp("A cash one leaves the bank with the rest of the cash out and never touches what the cards are allowed to carry. A card one does, and a due day says from when — leave it blank and the whole month is when it may be bought.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save one-off" : "Add one-off"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-oneoff">Delete one-off</button>' : ""}
  </form>`;
}

function exceptionForm() {
  const item = modal.item || {};
  return `<form id="exception-form">${modalHead(item.id ? "Edit exception" : "Add an exception")}
    <label>What<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Travel insurance, school trip…" /></label>
    <label>Month<input required type="month" name="month" value="${item.month || viewMonth}" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence, { required: true })}
    ${formHelp("This came from another pot, so the card is allowed to be this much higher without it reading as overspend. It never moves Savings.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save exception" : "Add exception"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-exception">Delete exception</button>' : ""}
  </form>`;
}

function fromSavingsForm() {
  const item = modal.item || {};
  return `<form id="fromsavings-form">${modalHead(item.id ? "Edit what is drawn in" : "Draw in from savings")}
    <label>What for<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Cover the shortfall, new boiler…" /></label>
    <label>Month<input required type="month" name="month" value="${item.month || viewMonth}" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence, { required: true })}
    ${formHelp("This is on top of the month's exceptions, which are money out of another pot already and are carried in for you. Drawing in from savings raises what the month ends up with — it does not raise what the cards are allowed to carry.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save" : "Draw it in"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-fromsavings">Delete</button>' : ""}
  </form>`;
}

function setAsideForm() {
  const item = modal.item || {};
  return `<form id="setaside-form">${modalHead(item.id ? "Edit what is held back" : "Don't spend this")}
    <label>What for<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Car service, last month was dear…" /></label>
    <label>Month<input required type="month" name="month" value="${item.month || viewMonth}" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence, { required: true })}
    ${formHelp("The cards are allowed to carry this much less for the month. Nothing is spent and the plan does not move — hold it and the month comes in under, which is the saving.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save" : "Hold it back"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-setaside">Delete</button>' : ""}
  </form>`;
}

function annualForm() {
  const item = modal.item || {};
  return `<form id="annual-form">${modalHead(item.id ? "Edit annual bill" : "Add an annual bill")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Car insurance, MOT…" /></label>
    ${moneyLabel("Yearly amount", "amount", item.amountPence)}
    <label>Usual month <span class="optional">optional</span>
      <select name="month"><option value="">Any month</option>${Array.from({ length: 12 }, (_, index) => {
        const month = index + 1;
        const label = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date(2026, index, 1));
        return `<option value="${month}" ${item.month === month ? "selected" : ""}>${label}</option>`;
      }).join("")}</select>
    </label>
    <label>Supplier <span class="optional">optional</span><input maxlength="80" name="supplier" value="${esc(item.supplier)}" placeholder="Example Insurer" autocomplete="off" /></label>
    <label>Policy number <span class="optional">optional</span><input maxlength="80" name="policyNumber" value="${esc(item.policyNumber)}" placeholder="POL-123456" autocomplete="off" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save bill" : "Add bill"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-annual">Delete bill</button>' : ""}
  </form>`;
}

function potForm() {
  const item = modal.item || {};
  return `<form id="pot-form">${modalHead(item.id ? "Update pot" : "Add a pot")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Emergency, bills…" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence)}
    <p class="helper">Saving sets the snapshot date to today.</p>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Update today’s figure" : "Add pot"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-pot">Delete pot</button>' : ""}
  </form>`;
}

function pensionForm() {
  const item = modal.item || {};
  const latest = pensionLatest(item);
  const history = pensionHistoryRows(item);
  return `<form id="pension-form">${modalHead(item.id ? "Update pension" : "Add a pension")}
    <label>Name<input required maxlength="80" name="name" value="${esc(item.name)}" placeholder="Workplace pension" /></label>
    <label>Status<select name="status">${PENSION_STATUSES.map((status) => `<option value="${status}" ${status === (item.status || "active") ? "selected" : ""}>${pensionLabel(status)}</option>`).join("")}</select></label>
    ${moneyLabel(item.id ? "Today’s value" : "Value", "amount", 0, { placeholder: latest ? moneyFieldValue(latest.amountPence) : "0.00" })}
    <label>Value on<input type="date" name="valueOn" value="${today()}" max="${today()}" /></label>
    <label>Note <span class="optional">optional</span><input maxlength="120" name="note" value="${esc(item.note)}" placeholder="Active membership, nothing else" /></label>
    ${formHelp("Leave the value blank to change only the name, status or note. A value is kept against its month, as pots are: earlier months stay in the history, and a second figure in the same month replaces that month’s. Do not store NI or policy numbers here.")}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save" : "Add pension"}</button>
    ${item.id ? pensionHistoryBlock(item, history) : ""}
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-pension">Delete pension</button>' : ""}
  </form>`;
}

function pensionHistoryBlock(item, history) {
  if (!history.length) return `<p class="helper">No values yet. Type today’s value above and save.</p>`;
  const chart = history.length > 1
    ? historyGraphic(potHistorySeries([item]), {
      label: `${item.name} value over time`,
      empty: "",
      caption: "Value at each logged month.",
      skipMissing: true,
    })
    : "";
  return `<section class="pension-history" aria-label="Value history">
    <h3>History</h3>
    ${chart}
    ${history.map((entry) => `<button class="pension-history-row" type="button" data-action="edit-pension-value" data-id="${esc(entry.month)}">
      <span class="line-copy"><strong>${esc(monthLabel(entry.month))}</strong><small>${esc(entry.updatedOn ? `Value on ${dateLabel(entry.updatedOn)}` : "Logged month")}${entry.changePence == null ? "" : ` · ${entry.changePence >= 0 ? "+" : "−"}${esc(formatMoney(Math.abs(entry.changePence)))}`}</small></span>
      <span class="line-amount">${esc(formatMoney(entry.amountPence))}</span>
    </button>`).join("")}
    <p class="helper">Tap an entry to correct or remove it.</p>
  </section>`;
}

function pensionValueForm() {
  const pension = findIn("pensions", modal.pensionId) || {};
  const entry = (pension.snapshots || []).find((item) => item.month === modal.month) || {};
  return `<form id="pension-value-form">${modalHead(`${pension.name || "Pension"} · ${monthLabel(modal.month)}`)}
    ${moneyLabel("Value", "amount", entry.amountPence, { required: true })}
    <label>Value on<input required type="date" name="valueOn" value="${esc(entry.updatedOn || `${modal.month}-01`)}" max="${today()}" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">Save entry</button>
    <button class="secondary wide" type="button" data-action="back-to-pension">Back</button>
    <button class="danger-link" type="button" data-action="confirm-delete-pension-value">Remove this entry</button>
  </form>`;
}

function payslipForm() {
  const item = modal.payslip || {};
  const personId = item.personId || household().people[0]?.id;
  const categories = payslipFormCategories(item, personId);
  // A new slip opens on the month you are looking at, because that is the month
  // the money arrives in and the month the household spends it in. The period
  // it covers is read off the person's last slip.
  const previous = previousPayslipForPerson(household(), personId, item.periodMonth || "");
  const periodMonth = item.periodMonth
    || (item.id ? viewMonth : payslipMonthsForNewSlip(household(), personId, viewMonth).periodMonth);
  const landsHint = payslipLandingHelperText(periodMonth, item.id ? item : null);
  const available = unusedMasterPayslipCategories(categories, masterPayslipCategories(household()));
  const live = livePayslipFromForm(item, categories);
  return `<form id="payslip-form">${modalHead(item.id ? "Edit payslip" : "Add a payslip")}
    <label>Person<select name="personId" required data-action="payslip-person">${household().people.map((person) => `<option value="${person.id}" ${person.id === personId ? "selected" : ""}>${esc(person.name)}</option>`).join("")}</select></label>
    <label>Tax year<select name="taxYear">${taxYearOptionsFor(item.taxYear).map((year) => `<option value="${year}" ${year === (item.taxYear || currentUkTaxYear()) ? "selected" : ""}>${year}</option>`).join("")}</select></label>
    <label>Pay period<input required type="month" name="periodMonth" value="${periodMonth}" /></label>
    <p class="helper payslip-lands-hint" data-payslip-lands-hint>${esc(landsHint)}</p>
    ${moneyLabel("Net pay", "statedNet", item.statedNetPence, { optional: false })}
    <p class="helper">The figure the payslip prints. Type just this and the month is right — the rest of the slip can follow whenever.</p>
    ${previous ? `<div class="fill-last">
      <button class="secondary wide" type="button" data-action="fill-payslip-from-last">Fill from ${esc(monthLabel(previous.periodMonth))}</button>
      <p class="helper">That slip's net was ${formatMoney(payslipNetAsReadPence(previous))}. Only empty boxes are filled — anything you have typed is left alone.</p>
    </div>` : ""}
    ${moneyLabel("Salary", "salary", item.salaryPence)}
    ${moneyLabel("Gross", "gross", item.grossPence)}
    ${formHelp("Gross is the main pay total on your slip — after salary sacrifice if it already came off. Leave it blank and pay lines below can add up to gross instead. Tax, NI, and the rest belong under Categories. Type the net from the slip and the app checks the maths.")}
    <input type="hidden" name="grossBeforeSacrifice" value="${item.grossBeforeSacrifice ? "on" : ""}" />
    <input type="hidden" name="grossExcludesBonus" value="${item.grossExcludesBonus ? "on" : ""}" />
    <input type="hidden" name="benefitsPaid" value="${item.benefitsPaid ? "on" : ""}" />
    <section class="payslip-cats">
      <h3>Categories</h3>
      <p class="helper">Enter pay and deductions as they appear on the slip. Names you reuse live under More.</p>
      ${categories.length ? categories.map((category) => payslipCategoryField(category, item)).join("") : `<p class="helper">No categories on this slip yet.</p>`}
      <p class="helper payslip-sign-help">Out lines come off, In lines add. Tap the amount underneath to flip one, e.g. for a tax refund.</p>
      ${available.length ? `<label>Add a category
        <select data-action="add-payslip-category">
          <option value="">Choose…</option>
          ${available.map((category) => `<option value="${esc(category.id)}">${esc(category.label)}</option>`).join("")}
        </select>
      </label>` : `<p class="helper">Every category is already on this slip.</p>`}
    </section>
    ${payslipNetBlock(live)}
    <label>Tax code <span class="optional">optional</span><input maxlength="20" name="taxCode" value="${esc(item.taxCode || "")}" autocomplete="off" /></label>
    <label>Note <span class="optional">optional</span><input maxlength="200" name="note" value="${esc(item.note || "")}" /></label>
    <label class="check-row"><input type="checkbox" name="forecast" ${item.forecast ? "checked" : ""} /><span>This is a forecast — do not treat it as confirmed</span></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save payslip" : "Add payslip"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-payslip">Delete payslip</button>' : ""}
  </form>`;
}

/**
 * Net with its working shown, and — when the slip's own net is typed in — the
 * check against it. Seeing gross, deductions, and the gap is what makes a
 * mistyped figure obvious.
 */
function payslipNetBlock(live) {
  // With no gross there is no arithmetic to show, and the check would report
  // the whole net as a shortfall — a mismatch against nothing. Say what the
  // slip is worth instead, and what would turn it into a working slip.
  if (payslipIsNetOnly(live)) {
    return `<div class="payslip-net" data-payslip-net-block>
      <p class="payslip-net-line total"><span>Net</span><strong data-payslip-net>${formatMoney(live.statedNetPence)}</strong></p>
      <p class="payslip-net-check ok">Taken from the slip. Add pay and deductions whenever — they get checked against this net.</p>
    </div>`;
  }
  const check = payslipNetCheck(live);
  const resolved = resolvedPayslipReading(live);
  const hints = payslipNetHints(live);
  return `<div class="payslip-net" data-payslip-net-block>
    <p class="payslip-net-line"><span>Pay total</span><strong>${formatMoney(payslipGrossPaidPence(live))}</strong></p>
    <p class="payslip-net-line"><span>Deductions</span><strong>−${formatMoney(payslipDeductionsPence(live))}</strong></p>
    <p class="payslip-net-line total"><span>Net</span><strong data-payslip-net>${formatMoney(payslipNetPence(live))}</strong></p>
    ${check
      ? (check.matches
        ? `<p class="payslip-net-check ok">Matches the net on the slip.${resolved ? ` Read as: ${esc(payslipReadingSummary(resolved))}` : ""}</p>`
        : `<p class="payslip-net-check off">${esc(`${formatMoney(Math.abs(check.differencePence))} ${check.differencePence > 0 ? "more" : "less"} than the ${formatMoney(check.statedPence)} on the slip.`)}</p>
           ${hints.map((hint) => `<p class="payslip-net-hint">${esc(hint)}</p>`).join("")}`)
      : ""}
    ${payslipReadings(live)}
  </div>`;
}

/**
 * The payslip prints its net, so typing that one figure settles how gross is
 * written and whether a benefit is money — no category to choose, no
 * convention to learn. The list of readings is the fallback for when the typed
 * net matches nothing, or matches more than one thing.
 */
function payslipReadings(live) {
  if (resolvedPayslipReading(live)) return "";
  const readings = payslipNetReadings(live);
  if (readings.length < 2) return "";
  return `<div class="payslip-readings">
    <p class="payslip-readings-head">Which of these is the net on your payslip?</p>
    ${readings.map((reading) => `<button type="button" class="payslip-reading${reading.current ? " on" : ""}${reading.matchesStated ? " match" : ""}"
      data-action="payslip-reading" data-before-sacrifice="${reading.grossBeforeSacrifice ? "1" : "0"}" data-excludes-bonus="${reading.grossExcludesBonus ? "1" : "0"}">
      <span class="payslip-reading-net">${formatMoney(reading.netPence)}</span>
      <span class="payslip-reading-label">${esc(reading.label)}</span>
    </button>`).join("")}
    <p class="helper">Picking one just says how to read Gross. It never changes the figures you typed.</p>
  </div>`;
}

function payslipFormCategories(slip, personId) {
  if (modal.slipCategories) return keepPayslipFormRows(modal.slipCategories);
  if (slip?.id) {
    const master = masterPayslipCategories(household());
    const used = master.filter((category) => (payslipAmountForCategory(slip, category) || 0) !== 0);
    modal.slipCategories = keepPayslipFormRows(used);
  } else {
    modal.slipCategories = keepPayslipFormRows(
      defaultCategoriesForNewPayslip(household(), personId || household().people[0]?.id),
    );
  }
  if (modal.payslipSignFlips == null) {
    const flips = {};
    for (const category of modal.slipCategories || []) {
      if (!payslipCategorySupportsSignFlip(category)) continue;
      const stored = payslipAmountForCategory(slip, category);
      const effect = payslipCategorySignedEffectPence(category, stored);
      if (payslipCategorySignIsFlipped(category, effect)) flips[category.id] = true;
    }
    modal.payslipSignFlips = flips;
  }
  return modal.slipCategories;
}

function payslipCategoryParseSide(category) {
  if (["bonus", "benefits"].includes(category.kind)) return "in";
  if (category.kind === "sacrifice") return "sacrifice";
  if (["tax", "ni", "pension"].includes(category.kind)) return "out";
  return payslipCategorySide(category.kind, category);
}

function payslipCategoryFieldInputValue(category, storedPence) {
  if (!Number.isInteger(storedPence) || storedPence === 0) return "";
  if (payslipCategorySupportsSignFlip(category)) {
    return moneyFieldValue(Math.abs(storedPence));
  }
  if (category.kind === "sacrifice") return moneyFieldValue(Math.abs(storedPence));
  if (["bonus", "benefits"].includes(category.kind)) {
    return storedPence < 0 ? signedFieldValue(storedPence) : moneyFieldValue(storedPence);
  }
  const side = payslipCategoryParseSide(category);
  if (side === "in") {
    return storedPence < 0 ? signedFieldValue(storedPence) : moneyFieldValue(storedPence);
  }
  if (storedPence > 0) return `+${moneyFieldValue(storedPence)}`;
  return moneyFieldValue(Math.abs(storedPence));
}

function payslipSignFlipIsOn(categoryId, category, effectPence = 0) {
  if (modal?.payslipSignFlips && Object.prototype.hasOwnProperty.call(modal.payslipSignFlips, categoryId)) {
    return Boolean(modal.payslipSignFlips[categoryId]);
  }
  return payslipCategorySignIsFlipped(category, effectPence);
}

function payslipSignedEffectControl(category, effectPence) {
  if (!Number.isInteger(effectPence) || effectPence === 0) {
    return `<span class="payslip-line-effect muted" data-cat-effect-placeholder> </span>`;
  }
  if (!payslipCategorySupportsSignFlip(category)) {
    const positive = effectPence > 0;
    return `<span class="payslip-line-effect ${positive ? "plus" : "minus"}">${positive ? "+" : "−"}${formatMoney(Math.abs(effectPence))}</span>`;
  }
  const positive = effectPence > 0;
  const flipped = payslipSignFlipIsOn(category.id, category, effectPence);
  return `<button type="button" class="payslip-line-effect payslip-line-effect-toggle ${positive ? "plus" : "minus"}" data-action="payslip-flip-sign" data-id="${esc(category.id)}" aria-pressed="${flipped ? "true" : "false"}" aria-label="Flip sign" title="Flip sign"><span aria-hidden="true">± ${positive ? "+" : "−"}${formatMoney(Math.abs(effectPence))}</span></button>`;
}

function payslipCategoryField(category, slip) {
  const stored = payslipAmountForCategory(slip, category);
  const effect = payslipCategorySignedEffectPence(category, stored);
  return `<div class="payslip-cat-row" data-payslip-category="${esc(category.id)}">
    <span class="payslip-cat-name">${esc(category.label)}<small>${esc(payslipKindLabel(category.kind, category))}</small></span>
    <div class="payslip-cat-amount">
      ${moneyControl({
        value: payslipCategoryFieldInputValue(category, stored),
        extra: `data-cat-amount="${esc(category.id)}"`,
        placeholder: "0.00",
      })}
      <span class="payslip-line-effect-wrap" data-cat-effect="${esc(category.id)}">${payslipSignedEffectControl(category, effect)}</span>
    </div>
    <button type="button" class="danger-link" data-action="remove-payslip-category" data-id="${esc(category.id)}">Remove</button>
  </div>`;
}

function livePayslipFromForm(slip, categories) {
  const form = document.querySelector("#payslip-form");
  const base = { ...(slip || {}) };
  if (!form) return applyPayslipCategoryAmounts(base, categories || []);
  const data = new FormData(form);
  const readMoney = (name) => {
    const value = parseMoneyAllowZero(data.get(name));
    return value == null ? 0 : value;
  };
  return applyPayslipCategoryAmounts({
    ...base,
    grossPence: readMoney("gross"),
    salaryPence: readMoney("salary"),
    statedNetPence: readMoney("statedNet"),
    grossBeforeSacrifice: data.get("grossBeforeSacrifice") === "on",
    grossExcludesBonus: data.get("grossExcludesBonus") === "on",
    benefitsPaid: data.get("benefitsPaid") === "on",
  }, modal.slipCategories || categories || [], form);
}

function applyPayslipCategoryAmounts(slip, categories, form = document.querySelector("#payslip-form")) {
  const next = {
    ...slip,
    bonusPence: 0,
    benefitsPence: 0,
    salarySacrificePensionPence: 0,
    reliefAtSourcePensionPence: 0,
    grossBeforeSacrifice: Boolean(slip?.grossBeforeSacrifice),
    grossExcludesBonus: Boolean(slip?.grossExcludesBonus),
    benefitsPaid: Boolean(slip?.benefitsPaid),
    taxPence: 0,
    niPence: 0,
    otherDeductions: [],
  };
  for (const category of categories || []) {
    const raw = form?.querySelector(`[data-cat-amount="${category.id}"]`)?.value;
    const parseSide = payslipCategoryParseSide(category);
    let amount;
    if (raw == null) {
      amount = payslipAmountForCategory(slip, category);
    } else if (parseSide === "sacrifice") {
      const mag = parseMoneyAllowZero(raw);
      if (mag === null) continue;
      amount = Math.abs(mag);
    } else {
      const signFlipped = payslipCategorySignFlippedFromForm(category, form);
      amount = payslipParseCategoryLineAmount(raw, category, { signFlipped });
      if (amount === null) continue;
    }
    if (category.kind === "bonus") next.bonusPence = Math.abs(amount);
    else if (category.kind === "benefits") next.benefitsPence = Math.abs(amount);
    else if (category.kind === "sacrifice") next.salarySacrificePensionPence = Math.abs(amount);
    else if (category.kind === "pension") next.reliefAtSourcePensionPence = amount;
    else if (category.kind === "tax") next.taxPence = amount;
    else if (category.kind === "ni") next.niPence = amount;
    else {
      next.otherDeductions.push({
        id: category.id,
        label: category.label,
        amountPence: amount || 0,
        kind: migratePayslipCategoryKind(category.kind, category),
        ...(payslipCategoryOnTop(category) ? { onTop: true } : {}),
      });
    }
  }
  next.netPence = payslipNetPence(next);
  return next;
}

function donationForm() {
  const item = modal.item || {};
  return `<form id="donation-form">${modalHead(item.id ? "Edit donation" : "Add a donation")}
    <label>Who<input required maxlength="80" name="who" value="${esc(item.who || household().people[0]?.name || "")}" /></label>
    <label>Charity<input required maxlength="80" name="charity" value="${esc(item.charity)}" /></label>
    <label>Date<input required type="date" name="date" value="${item.date || today()}" /></label>
    ${moneyLabel("Amount", "amount", item.amountPence)}
    <label class="check-row"><input type="checkbox" name="giftAid" ${item.giftAid ? "checked" : ""} /><span>Gift Aid (25%)</span></label>
    <p class="helper">Tax year is taken from the date (6 April). Gross with Gift Aid is the amount plus 25%.</p>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item.id ? "Save donation" : "Add donation"}</button>
    ${item.id ? '<button class="danger-link" type="button" data-action="confirm-delete-donation">Delete donation</button>' : ""}
  </form>`;
}

function truncateForToast(text, max = 24) {
  let t = String(text || "").trim();
  t = t.replace(/\s*\(edited\)\s*$/i, "").trim() || String(text || "").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const word = cut.replace(/\s+\S*$/, "").trim();
  const base = word.length >= max * 0.5 ? word : cut;
  return `${base}…`;
}

function inventorySaveToastLabel(verb, name) {
  return `${verb} · ${truncateForToast(name)}`;
}

function showToast(message, { action, actionLabel } = {}) {
  toast.replaceChildren();
  const text = document.createElement("span");
  text.className = "toast-text";
  text.textContent = message;
  toast.append(text);
  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toast-undo";
    button.dataset.action = action;
    button.textContent = actionLabel || "Undo";
    toast.append(button);
  }
  toast.classList.toggle("has-action", Boolean(action));
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    toast.classList.remove("show");
    toast.classList.remove("has-action");
  }, action ? 4200 : 2600);
}

function closeSwipeRows(except) {
  document.querySelectorAll(".swipe-row.open").forEach((row) => {
    if (row !== except) {
      row.classList.remove("open");
      const front = row.querySelector(".swipe-row-front");
      if (front) front.style.transform = "";
    }
  });
}

function finishSwipe(open) {
  if (!swipeState?.row) {
    swipeState = null;
    return;
  }
  const { row } = swipeState;
  const front = row.querySelector(".swipe-row-front");
  row.classList.toggle("open", open);
  if (front) front.style.transform = "";
  swipeState = null;
}

function removeListedItem(list, id, label) {
  const item = findIn(list, id);
  if (!item) return;
  lastDeleted = { list, item: structuredClone(item) };
  applyLocal(() => {
    household()[list] = (household()[list] || []).filter((row) => row.id !== id);
  });
  showToast(`Deleted ${label}`, { action: "undo-delete", actionLabel: "Undo" });
}

function showFormError(message, root = null) {
  const scope = root || document.querySelector("#modal-root .modal form, #inv-quick-confirm-form, #modal-root form") || document;
  const element = scope.querySelector?.("#form-error") || scope.querySelector?.("[id='form-error']")
    || document.querySelector("#modal-root #form-error, #inv-quick-confirm-form #form-error");
  if (element) {
    element.textContent = message;
    element.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  } else showToast(message);
}

function setBusy(form, busy) {
  const button = form?.querySelector("button[type=submit]");
  if (button) {
    button.disabled = busy;
    if (busy) button.dataset.label = button.dataset.label || button.textContent;
    button.textContent = busy ? "Saving…" : (button.dataset.label || button.textContent);
  }
}

function openTransaction(type, friendId, transaction) {
  if (!store.friends.length) return openFriendForm();
  modal = { kind: "transaction", type, friendId, transaction };
  renderModal();
  updateLiveSplit();
}

function openFriendForm(friend) { modal = { kind: "friend", friend }; renderModal(); }
function closeModal() { stopListening(); modal = null; render(); }

function findIn(list, id) {
  return (household()[list] || []).find((item) => item.id === id);
}

function openItem(kind, list, id) {
  modal = { kind, item: id ? findIn(list, id) : (kind === "weekly-extra" ? { month: viewMonth } : {}) };
  if (kind === "payslip") {
    const payslip = id ? findIn("payslips", id) : {};
    modal = { kind, payslip, slipCategories: undefined, payslipSignFlips: undefined };
  }
  if (kind === "person") modal = { kind, person: id ? personById(id) : {} };
  if (kind === "payslip-category") {
    modal = {
      kind,
      item: id ? masterPayslipCategories(household()).find((item) => item.id === id) : {},
    };
  }
  renderModal();
}

function askDelete(target, id, label, copy) {
  modal = { kind: "delete", target, id, label, copy };
  renderModal();
}

function testInventorySeed() {
  try {
    const raw = sessionStorage.getItem("tab.test.inventory");
    if (raw) return parseInventory(JSON.parse(raw));
  } catch { /* ignore */ }
  return undefined;
}

function testMediaSeed() {
  try {
    const raw = sessionStorage.getItem("tab.test.inventory-media");
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return undefined;
}

function testScanMediaSeed() {
  try {
    const raw = sessionStorage.getItem("tab.test.inventory-scans");
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return undefined;
}

function scanThumbSrc(id) {
  if (!id) return "";
  const blob = scanMedia.blobs?.[id];
  return blob ? mediaDataUrl(blob) : "";
}

/** The picture to show for an item: its own photo, else the scan it came from. */
function inventoryItemPictureSrc(item) {
  return inventoryMediaThumbSrc(item?.photoId) || scanThumbSrc(item?.scanPhotoId);
}

function inventoryMediaThumbSrc(photoId) {
  if (!photoId) return "";
  const blob = inventoryMedia.blobs?.[photoId];
  return blob ? mediaDataUrl(blob) : "";
}

function cacheOfflineInventorySnapshot() {
  if (!inventoryReady()) return;
  writeOfflineSnapshot(inventory, inventoryMedia);
}

function openLocalWorkbook() {
  localSession = true;
  session = { login: "local", token: "" };
  gist = {
    identify: async () => ({ login: "local" }),
    read: async () => ({ store: emptyStore(), gistId: "local" }),
    write: async (next) => ({ store: parseStore(next), gistId: "local" }),
  };
  store = emptyStore();
  gistId = "local";
  inventoryClient = createMemoryInventoryStore(testInventorySeed());
  mediaClient = createMemoryMediaStore(testMediaSeed());
  scanMediaClient = createMemoryMediaStore(testScanMediaSeed());
  loadInventory();
  boot = { name: "ready" };
  sync = { name: "local" };
  window.__tabInventoryTest = () => ({
    count: inventory.items.length,
    names: inventory.items.map((item) => item.name).sort(),
  });
  window.__tabE2e = {
    scrollLocked: () => document.body.dataset.sheetScrollLock === "1",
    modalOpen: () => document.body.classList.contains("modal-open"),
    store: () => JSON.parse(JSON.stringify(store)),
    household: () => JSON.parse(JSON.stringify(household())),
    scanMedia: () => JSON.parse(JSON.stringify(scanMedia)),
    inventory: () => JSON.parse(JSON.stringify({
      items: inventory.items,
      places: inventory.places || [],
      containers: inventory.containers || [],
    })),
    patchLocalHousehold(mutator) {
      if (!localSession) throw new Error("Local workbook only.");
      withStoreUpdate(() => mutator(household()));
      render();
    },
    openSheet(kind, list, id) {
      if (kind === "transaction-expense") openTransaction("expense", list);
      else if (kind === "transaction-repayment") openTransaction("repayment", list);
      else if (kind === "friend") openFriendForm(id ? byId(id) : undefined);
      else if (kind === "inv-place") openInventoryPlace();
      else if (kind === "inv-item") openInventoryItem(null, "");
      else if (kind === "inv-locations") openInventoryLocations();
      else if (kind === "inv-ai-settings") openInventoryAiSettings();
      else openItem(kind, list, id);
    },
    aiSettings: () => readAiSettings(localStorage),
    async runPhotoScanFromFile(file) {
      await startPhotoScanFromFile(file);
    },
    openInventoryItemEdit(itemId) {
      openInventoryItem(itemId || null, "");
    },
    async runOutItem(itemId) {
      if (!inventoryItem(itemId)) {
        return { ok: false, reason: "no-item", ready: inventoryReady(), itemCount: inventory.items.length };
      }
      await runOutInventoryItem(itemId);
      const row = inventoryItem(itemId);
      return { ok: true, stock: row?.stock, count: row?.count, price: row?.priceEstimate?.amount_gbp ?? null };
    },
    openInventoryConfirmFixture(proposal, said = "") {
      const row = { ...proposal, said: said || proposal.said || "" };
      if ((row.pickId === "new" || row.forceNew) && !proposalHadSpokenLocation(row)) {
        clearResolvedLocationFromProposal(row);
      }
      inventoryInlineUpdate = {
        phase: "confirm",
        text: said,
        draftText: said,
        proposal: row,
        error: "",
      };
      modal = null;
      render();
    },
    openPhotoScanReviewFixture(itemRows, previewDataUrl = "") {
      const payload = validatePhotoScanPayload({ items: itemRows });
      if (!payload) throw new Error("Invalid photo scan fixture.");
      const m = /^data:(image\/(?:jpeg|webp));base64,(.+)$/.exec(previewDataUrl || "");
      modal = {
        kind: "inv-photo-scan-review",
        previewSrc: previewDataUrl || "",
        scanThumb: m ? { id: `sc-test-${Date.now().toString(36)}`, mime: m[1], data: m[2], w: null, h: null } : null,
        rows: buildScanReviewRows(inventory, payload),
      };
      renderModal();
    },
  };
  history.replaceState(null, "", `${location.pathname}#/home`);
  render();
}

function signOut() {
  void sessionStore.clear();
  session = null;
  gist = null;
  store = emptyStore();
  gistId = null;
  localSession = false;
  stopListening();
  inventory = emptyInventory();
  inventoryState = { name: "idle" };
  inventoryClient = null;
  mediaClient = null;
  scanMediaClient = null;
  scanMedia = emptyMediaStore();
  inventoryMedia = emptyMediaStore();
  inventorySearch = { text: "", found: null };
  boot = { name: "signed-out" };
  modal = null;
  history.replaceState(null, "", `${location.pathname}#/home`);
  render();
}

document.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  const swipeRow = event.target.closest("[data-swipe]");
  if (!event.target.closest(".swipe-delete")) closeSwipeRows(swipeRow);
  if (!target) return;
  const { action, id, screen: nextScreen, extra } = target.dataset;
  if (swipeRow?.classList.contains("open")) {
    const keep = action.startsWith("remove-") || action === "toggle-oneoff" || action.startsWith("tick-");
    if (!keep) {
      event.preventDefault();
      closeSwipeRows();
      return;
    }
  }

  if (action.startsWith("inv-") && !inventoryClickRoutedGlobally(action)) {
    handleInventoryClick(action, target, event);
    return;
  }
  if (action === "remove-inv-item") {
    event.preventDefault();
    event.stopPropagation();
    removeInventoryItem(id);
    return;
  }
  if (action === "tick-inv-bought") {
    event.preventDefault();
    markBought(id);
    return;
  }
  if (action === "retry-inventory-sync") {
    persistInventory().catch(() => {});
    return;
  }

  if (action === "go") {
    event.preventDefault();
    closeModal();
    if (nextScreen === "planned") setScreen({ name: "planned" });
    else setScreen({ name: nextScreen || "home" });
  }
  if (action === "go-home") setScreen({ name: "home" });
  // More's list navigates by row, and a row carries data-id rather than
  // data-screen, so it gets its own action instead of bending the row shape.
  if (action === "go-room" && MORE_ROOMS.some(([route]) => route === id)) {
    event.preventDefault();
    closeModal();
    setScreen({ name: id });
  }
  if (action === "inv-ai-settings") {
    event.preventDefault();
    openInventoryAiSettings();
  }
  if (action === "inv-ai-test-key") {
    event.preventDefault();
    testApiKeyFromModal();
  }
  if (action === "go-month") {
    // Same floor as the arrows: the months listed all start at this one, and a
    // stale one in the markup must not take the app backwards.
    const asked = event.target.closest("[data-month]").dataset.month;
    viewMonth = asked >= monthKey() ? asked : monthKey();
    render();
  }
  if (action === "go-planned") setScreen({ name: "planned" });
  if (action === "go-weeklies") setScreen({ name: "weeklies" });
  if (action === "go-monthlies") setScreen({ name: "monthlies" });
  if (action === "go-annual") setScreen({ name: "annual" });
  if (action === "home") { event.preventDefault(); setScreen({ name: "home" }); closeModal(); }
  if (action === "open-friend") setScreen({ name: "friend", friendId: id });
  if (action === "month-prev") {
    // Never behind this month, whichever way the button was reached.
    const back = addMonths(viewMonth, -1);
    if (back >= monthKey()) { viewMonth = back; render(); }
  }
  if (action === "month-next") { viewMonth = addMonths(viewMonth, 1); render(); }
  if (action === "month-now") { viewMonth = monthKey(); render(); }

  if (action === "add-friend") openFriendForm();
  if (action === "edit-friend") openFriendForm(byId(id));
  if (action === "add-expense") openTransaction("expense", id);
  if (action === "add-repayment") openTransaction("repayment", id);
  if (action === "edit-transaction") {
    const transaction = store.transactions.find((item) => item.id === id);
    if (transaction) openTransaction(transaction.type, transaction.friendId, transaction);
  }
  if (action === "add-person") openItem("person");
  if (action === "edit-person") openItem("person", "people", id);
  if (action === "add-bill") openItem("monthly");
  if (action === "edit-bill") openItem("monthly", "monthlies", id);
  if (action === "add-monthly") openItem("monthly");
  if (action === "edit-monthly") openItem("monthly", "monthlies", id);
  if (action === "add-envelope") openItem("weekly-rule");
  if (action === "edit-envelope") openItem("weekly-rule", "weeklyRules", id);
  if (action === "add-weekly-rule") openItem("weekly-rule");
  if (action === "edit-weekly-rule") openItem("weekly-rule", "weeklyRules", id);
  if (action === "add-weekly-extra") openItem("weekly-extra");
  if (action === "edit-weekly-extra") openItem("weekly-extra", "weeklyExtras", id);
  if (action === "add-card") openItem("card");
  if (action === "edit-card") openItem("card", "cards", id);
  if (action === "add-pending") openItem("pending");
  if (action === "edit-pending") openItem("pending", "pendings", id);
  if (action === "edit-per-diem") openItem("per-diem");
  if (action === "add-payslip-category-master") openItem("payslip-category");
  if (action === "edit-payslip-category") openItem("payslip-category", "payslipCategories", id);
  if (action === "add-sub") openItem("sub");
  if (action === "edit-sub") openItem("sub", "cardSubs", id);
  if (action === "add-oneoff") openItem("oneoff");
  if (action === "edit-oneoff") openItem("oneoff", "oneOffs", id);
  if (action === "payslip-reading") {
    event.preventDefault();
    const form = document.querySelector("#payslip-form");
    if (form) {
      form.elements.grossBeforeSacrifice.value = event.target.closest("[data-before-sacrifice]").dataset.beforeSacrifice === "1" ? "on" : "";
      form.elements.grossExcludesBonus.value = event.target.closest("[data-excludes-bonus]").dataset.excludesBonus === "1" ? "on" : "";
      updatePayslipNet();
    }
  }
  if (action === "add-exception") openItem("exception");
  if (action === "edit-exception") openItem("exception", "exceptions", id);
  if (action === "add-setaside") openItem("setaside");
  if (action === "edit-setaside") openItem("setaside", "setAsides", id);
  if (action === "add-fromsavings") openItem("fromsavings");
  if (action === "edit-fromsavings") openItem("fromsavings", "fromSavings", id);
  if (action === "add-annual") openItem("annual");
  if (action === "edit-annual") openItem("annual", "annualBills", id);
  if (action === "add-pot") openItem("pot");
  if (action === "edit-pot") openItem("pot", "pots", id);
  if (action === "add-pension") openItem("pension");
  if (action === "edit-pension") openItem("pension", "pensions", id);
  if (action === "edit-pension-value" && modal?.item?.id) {
    modal = { kind: "pension-value", pensionId: modal.item.id, month: id };
    renderModal();
  }
  if (action === "back-to-pension" && modal?.pensionId) openItem("pension", "pensions", modal.pensionId);
  if (action === "add-payslip") openItem("payslip");
  if (action === "edit-payslip") openItem("payslip", "payslips", id);
  if (action === "add-donation") openItem("donation");
  if (action === "edit-donation") openItem("donation", "donations", id);

  if (action === "toggle-oneoff") {
    event.preventDefault();
    applyLocal(() => {
      const item = findIn("oneOffs", id);
      if (item) item.purchased = !item.purchased;
    });
  }
  if (action === "remove-oneoff") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("oneOffs", id, "one-off");
  }
  if (action === "remove-exception") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("exceptions", id, "exception");
  }
  if (action === "remove-setaside") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("setAsides", id, "held-back amount");
  }
  if (action === "remove-fromsavings") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("fromSavings", id, "transfer in");
  }
  if (action === "remove-monthly") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("monthlies", id, "monthly");
  }
  if (action === "remove-weekly-rule") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("weeklyRules", id, "weekly");
  }
  if (action === "remove-weekly-extra") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("weeklyExtras", id, "weekly extra");
  }
  if (action === "remove-annual") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("annualBills", id, "annual bill");
  }
  if (action === "remove-donation") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("donations", id, "donation");
  }
  if (action === "undo-delete") {
    event.preventDefault();
    if (!lastDeleted) return;
    const restored = lastDeleted;
    lastDeleted = null;
    applyLocal(() => {
      const list = household()[restored.list] || [];
      if (!list.some((row) => row.id === restored.item.id)) list.push(restored.item);
      household()[restored.list] = list;
    });
    showToast("Restored");
  }
  if (action === "tick-envelope" || action === "tick-weekly-slot") {
    event.preventDefault();
    applyLocal(() => {
      if (!household().weeklyRules) household().weeklyRules = [];
      if (!household().weeklyExtras) household().weeklyExtras = [];
      toggleWeeklySlotTick(household(), id, viewMonth);
    });
  }
  if (action === "add-pending-row") {
    event.preventDefault();
    const newId = uid();
    applyLocal(() => {
      addPendingRow(household(), { id: newId, amountPence: 0, note: "", month: viewMonth });
    });
    focusPendingAmountInput(newId);
  }
  if (action === "clear-pending") {
    event.preventDefault();
    askDelete("pending-all", "", "the pending table", "Amounts go. Card balances stay.");
  }
  if (action === "remove-pending-row") {
    event.preventDefault();
    event.stopPropagation();
    removeListedItem("pendings", id, "pending row");
  }
  if (action === "payslip-flip-sign") {
    event.preventDefault();
    event.stopPropagation();
    const catId = target.dataset.id || target.closest("[data-id]")?.dataset.id;
    if (!catId) return;
    const category = modal?.slipCategories?.find((row) => row.id === catId);
    const form = document.querySelector("#payslip-form");
    const raw = form?.querySelector(`[data-cat-amount="${catId}"]`)?.value;
    let effect = 0;
    if (category && raw != null) {
      const parsed = payslipParseCategoryLineAmount(raw, category, { signFlipped: false });
      effect = parsed === null ? 0 : payslipCategorySignedEffectPence(category, parsed);
    }
    const on = payslipSignFlipIsOn(catId, category, effect);
    modal.payslipSignFlips = { ...(modal.payslipSignFlips || {}), [catId]: !on };
    updatePayslipCategoryEffects();
    updatePayslipNet();
    return;
  }
  if (action === "remove-payslip-category") {
    event.preventDefault();
    event.stopPropagation();
    snapshotPayslipForm();
    modal.slipCategories = keepPayslipFormRows((modal.slipCategories || []).filter((item) => item.id !== id));
    renderModal();
  }
  if (action === "show-extra") {
    document.querySelector(`[data-extra-field="${extra}"]`)?.classList.remove("hidden");
    target.remove();
  }

  if (action === "close-modal" || action === "modal-close") closeModal();
  if (action === "confirm-delete-transaction") askDelete("transaction", modal.transaction.id, "this entry");
  if (action === "confirm-delete-friend") askDelete("friend", modal.friend.id, "friend and history");
  if (action === "confirm-delete-person") askDelete("person", modal.person.id, "this person", "Their income and payslip rows will be removed. Donations keep the typed name.");
  if (action === "confirm-delete-bill") askDelete("monthly", modal.item.id, "this monthly");
  if (action === "confirm-delete-monthly") askDelete("monthly", modal.item.id, "this monthly");
  if (action === "confirm-delete-envelope") askDelete("weekly-rule", modal.item.id, "this weekly rule");
  if (action === "confirm-delete-weekly-rule") askDelete("weekly-rule", modal.item.id, "this weekly rule");
  if (action === "confirm-delete-weekly-extra") askDelete("weekly-extra", modal.item.id, "this extra");
  if (action === "confirm-delete-card") askDelete("card", modal.item.id, "this card");
  if (action === "confirm-delete-pending") askDelete("pending", modal.item.id, "this pending amount");
  if (action === "confirm-delete-payslip-category") askDelete("payslip-category", modal.item.id, "this category");
  if (action === "confirm-delete-sub") askDelete("sub", modal.item.id, "this subscription");
  if (action === "confirm-delete-oneoff") askDelete("oneoff", modal.item.id, "this one-off");
  if (action === "confirm-delete-exception") askDelete("exception", modal.item.id, "this exception");
  if (action === "confirm-delete-setaside") askDelete("setaside", modal.item.id, "this held-back amount");
  if (action === "confirm-delete-fromsavings") askDelete("fromsavings", modal.item.id, "this transfer in");
  if (action === "confirm-delete-annual") askDelete("annual", modal.item.id, "this annual bill");
  if (action === "confirm-delete-pot") askDelete("pot", modal.item.id, "this pot");
  if (action === "confirm-delete-pension") askDelete("pension", modal.item.id, "this pension", "The pension and its value history are removed.");
  if (action === "confirm-delete-pension-value") {
    modal = { kind: "delete", target: "pension-value", id: modal.pensionId, month: modal.month, label: `the ${monthLabel(modal.month)} value`, copy: "Only this month’s figure goes. The pension and its other months stay." };
    renderModal();
  }
  if (action === "fill-payslip-from-last") {
    snapshotPayslipForm();
    const current = modal.payslip || {};
    const last = previousPayslipForPerson(household(), current.personId, current.periodMonth || "");
    if (!last) return;
    // Any category last month used has to be on the form before its amount can
    // land in it, so the two lists are merged first.
    const merged = keepPayslipFormRows([
      ...(modal.slipCategories || []),
      ...usedPayslipCategories(last, masterPayslipCategories(household())),
    ]);
    const { fills } = payslipFillFromPrevious(current, last, merged);
    modal.slipCategories = merged;
    modal.payslip = payslipWithFills(current, fills);
    renderModal();
    showToast(fills.length
      ? `Filled ${fills.length} ${fills.length === 1 ? "box" : "boxes"} from ${monthLabel(last.periodMonth)}`
      : "Nothing left to fill");
    return;
  }
  if (action === "confirm-delete-payslip") askDelete("payslip", modal.payslip.id, "this payslip");
  if (action === "confirm-delete-donation") askDelete("donation", modal.item.id, "this donation");

  if (action === "delete-confirmed") {
    const targetModal = modal;
    if (targetModal.target === "person" && household().people.length <= 1) {
      showToast("Keep at least one person.");
      return;
    }
    if (targetModal.target === "pending-all") {
      applyLocal(() => {
        clearPendingsForMonth(household(), viewMonth);
      });
      closeModal();
      showToast("Pending cleared");
      return;
    }
    const saved = await withStoreUpdate(() => {
      if (targetModal.target === "transaction") store.transactions = store.transactions.filter((transaction) => transaction.id !== targetModal.id);
      if (targetModal.target === "friend") {
        store.friends = store.friends.filter((friend) => friend.id !== targetModal.id);
        store.transactions = store.transactions.filter((transaction) => transaction.friendId !== targetModal.id);
        screen = { name: "tabs" };
      }
      const hh = household();
      if (targetModal.target === "person") {
        if (hh.people.length <= 1) {
          throw new Error("Keep at least one person.");
        }
        hh.people = hh.people.filter((person) => person.id !== targetModal.id);
        hh.incomes = hh.incomes.filter((item) => item.personId !== targetModal.id);
        hh.payslips = hh.payslips.filter((item) => item.personId !== targetModal.id);
      }
      if (targetModal.target === "bill") hh.bills = hh.bills.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "monthly") hh.monthlies = (hh.monthlies || []).filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "envelope") hh.envelopes = hh.envelopes.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "weekly-rule") hh.weeklyRules = (hh.weeklyRules || []).filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "weekly-extra") hh.weeklyExtras = (hh.weeklyExtras || []).filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "card") {
        hh.cards = hh.cards.filter((item) => item.id !== targetModal.id);
        hh.cardSubs = hh.cardSubs.map((item) => (item.cardId === targetModal.id ? { ...item, cardId: undefined } : item));
      }
      if (targetModal.target === "pending") hh.pendings = hh.pendings.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "payslip-category") {
        hh.payslipCategories = masterPayslipCategories(hh).filter((item) => item.id !== targetModal.id);
      }
      if (targetModal.target === "sub") hh.cardSubs = hh.cardSubs.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "oneoff") hh.oneOffs = hh.oneOffs.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "exception") hh.exceptions = (hh.exceptions || []).filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "setaside") hh.setAsides = (hh.setAsides || []).filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "fromsavings") hh.fromSavings = (hh.fromSavings || []).filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "annual") hh.annualBills = hh.annualBills.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "pot") hh.pots = hh.pots.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "pension") hh.pensions = hh.pensions.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "pension-value") {
        const pension = hh.pensions.find((item) => item.id === targetModal.id);
        if (!pension) throw new Error("That pension is gone.");
        Object.assign(pension, removePensionValue(pension, targetModal.month));
      }
      if (targetModal.target === "payslip") hh.payslips = hh.payslips.filter((item) => item.id !== targetModal.id);
      if (targetModal.target === "donation") hh.donations = hh.donations.filter((item) => item.id !== targetModal.id);
    });
    if (saved && targetModal.target === "pension-value") { openItem("pension", "pensions", targetModal.id); showToast("Entry removed"); }
    else if (saved) { closeModal(); showToast("Deleted"); }
    else showToast(sync.message || "Could not delete");
  }
  if (action === "sign-out") signOut();
  if (action === "dismiss-home-hint") {
    dismissSafariHomeHint();
    boot = { ...boot, showHomeScreenHint: false };
    render();
  }
  if (action === "local-workbook") {
    event.preventDefault();
    event.stopPropagation();
    openLocalWorkbook();
  }
  if (action === "reload") bootApp();
  if (action === "retry-sync") persist().catch(() => {});
  if (action === "discard-local") { clearLocalStore(); closeModal(); }
  if (action === "import-local") {
    const leftover = modal.leftover;
    const saved = await withStoreUpdate(() => { store = parseStore({ ...leftover, household: leftover.household || emptyHousehold() }); });
    if (saved) { clearLocalStore(); closeModal(); showToast("Imported from this browser"); }
    else showToast(sync.message || "Could not import");
  }
});

document.addEventListener("change", async (event) => {
  const action = event.target.dataset.action;
  if (action === "payslip-year") { payslipTaxYear = event.target.value; render(); }
  if (action === "ani-person") { aniPersonId = event.target.value; render(); }
  if (action === "ani-year") { aniTaxYear = event.target.value; render(); }
  if (action === "oneoff-paid-from") {
    // A due day only has anywhere to be used on a card line.
    document.querySelector("[data-oneoff-field=dueDay]")?.classList.toggle("hidden", event.target.value !== "card");
  }
  if (action === "weekly-cadence") {
    const cadence = event.target.value;
    document.querySelector("[data-weekly-field=weekday]")?.classList.toggle("hidden", cadence !== "weekday");
    document.querySelector("[data-weekly-field=times]")?.classList.toggle("hidden", cadence !== "times");
  }
  if (action === "add-payslip-category") {
    const value = event.target.value;
    if (!value) return;
    const category = masterPayslipCategories(household()).find((item) => item.id === value);
    if (!category) return;
    snapshotPayslipForm();
    modal.slipCategories = keepPayslipFormRows([...(modal.slipCategories || []), category]);
    event.target.value = "";
    renderModal();
  }
  if (action === "payslip-person") {
    if (modal?.kind !== "payslip" || modal.payslip?.id) return;
    snapshotPayslipForm();
    modal.payslip = { ...(modal.payslip || {}), personId: event.target.value };
    modal.slipCategories = defaultCategoriesForNewPayslip(household(), event.target.value);
    renderModal();
  }
  if (action === "payslip-cat-side") {
    document.querySelector("[data-payslip-cat-ontop]")?.classList.toggle("hidden", event.target.value !== "pay");
  }
});

document.addEventListener("change", async (event) => {
  if (event.target.dataset?.action === "inv-photo-scan-file") {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await startPhotoScanFromFile(file);
    return;
  }
  if (event.target.dataset?.action === "inv-row-photo-file") {
    const file = event.target.files?.[0];
    const itemId = invRowPhotoTargetId;
    event.target.value = "";
    invRowPhotoTargetId = null;
    if (!file || !itemId) return;
    try {
      const compressed = await compressImageFile(file);
      commitInventoryPhoto(compressed, itemId);
      render();
      showToast("Photo saved");
    } catch (error) {
      showToast(error.message || "Could not add that photo.");
    }
    return;
  }
  if (event.target.dataset?.action === "inv-photo-pick") {
    const file = event.target.files?.[0];
    if (!file || modal?.kind !== "inv-item") return;
    try {
      const compressed = await compressImageFile(file);
      modal.pendingPhoto = compressed;
      modal.clearPhoto = false;
      renderModal();
    } catch (error) {
      showToast(error.message || "Could not add that photo.");
    }
    event.target.value = "";
  }
});

document.addEventListener("change", (event) => {
  if (event.target.name?.startsWith("scanInclude_") && modal?.kind === "inv-photo-scan-review") {
    const form = event.target.closest("form");
    const n = form ? form.querySelectorAll('input[name^="scanInclude_"]:checked').length : 0;
    const btn = form?.querySelector("[data-scan-add-label]");
    if (btn) btn.textContent = n === 1 ? "Add 1 item" : `Add ${n} items`;
    event.target.closest(".inv-scan-review-row")?.classList.toggle("inv-scan-row-off", !event.target.checked);
    return;
  }
  if (event.target.dataset?.action === "inv-browser-mic-toggle") {
    try {
      localStorage.setItem(INV_BROWSER_MIC_KEY, event.target.checked ? "1" : "0");
    } catch { /* private mode */ }
    if (modal?.kind === "inv-update") renderModal({ focus: false });
    else if (screen.name === "inventory") render();
  }
  const stockInput = event.target;
  if (stockInput?.name === "stock" && stockInput.value === "out" && stockInput.form?.id === "inv-item-form"
    && modal?.kind === "inv-item" && modal.proposal?.itemId) {
    void runOutInventoryItem(modal.proposal.itemId);
  }
});

document.addEventListener("submit", (event) => {
  const handlers = {
    "friend-form": saveFriend,
    "transaction-form": saveTransaction,
    "login-form": signIn,
    "person-form": savePerson,
    "bill-form": saveMonthly,
    "monthly-form": saveMonthly,
    "envelope-form": saveWeeklyRule,
    "weekly-rule-form": saveWeeklyRule,
    "weekly-extra-form": saveWeeklyExtra,
    "card-form": saveCard,
    "sub-form": saveSub,
    "pending-form": savePending,
    "per-diem-form": savePerDiem,
    "payslip-category-form": savePayslipCategory,
    "home-card-form": saveHomeCard,
    "oneoff-form": saveOneOff,
    "exception-form": saveException,
    "setaside-form": saveSetAside,
    "fromsavings-form": saveFromSavings,
    "annual-form": saveAnnual,
    "pot-form": savePot,
    "pension-form": savePension,
    "pension-value-form": savePensionValue,
    "payslip-form": savePayslip,
    "donation-form": saveDonation,
    "inv-update-form": saveInventoryUpdate,
    "inv-unified-form": (e) => e.preventDefault(),
    "inv-quick-confirm-form": saveInventoryQuickConfirm,
    "inv-item-form": saveInventoryItem,
    "inv-container-form": saveInventoryContainer,
    "inv-container-delete-form": saveInventoryContainerDelete,
    "inv-place-form": saveInventoryPlace,
    "inv-place-delete-form": saveInventoryPlaceDelete,
    "inv-ai-settings-form": saveInventoryAiSettings,
    "inv-dup-merge-form": saveInventoryDupMerge,
    "inv-photo-scan-review-form": savePhotoScanReview,
  };
  const handler = handlers[event.target.id];
  if (handler) handler(event);
});

document.addEventListener("input", (event) => {
  if (event.target.id === "inv-quick-said" && screen.name === "inventory") {
    const value = event.target.value;
    inventoryInlineUpdate.draftText = value;
    clearTimeout(searchTimer);
    clearTimeout(classifyTimer);
    if (!value.trim()) {
      inventorySearch.text = "";
      inventorySearch.found = null;
      inventoryInlineUpdate.intentMode = "none";
      if (inventoryInlineUpdate.phase === "preview") {
        inventoryInlineUpdate = { ...inventoryInlineUpdate, phase: "idle", proposal: null };
      }
      patchInventoryUnifiedDom();
      return;
    }
    searchTimer = setTimeout(() => runInventorySearchOnly(value), 220);
    classifyTimer = setTimeout(() => runInventoryClassification(value), 420);
  }
  if (event.target.id === "inv-said" && modal?.kind === "inv-update") modal.text = event.target.value;
  if (event.target.name === "name" && modal?.kind === "inv-update" && modal.phase === "confirm") {
    const datalist = document.getElementById("inv-name-suggest");
    if (datalist) {
      const names = suggestItemNames(event.target.value, inventory.items);
      datalist.innerHTML = [...new Set([...names, ...inventory.items.map((item) => item.name)])]
        .slice(0, 12)
        .map((name) => `<option value="${esc(name)}"></option>`)
        .join("");
    }
    snapshotInventoryForm();
  }
  if (event.target.closest("#transaction-form")) updateLiveSplit();
  if (event.target.closest("#payslip-form")) updatePayslipNet();
  if (event.target.dataset?.scanName) updateScanNameParseHint(event.target);
  if (event.target.dataset?.invSuggest) renderInvSuggestList(event.target);
  if (event.target.closest("#per-diem-form")) updatePerDiemRate();
  const field = event.target.dataset.action;
  if (field === "pending-amount" || field === "pending-note") updatePendingField(event.target);
  if (field === "card-balance") updateCardBalance(event.target);
});

document.addEventListener("toggle", (event) => {
  const section = event.target.closest("[data-home-section]");
  if (section && event.target === section) {
    writeHomeSectionOpen(window.sessionStorage, section.dataset.homeSection, section.open);
  }
}, true);

document.addEventListener("pointerdown", (event) => {
  const ignore = event.target.closest(".tick, .swipe-delete");
  const row = event.target.closest("[data-swipe]");
  if (ignore || !row) {
    if (!row) closeSwipeRows();
    return;
  }
  swipeState = {
    row,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    offset: row.classList.contains("open") ? -SWIPE_DELETE_WIDTH : 0,
    opened: row.classList.contains("open"),
    axis: "",
  };
}, { passive: true });

document.addEventListener("pointermove", (event) => {
  if (!swipeState || event.pointerId !== swipeState.pointerId) return;
  const dx = event.clientX - swipeState.startX;
  const dy = event.clientY - swipeState.startY;
  if (!swipeState.axis) {
    swipeState.axis = swipeAxis(dx, dy);
    if (swipeState.axis !== "x") {
      if (swipeState.axis === "y") swipeState = null;
      return;
    }
    closeSwipeRows(swipeState.row);
    swipeState.row.setPointerCapture?.(event.pointerId);
  }
  const front = swipeState.row.querySelector(".swipe-row-front");
  swipeState.offset = swipeOffset(swipeState.opened, dx);
  if (front) front.style.transform = `translateX(${swipeState.offset}px)`;
}, { passive: true });

document.addEventListener("pointerup", (event) => {
  if (!swipeState || event.pointerId !== swipeState.pointerId) return;
  if (swipeState.axis !== "x") {
    swipeState = null;
    return;
  }
  suppressClick = true;
  finishSwipe(swipeShouldOpen(swipeState.offset));
}, { passive: true });

document.addEventListener("click", (event) => {
  if (!suppressClick) return;
  suppressClick = false;
  if (event.target.closest(".swipe-delete")) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

document.addEventListener("pointercancel", () => {
  if (!swipeState) return;
  finishSwipe(swipeState.opened);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal) closeModal();
});

window.addEventListener("hashchange", () => {
  screen = parseHash();
  if (boot.name === "ready") render();
});

window.addEventListener("popstate", () => {
  screen = parseHash();
  if (boot.name === "ready") render();
});

async function signIn(event) {
  event.preventDefault();
  const token = new FormData(event.target).get("token").trim();
  if (!token) return showFormError("Paste a GitHub token that can use gists.");
  setBusy(event.target, true);
  try {
    const client = createGistStore({ token });
    const identity = await client.identify();
    await sessionStore.write({ token, login: identity.login });
    await requestPersistentStorage();
    await bootApp();
  } catch (error) {
    showFormError(error.message);
    setBusy(event.target, false);
  }
}

async function saveFriend(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  const name = data.get("name").trim();
  const email = data.get("email").trim();
  if (!name) return showFormError("Add a name so you can find this tab.");
  if (email && !event.target.elements.email.checkValidity()) return showFormError("Add a valid email address or leave it blank.");
  const editing = Boolean(modal.friend?.id);
  const friendId = modal.friend?.id;
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    if (editing) Object.assign(byId(friendId), { name, email });
    else store.friends.push({ id: uid(), name, email, createdAt: new Date().toISOString() });
  });
  if (!saved) {
    showFormError(sync.message || "Could not save this friend.");
    setBusy(event.target, false);
    return;
  }
  closeModal();
  showToast(editing ? "Friend updated" : "Friend added");
}

/** Money for a field that may hold a credit, keeping the minus sign visible. */
function signedFieldValue(pence) {
  const amount = Number.isInteger(pence) ? pence : 0;
  return amount < 0 ? `-${moneyFieldValue(-amount)}` : moneyFieldValue(amount);
}

function requireSignedMoney(value, label) {
  const pence = parseSignedMoney(value);
  if (pence === null) throw new Error(`Enter a valid ${label}, such as 12.50 or -12.50.`);
  return pence;
}

function parseSignedMoney(value) {
  const input = String(value).trim();
  if (!input) return 0;
  const negative = input.startsWith("-");
  const pence = parseMoneyToPence(negative ? input.slice(1) : input.replace(/^\+/, ""));
  return pence === null ? null : negative ? -pence : pence;
}

/** Reads the split fields from the transaction form into the payload fields
 * store.js expects, throwing a user-facing message if the split doesn't add up. */
function splitPayloadFromForm(data, amountPence, paidBy) {
  const splitMode = data.get("splitMode") || "even";
  if (splitMode === "exact") {
    const owed = parseMoneyToPence(data.get("owed"));
    if (owed == null) throw new Error("Enter what’s owed on this one.");
    const mySharePence = paidBy === "friend" ? owed : amountPence - owed;
    splitExact(amountPence, mySharePence);
    return { splitMode: "exact", mySharePence };
  }
  if (splitMode === "shares") {
    const myShareUnits = Number(data.get("myUnits"));
    const friendShareUnits = Number(data.get("friendUnits"));
    splitByPeople(amountPence, myShareUnits, friendShareUnits);
    return { splitMode: "shares", myShareUnits, friendShareUnits };
  }
  return { myShareAdjustmentPence: 0 };
}

async function saveTransaction(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  const amountPence = parseMoneyToPence(data.get("amount"));
  const type = modal.transaction?.type || modal.type;
  if (!amountPence || amountPence <= 0) return showFormError("Enter an amount greater than zero.");
  const paidBy = data.get("paidBy");
  let splitPayload = {};
  if (type === "expense") {
    try { splitPayload = splitPayloadFromForm(data, amountPence, paidBy); } catch (error) { return showFormError(error.message); }
  }
  const friendId = modal.friendId || data.get("friendId");
  const payload = {
    friendId,
    type,
    amountPence,
    paidBy,
    description: data.get("description").trim(),
    date: data.get("date"),
    createdAt: modal.transaction?.createdAt || new Date().toISOString(),
    ...splitPayload,
  };
  const editing = Boolean(modal.transaction?.id);
  const transactionId = modal.transaction?.id;
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    if (editing) {
      const target = store.transactions.find((item) => item.id === transactionId);
      delete target.splitMode;
      delete target.mySharePence;
      delete target.myShareUnits;
      delete target.friendShareUnits;
      delete target.myShareAdjustmentPence;
      Object.assign(target, payload);
    } else store.transactions.push({ id: uid(), ...payload });
  });
  if (!saved) {
    showFormError(sync.message || "Could not save this entry.");
    setBusy(event.target, false);
    return;
  }
  closeModal();
  showToast(editing ? "Entry updated" : type === "expense" ? "Expense added" : "Transfer recorded");
}

async function saveNamedMoney(event, { list, build, toastAdd, toastEdit, afterAssign }) {
  event.preventDefault();
  const data = new FormData(event.target);
  let payload;
  try {
    payload = build(data, event.target);
  } catch (error) {
    return showFormError(error.message);
  }
  const existingId = modal.item?.id || modal.person?.id || modal.payslip?.id;
  const editing = Boolean(existingId);
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    if (!household()[list]) household()[list] = [];
    const collection = household()[list];
    if (editing) {
      const current = collection.find((item) => item.id === existingId);
      if (!current) throw new Error("That line is gone.");
      Object.assign(current, payload);
      afterAssign?.(current, data, payload);
    } else {
      collection.push({ id: uid(), ...payload });
    }
  });
  if (!saved) {
    showFormError(sync.message || "Could not save.");
    setBusy(event.target, false);
    return;
  }
  closeModal();
  showToast(editing ? toastEdit : toastAdd);
}

function requireMoney(value, label) {
  const pence = parseMoneyAllowZero(value);
  if (pence === null) throw new Error(`Enter a valid ${label}, such as 12.50.`);
  return pence;
}

function requireName(value, label) {
  const name = String(value || "").trim();
  if (!name) throw new Error(`Add a ${label}.`);
  return name;
}

function requireDueDay(value) {
  const day = Number(value);
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error("Due day must be between 1 and 31.");
  return day;
}

async function savePerson(event) {
  return saveNamedMoney(event, {
    list: "people",
    toastAdd: "Person added",
    toastEdit: "Name updated",
    build: (data) => ({ name: requireName(data.get("name"), "name") }),
  });
}

async function saveMonthly(event) {
  return saveNamedMoney(event, {
    list: "monthlies",
    toastAdd: "Monthly added",
    toastEdit: "Monthly updated",
    build: (data) => {
      const dueRoll = ["calendar", "nextWorking", "firstWorking"].includes(data.get("dueRoll"))
        ? data.get("dueRoll")
        : "calendar";
      return {
        name: requireName(data.get("name"), "name"),
        amountPence: requireMoney(data.get("amount"), "amount"),
        dueDay: dueRoll === "firstWorking" ? (Number(data.get("dueDay")) || 1) : requireDueDay(data.get("dueDay")),
        dueRoll,
        ...(data.get("paidFrom") === "cash" || data.get("paidFrom") === "card"
        ? { paidFrom: data.get("paidFrom") }
        : {}),
      };
    },
  });
}

async function saveWeeklyRule(event) {
  return saveNamedMoney(event, {
    list: "weeklyRules",
    toastAdd: "Weekly rule added",
    toastEdit: "Weekly rule updated",
    build: (data) => {
      const cadence = data.get("cadence") === "weekday" ? "weekday" : "times";
      const payload = {
        name: requireName(data.get("name"), "name"),
        amountPence: assertWeeklyRuleAmount(requireMoney(data.get("amount"), "typical amount")),
        cadence,
        tickedKeys: modal.item?.tickedKeys || [],
        paidFrom: modal.item?.paidFrom === "cash" ? "cash" : "card",
      };
      if (cadence === "times") {
        const times = Number(data.get("timesPerMonth"));
        if (!Number.isInteger(times) || times < 1 || times > 12) throw new Error("Times a month must be 1 to 12.");
        payload.timesPerMonth = times;
      }
      if (cadence === "weekday") {
        const weekday = Number(data.get("weekday"));
        if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw new Error("Pick a weekday.");
        payload.weekday = weekday;
      }
      return payload;
    },
  });
}

async function saveWeeklyExtra(event) {
  return saveNamedMoney(event, {
    list: "weeklyExtras",
    toastAdd: "Extra added",
    toastEdit: "Extra updated",
    build: (data) => ({
      name: requireName(data.get("name"), "name"),
      amountPence: requireMoney(data.get("amount"), "amount"),
      month: modal.item?.month || viewMonth,
      happened: Boolean(modal.item?.happened),
      paidFrom: modal.item?.paidFrom === "cash" ? "cash" : "card",
    }),
  });
}

async function saveCard(event) {
  return saveNamedMoney(event, {
    list: "cards",
    toastAdd: "Card added",
    toastEdit: "Card updated",
    build: (data) => {
      const amountPence = requireMoney(data.get("amount"), "balance");
      const pendingPence = requireMoney(data.get("pending"), "pending");
      const existing = modal.item || {};
      const snapshots = upsertMonthSnapshot(existing.snapshots || [], {
        month: viewMonth,
        amountPence,
        pendingPence,
        updatedOn: today(),
      });
      if (!existing.id || viewMonth === monthKey()) {
        return {
          name: requireName(data.get("name"), "name"),
          balancePence: amountPence,
          pendingPence,
          updatedOn: today(),
          snapshots,
        };
      }
      return {
        name: requireName(data.get("name"), "name"),
        balancePence: existing.balancePence || 0,
        pendingPence: existing.pendingPence || 0,
        updatedOn: existing.updatedOn || today(),
        snapshots,
      };
    },
  });
}

async function savePending(event) {
  return saveNamedMoney(event, {
    list: "pendings",
    toastAdd: "Pending added",
    toastEdit: "Pending updated",
    build: (data) => ({
      note: String(data.get("note") || "").trim(),
      amountPence: requireSignedMoney(data.get("amount"), "amount"),
      month: modal.item?.month || viewMonth,
    }),
  });
}

async function savePerDiem(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  let amountPence;
  try {
    amountPence = requireMoney(data.get("amount"), "amount");
  } catch (error) {
    return showFormError(error.message);
  }
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    household().perDiem = { amountPence };
  });
  if (!saved) {
    showFormError(sync.message || "Could not save.");
    setBusy(event.target, false);
    return;
  }
  closeModal();
  showToast("Per diem saved");
}

async function savePayslipCategory(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  let label;
  try {
    label = requireName(data.get("label"), "name");
  } catch (error) {
    return showFormError(error.message);
  }
  const existing = modal.item || {};
  const special = ["bonus", "benefits", "sacrifice", "pension", "tax", "ni"].includes(existing.kind);
  const side = data.get("side") === "pay" ? "pay" : "deduction";
  const kind = special ? existing.kind : side;
  const resolved = canonicalPayslipCategoryLabel(label, kind);
  if (resolved.builtinField) {
    return showFormError("That name belongs on the built-in Pension (relief at source) line, not as its own category.");
  }
  const payload = {
    id: existing.id || uid(),
    label: resolved.label,
    kind: special ? existing.kind : migratePayslipCategoryKind(resolved.kind, existing),
    ...(side === "pay" && data.get("onTop") === "on" ? { onTop: true } : {}),
  };
  if (!payload.onTop) delete payload.onTop;
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    const hh = household();
    const current = masterPayslipCategories(hh);
    if (existing.id) {
      hh.payslipCategories = current.map((item) => (item.id === existing.id ? payload : item));
    } else {
      hh.payslipCategories = [...current, payload];
    }
  });
  if (!saved) {
    showFormError(sync.message || "Could not save.");
    setBusy(event.target, false);
    return;
  }
  closeModal();
  showToast(existing.id ? "Category updated" : "Category added");
}

function saveHomeCard(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  const name = String(data.get("home-card-name") || "").trim();
  if (!name) return;
  let amountPence;
  try {
    amountPence = requireMoney(data.get("home-card-balance"), "balance");
  } catch (error) {
    showToast(error.message);
    return;
  }
  applyLocal(() => {
    const snapshots = upsertMonthSnapshot([], {
      month: viewMonth,
      amountPence,
      pendingPence: 0,
      updatedOn: today(),
    });
    household().cards.push({
      id: uid(),
      name,
      balancePence: amountPence,
      pendingPence: 0,
      updatedOn: today(),
      snapshots,
    });
  });
}

async function saveSub(event) {
  return saveNamedMoney(event, {
    list: "cardSubs",
    toastAdd: "Subscription added",
    toastEdit: "Subscription updated",
    build: (data) => {
      const payload = {
        name: requireName(data.get("name"), "name"),
        amountPence: requireMoney(data.get("amount"), "amount"),
        dueDay: requireDueDay(data.get("dueDay")),
      };
      if (data.get("cardId")) payload.cardId = data.get("cardId");
      return payload;
    },
  });
}

function oneOffDueDay(value) {
  const day = Number(String(value || "").trim());
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : undefined;
}

async function saveOneOff(event) {
  return saveNamedMoney(event, {
    list: "oneOffs",
    toastAdd: "One-off added",
    toastEdit: "One-off updated",
    build: (data) => ({
      name: requireName(data.get("name"), "item"),
      month: coerceMonthKey(data.get("month")) || viewMonth,
      estimatePence: requireMoney(data.get("amount"), "estimate"),
      purchased: data.get("purchased") === "on",
      paidFrom: data.get("paidFrom") === "cash" ? "cash" : "card",
      // A day is kept only where it can do something, so switching a line to
      // cash does not leave a date behind that nothing reads.
      dueDay: data.get("paidFrom") === "cash" ? undefined : oneOffDueDay(data.get("dueDay")),
    }),
  });
}

async function saveException(event) {
  return saveNamedMoney(event, {
    list: "exceptions",
    toastAdd: "Exception added",
    toastEdit: "Exception updated",
    build: (data) => ({
      name: requireName(data.get("name"), "exception"),
      month: coerceMonthKey(data.get("month")) || viewMonth,
      amountPence: requireMoney(data.get("amount"), "amount"),
    }),
  });
}

async function saveFromSavings(event) {
  return saveNamedMoney(event, {
    list: "fromSavings",
    toastAdd: "Drawn in",
    toastEdit: "Updated",
    build: (data) => ({
      name: requireName(data.get("name"), "reason"),
      month: coerceMonthKey(data.get("month")) || viewMonth,
      amountPence: requireMoney(data.get("amount"), "amount"),
    }),
  });
}

async function saveSetAside(event) {
  return saveNamedMoney(event, {
    list: "setAsides",
    toastAdd: "Held back",
    toastEdit: "Updated",
    build: (data) => ({
      name: requireName(data.get("name"), "reason"),
      month: coerceMonthKey(data.get("month")) || viewMonth,
      amountPence: requireMoney(data.get("amount"), "amount"),
    }),
  });
}

async function saveAnnual(event) {
  return saveNamedMoney(event, {
    list: "annualBills",
    toastAdd: "Annual bill added",
    toastEdit: "Annual bill updated",
    build: (data) => {
      const payload = {
        name: requireName(data.get("name"), "name"),
        amountPence: requireMoney(data.get("amount"), "amount"),
      };
      if (data.get("month")) payload.month = Number(data.get("month"));
      const supplier = String(data.get("supplier") || "").trim();
      const policyNumber = String(data.get("policyNumber") || "").trim();
      if (supplier) payload.supplier = supplier;
      if (policyNumber) payload.policyNumber = policyNumber;
      return payload;
    },
    afterAssign: (current, data) => {
      if (!String(data.get("supplier") || "").trim()) delete current.supplier;
      if (!String(data.get("policyNumber") || "").trim()) delete current.policyNumber;
    },
  });
}

async function savePot(event) {
  return saveNamedMoney(event, {
    list: "pots",
    toastAdd: "Pot added",
    toastEdit: "Pot updated",
    build: (data) => {
      const amountPence = requireMoney(data.get("amount"), "amount");
      const updatedOn = today();
      return {
        name: requireName(data.get("name"), "name"),
        amountPence,
        updatedOn,
        snapshots: upsertMonthSnapshot(modal.item?.snapshots || [], {
          month: monthKey(),
          amountPence,
          updatedOn,
        }),
      };
    },
  });
}

async function savePension(event) {
  return saveNamedMoney(event, {
    list: "pensions",
    toastAdd: "Pension added",
    toastEdit: "Pension updated",
    build: (data) => {
      const payload = {
        name: requireName(data.get("name"), "name"),
        status: data.get("status") || "active",
        note: String(data.get("note") || "").trim(),
      };
      const typed = String(data.get("amount") || "").trim();
      if (typed) {
        const date = String(data.get("valueOn") || "") || today();
        if (date > today()) throw new Error("The value date cannot be in the future.");
        Object.assign(payload, setPensionValue(modal.item || {}, { date, amountPence: requireMoney(typed, "value") }));
      } else if (!modal.item?.id) {
        payload.snapshots = [];
      }
      return payload;
    },
  });
}

async function savePensionValue(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  const { pensionId, month } = modal;
  let amountPence;
  let date;
  try {
    amountPence = requireMoney(data.get("amount"), "value");
    date = String(data.get("valueOn") || "");
    if (!date) throw new Error("Pick the date the value is from.");
    if (date > today()) throw new Error("The value date cannot be in the future.");
    const pension = findIn("pensions", pensionId);
    const clash = date.slice(0, 7) !== month && (pension?.snapshots || []).some((item) => item.month === date.slice(0, 7));
    if (clash) throw new Error(`${monthLabel(date.slice(0, 7))} already has a value. Edit that entry instead.`);
  } catch (error) {
    return showFormError(error.message);
  }
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    const pension = household().pensions.find((item) => item.id === pensionId);
    if (!pension) throw new Error("That pension is gone.");
    Object.assign(pension, setPensionValue(pension, { date, amountPence, replaceMonth: month }));
  });
  if (!saved) {
    showFormError(sync.message || "Could not save.");
    setBusy(event.target, false);
    return;
  }
  openItem("pension", "pensions", pensionId);
  showToast("Entry updated");
}

async function savePayslip(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  let salaryPence;
  let grossPence;
  try {
    salaryPence = requireMoney(data.get("salary"), "salary");
    grossPence = requireMoney(data.get("gross"), "gross");
  } catch (error) {
    return showFormError(error.message);
  }
  const statedNetPence = parseMoneyAllowZero(data.get("statedNet"));
  if (statedNetPence === null) return showFormError("Use a valid net, such as 2420.00.");
  const amounts = applyPayslipCategoryAmounts({
    ...(modal.payslip || {}),
    salaryPence,
    grossPence,
    grossBeforeSacrifice: data.get("grossBeforeSacrifice") === "on",
    grossExcludesBonus: data.get("grossExcludesBonus") === "on",
    benefitsPaid: data.get("benefitsPaid") === "on",
  }, modal.slipCategories || [], event.target);
  if ((amounts.otherDeductions || []).some((row) => row.amountPence == null)) {
    return showFormError("Use a valid amount, such as 12.50.");
  }
  const payload = {
    personId: data.get("personId"),
    taxYear: data.get("taxYear"),
    periodMonth: data.get("periodMonth"),
    salaryPence,
    grossPence,
    bonusPence: amounts.bonusPence,
    benefitsPence: amounts.benefitsPence,
    benefitsPaid: data.get("benefitsPaid") === "on",
    salarySacrificePensionPence: amounts.salarySacrificePensionPence,
    reliefAtSourcePensionPence: amounts.reliefAtSourcePensionPence,
    otherDeductions: amounts.otherDeductions,
    taxPence: amounts.taxPence,
    niPence: amounts.niPence,
    grossBeforeSacrifice: data.get("grossBeforeSacrifice") === "on",
    grossExcludesBonus: data.get("grossExcludesBonus") === "on",
    netPence: amounts.netPence,
    statedNetPence,
    note: String(data.get("note") || "").trim(),
    moneyLandsMonth: payslipMoneyLandsMonthForSave(modal.payslip, data.get("periodMonth")),
    forecast: data.get("forecast") === "on",
    taxCode: String(data.get("taxCode") || "").trim(),
  };
  if (amounts.taxPence > 0) payload.taxRefund = true;
  else delete payload.taxRefund;
  const editing = Boolean(modal.payslip?.id);
  const existingId = modal.payslip?.id;
  setBusy(event.target, true);
  const saved = await withStoreUpdate(() => {
    if (editing) {
      const row = household().payslips.find((item) => item.id === existingId);
      Object.assign(row, payload);
      if (amounts.taxPence <= 0) delete row.taxRefund;
    }
    else household().payslips.push({ id: uid(), ...payload });
    rememberPayslipCategories(household(), modal.slipCategories || []);
  });
  if (!saved) {
    showFormError(sync.message || "Could not save this payslip.");
    setBusy(event.target, false);
    return;
  }
  closeModal();
  showToast(editing ? "Payslip updated" : "Payslip added");
}

async function saveDonation(event) {
  return saveNamedMoney(event, {
    list: "donations",
    toastAdd: "Donation added",
    toastEdit: "Donation updated",
    build: (data) => ({
      who: requireName(data.get("who"), "who"),
      charity: requireName(data.get("charity"), "charity"),
      date: data.get("date"),
      amountPence: requireMoney(data.get("amount"), "amount"),
      giftAid: data.get("giftAid") === "on",
    }),
  });
}

function snapshotPayslipForm() {
  const form = document.querySelector("#payslip-form");
  if (!form || !modal || modal.kind !== "payslip") return;
  snapshotPayslipSignFlips(form);
  const data = new FormData(form);
  const readMoney = (name) => {
    const value = parseMoneyAllowZero(data.get(name));
    return value == null ? 0 : value;
  };
  const amounts = applyPayslipCategoryAmounts({
    ...(modal.payslip || {}),
    salaryPence: readMoney("salary"),
    grossPence: readMoney("gross"),
    // Without this the net was dropped on every re-render, so adding a category
    // after typing the slip's own net quietly threw the net away.
    statedNetPence: readMoney("statedNet"),
  }, modal.slipCategories || [], form);
  modal.payslip = {
    ...amounts,
    personId: data.get("personId"),
    taxYear: data.get("taxYear"),
    periodMonth: data.get("periodMonth"),
    note: String(data.get("note") || "").trim(),
    taxCode: String(data.get("taxCode") || "").trim(),
    forecast: data.get("forecast") === "on",
  };
}

/** The daily rate as the figure is typed, so the month's amount can be aimed. */
function updatePerDiemRate() {
  const target = document.querySelector("[data-per-diem-rate]");
  if (!target) return;
  const form = document.querySelector("#per-diem-form");
  const days = daysInMonthKey(viewMonth);
  const pence = parseMoneyAllowZero(form?.elements?.amount?.value);
  target.textContent = formatMoney(pence && days ? Math.round(pence / days) : 0);
}

function updatePayslipLandingHint() {
  const form = document.querySelector("#payslip-form");
  const el = form?.querySelector("[data-payslip-lands-hint]");
  if (!el || !form) return;
  const period = String(form.elements.periodMonth?.value || "");
  if (modal?.payslip?.id && payslipHasNonStandardLanding(modal.payslip)) {
    el.textContent = payslipLandingHelperText(period, modal.payslip);
    return;
  }
  el.textContent = payslipLandingHelperText(period, null);
}

function updatePayslipNet() {
  updatePayslipLandingHint();
  const block = document.querySelector("[data-payslip-net-block]");
  if (!block) return;
  const form = document.querySelector("#payslip-form");
  let live = livePayslipFromForm(modal?.payslip || {}, modal?.slipCategories || []);
  const resolved = resolvedPayslipReading(live);
  if (form && resolved && !resolved.current) {
    form.elements.grossBeforeSacrifice.value = resolved.grossBeforeSacrifice ? "on" : "";
    form.elements.grossExcludesBonus.value = resolved.grossExcludesBonus ? "on" : "";
    form.elements.benefitsPaid.value = resolved.benefitsPaid ? "on" : "";
    live = livePayslipFromForm(modal?.payslip || {}, modal?.slipCategories || []);
  }
  block.outerHTML = payslipNetBlock(live);
  updatePayslipCategoryEffects(form);
}

function payslipCategorySignFlippedFromForm(category, form = document.querySelector("#payslip-form")) {
  if (!payslipCategorySupportsSignFlip(category)) return false;
  const explicit = payslipLineHasExplicitSign(form?.querySelector(`[data-cat-amount="${category.id}"]`)?.value);
  if (explicit) return false;
  if (modal?.payslipSignFlips && Object.prototype.hasOwnProperty.call(modal.payslipSignFlips, category.id)) {
    return Boolean(modal.payslipSignFlips[category.id]);
  }
  const button = form?.querySelector(`[data-action="payslip-flip-sign"][data-id="${category.id}"]`);
  if (button) return button.getAttribute("aria-pressed") === "true";
  return false;
}

function snapshotPayslipSignFlips(form = document.querySelector("#payslip-form")) {
  if (!form || modal?.kind !== "payslip") return;
  const flips = { ...(modal.payslipSignFlips || {}) };
  for (const category of modal?.slipCategories || []) {
    if (!payslipCategorySupportsSignFlip(category)) continue;
    if (Object.prototype.hasOwnProperty.call(flips, category.id)) continue;
    const button = form.querySelector(`[data-action="payslip-flip-sign"][data-id="${category.id}"]`);
    if (button) flips[category.id] = button.getAttribute("aria-pressed") === "true";
  }
  modal.payslipSignFlips = flips;
}

function updatePayslipCategoryEffects(form = document.querySelector("#payslip-form")) {
  if (!form) return;
  for (const category of modal?.slipCategories || []) {
    const input = form.querySelector(`[data-cat-amount="${category.id}"]`);
    const wrap = form.querySelector(`[data-cat-effect="${category.id}"]`);
    if (!input || !wrap) continue;
    const parseSide = payslipCategoryParseSide(category);
    let effect = 0;
    if (parseSide === "sacrifice") {
      const mag = parseMoneyAllowZero(input.value);
      effect = mag ? -Math.abs(mag) : 0;
    } else {
      const signFlipped = payslipCategorySignFlippedFromForm(category, form);
      const parsed = payslipParseCategoryLineAmount(input.value, category, { signFlipped });
      effect = parsed === null ? 0 : payslipCategorySignedEffectPence(category, parsed);
      if (payslipLineHasExplicitSign(input.value) && parsed !== null && payslipCategorySupportsSignFlip(category)) {
        const flipped = payslipCategorySignIsFlipped(category, parsed);
        modal.payslipSignFlips = { ...(modal.payslipSignFlips || {}), [category.id]: flipped };
      }
    }
    wrap.innerHTML = payslipSignedEffectControl(category, effect);
  }
}

function focusPendingAmountInput(pendingId) {
  const section = document.querySelector('details[data-home-section="pending"]');
  if (section && !section.open) {
    section.open = true;
    writeHomeSectionOpen(window.sessionStorage, "pending", true);
  }
  const input = document.querySelector(`input[data-action="pending-amount"][data-id="${CSS.escape(pendingId)}"]`);
  if (!input) return;
  const row = input.closest(".swipe-row") || input.closest(".pending-row");
  if (row) row.scrollIntoView({ block: "center", behavior: "instant" });
  input.focus({ preventScroll: true });
  if (typeof input.setSelectionRange === "function") {
    const len = String(input.value || "").length;
    input.setSelectionRange(len, len);
  }
}

function updatePendingField(input) {
  const id = input.dataset.id;
  const item = (household().pendings || []).find((row) => row.id === id);
  if (!item) return;
  if (input.dataset.action === "pending-note") {
    item.note = String(input.value || "").trim();
  } else {
    // A refund or a credit is a negative row, so the sign has to survive.
    const amount = parseSignedMoney(input.value);
    if (amount === null) return;
    item.amountPence = amount;
  }
  if (!item.month) item.month = viewMonth;
  storeGeneration += 1;
  const total = document.querySelector("[data-pending-total]");
  if (total) {
    total.textContent = formatMoney(pendingListTotalPence(pendingsForMonth(household(), viewMonth)));
  }
  refreshStatement();
  persistQueue.schedule();
}

function updateCardBalance(input) {
  const card = (household().cards || []).find((item) => item.id === input.dataset.id);
  if (!card) return;
  const amount = parseMoneyAllowZero(input.value);
  if (amount === null) return;
  const snapshots = upsertMonthSnapshot(card.snapshots || [], {
    month: viewMonth,
    amountPence: amount,
    pendingPence: card.pendingPence || 0,
    updatedOn: today(),
  });
  card.snapshots = snapshots;
  if (viewMonth === monthKey()) {
    card.balancePence = amount;
    card.updatedOn = today();
  }
  storeGeneration += 1;
  refreshStatement();
  persistQueue.schedule();
}

/** Reads the split fields from the live form (mirrors splitPayloadFromForm, but
 * throws plain Error messages meant for the live preview rather than a payload). */
function liveSplit(amountPence, paidBy, form) {
  const splitMode = form.elements.splitMode?.value || "even";
  if (splitMode === "exact") {
    const owed = parseMoneyToPence(form.elements.owed?.value || "");
    if (owed == null) throw new Error("Enter what’s owed on this one.");
    const mySharePence = paidBy === "friend" ? owed : amountPence - owed;
    return splitExact(amountPence, mySharePence);
  }
  if (splitMode === "shares") {
    return splitByPeople(amountPence, Number(form.elements.myUnits?.value), Number(form.elements.friendUnits?.value));
  }
  return splitExpense(amountPence, 0);
}

function updateLiveSplit() {
  const form = document.querySelector("#transaction-form");
  const output = document.querySelector("#live-split");
  if (!form || !output) return;
  const isExpense = (modal.transaction?.type || modal.type) === "expense";
  const amountPence = parseMoneyToPence(form.elements.amount.value);
  const paidBy = form.elements.paidBy.value;
  const friend = byId(modal.friendId || form.elements.friendId.value);
  if (!isExpense) {
    if (!amountPence) { output.textContent = ""; return; }
    output.textContent = paidBy === "me"
      ? `You’re paying ${friend.name} ${formatMoney(amountPence)}.`
      : `${friend.name} is paying you ${formatMoney(amountPence)}.`;
    return;
  }
  const splitMode = form.elements.splitMode?.value || "even";
  const owedLabel = document.querySelector("#owed-label");
  if (owedLabel) owedLabel.textContent = exactShareLabel(paidBy, friend?.name);
  const friendUnitsLabel = document.querySelector("#friend-units-label");
  if (friendUnitsLabel?.firstChild) friendUnitsLabel.firstChild.textContent = `${friend?.name || "Friend"}’s people`;
  document.querySelector("#owed-field")?.classList.toggle("hidden", splitMode !== "exact");
  document.querySelector("#shares-field")?.classList.toggle("hidden", splitMode !== "shares");
  if (!amountPence) { output.textContent = ""; return; }
  try {
    const split = liveSplit(amountPence, paidBy, form);
    output.innerHTML = paidBy === "me"
      ? `You paid <strong>${formatMoney(amountPence)}</strong><span>Your share ${formatMoney(split.mySharePence)}</span><span>${esc(friend.name)}’s share ${formatMoney(split.friendSharePence)}</span><b>${esc(friend.name)} owes you ${formatMoney(split.friendSharePence)}</b>`
      : `${esc(friend.name)} paid <strong>${formatMoney(amountPence)}</strong><span>Your share ${formatMoney(split.mySharePence)}</span><span>${esc(friend.name)}’s share ${formatMoney(split.friendSharePence)}</span><b>You owe ${esc(friend.name)} ${formatMoney(split.mySharePence)}</b>`;
  } catch (error) {
    output.textContent = error.message;
  }
}


/* ================================================================ Inventory
 * Where things are and what is running low. Its own file in the same private
 * gist (inventory.json), its own save queue, and its own parsing in
 * inventory.js. Speak or type: "I put the hooks back in the kitchen drawer,
 * we've only got a couple left" becomes a card to check, then a save.
 */

function inventoryReady() {
  return inventoryState.name === "ready";
}

async function loadInventory() {
  if (!inventoryClient || !gistId) return;
  inventoryState = { name: "loading" };
  try {
    const { inventory: loaded } = await inventoryClient.read(gistId);
    const before = JSON.stringify(loaded);
    inventory = consolidateInventory(loaded);
    inventoryState = { name: "ready" };
    if (JSON.stringify(inventory) !== before) inventoryQueue.schedule();
    await loadMedia();
    loadScanMedia().then(() => {
      if (Object.keys(scanMedia.blobs || {}).length && boot.name === "ready" && screen.name === "inventory" && !modal) render();
    });
    cacheOfflineInventorySnapshot();
  } catch (error) {
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    const cached = offline ? readOfflineSnapshot() : null;
    if (cached?.inventory) {
      inventory = consolidateInventory(cached.inventory);
      inventoryMedia = cached.media || emptyMediaStore();
      inventoryState = { name: "ready", offline: true };
    } else {
      inventoryState = { name: "error", message: error.message || "The inventory could not be opened." };
    }
  }
  if (boot.name === "ready" && screen.name === "inventory" && !modal) render();
}

async function loadMedia() {
  if (!mediaClient || !gistId) return;
  try {
    const { media } = await mediaClient.read(gistId);
    inventoryMedia = media;
    mediaSync = { name: "saved" };
  } catch {
    mediaSync = { name: "error", message: "Photos could not be refreshed." };
  }
}

async function loadScanMedia() {
  if (!scanMediaClient || !gistId) return;
  try {
    const { media } = await scanMediaClient.read(gistId);
    scanMedia = media;
  } catch { /* scan photos are a nicety; the list still opens */ }
}

async function persistScanMedia() {
  if (!scanMediaClient || !gistId || !inventoryReady()) return;
  scanMedia = await scanMediaClient.write(scanMedia, gistId);
}

async function persistMedia() {
  if (!mediaClient || !gistId || !inventoryReady()) return;
  mediaSync = { name: "saving" };
  try {
    inventoryMedia = await mediaClient.write(inventoryMedia, gistId);
    mediaSync = { name: "saved" };
    cacheOfflineInventorySnapshot();
  } catch (error) {
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    mediaSync = {
      name: "error",
      message: offline ? "Offline — photo changes queue until you’re back online." : error.message,
    };
    throw error;
  }
}

async function persistInventory() {
  if (!inventoryReady() || !inventoryClient) return;
  invSync = { name: "saving" };
  updateSyncChip();
  const generation = invGeneration;
  try {
    const merged = await inventoryClient.write(inventory, gistId);
    const before = JSON.stringify(inventory);
    inventory = generation === invGeneration ? merged : mergeInventories(inventory, merged);
    invSync = { name: "saved" };
    updateSyncChip();
    cacheOfflineInventorySnapshot();
    const typing = document.activeElement?.matches?.("input, textarea");
    if (JSON.stringify(inventory) !== before && screen.name === "inventory" && !modal && !typing) render();
  } catch (error) {
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    invSync = {
      name: "error",
      message: offline ? "You’re offline. Your changes stay on this phone until you’re back online." : error.message,
    };
    updateSyncChip();
    throw error;
  }
}

function changeInventory(mutator) {
  if (!inventoryReady()) {
    showToast(inventoryState.message || "The inventory is still opening");
    return false;
  }
  mutator();
  invGeneration += 1;
  inventoryQueue.schedule();
  return true;
}

function inventoryItem(id) {
  return inventory.items.find((item) => item.id === id) || null;
}

function stockPill(stock) {
  return `<span class="inv-stock ${esc(stock)}">${esc(STOCK_LABELS[stock] || "Plenty")}</span>`;
}

function whenLabel(iso) {
  if (!iso || iso.startsWith("1970")) return "";
  const then = new Date(iso);
  const days = Math.round((new Date(today()) - new Date(`${iso.slice(0, 10)}`)) / 86400000);
  if (days <= 0) return `today ${then.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  if (days === 1) return "yesterday";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(then);
}

const MIC_ICON = `<svg class="mic-icon" viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 14.5a3.5 3.5 0 0 0 3.5-3.5V5.5a3.5 3.5 0 1 0-7 0V11a3.5 3.5 0 0 0 3.5 3.5Zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.91V19H8.5a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2H13v-2.09A6 6 0 0 0 18 11Z"/></svg>`;
const INV_CAMERA_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M9.5 6.5 8 4H4v16h16V8h-5.5l-1.5-2h-4zM12 17a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"/></svg>`;

function activeInventoryUpdateProposal() {
  if (inventoryInlineUpdate.phase === "confirm" && inventoryInlineUpdate.proposal) return inventoryInlineUpdate;
  if (modal?.kind === "inv-update" && modal.proposal) return modal;
  return null;
}

function resetInlineInventoryUpdate({ keepDraft = false } = {}) {
  const draft = keepDraft ? inventoryInlineUpdate.draftText : "";
  inlineProposeTicket += 1;
  inventoryInlineUpdate = { ...emptyQuickUpdateState(), draftText: draft };
}

function focusInvQuickInput() {
  if (screen.name !== "inventory") return;
  requestAnimationFrame(() => document.querySelector("#inv-quick-said")?.focus());
}

function inventoryAddPreviewMarkup(s) {
  const p = s.proposal;
  if (!p) return "";
  const title = s.intentMode === "ambiguous" ? "Add this as new item" : "Add";
  const countLine = p.count != null ? String(p.count) : "—";
  return `<section class="inv-add-preview" aria-labelledby="inv-add-preview-title">
    <h3 class="inv-add-preview-title" id="inv-add-preview-title">${esc(title)}</h3>
    <dl class="inv-add-preview-fields">
      <div><dt>Item</dt><dd>${esc(p.name || p.itemText || "—")}</dd></div>
      <div><dt>Count</dt><dd>${esc(countLine)}</dd></div>
      <div><dt>Room</dt><dd>${esc(previewRoomForProposal(inventory, p))}</dd></div>
      <div><dt>Box</dt><dd>${esc(previewBoxForProposal(inventory, p))}</dd></div>
    </dl>
    <div class="inv-add-preview-actions">
      <button type="button" class="primary wide" data-action="inv-preview-save" ${s.phase === "think" ? "disabled" : ""}>Save</button>
      <button type="button" class="secondary wide" data-action="inv-preview-edit" ${s.phase === "think" ? "disabled" : ""}>Edit</button>
    </div>
  </section>`;
}

function inventoryUnifiedMetaMarkup() {
  const s = inventoryInlineUpdate;
  return `${s.error && s.phase !== "confirm" ? `<p class="form-error">${esc(s.error)}</p>` : ""}${
    s.phase === "think" ? `<p class="helper inv-progress" role="status">Working out what you said…</p>` : ""}`;
}

function patchInventoryUnifiedDom() {
  const panel = document.querySelector(".inv-unified-panel");
  if (!panel) {
    if (screen.name === "inventory") render();
    return;
  }
  const s = inventoryInlineUpdate;
  const input = panel.querySelector("#inv-quick-said");
  if (input) input.disabled = s.phase === "think";
  const mic = panel.querySelector(".inv-mic");
  if (mic) mic.classList.toggle("listening", boxListening);
  const meta = panel.querySelector("#inv-unified-meta");
  if (meta) meta.innerHTML = inventoryUnifiedMetaMarkup();
  refreshInventoryResults();
  const preview = panel.querySelector("#inv-unified-preview");
  if (preview) preview.innerHTML = s.phase === "preview" && s.proposal ? inventoryAddPreviewMarkup(s) : "";
  const confirm = panel.querySelector("#inv-unified-confirm");
  if (confirm) {
    confirm.innerHTML = s.phase === "confirm" && s.proposal ? inventoryInlineConfirmMarkup(s) : "";
  }
  requestAnimationFrame(() => enhanceAllSheetSaves());
}

function inventoryUnifiedSection() {
  const s = inventoryInlineUpdate;
  const boxText = s.draftText || inventorySearch.text || "";
  const top = `<section class="inv-panel inv-unified-panel" aria-labelledby="inv-unified-label">
    <h2 class="visually-hidden" id="inv-unified-label">Inventory</h2>
    <p class="helper inv-panel-hint">Search or dictate — Tab works out find vs add.</p>
    <form class="inv-quick-update" id="inv-unified-form">
      <div class="inv-quick-update-row">
        <input id="inv-quick-said" name="said" type="text" maxlength="600" autocomplete="off" autocapitalize="sentences"
          enterkeyhint="search" placeholder="${esc(INV_UNIFIED_PLACEHOLDER)}" value="${esc(boxText)}"
          aria-labelledby="inv-unified-label" ${s.phase === "think" ? "disabled" : ""} />
        ${invBrowserMicOn() && speechSupported(window) ? `<button type="button" class="inv-mic${boxListening ? " listening" : ""}" data-action="inv-unified-mic" aria-label="${boxListening ? "Stop listening" : "Speak (experimental)"}">${MIC_ICON}</button>` : ""}
      </div>
    </form>
    <div id="inv-unified-meta">${inventoryUnifiedMetaMarkup()}</div>
    <div id="inv-results" aria-live="polite">${inventoryResultsMarkup()}</div>
    <div id="inv-unified-preview">${s.phase === "preview" && s.proposal ? inventoryAddPreviewMarkup(s) : ""}</div>
    <div id="inv-unified-confirm">${s.phase === "confirm" && s.proposal ? inventoryInlineConfirmMarkup(s) : ""}</div>
    <div class="inv-quick-actions">
      <button type="button" class="secondary inv-scan-btn" data-action="inv-photo-scan-pick">Scan photo</button>
      <button type="button" class="secondary inv-manual-add" data-action="inv-add">Add manually</button>
    </div>
  </section>`;
  return top;
}

function showsInventoryItemPick(p) {
  return Boolean(p.showItemPicker || p.candidates?.length);
}

function inventoryContainerPickMarkup(p) {
  if (!p.showContainerPicker) return "";
  const typed = p.containerText || "";
  const pickId = p.pickContainerId ?? "new";
  const rows = (p.containerCandidates || []).slice(0, 3);
  const options = [
    ...rows.map((row) => ({
      id: row.id,
      title: row.name,
      meta: row.place || "",
      selected: pickId === row.id,
    })),
    ...(typed && (pickId === "new" || !rows.some((row) => Number(row.score) >= 0.78)) ? [{
      id: "new",
      title: `New container: ${typed}`,
      meta: "",
      selected: pickId === "new",
    }] : []),
  ];
  if (!options.length) return "";
  return `<div class="inv-pick" role="radiogroup" aria-label="Which container?">
    <p class="inv-pick-label">Container</p>
    ${options.map((opt) => `<button type="button" class="inv-pick-row${opt.selected ? " on" : ""}" data-action="inv-pick-container" data-id="${esc(opt.id)}" role="radio" aria-checked="${opt.selected ? "true" : "false"}">
      <span class="inv-pick-title">${esc(opt.title)}</span>
      ${opt.meta ? `<span class="inv-pick-meta">${esc(opt.meta)}</span>` : ""}
    </button>`).join("")}
  </div>`;
}

function inventoryPlacePickMarkup(p) {
  if (!p.showPlacePicker && !p.needsPlace) return "";
  const typed = p.placeText || "";
  const pickId = p.pickPlaceId ?? "new";
  const rows = (p.placeCandidates || []).slice(0, 3);
  const options = [
    ...rows.map((row) => ({
      id: row.id,
      title: row.name,
      meta: "",
      selected: pickId === row.id,
    })),
    ...((p.needsPlace && pickId === "new") || (typed && pickId === "new" && !rows.some((row) => Number(row.score) >= 0.88)) ? [{
      id: "new",
      title: typed ? `New room: ${typed}` : "New room",
      meta: "",
      selected: pickId === "new",
    }] : []),
  ];
  if (!options.length) return "";
  return `<div class="inv-pick" role="radiogroup" aria-label="Which place?">
    <p class="inv-pick-label">Place</p>
    ${options.map((opt) => `<button type="button" class="inv-pick-row${opt.selected ? " on" : ""}" data-action="inv-pick-place" data-id="${esc(opt.id)}" role="radio" aria-checked="${opt.selected ? "true" : "false"}">
      <span class="inv-pick-title">${esc(opt.title)}</span>
    </button>`).join("")}
  </div>`;
}

function inventoryWhereConfirmFields(p) {
  return `<div class="inv-where-confirm">${inventoryRoomBoxFields(null, p)}</div>`;
}

function inventoryItemPickMarkup(p) {
  const typed = p.typedName || p.itemText || p.name || "";
  const pickId = p.pickId ?? (p.itemId || "new");
  if (!showsInventoryItemPick(p)) return "";
  const rows = (p.candidates || []).slice(0, 3);
  const options = [
    ...rows.map((row) => ({
      id: row.id,
      title: `Update ${row.name}`,
      meta: [row.location, STOCK_LABELS[row.stock]].filter(Boolean).join(" · "),
      selected: pickId === row.id,
    })),
    {
      id: "new",
      title: `Add new: ${typed}`,
      meta: "Separate line in the list",
      selected: pickId === "new" || !pickId,
    },
  ];
  return `<div class="inv-pick" role="radiogroup" aria-label="Which item is this?">
    <p class="inv-pick-label">Which item?</p>
    ${options.map((opt) => `<button type="button" class="inv-pick-row${opt.selected ? " on" : ""}" data-action="inv-pick" data-id="${esc(opt.id)}" role="radio" aria-checked="${opt.selected ? "true" : "false"}">
      <span class="inv-pick-title">${esc(opt.title)}</span>
      ${opt.meta ? `<span class="inv-pick-meta">${esc(opt.meta)}</span>` : ""}
    </button>`).join("")}
  </div>`;
}

function inventoryInlineConfirmMarkup(s) {
  const p = s.proposal;
  const matched = p.itemId ? inventoryItem(p.itemId) : null;
  const nameSuggestions = suggestItemNames(p.name, inventory.items);
  const status = matched
    ? `${p.autoMatched ? "Matched existing" : "Updating"} <strong>${esc(matched.name)}</strong>${matched.location ? ` · was in ${esc(matched.location)}` : ""}`
    : "New item";
  const matchLabel = understandingSourceLabel(p.understandingSource, p.understandingFallback);
  return `<form class="inv-inline-confirm" id="inv-quick-confirm-form" aria-labelledby="inv-inline-confirm-title">
    <h2 id="inv-inline-confirm-title" class="visually-hidden">Check and save</h2>
    ${p.needsSplit ? `<p class="form-error" role="alert">Sounds like more than one item — save this one, then say the other separately.</p>` : ""}
    <p class="helper inv-understanding">${esc(matchLabel)}${p.understandingFallback && p.understandingNote ? ` · ${esc(p.understandingNote)}` : ""}</p>
    <p class="inv-said"><span class="inv-said-label">You said</span> “${esc(s.text)}” <button type="button" class="text-button" data-action="inv-reword">Change</button></p>
    <div>
      <label>Item<input name="name" required maxlength="80" value="${esc(p.name)}" autocomplete="off" autocapitalize="words" enterkeyhint="done" list="inv-name-suggest" aria-describedby="inv-name-hint" />
      <datalist id="inv-name-suggest">${nameSuggestions.map((name) => `<option value="${esc(name)}"></option>`).join("")}${inventory.items.map((item) => `<option value="${esc(item.name)}"></option>`).join("")}</datalist></label>
      <p class="helper inv-match" id="inv-name-hint">${status}</p>
      ${inventoryItemPickMarkup(p)}
      ${!showsInventoryItemPick(p) && nameSuggestions.length ? `<div class="inv-chips" aria-label="Name suggestions">${nameSuggestions.map((name) => `<button type="button" class="inv-chip" data-action="inv-name-fill" data-extra="${esc(name)}">${esc(name)}</button>`).join("")}</div>` : ""}
    </div>
    <div>${inventoryWhereConfirmFields(p)}</div>
    ${stockField(p.stock, p.count)}
    <label>Note <span class="optional">optional</span><input name="note" maxlength="200" value="${esc(p.note || (matched?.note ?? ""))}" placeholder="e.g. spare pack in the loft" /></label>
    <p class="form-error" id="form-error"></p>
    <div class="inv-inline-confirm-actions">
      <button class="primary wide" type="submit">Save</button>
      <button class="secondary wide" type="button" data-action="inv-again">Type it again</button>
    </div>
  </form>`;
}

function inventoryDupMiniCard(item) {
  const meta = duplicateDisplayMeta(inventory, item);
  const bits = [
    meta.count ? `×${esc(meta.count)}` : "",
    meta.room !== "not set" ? esc(meta.room) : "",
    meta.box !== "not set" ? esc(meta.box) : "",
  ].filter(Boolean);
  const metaLine = bits.length ? bits.join(" · ") : "No location yet";
  return `<button type="button" class="inv-dup-mini" data-action="inv-edit" data-id="${esc(item.id)}">
    <span class="inv-dup-mini-name">${esc(item.name)}</span>
    <span class="inv-dup-mini-meta">${metaLine}</span>
  </button>`;
}

function inventoryNearDupSection() {
  const pairs = inventoryReady() ? nearDuplicatePairs(inventory) : [];
  if (!pairs.length) return "";
  return `<details class="block inv-near-dup"${inventoryDupUi.open ? " open" : ""}>
    <summary class="inv-near-dup-summary">Possible duplicates (${pairs.length})</summary>
    <p class="inv-near-dup-toolbar"><button type="button" class="secondary inv-dup-btn" data-action="inv-dup-dismiss-all">Dismiss all</button></p>
    ${pairs.map((pair) => `<article class="inv-dup-pair">
      <div class="inv-dup-pair-cards">
        ${inventoryDupMiniCard(pair.a)}
        ${inventoryDupMiniCard(pair.b)}
      </div>
      <div class="inv-dup-pair-actions">
        <button type="button" class="primary inv-dup-btn" data-action="inv-dup-merge-open" data-id="${esc(pair.a.id)}" data-extra="${esc(pair.b.id)}">Merge</button>
        <button type="button" class="secondary inv-dup-btn" data-action="inv-dup-not-same" data-id="${esc(pair.a.id)}" data-extra="${esc(pair.b.id)}">Not the same</button>
      </div>
    </article>`).join("")}
  </details>`;
}

function inventoryScreen() {
  const toBuy = inventoryReady() ? shoppingList(inventory) : [];
  const count = inventory.items.length;
  const help = "One box: ask or say what you added — Tab picks search vs add. Nothing saves until you tap Save. Low and Run out go on To buy.";
  let body;
  if (inventoryState.name === "loading" || inventoryState.name === "idle") {
    body = `<p class="helper">Opening the inventory…</p>`;
  } else if (inventoryState.name === "error") {
    body = `<div class="empty-lines"><p class="form-error">${esc(inventoryState.message)}</p><button class="text-button" type="button" data-action="inv-reload">Try again</button></div>`;
  } else {
    const offlineNote = inventoryState.offline
      ? `<p class="helper inv-offline-note">Offline — showing your last saved copy. Edits queue until you’re back online.</p>`
      : "";
    body = `
      ${offlineNote}
      ${inventoryUnifiedSection()}
      ${inventoryNearDupSection()}
      <div class="inv-switch" role="tablist">
        <button type="button" role="tab" class="${inventoryView === "items" ? "on" : ""}" aria-selected="${inventoryView === "items"}" data-action="inv-view" data-id="items">Everything${count ? ` (${count})` : ""}</button>
        <button type="button" role="tab" class="${inventoryView === "shop" ? "on" : ""}" aria-selected="${inventoryView === "shop"}" data-action="inv-view" data-id="shop">To buy${toBuy.length ? ` (${toBuy.length})` : ""}</button>
      </div>
      ${inventoryView === "shop" ? shoppingMarkup(toBuy) : itemsMarkup()}
      <input type="file" id="inv-row-photo-file" class="visually-hidden" accept="image/*" capture="environment" data-action="inv-row-photo-file" tabindex="-1" aria-hidden="true" />
      <input type="file" id="inv-photo-scan-file" class="visually-hidden" accept="image/*" capture="environment" data-action="inv-photo-scan-file" tabindex="-1" aria-hidden="true" />
      <footer class="inv-foot">
        ${inventoryValueSummaryMarkup()}
        <p class="helper inv-smart" data-smart-state>${smartLine()}</p>
      </footer>`;
  }
  return shell({
    title: "Inventory.",
    lede: "Where things are, and what’s running low.",
    help,
    body,
  });
}

function smartLine() {
  if (!inventory.items.length) return "";
  const state = semanticState();
  if (state === "ready") return "Smart search is on (runs on this phone).";
  if (state === "loading") return "Getting smart search ready…";
  if (state === "failed") return "Search is matching by words only right now.";
  return "";
}

function containersNeedingPlace() {
  return (inventory.containers || []).filter((c) => c.needsPlace && !c.placeId);
}

function inventoryContainersNeedPlaceMarkup() {
  const rows = containersNeedingPlace();
  if (!rows.length) return "";
  const places = distinctPlaces(inventory);
  return `<details class="inv-unplaced">
    <summary>${rows.length} box${rows.length > 1 ? "es" : ""} need a room</summary>
    ${rows.map((container) => `<div class="inv-unplaced-row">
      <label class="inv-unplaced-label"><strong>${esc(container.name)}</strong> — which room?
        <select data-action="inv-fix-place-select" data-id="${esc(container.id)}" class="inv-unplaced-select">
          <option value="">Choose…</option>
          ${places.map((place) => `<option value="${esc(place.id)}">${esc(place.name)}</option>`).join("")}
          <option value="__new__">New room…</option>
        </select>
      </label>
      <input type="text" class="inv-unplaced-new" data-new-place-for="${esc(container.id)}" maxlength="80" placeholder="Room name" hidden />
      <button type="button" class="secondary inv-unplaced-save" data-action="inv-fix-place-save" data-id="${esc(container.id)}">Save</button>
    </div>`).join("")}
  </details>`;
}

function saveContainerPlace(containerId) {
  const select = document.querySelector(`select[data-action="inv-fix-place-select"][data-id="${containerId}"]`);
  const pick = select?.value || "";
  if (!pick) {
    showToast("Pick a room first.");
    return;
  }
  const input = document.querySelector(`[data-new-place-for="${containerId}"]`);
  if (pick === "__new__" && !String(input?.value || "").trim()) {
    showToast("Type a room name.");
    return;
  }
  const ok = changeInventory(() => {
    let placeId = pick;
    if (pick === "__new__") {
      const place = ensurePlace(inventory, String(input.value).trim(), new Date().toISOString());
      placeId = place.id;
    }
    moveContainerToPlace(inventory, containerId, placeId);
    syncItemLocationFields(inventory);
    dedupeInventoryLocations(inventory);
  });
  if (!ok) return;
  render();
  showToast("Room saved for box.");
  inventoryQueue.schedule();
}

function inventoryBrowseMarkup() {
  const { rooms, boxes } = locationFilterOptions(inventory);
  if (!rooms.length && !boxes.length) return "";
  const selected = inventoryBrowse.filter || "";
  return `<div class="inv-browse">
    <div class="inv-browse-top">
      <label class="inv-browse-field">Location
      <select data-action="inv-filter-location">
        <option value=""${selected === "" ? " selected" : ""}>Everything</option>
        ${rooms.length ? `<optgroup label="Rooms">
          ${rooms.map((row) => `<option value="place:${esc(row.id)}"${selected === `place:${row.id}` ? " selected" : ""}>${esc(row.label)}</option>`).join("")}
        </optgroup>` : ""}
        ${boxes.length ? `<optgroup label="Boxes">
          ${boxes.map((row) => `<option value="container:${esc(row.id)}"${selected === `container:${row.id}` ? " selected" : ""}>${esc(row.label)}</option>`).join("")}
        </optgroup>` : ""}
        <optgroup label="Views">
          <option value="view:expiring"${selected === "view:expiring" ? " selected" : ""}>Expiring soon (30 days)</option>
          <option value="view:away"${selected === "view:away" ? " selected" : ""}>Away (temporary)</option>
        </optgroup>
      </select>
    </label>
    <button type="button" class="text-button inv-browse-manage" data-action="inv-locations-manage">Rooms &amp; boxes</button>
    </div>
  </div>`;
}

function openInventoryLocations() {
  modal = { kind: "inv-locations" };
  renderModal();
}

function inventoryCountLabel(n, singular, plural) {
  return `${n} ${n === 1 ? singular : plural}`;
}

function filterInventoryToPlace(placeId) {
  inventoryBrowse.filter = `place:${placeId}`;
  inventoryView = "items";
  inventorySearch = { text: "", found: null };
  modal = null;
  render();
}

function filterInventoryToContainer(containerId) {
  inventoryBrowse.filter = `container:${containerId}`;
  inventoryView = "items";
  inventorySearch = { text: "", found: null };
  modal = null;
  render();
}

function openInventoryPlace(placeId = null) {
  modal = { kind: "inv-place", placeId: placeId || null };
  renderModal();
}

function openDeletePlace(placeId) {
  modal = { kind: "inv-place-delete", placeId };
  renderModal();
}

function openDeleteContainerConfirm(containerId) {
  modal = { kind: "inv-container-delete", containerId };
  renderModal();
}

function openAddContainer(placeId = "") {
  modal = { kind: "inv-container", containerId: null, defaultPlaceId: placeId };
  renderModal();
}

function inventoryLocationsForm() {
  const places = distinctPlaces(inventory);
  const containers = inventory.containers || [];
  const loose = containers.filter((c) => !c.placeId);
  const boxRow = (c) => {
    const n = countItemsForContainer(inventory, c.id);
    return `<li class="inv-loc-box-row">
      <button type="button" class="inv-loc-box-tap" data-action="inv-show-container" data-id="${esc(c.id)}">
        <strong>${esc(c.name)}</strong>
        <span class="helper">${inventoryCountLabel(n, "item", "items")}</span>
      </button>
      <div class="inv-loc-row-actions">
        <button type="button" class="secondary inv-loc-btn inv-loc-btn-sm" data-action="inv-edit-container" data-id="${esc(c.id)}">Rename</button>
        <button type="button" class="inv-loc-btn inv-loc-btn-sm inv-loc-danger" data-action="inv-delete-container" data-id="${esc(c.id)}">Delete</button>
      </div>
    </li>`;
  };
  return `<form id="inv-locations-form">${modalHead("Rooms & boxes")}
    <p class="helper">Each room is a card — tap a name to filter the list.</p>
    <button type="button" class="secondary wide inv-loc-btn" data-action="inv-add-place">Add room</button>
    <button type="button" class="text-button" data-action="inv-merge-locations">Merge duplicate rooms &amp; boxes</button>
    ${places.map((place) => {
      const kids = containers.filter((c) => c.placeId === place.id).sort((a, b) => a.name.localeCompare(b.name));
      const itemN = countItemsForPlace(inventory, place.id);
      return `<section class="inv-loc-card">
        <header class="inv-loc-card-head">
          <button type="button" class="inv-loc-card-title" data-action="inv-show-place" data-id="${esc(place.id)}">
            <span class="inv-loc-card-name">${esc(place.name)}</span>
            <span class="inv-loc-card-count">${inventoryCountLabel(itemN, "item", "items")}</span>
          </button>
          <div class="inv-loc-card-actions">
            <button type="button" class="secondary inv-loc-btn inv-loc-btn-sm" data-action="inv-edit-place" data-id="${esc(place.id)}">Rename</button>
            <button type="button" class="inv-loc-btn inv-loc-btn-sm inv-loc-danger" data-action="inv-delete-place" data-id="${esc(place.id)}">Delete</button>
          </div>
        </header>
        ${kids.length ? `<ul class="inv-loc-box-list">${kids.map(boxRow).join("")}</ul>` : `<p class="helper inv-loc-empty">No boxes yet.</p>`}
        <button type="button" class="secondary wide inv-loc-btn" data-action="inv-add-container" data-extra="${esc(place.id)}">Add box</button>
      </section>`;
    }).join("")}
    ${loose.length ? `<section class="inv-loc-card">
      <header class="inv-loc-card-head"><span class="inv-loc-card-name">No room yet</span></header>
      <ul class="inv-loc-box-list">${loose.map(boxRow).join("")}</ul>
    </section>` : ""}
    <button class="primary wide" type="button" data-action="modal-close">Done</button>
  </form>`;
}

function inventoryPhotoScanBusyForm() {
  const src = modal.previewSrc || "";
  return `<div id="inv-photo-scan-busy">${modalHead("Scanning photo")}
    <p class="helper">Reading the photo and counting items…</p>
    ${src ? `<img class="inv-scan-thumb" src="${src}" alt="" width="160" height="160" />` : ""}
  </div>`;
}

function inventoryPhotoScanReviewForm() {
  const rows = modal.rows || [];
  const src = modal.previewSrc || "";
  const rowMarkup = rows.map((row) => {
    const key = esc(row.key);
    const conf = row.confidence != null ? `${Math.round(row.confidence * 100)}% sure` : "";
    const matchHint = row.existingId
      ? (row.fuzzyOnly || row.mode === "new"
        ? `<p class="helper inv-scan-match">Looks like <strong>${esc(row.existingName)}</strong> — fix the name or add to that item below.</p>`
        : `<p class="helper inv-scan-match">Already on your list as <strong>${esc(row.existingName)}</strong>.</p>`)
      : "";
    const modeField = row.existingId
      ? `<fieldset class="inv-scan-mode">
          <legend>In your list?</legend>
          <label class="check-row"><input type="radio" name="scanMode_${key}" value="new" ${row.mode === "new" ? "checked" : ""} />
          <span>Save as new item</span></label>
          <label class="check-row"><input type="radio" name="scanMode_${key}" value="existing" ${row.mode === "existing" ? "checked" : ""} />
          <span>Add to ${esc(row.existingName)} (+count)</span></label>
        </fieldset>`
      : `<input type="hidden" name="scanMode_${key}" value="new" />`;
    return `<article class="inv-scan-review-row" data-scan-row="${key}" data-inv-suggest-scope>
      <div class="inv-scan-row-head">
        <label class="inv-scan-include" title="Include this item"><input type="checkbox" name="scanInclude_${key}" ${row.include ? "checked" : ""} aria-label="Include ${esc(row.name)}" /></label>
        <label class="inv-scan-name">Item
          <input name="scanName_${key}" data-scan-name="${key}" value="${esc(row.name)}" maxlength="80" autocomplete="off" autocapitalize="words" enterkeyhint="next" />
        </label>
      </div>
      <p class="helper inv-scan-parse-hint" data-scan-parse-hint="${key}" hidden></p>
      <div class="inv-scan-pair">
        <label>How many
          <span class="inv-scan-count">
            <button type="button" class="inv-scan-step" data-action="inv-scan-count-delta" data-id="${key}" data-extra="-1" aria-label="Fewer">−</button>
            <input type="number" class="inv-scan-count-input" name="scanCount_${key}" min="1" max="9999" value="${esc(String(row.count))}" inputmode="numeric" />
            <button type="button" class="inv-scan-step" data-action="inv-scan-count-delta" data-id="${key}" data-extra="1" aria-label="More">+</button>
          </span>
        </label>
        <label>Size <span class="optional">optional</span>
          <input name="scanAmount_${key}" value="${esc(row.amountText || "")}" maxlength="80" placeholder="e.g. 2 L" autocomplete="off" enterkeyhint="next" />
        </label>
      </div>
      <div class="inv-scan-pair">
        <label class="inv-suggest-wrap">Room
          <input type="text" name="scanPlace_${key}" maxlength="80" value="${esc(row.placeName || "")}" placeholder="e.g. Garage" autocomplete="off" autocapitalize="words" enterkeyhint="next" data-inv-suggest="place" />
          <ul class="inv-suggest-list" data-inv-suggest-list="place" hidden aria-label="Room suggestions"></ul>
        </label>
        <label class="inv-suggest-wrap">Box <span class="optional">optional</span>
          <input type="text" name="scanBox_${key}" maxlength="80" value="${esc(row.containerName || "")}" placeholder="e.g. Red toolbox" autocomplete="off" autocapitalize="words" enterkeyhint="next" data-inv-suggest="container" />
          <ul class="inv-suggest-list" data-inv-suggest-list="container" hidden aria-label="Box suggestions"></ul>
        </label>
      </div>
      <label>Note <span class="optional">optional</span>
        <input name="scanNote_${key}" value="${esc(row.note || "")}" maxlength="200" placeholder="e.g. spare pack" autocomplete="off" enterkeyhint="done" />
      </label>
      ${conf ? `<p class="helper inv-scan-conf">Scan was ${esc(conf)} of this one.</p>` : ""}
      ${matchHint}
      ${modeField}
    </article>`;
  }).join("");
  const n = rows.filter((row) => row.include).length;
  const addLabel = n === 1 ? "Add 1 item" : `Add ${n} items`;
  const kept = modal.scanThumb?.data
    ? "The photo is kept, small, with these items."
    : "";
  return `<form id="inv-photo-scan-review-form" class="inv-scan-review-sheet" data-sheet-enhanced="1">${modalHead("Check scan results")}
    <div class="sheet-scroll inv-scan-review-list">
      <div class="inv-scan-summary">
        ${src ? `<button type="button" class="inv-scan-thumb-btn" data-action="inv-scan-thumb-toggle" aria-label="Show the photo bigger"><img class="inv-scan-thumb" src="${src}" alt="" width="72" height="72" /></button>` : ""}
        <p class="helper">${rows.length} found. Counts are estimates — fix anything wrong, untick what you don’t want. ${kept}</p>
      </div>
      ${rowMarkup || "<p class=\"helper\">Nothing recognised.</p>"}
    </div>
    <div class="sheet-save-bar" role="group" aria-label="Save scan">
      <div class="sheet-save-pair">
        <button type="button" class="secondary sheet-discard" data-action="close-modal">Discard</button>
        <button type="submit" class="primary" data-scan-add-label>${addLabel}</button>
      </div>
    </div>
  </form>`;
}

function inventoryRowPhotoViewForm() {
  const item = inventoryItem(modal.itemId);
  const own = item ? inventoryMediaThumbSrc(item.photoId) : "";
  const scan = item ? scanThumbSrc(item.scanPhotoId) : "";
  const src = own || scan;
  if (!item || !src) return "";
  const fromScan = !own;
  return `<div id="inv-row-photo-view" class="inv-photo-sheet" data-sheet-enhanced="1">${modalHead(item.name)}
    <div class="sheet-scroll">
      <img class="inv-photo-lightbox" src="${esc(src)}" alt="" width="320" height="320" />
      ${fromScan ? `<p class="helper">From the photo scan this item was saved from.</p>` : ""}
    </div>
    <div class="sheet-save-bar" role="group" aria-label="Photo actions">
      <div class="confirm-actions">
        <button type="button" class="secondary" data-action="inv-row-photo-replace" data-id="${esc(item.id)}">${fromScan ? "Take own photo" : "Replace"}</button>
        ${fromScan
    ? `<button type="button" class="secondary" data-action="close-modal">Close</button>`
    : `<button type="button" class="inv-loc-danger inv-loc-btn inv-loc-btn-sm" data-action="inv-row-photo-remove" data-id="${esc(item.id)}">Remove</button>`}
      </div>
      ${fromScan ? "" : `<button type="button" class="secondary sheet-close-only" data-action="close-modal">Close</button>`}
    </div>
  </div>`;
}

function inventoryDupMergeForm() {
  const a = inventoryItem(modal.idA);
  const b = inventoryItem(modal.idB);
  if (!a || !b) return "";
  const keep = modal.keepId || a.id;
  return `<form id="inv-dup-merge-form">${modalHead("Merge items")}
    <p class="helper">Pick the name to keep. Location and stock come from the newer entry.</p>
    <div class="inv-dup-merge-pick" role="radiogroup" aria-label="Name to keep">
      <label class="inv-dup-merge-opt"><input type="radio" name="keepId" value="${esc(a.id)}" ${keep === a.id ? "checked" : ""} /> ${esc(a.name)}</label>
      <label class="inv-dup-merge-opt"><input type="radio" name="keepId" value="${esc(b.id)}" ${keep === b.id ? "checked" : ""} /> ${esc(b.name)}</label>
    </div>
    <p class="form-error" id="form-error"></p>
    <div class="confirm-actions">
      <button type="button" class="secondary" data-action="close-modal">Cancel</button>
      <button type="submit" class="primary">Merge</button>
    </div>
  </form>`;
}

function inventoryDupDismissAllForm() {
  const n = modal.count || 0;
  return `<div class="delete-confirm">${modalHead("Dismiss all?")}
    <p class="helper">${n} pair${n === 1 ? "" : "s"} will not be suggested again.</p>
    <div class="confirm-actions">
      <button type="button" class="secondary" data-action="close-modal">Keep showing</button>
      <button type="button" class="primary" data-action="inv-dup-dismiss-all-confirmed">Dismiss all</button>
    </div>
  </div>`;
}

function inventoryPlaceForm() {
  const place = modal.placeId ? findPlace(inventory, modal.placeId) : null;
  return `<form id="inv-place-form">${modalHead(place ? "Rename room" : "Add room")}
    <label>Name<input name="name" required maxlength="80" value="${esc(place?.name || "")}" autocomplete="off" autocapitalize="words" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${place ? "Save" : "Add room"}</button>
  </form>`;
}

function inventoryPlaceDeleteForm() {
  const place = findPlace(inventory, modal.placeId);
  if (!place) return "";
  const others = distinctPlaces(inventory).filter((row) => row.id !== place.id);
  const items = countItemsForPlace(inventory, place.id);
  const boxes = countContainersForPlace(inventory, place.id);
  return `<form id="inv-place-delete-form" class="delete-confirm">${modalHead(`Delete ${place.name}?`)}
    <p>${inventoryCountLabel(items, "item", "items")} and ${inventoryCountLabel(boxes, "box", "boxes")} here will move. Choose where they go, or leave boxes unplaced.</p>
    <label>Move to
      <select name="moveTo">
        <option value="">Leave boxes unplaced · loose items have no room</option>
        ${others.map((row) => `<option value="${esc(row.id)}">${esc(row.name)}</option>`).join("")}
      </select>
    </label>
    <div class="confirm-actions">
      <button type="button" class="secondary" data-action="inv-locations-manage">Keep room</button>
      <button type="submit" class="danger">Delete room</button>
    </div>
  </form>`;
}

function inventoryContainerDeleteForm() {
  const c = findContainer(inventory, modal.containerId);
  if (!c) return "";
  const n = countItemsForContainer(inventory, c.id);
  const room = c.placeId ? findPlace(inventory, c.placeId)?.name : "no room";
  return `<form id="inv-container-delete-form" class="delete-confirm">${modalHead(`Delete ${c.name}?`)}
    <p>${inventoryCountLabel(n, "item", "items")} will stay in <strong>${esc(room)}</strong> without this box.</p>
    <div class="confirm-actions">
      <button type="button" class="secondary" data-action="inv-locations-manage">Keep box</button>
      <button type="submit" class="danger">Delete box</button>
    </div>
  </form>`;
}

function inventoryListWhere(item) {
  const container = item.containerId ? findContainer(inventory, item.containerId) : null;
  const place = item.placeId ? findPlace(inventory, item.placeId)
    : (container?.placeId ? findPlace(inventory, container.placeId) : null);
  if (place && container) return `${place.name} › ${container.name}`;
  if (container) return container.name;
  if (place) return place.name;
  return item.location || "No place yet";
}

function inventoryItemRow(item) {
  const where = inventoryListWhere(item);
  const countTag = item.count != null ? `<span class="inv-count-tag">${esc(String(item.count))}</span>` : "";
  const days = item.expiryDate ? daysUntilExpiry(item.expiryDate) : null;
  const expiryBadge = days != null && days >= 0 && days <= 30
    ? `<span class="inv-badge inv-badge-expiry">${days === 0 ? "Expires today" : `Expires in ${days}d`}</span>`
    : "";
  const awayLabel = itemIsAway(item) ? awayDisplayLabel(inventory, item) : "";
  const awayBadge = awayLabel
    ? `<span class="inv-badge inv-badge-away">Away: ${esc(awayLabel)}</span>`
    : "";
  const valueTag = item.valuePence ? `<span class="inv-badge inv-badge-value">${formatMoney(item.valuePence)}</span>` : "";
  const est = item.priceEstimate;
  const estimateTag = est?.amount_gbp
    ? `<span class="inv-badge inv-badge-estimate" title="${esc(formatEstimateDetail(est))}">${esc(formatEstimateChip(est))}</span>`
    : "";
  const thumbSrc = inventoryItemPictureSrc(item);
  const photoBtn = thumbSrc
    ? `<button type="button" class="inv-row-photo-btn" data-action="inv-row-photo-view" data-id="${esc(item.id)}" aria-label="View photo for ${esc(item.name)}"><img class="inv-row-thumb" src="${esc(thumbSrc)}" alt="" loading="lazy" width="44" height="44" /></button>`
    : `<button type="button" class="inv-row-photo-btn inv-row-photo-empty" data-action="inv-row-photo-pick" data-id="${esc(item.id)}" aria-label="Add photo for ${esc(item.name)}"><span class="inv-row-photo-placeholder" aria-hidden="true">${INV_CAMERA_ICON}</span></button>`;
  const inner = `<div class="inv-item-row-layout">
    ${photoBtn}
    <button class="inv-item-row line-main" type="button" data-action="inv-edit" data-id="${esc(item.id)}">
      <span class="inv-item-row-copy">
        <span class="inv-item-row-title"><strong>${esc(item.name)}</strong>${countTag}${estimateTag}${valueTag}${expiryBadge}${awayBadge}</span>
        <small class="inv-item-row-where">${esc(where)}</small>
      </span>
      <span class="line-amount">${stockPill(item.stock)}</span>
    </button>
  </div>`;
  const awayBack = itemIsAway(item)
    ? `<button type="button" class="swipe-return" data-action="inv-away-back" data-id="${esc(item.id)}">Back</button>`
    : "";
  return `<div class="swipe-row" data-swipe>
    <div class="swipe-row-actions">
      ${awayBack}
      <button class="swipe-delete" type="button" data-action="remove-inv-item" data-id="${esc(item.id)}">Delete</button>
    </div>
    <article class="line swipe-row-front inv-item-swipe">${inner}</article>
  </div>`;
}

function itemsMarkup() {
  let items = [...inventory.items].sort((a, b) => a.name.localeCompare(b.name));
  const { placeId, containerId, view } = parseLocationFilter(inventoryBrowse.filter);
  if (view === "expiring") items = itemsExpiringSoon(inventory);
  else if (view === "away") items = itemsAway(inventory);
  else if (placeId || containerId) items = itemsInPlace(inventory, placeId, containerId);
  if (!items.length) {
    return `${inventoryContainersNeedPlaceMarkup()}${inventoryBrowseMarkup()}<section class="block">${emptyLines("Nothing listed yet. Use the box above.", "", "")}</section>`;
  }
  return `${inventoryContainersNeedPlaceMarkup()}${inventoryBrowseMarkup()}<section class="block inv-item-list">${items.map((item) => inventoryItemRow(item)).join("")}</section>`;
}

function shoppingMarkup(toBuy) {
  if (!toBuy.length) {
    return `<section class="block">${emptyLines("Nothing low or run out. Say “we’re running low on…” and it lands here.")}</section>`;
  }
  const totals = shoppingEstimateTotal(toBuy);
  const totalLine = totals.withEstimate
    ? `<p class="helper inv-tobuy-total">Rough to-buy total <strong>${esc(formatGbp(totals.total_gbp))}</strong> · ${totals.withEstimate} of ${totals.itemCount} priced <span class="optional">(estimates only)</span></p>`
  : `<p class="helper inv-tobuy-total">No price estimates yet. Use the AR bot to guess typical UK prices.</p>`;
  const bulkBtn = inventoryPriceBusy
    ? `<span class="helper">Estimating…</span>`
    : `<button class="text-button" type="button" data-action="inv-price-estimate-bulk">Estimate prices (AR bot)</button>`;
  return `<section class="block">
    <div class="section-heading"><h2>To buy</h2><span class="inv-section-actions">${bulkBtn}<button class="text-button" type="button" data-action="inv-share-list">Share list</button></span></div>
    ${totalLine}
    ${toBuyGroups(toBuy).map(({ heading, note, items }) => `${heading ? `<h3 class="inv-tobuy-group">${esc(heading)}</h3>` : ""}${note ? `<p class="helper inv-tobuy-note">${esc(note)}</p>` : ""}${items.map((item) => {
      const est = item.priceEstimate;
      const chip = est?.amount_gbp ? `<span class="inv-badge inv-badge-estimate">${esc(formatEstimateChip(est))}</span> ` : "";
      return lineRow({
        edit: "inv-edit",
        id: item.id,
        title: item.name,
        detail: [item.location, item.note].filter(Boolean).join(" · ") || "No place yet",
        amount: `${chip}${stockPill(item.stock)}`,
        tickAction: "tick-inv-bought",
        ticked: false,
        tickLabel: `Mark ${item.name} bought`,
        removeAction: "remove-inv-item",
        removeLabel: "Delete",
      });
    }).join("")}`).join("")}
    <p class="helper">Tick when it’s bought and it goes back to Plenty.</p>
  </section>`;
}

/**
 * A bare name that already matches an item word for word is a search: typing
 * "Baby carrots" with Tesco baby carrots on the list should find them, not
 * offer a card to add a second lot. Counts or verbs keep the old reading.
 */
function inventoryIntentFor(said) {
  const mode = classifyInventoryIntent(said, inventory);
  if (mode !== "ambiguous" || /\d/.test(said)) return mode;
  if (wordCountForIntent(said) > 4) return mode;
  return strongNameMatchIds(inventory, said).size ? "search" : mode;
}

function wordCountForIntent(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Things you said were low or ran out lead; things only here because their
 * count is small (one hammer, one hot-water bottle) follow under their own
 * heading, so the list you shop from is not buried under them.
 */
function toBuyGroups(toBuy) {
  const marked = toBuy.filter((item) => item.stock === "out" || item.stock === "low");
  const counted = toBuy.filter((item) => !marked.includes(item));
  if (!counted.length) return [{ heading: "", note: "", items: marked }];
  if (!marked.length) return [{ heading: "Low by count", note: "Counted at or under their minimum (5 unless you set one on the item).", items: counted }];
  return [
    { heading: "Low or run out", note: "", items: marked },
    { heading: "Low by count", note: "Counted at or under their minimum (5 unless you set one on the item).", items: counted },
  ];
}

function resultCard(row) {
  const item = row.item;
  const countLine = item.count != null ? `${item.count} counted` : "";
  const meta = [item.location || "No place yet", countLine, whenLabel(item.updatedAt) ? `Updated ${whenLabel(item.updatedAt)}` : ""].filter(Boolean).join(" · ");
  return `<button type="button" class="inv-result" data-action="inv-edit" data-id="${esc(item.id)}">
    <span class="inv-result-copy"><strong>${esc(item.name)}</strong><span class="inv-where">${esc(meta)}</span></span>
    ${stockPill(item.stock)}
  </button>`;
}

function inventoryResultsMarkup() {
  const found = inventorySearch.found;
  const intent = inventoryInlineUpdate.intentMode;
  if (!inventorySearch.text.trim() || !found) return "";
  if (found.mode === "place") {
    if (!found.results.length) return `<div class="inv-results"><p class="helper">Nothing listed in ${esc(found.place)}.</p></div>`;
    return `<div class="inv-results"><h3>In ${esc(found.place)}</h3>${found.results.map(resultCard).join("")}</div>`;
  }
  const split = splitSearchResults(found.results);
  const best = split.best;
  // While adding ("2 rolls of duct tape…"), loose lookalikes such as Masking
  // tape are noise; only something with every word of the name is worth
  // showing, in case it is already on the list.
  const adding = intent === "add" || ["preview", "confirm"].includes(inventoryInlineUpdate.phase);
  const didYouMean = adding ? [] : split.didYouMean;
  if (!best.length && !didYouMean.length) {
    if (intent === "add") return "";
    const name = found.query || inventorySearch.text;
    return `<div class="inv-results"><p class="helper">Nothing like “${esc(name)}” yet.</p><button class="text-button" type="button" data-action="inv-prefill-add" data-extra="${esc(name)}">Add “${esc(name)}”</button></div>`;
  }
  const addName = found.query || inventorySearch.text;
  const addLink = best.length && !adding && addName
    ? `<button class="text-button inv-results-add" type="button" data-action="inv-prefill-add" data-extra="${esc(addName)}">Not it? Add “${esc(addName)}” as a new item</button>`
    : "";
  return `<div class="inv-results">
    ${best.length ? `<h3>${adding ? "Already on your list" : "Found"}</h3>${best.map(resultCard).join("")}` : ""}
    ${didYouMean.length ? `<h3>${best.length ? "Similar" : "Did you mean…"}</h3>${didYouMean.map(resultCard).join("")}` : ""}
    ${addLink}
  </div>`;
}

function refreshInventoryResults() {
  const box = document.querySelector("#inv-results");
  if (box) box.innerHTML = inventoryResultsMarkup();
}

let searchTimer = null;
let classifyTimer = null;
let searchTicket = 0;
let previewTicket = 0;

function refreshAddPreview(text) {
  const said = String(text || "").trim();
  const ticket = ++previewTicket;
  if (!said) {
    if (inventoryInlineUpdate.phase === "preview") {
      inventoryInlineUpdate = { ...inventoryInlineUpdate, phase: "idle", proposal: null, intentMode: "none" };
      patchInventoryUnifiedDom();
    }
    return;
  }
  const mode = inventoryIntentFor(said);
  if (mode !== "add" && mode !== "ambiguous") {
    if (inventoryInlineUpdate.phase === "preview") {
      inventoryInlineUpdate = { ...inventoryInlineUpdate, phase: "idle", proposal: null, intentMode: mode };
      patchInventoryUnifiedDom();
    } else {
      inventoryInlineUpdate.intentMode = mode;
    }
    return;
  }
  const proposal = buildRulesAddProposal(said, inventory, { lastItemId: lastInventoryItemId });
  if (ticket !== previewTicket) return;
  inventoryInlineUpdate = {
    ...inventoryInlineUpdate,
    phase: "preview",
    text: said,
    draftText: said,
    intentMode: mode,
    proposal,
    error: "",
  };
  patchInventoryUnifiedDom();
}

async function runInventorySearchOnly(text) {
  const said = String(text || "");
  inventoryInlineUpdate.draftText = said;
  inventorySearch.text = said;
  const mode = inventoryIntentFor(said);
  inventoryInlineUpdate.intentMode = mode;
  const searchText = mode === "add"
    ? (buildRulesAddProposal(said, inventory, { lastItemId: lastInventoryItemId }).itemText || said)
    : said;
  await runInventorySearch(searchText);
}

async function runInventoryClassification(text) {
  const said = String(text || "").trim();
  if (!said) return;
  inventoryInlineUpdate.draftText = said;
  const mode = inventoryIntentFor(said);
  inventoryInlineUpdate.intentMode = mode;
  if (mode === "add" || mode === "ambiguous") refreshAddPreview(said);
  else if (inventoryInlineUpdate.phase === "preview") {
    inventoryInlineUpdate = { ...inventoryInlineUpdate, phase: "idle", proposal: null };
    patchInventoryUnifiedDom();
  }
}

async function runInventoryUnifiedInput(text) {
  const said = String(text || "");
  inventoryInlineUpdate.draftText = said;
  await runInventorySearchOnly(said);
  await runInventoryClassification(said);
}

async function runInventorySearch(text) {
  inventorySearch.text = text;
  const ticket = ++searchTicket;
  const settings = readAiSettings(localStorage);
  const smart = await understandSearchSmart(text, inventory, { settings, fetchImpl: fetch, storage: localStorage });
  const parsed = smart.parsed;
  inventorySearch.source = smart.source;
  inventorySearch.found = { ...searchItems(inventory, parsed), query: parsed.query, place: parsed.place, aiMatches: smart.matches };
  if (smart.matches?.length) {
    const byName = new Map(inventory.items.map((item) => [item.name, item]));
    inventorySearch.found.results = smart.matches
      .map((row, index) => {
        const item = byName.get(row.item);
        return item ? { item, score: 1 - index * 0.05 } : null;
      })
      .filter(Boolean);
    // A model ranking still yields to a plain strong name match: when an item
    // has every word searched for, the model's looser extras are dropped.
    const strongIds = strongNameMatchIds(inventory, parsed.query || text);
    if (strongIds.size) {
      const kept = inventorySearch.found.results.filter((row) => strongIds.has(row.item.id));
      const known = new Set(kept.map((row) => row.item.id));
      for (const item of inventory.items) if (strongIds.has(item.id) && !known.has(item.id)) kept.push({ item, score: 0.95 });
      inventorySearch.found.results = kept.map((row) => ({ ...row, strong: true }));
    } else {
      inventorySearch.found.results = inventorySearch.found.results.slice(0, 3);
    }
    inventorySearch.found.mode = "search";
  }
  refreshInventoryResults();
  if (semanticState() !== "ready" || parsed.place || !text.trim()) return;
  const scores = await semanticScores(parsed.query || text, inventory.items);
  if (!scores || ticket !== searchTicket) return;
  inventorySearch.found = { ...searchItems(inventory, parsed, { semantic: scores }), query: parsed.query, place: parsed.place };
  refreshInventoryResults();
}

function maybeLoadSemantic() {
  if (semanticState() !== "idle" || !inventory.items.length) return;
  const start = () => loadSemantic();
  if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 2500 });
  else setTimeout(start, 1200);
}

onSemanticState(() => {
  const line = document.querySelector("[data-smart-state]");
  if (line) line.textContent = smartLine();
  if (semanticState() === "ready" && inventorySearch.text.trim() && screen.name === "inventory") runInventorySearch(inventorySearch.text);
});

/* ---------------------------------------------------------- speech */

let activeListen = null;
let boxListening = false;

function stopListening() {
  activeListen?.cancel();
  activeListen = null;
  boxListening = false;
}

function startUpdateListening() {
  if (!modal || modal.kind !== "inv-update") return;
  stopListening();
  modal.listening = true;
  modal.error = "";
  activeListen = listen({
    win: window,
    onText: (text) => {
      if (modal?.kind !== "inv-update") return;
      modal.text = text;
      const box = document.querySelector("#inv-said");
      if (box) box.value = text;
    },
    onDone: (text) => {
      activeListen = null;
      if (modal?.kind !== "inv-update") return;
      modal.listening = false;
      modal.text = text;
      closeModal();
      inventoryInlineUpdate.draftText = text;
      proposeInventoryUpdate(text);
    },
    onError: (code) => {
      activeListen = null;
      if (modal?.kind !== "inv-update") return;
      modal.listening = false;
      modal.error = speechErrorMessage(code);
      renderModal();
    },
    onState: (state) => {
      if (modal?.kind !== "inv-update") return;
      modal.listening = state === "listening";
      document.querySelector(".inv-mic-big")?.classList.toggle("listening", modal.listening);
      const status = document.querySelector("[data-listen-status]");
      if (status) status.textContent = modal.listening ? "Listening… speak now" : "";
    },
  });
}

function startUnifiedListening() {
  stopListening();
  boxListening = true;
  const input = document.querySelector("#inv-quick-said");
  const mic = document.querySelector(".inv-unified-panel .inv-mic");
  mic?.classList.add("listening");
  activeListen = listen({
    win: window,
    onText: (text) => {
      if (input) input.value = text;
      inventoryInlineUpdate.draftText = text;
    },
    onDone: (text) => {
      activeListen = null;
      boxListening = false;
      mic?.classList.remove("listening");
      if (input) input.value = text;
      inventoryInlineUpdate.draftText = text;
      runInventoryUnifiedInput(text);
    },
    onError: (code) => {
      activeListen = null;
      boxListening = false;
      mic?.classList.remove("listening");
      const message = speechErrorMessage(code);
      if (message) showToast(message);
      patchInventoryUnifiedDom();
    },
  });
}

/* ---------------------------------------------------------- inline update */

async function commitInventoryProposalFromSmart(said) {
  const text = String(said || "").trim();
  if (!text) return false;
  const ticket = ++inlineProposeTicket;
  inventoryInlineUpdate = {
    ...inventoryInlineUpdate,
    phase: "think",
    text,
    draftText: text,
    error: "",
  };
  render();
  const settings = readAiSettings(localStorage);
  const smart = await understandUpdateSmart(text, inventory, {
    settings,
    lastItemId: lastInventoryItemId,
    fetchImpl: fetch,
    storage: localStorage,
  });
  if (ticket !== inlineProposeTicket) return false;
  const proposal = smart.proposal;
  proposal.heardItemName = proposal.itemText || proposal.name;
  proposal.understandingSource = smart.source;
  proposal.understandingFallback = smart.fallback;
  proposal.understandingNote = smart.fallbackNote || "";
  proposal.aiProposals = smart.proposals || [proposal];
  finalizeInventoryProposal(proposal, inventory);
  resolveLocationOnProposal(inventory, proposal);
  if ((proposal.pickId === "new" || proposal.forceNew || proposal.isNew)
    && !proposalHadSpokenLocation(proposal)) {
    clearResolvedLocationFromProposal(proposal);
  }
  polishRulesProposal(proposal, text);
  applyProposalLocationPick(inventory, proposal);
  const learnAlias = proposal.heardItemName && normaliseItemKey(proposal.heardItemName) !== normaliseItemKey(proposal.name) ? proposal.heardItemName : "";
  const rows = proposal.aiProposals?.length > 1 ? proposal.aiProposals : [proposal];
  for (const row of rows) polishRulesProposal(row, text);
  const ok = changeInventory(() => {
    for (const row of rows) {
      const alias = row === proposal ? learnAlias : "";
      const payload = inventorySavePayloadFromProposal(row);
      const ex = payload.itemId ? inventoryItem(payload.itemId) : null;
      applyUpdate(inventory, {
        itemId: payload.itemId,
        name: row.name,
        containerId: row.containerId || null,
        placeId: row.placeId || null,
        containerName: row.containerText || undefined,
        placeName: row.placeText || undefined,
        stock: row.stock,
        count: row.count,
        note: row.note,
        learnAlias: alias,
        forceNew: payload.forceNew,
      });
    }
  });
  if (!ok) {
    inventoryInlineUpdate = { ...inventoryInlineUpdate, phase: "preview", error: "Could not save." };
    render();
    return false;
  }
  const savedNew = proposal.pickId === "new" || proposal.forceNew || !proposal.itemId;
  lastInventoryItemId = inventory.items.at(-1)?.id || lastInventoryItemId;
  revealNewInventoryItem();
  resetInlineInventoryUpdate();
  showToast(rows.length > 1 ? `Saved ${rows.length} items` : `${savedNew ? "Added" : "Updated"} ${proposal.name}`);
  render();
  return true;
}

async function proposeInventoryUpdate(text) {
  const said = String(text || "").trim();
  if (!said) {
    inventoryInlineUpdate.error = "Say or type what you put where.";
    render();
    return;
  }
  const ticket = ++inlineProposeTicket;
  inventoryInlineUpdate = {
    ...inventoryInlineUpdate,
    phase: "think",
    text: said,
    draftText: said,
    error: "",
    proposal: null,
  };
  render();
  const settings = readAiSettings(localStorage);
  const smart = await understandUpdateSmart(said, inventory, {
    settings,
    lastItemId: lastInventoryItemId,
    fetchImpl: fetch,
    storage: localStorage,
  });
  if (ticket !== inlineProposeTicket) return;
  const proposal = smart.proposal;
  proposal.heardItemName = proposal.itemText || proposal.name;
  proposal.understandingSource = smart.source;
  proposal.understandingFallback = smart.fallback;
  proposal.understandingNote = smart.fallbackNote || "";
  proposal.aiProposals = smart.proposals || [proposal];
  finalizeInventoryProposal(proposal, inventory);
  resolveLocationOnProposal(inventory, proposal);
  if ((proposal.pickId === "new" || proposal.forceNew || proposal.isNew)
    && !proposalHadSpokenLocation(proposal)) {
    clearResolvedLocationFromProposal(proposal);
  }
  polishRulesProposal(proposal, said);
  inventoryInlineUpdate = {
    ...inventoryInlineUpdate,
    phase: "confirm",
    text: said,
    draftText: said,
    proposal,
    error: "",
  };
  render();
  if (proposal.isNew && proposal.itemText && semanticState() === "ready" && inventory.items.length) {
    const scores = await semanticScores(proposal.itemText, inventory.items);
    if (ticket !== inlineProposeTicket || inventoryInlineUpdate.proposal !== proposal) return;
    const extra = [...scores].filter(([, score]) => score >= 0.75).sort((a, b) => b[1] - a[1]).slice(0, 2)
      .map(([id]) => inventoryItem(id)).filter((item) => item && !proposal.candidates.some((row) => row.id === item.id));
    if (!extra.length) return;
    snapshotInventoryForm();
    proposal.candidates = [...proposal.candidates, ...extra.map((item) => ({ id: item.id, name: item.name, location: item.location, stock: item.stock, score: 0.6 }))];
    render();
  }
}

function snapshotInventoryForm() {
  const form = document.querySelector("#inv-quick-confirm-form, #inv-update-form, #inv-item-form");
  if (!form) return;
  const ctx = activeInventoryUpdateProposal();
  const proposal = ctx?.proposal
    || (modal?.kind === "inv-item" ? modal.proposal : null)
    || (modal?.kind === "inv-update" ? modal.proposal : null);
  if (!proposal) return;
  const data = new FormData(form);
  if (data.has("name")) proposal.name = String(data.get("name"));
  if (data.has("placeName")) proposal.placeText = String(data.get("placeName"));
  if (data.has("containerName")) proposal.containerText = String(data.get("containerName"));
  if (data.has("stock")) proposal.stock = String(data.get("stock"));
  if (data.has("note")) proposal.note = String(data.get("note"));
  if (data.has("aliases")) proposal.aliasesText = String(data.get("aliases"));
  if (data.has("count")) proposal.count = parseCountField(data);
  if (data.has("minCount")) proposal.minCount = parseCountField(data);
  if (data.has("expiryDate")) proposal.expiryDate = String(data.get("expiryDate") || "");
  if (data.has("value")) proposal.valuePence = parseMoneyToPence(String(data.get("value") || ""));
}

function stockField(selected, count = null, { runOutHint = false } = {}) {
  const countVal = count != null && Number.isFinite(count) ? String(count) : "";
  return `<fieldset class="inv-stock-field"><legend>How many left</legend><div class="segmented segmented-3">
    ${STOCK_LEVELS.map((level) => `<label><input type="radio" name="stock" value="${level}" ${selected === level ? "checked" : ""} /><span>${STOCK_LABELS[level]}</span></label>`).join("")}
  </div>
  <label class="inv-count-label">How many <span class="optional">optional count</span>
    <input type="number" name="count" class="inv-count" min="0" max="9999" step="1" inputmode="numeric" placeholder="e.g. 3" value="${esc(countVal)}" />
  </label>${runOutHint ? `<p class="helper inv-run-out-hint">Run out saves now: clears the count, adds to To buy, and tries to fetch a UK price.</p>` : ""}</fieldset>`;
}

function inventoryExtraFields(item) {
  const min = item?.minCount != null ? String(item.minCount) : "";
  const expiry = item?.expiryDate || "";
  const value = item?.valuePence != null ? moneyFieldValue(item.valuePence) : "";
  return `<fieldset class="inv-extra"><legend>Details</legend>
    <label>Low when at or below <span class="optional">optional — default 5</span>
      <input type="number" name="minCount" min="0" max="9999" step="1" inputmode="numeric" placeholder="e.g. 2" value="${esc(min)}" />
    </label>
    <label>Expiry <span class="optional">optional</span>
      <input type="date" name="expiryDate" value="${esc(expiry)}" />
    </label>
  <label>Value ${moneyControl({ name: "value", value, placeholder: "0.00" })}</label>
  </fieldset>`;
}

function inventoryPriceEstimateFields(item) {
  const est = item?.priceEstimate;
  const gbpVal = est?.amount_gbp != null ? String(est.amount_gbp) : "";
  const detail = est?.amount_gbp ? `<p class="helper inv-estimate-detail">${esc(formatEstimateDetail(est))} <span class="optional">Rough estimate only</span></p>` : "";
  const arDisabled = inventoryPriceBusy && modal?.kind === "inv-item";
  const hasKey = priceEstimatesEnabled(readAiSettings(localStorage));
  return `<fieldset class="inv-extra inv-price-fieldset"><legend>Rough UK price</legend>
    ${detail}
    <label>Estimate ${moneyControl({ name: "priceEstimateGbp", value: gbpVal, placeholder: "e.g. 5", extra: `inputmode="decimal" aria-describedby="inv-estimate-hint"` })}
    <span class="optional" id="inv-estimate-hint">Optional · edit to override</span></label>
    ${item ? `<p class="helper inv-estimate-actions">
      <button type="button" class="secondary inv-estimate-btn" data-action="inv-price-estimate" data-id="${esc(item.id)}" data-extra="force"${arDisabled ? " disabled" : ""}>Refresh estimate (AR bot)</button>
      <button type="button" class="secondary inv-estimate-btn" data-action="inv-price-estimate" data-id="${esc(item.id)}"${arDisabled ? " disabled" : ""}>Get estimate (AR bot)</button>
    </p>` : ""}
    ${!hasKey ? `<p class="helper"><button type="button" class="text-button" data-action="inv-ai-settings">Add API key for Price helper</button> (stored on this device only)</p>` : ""}
    ${est ? `<label class="check-row"><input type="checkbox" name="clearPriceEstimate" /><span>Clear estimate</span></label>` : ""}
  </fieldset>`;
}

function priceEstimateChangeFromForm(data, existing) {
  if (data.get("clearPriceEstimate") === "on") return { priceEstimate: null };
  const gbp = parseGbpField(data.get("priceEstimateGbp"));
  if (gbp == null) {
    if (String(data.get("priceEstimateGbp") || "").trim() === "" && existing?.priceEstimate) {
      return { priceEstimate: null };
    }
    return {};
  }
  const same = existing?.priceEstimate?.amount_gbp === gbp && existing?.priceEstimate?.user_override;
  if (same && !data.get("clearPriceEstimate")) return {};
  return {
    priceEstimate: parsePriceEstimate({
      ...(existing?.priceEstimate || {}),
      amount_gbp: gbp,
      range_low_gbp: gbp,
      range_high_gbp: gbp,
      source_label: ESTIMATE_SOURCE_MANUAL,
      checked_at: new Date().toISOString(),
      user_override: true,
    }),
  };
}

function inventoryValueSummaryMarkup() {
  const { householdPence, byRoom } = inventoryValueTotals(inventory);
  const singleRoom = byRoom.length === 1
    ? ` · ${esc(byRoom[0].label)} ${formatMoney(byRoom[0].pence)}`
    : "";
  const total = householdPence
    ? `<p class="helper inv-value-summary">Total value <strong>${formatMoney(householdPence)}</strong>${singleRoom}</p>`
    : "";
  let breakdown = "";
  if (householdPence && byRoom.length === 2) {
    const line = byRoom.map((row) => `${esc(row.label)} ${formatMoney(row.pence)}`).join(" · ");
    breakdown = `<p class="helper inv-value-rooms">${line}</p>`;
  } else if (householdPence && byRoom.length > 2) {
    const list = byRoom.map((row) => `<li>${esc(row.label)} ${formatMoney(row.pence)}</li>`).join("");
    breakdown = `<details class="inv-value-rooms"><summary>By room (${byRoom.length})</summary><ul class="inv-value-room-list">${list}</ul></details>`;
  }
  return `${total}${breakdown}<p class="helper inv-foot-links"><button type="button" class="text-button inv-settings-inline" data-action="inv-ai-settings">Smart understanding</button><button type="button" class="text-button inv-insurance-btn" data-action="inv-insurance-print">Insurance report</button></p>`;
}

function openInsurancePrintReport() {
  if (!inventoryReady()) return;
  const html = buildInsuranceReportHtml(inventory, inventoryMedia);
  const win = window.open("", "_blank", "noopener");
  if (!win) {
    showToast("Allow pop-ups to print the report.");
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  win.onload = () => {
    try { win.print(); } catch { /* print blocked */ }
  };
}

function inventoryPhotoField(item) {
  const pending = modal?.pendingPhoto;
  const photoId = pending?.id || item?.photoId;
  const src = pending
    ? mediaDataUrl({ mime: pending.mime, data: pending.data })
    : inventoryMediaThumbSrc(photoId);
  const scanSrc = !src && item?.scanPhotoId ? scanThumbSrc(item.scanPhotoId) : "";
  return `<div class="inv-photo-field">
    <label>Photo <span class="optional">optional</span>
      <input type="file" accept="image/*" data-action="inv-photo-pick" />
    </label>
    ${src ? `<img class="inv-thumb" src="${src}" alt="" loading="lazy" width="72" height="72" />` : ""}
    ${scanSrc ? `<figure class="inv-scan-origin"><img class="inv-thumb" src="${scanSrc}" alt="" loading="lazy" width="72" height="72" /><figcaption class="helper">From the photo scan it was saved from</figcaption></figure>` : ""}
    ${photoId ? `<button type="button" class="text-button" data-action="inv-photo-clear">Remove photo</button>` : ""}
  </div>`;
}

function commitInventoryPhoto(compressed, itemId) {
  if (!compressed?.id || !itemId) return;
  const at = new Date().toISOString();
  inventoryMedia = {
    ...inventoryMedia,
    blobs: {
      ...inventoryMedia.blobs,
      [compressed.id]: {
        mime: compressed.mime,
        w: compressed.w,
        h: compressed.h,
        data: compressed.data,
        at,
      },
    },
  };
  changeInventory(() => {
    const item = inventoryItem(itemId);
    if (item) item.photoId = compressed.id;
  });
  mediaQueue.schedule();
  cacheOfflineInventorySnapshot();
}

function inventoryRoomBoxFields(item, proposal = {}) {
  const { placeName, containerName } = locationNamesFromProposal(inventory, item, proposal);
  return `<fieldset class="inv-room-box inv-manual-loc"><legend>Where</legend>
    <label class="inv-suggest-wrap">Room
      <input type="text" name="placeName" maxlength="80" value="${esc(placeName)}" placeholder="e.g. Workshop" autocomplete="off" autocapitalize="words" enterkeyhint="next" data-inv-suggest="place" />
      <ul class="inv-suggest-list" data-inv-suggest-list="place" hidden aria-label="Room suggestions"></ul>
    </label>
    <label class="inv-suggest-wrap">Box <span class="optional">optional</span>
      <input type="text" name="containerName" maxlength="80" value="${esc(containerName)}" placeholder="e.g. Electrical spares box" autocomplete="off" autocapitalize="words" enterkeyhint="done" data-inv-suggest="container" />
      <ul class="inv-suggest-list" data-inv-suggest-list="container" hidden aria-label="Box suggestions"></ul>
    </label>
  </fieldset>`;
}

function manualItemLocationFields(item, proposal = {}) {
  return inventoryRoomBoxFields(item, proposal);
}

function temporaryLocationFields(item, proposal = {}) {
  const places = distinctPlaces(inventory);
  const containers = [...(inventory.containers || [])].sort((a, b) => a.name.localeCompare(b.name));
  let awayPlaceId = proposal.awayPlaceId ?? item?.awayPlaceId ?? "";
  const awayContainerId = proposal.awayContainerId ?? item?.awayContainerId ?? "";
  if (awayContainerId && awayContainerId !== "__new__") {
    const box = findContainer(inventory, awayContainerId);
    if (box?.placeId) awayPlaceId = box.placeId;
  }
  const showNewPlace = awayPlaceId === "__new__";
  const showNewBox = awayContainerId === "__new__";
  const hasAway = Boolean(
    (awayContainerId && awayContainerId !== "__new__")
    || (awayPlaceId && awayPlaceId !== "__new__"),
  );
  return `<details class="room-help form-help inv-away-accordion"${hasAway ? " open" : ""}>
    <summary>Temporary location <span class="optional">optional</span></summary>
    <div class="inv-away-accordion-body">
    <p class="helper">Somewhere else for now — home location stays the same.</p>
    <label>Box <span class="optional">or container</span>
      <select name="awayContainerId" data-action="inv-away-container">
        <option value="">—</option>
        ${containers.map((c) => {
    const room = c.placeId ? findPlace(inventory, c.placeId)?.name : "";
    const listLabel = room ? `${c.name} · ${room}` : c.name;
    return `<option value="${esc(c.id)}"${awayContainerId === c.id ? " selected" : ""} label="${esc(listLabel)}">${esc(c.name)}</option>`;
  }).join("")}
        <option value="__new__"${awayContainerId === "__new__" ? " selected" : ""}>+ New box</option>
      </select>
      <input type="text" name="newAwayContainer" maxlength="80" class="inv-manual-new${showNewBox ? "" : " inv-is-hidden"}" data-new-for="away-container" placeholder="Box name"${showNewBox ? "" : " hidden tabindex=\"-1\" aria-hidden=\"true\""} />
    </label>
    <label>Room
      <select name="awayPlaceId" data-action="inv-away-place">
        <option value="">—</option>
        ${places.map((place) => `<option value="${esc(place.id)}"${awayPlaceId === place.id ? " selected" : ""}>${esc(place.name)}</option>`).join("")}
        <option value="__new__"${awayPlaceId === "__new__" ? " selected" : ""}>+ New room</option>
      </select>
      <input type="text" name="newAwayPlace" maxlength="80" class="inv-manual-new${showNewPlace ? "" : " inv-is-hidden"}" data-new-for="away-place" placeholder="Room name"${showNewPlace ? "" : " hidden tabindex=\"-1\" aria-hidden=\"true\""} />
    </label>
    </div>
  </details>`;
}

function awayLocationChangeFromForm(data) {
  const containerPick = String(data.get("awayContainerId") || "");
  const placePick = String(data.get("awayPlaceId") || "");
  if (!containerPick && !placePick) return { clearAway: true };
  const change = {};
  if (containerPick === "__new__") {
    const name = String(data.get("newAwayContainer") || "").trim();
    if (name) change.awayContainerName = name;
    if (placePick && placePick !== "__new__") change.awayPlaceId = placePick;
    else if (placePick === "__new__") {
      const pname = String(data.get("newAwayPlace") || "").trim();
      if (pname) change.awayPlaceName = pname;
    }
  } else if (containerPick) {
    change.awayContainerId = containerPick;
  } else if (placePick === "__new__") {
    const name = String(data.get("newAwayPlace") || "").trim();
    if (name) change.awayPlaceName = name;
  } else if (placePick) {
    change.awayPlaceId = placePick;
  }
  return change;
}


function manualLocationChangeFromForm(data, item) {
  const placeName = String(data.get("placeName") || "").trim();
  const containerName = String(data.get("containerName") || "").trim();
  const change = {};
  if (!placeName && !containerName) return change;
  if (placeName) {
    const match = suggestPlacesForInput(inventory, placeName, 6)
      .find((row) => normaliseItemKey(row.name) === normaliseItemKey(placeName));
    if (match) change.placeId = match.id;
    else change.placeName = placeName;
  }
  if (containerName) {
    const placeId = change.placeId || item?.placeId || null;
    const match = suggestContainersForInput(inventory, containerName, { placeId }, 8)
      .find((row) => normaliseItemKey(row.name) === normaliseItemKey(containerName));
    if (match) change.containerId = match.id;
    else change.containerName = containerName;
  }
  return change;
}

function parseCountField(data) {
  const raw = data.get("count");
  if (raw === "" || raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.min(9999, Math.round(n))) : null;
}

function parseNamedCountField(data, name) {
  const raw = data.get(name);
  if (raw === "" || raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.min(9999, Math.round(n))) : null;
}

function locationField(value, { suggestions = [], placeholder = "e.g. Cupboard upstairs › X box", chipsWhenFilled = true } = {}) {
  const places = knownLocations(inventory);
  // A place already worked out needs no row of alternatives under it; the list
  // on the field still offers every known place.
  const showChips = !value || chipsWhenFilled;
  const chips = showChips ? [...new Set([...suggestions, ...places])].filter((place) => place && place !== value).slice(0, value ? 3 : 4) : [];
  return `<label>Where<input name="location" maxlength="160" value="${esc(value || "")}" placeholder="${esc(placeholder)}" list="inv-places" autocomplete="off" /></label>
    <datalist id="inv-places">${places.map((place) => `<option value="${esc(place)}"></option>`).join("")}</datalist>
    ${chips.length ? `<div class="inv-chips" aria-label="Places used before">${chips.map((place) => `<button type="button" class="inv-chip" data-action="inv-place" data-extra="${esc(place)}">${esc(place)}</button>`).join("")}</div>` : ""}`;
}

function understandingSourceLabel(source, fallback) {
  if (source === "gemini") return "Understood by Gemini";
  if (source === "anthropic") return "Understood by Anthropic";
  return fallback ? "Basic matching" : "Basic matching";
}

function openInventoryAiSettings() {
  modal = {
    kind: "inv-ai-settings",
    settings: readAiSettings(localStorage),
    testMessage: "",
  };
  renderModal();
}

async function testApiKeyFromModal() {
  if (modal?.kind !== "inv-ai-settings") return;
  const form = document.getElementById("inv-ai-settings-form");
  const data = new FormData(form);
  const provider = data.get("provider");
  const apiKey = String(data.get("apiKey") || "");
  modal.testMessage = "Checking…";
  renderModal({ focus: false });
  const result = await testInventoryAiKey({ provider, apiKey, fetchImpl: fetch, storage: localStorage });
  modal.testMessage = result.message;
  modal.settings = readAiSettings(localStorage);
  renderModal({ focus: false });
}

function inventoryAiSettingsForm() {
  const settings = modal.settings || readAiSettings(localStorage);
  return `<form id="inv-ai-settings-form">${modalHead("Smart understanding")}
    <p class="helper">Google Gemini (free tier) is recommended. Only item names, aliases and known places are sent to the model — nothing else from your household. The API key is stored in <strong>localStorage</strong> on this device only (key <code>${INV_AI_STORAGE_KEY}</code>), never in your gist.</p>
    <label class="check-row"><input type="checkbox" name="smartUnderstanding" ${settings.smartUnderstanding ? "checked" : ""} /><span>Use Smart understanding when a key is saved</span></label>
    <label class="check-row"><input type="checkbox" name="priceEstimates" ${settings.priceEstimates !== false ? "checked" : ""} /><span>Price helper (AR bot) — rough UK retail estimates from the same key</span></label>
    <label class="check-row"><input type="checkbox" name="photoScan" ${settings.photoScan !== false ? "checked" : ""} /><span>Photo scan — count items from a camera photo using the same key</span></label>
    <label>Provider<select name="provider">
      <option value="gemini" ${settings.provider === "gemini" ? "selected" : ""}>Google Gemini — ${esc(displayGeminiModel(settings))} (recommended)</option>
      <option value="anthropic" ${settings.provider === "anthropic" ? "selected" : ""}>Anthropic — ${AI_MODEL_IDS.anthropic}</option>
    </select></label>
    <label>API key<input type="password" name="apiKey" autocomplete="off" spellcheck="false" value="${esc(settings.apiKey)}" placeholder="Paste from Google AI Studio" /></label>
    <button type="button" class="secondary wide" data-action="inv-ai-test-key">Test key</button>
    ${modal.testMessage ? `<p class="helper">${esc(modal.testMessage)}</p>` : ""}
    <button class="primary wide" type="submit">Save</button>
  </form>`;
}

function saveInventoryAiSettings(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  writeAiSettings(localStorage, {
    smartUnderstanding: Boolean(data.get("smartUnderstanding")),
    priceEstimates: Boolean(data.get("priceEstimates")),
    photoScan: Boolean(data.get("photoScan")),
    provider: String(data.get("provider") || "gemini"),
    apiKey: String(data.get("apiKey") || ""),
  });
  closeModal();
  showToast("Smart understanding saved");
  render();
}

function inventoryUpdateForm() {
  if (modal.phase === "think") {
    return `<form id="inv-update-form">${modalHead("Update")}
      <p class="helper">Working out what you said…</p>
      <p class="inv-said"><span class="inv-said-label">You said</span> “${esc(modal.text)}”</p>
    </form>`;
  }
  if (modal.phase !== "confirm") {
    const browserMic = invBrowserMicOn() && speechSupported(window);
    return `<form id="inv-update-form">${modalHead("Update")}
      <label>What happened<textarea id="inv-said" name="said" rows="4" maxlength="600" placeholder="I’ve put the small picture hooks in the X box in the upstairs cupboard, we’ve only got a couple left">${esc(modal.text || "")}</textarea></label>
      <p class="helper">Tap the mic on your keyboard and speak. Dictation on the phone is more reliable than the in-app mic.</p>
      ${browserMic ? `<p class="helper inv-listen-status" data-listen-status>${modal.listening ? "Listening…" : ""}</p>
      <button type="button" class="inv-mic inv-mic-optional" data-action="inv-listen" aria-label="${modal.listening ? "Stop in-app mic" : "Use in-app mic (experimental)"}">${MIC_ICON}<span>In-app mic</span></button>` : ""}
      ${modal.error ? `<p class="form-error">${esc(modal.error)}</p>` : ""}
      <button class="primary wide" type="submit">Check</button>
    </form>`;
  }
  const p = modal.proposal;
  const matched = p.itemId ? inventoryItem(p.itemId) : null;
  const nameSuggestions = suggestItemNames(p.name, inventory.items);
  const status = matched
    ? `${p.autoMatched ? "Matched existing" : "Updating"} <strong>${esc(matched.name)}</strong>${matched.location ? ` · was in ${esc(matched.location)}` : ""}`
    : "New item";
  const matchLabel = understandingSourceLabel(p.understandingSource, p.understandingFallback);
  return `<form id="inv-update-form">${modalHead("Check and save")}
    ${p.needsSplit ? `<p class="form-error" role="alert">Sounds like more than one item — save this one, then say the other separately.</p>` : ""}
  <p class="helper inv-understanding">${esc(matchLabel)}${p.understandingFallback && p.understandingNote ? ` · ${esc(p.understandingNote)}` : ""}</p>
    <p class="inv-said"><span class="inv-said-label">You said</span> “${esc(modal.text)}” <button type="button" class="text-button" data-action="inv-reword">Change</button></p>
    <div>
      <label>Item<input name="name" required maxlength="80" value="${esc(p.name)}" autocomplete="off" autocapitalize="words" enterkeyhint="done" list="inv-name-suggest" aria-describedby="inv-name-hint" />
      <datalist id="inv-name-suggest">${nameSuggestions.map((name) => `<option value="${esc(name)}"></option>`).join("")}${inventory.items.map((item) => `<option value="${esc(item.name)}"></option>`).join("")}</datalist></label>
      <p class="helper inv-match" id="inv-name-hint">${status}</p>
      ${inventoryItemPickMarkup(p)}
      ${!showsInventoryItemPick(p) && nameSuggestions.length ? `<div class="inv-chips" aria-label="Name suggestions">${nameSuggestions.map((name) => `<button type="button" class="inv-chip" data-action="inv-name-fill" data-extra="${esc(name)}">${esc(name)}</button>`).join("")}</div>` : ""}
    </div>
    <div>${inventoryWhereConfirmFields(p)}</div>
    ${stockField(p.stock, p.count)}
    <label>Note <span class="optional">optional</span><input name="note" maxlength="200" value="${esc(p.note || (matched?.note ?? ""))}" placeholder="e.g. spare pack in the loft" /></label>
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">Save</button>
    <button class="secondary wide" type="button" data-action="inv-again">Type it again</button>
    <details class="room-help form-help"><summary>In-app microphone (experimental)</summary>
      <label class="check-row"><input type="checkbox" name="browserMic" ${invBrowserMicOn() ? "checked" : ""} data-action="inv-browser-mic-toggle" /><span>Show the in-app mic on Update and Search</span></label>
    </details>
  </form>`;
}

function inventoryItemForm() {
  const p = modal.proposal;
  const item = p.itemId ? inventoryItem(p.itemId) : null;
  const history = item?.history || [];
  return `<form id="inv-item-form">${modalHead(item ? "Edit item" : "Add an item")}
    <label>Item<input name="name" required maxlength="80" value="${esc(p.name)}" autocomplete="off" /></label>
    <label>Also called <span class="optional">optional, commas between</span><input name="aliases" maxlength="200" value="${esc(p.aliasesText ?? (item?.aliases || []).join(", "))}" placeholder="e.g. hooks, hanging hooks" autocomplete="off" /></label>
    ${manualItemLocationFields(item, p)}
    ${temporaryLocationFields(item, p)}
    ${stockField(p.stock, p.count ?? item?.count, { runOutHint: Boolean(item) })}
    ${inventoryExtraFields({ ...item, minCount: p.minCount ?? item?.minCount, expiryDate: p.expiryDate ?? item?.expiryDate, valuePence: p.valuePence ?? item?.valuePence })}
    ${item ? inventoryPriceEstimateFields(item) : ""}
    ${inventoryPhotoField(item)}
    <label>Note <span class="optional">optional</span><input name="note" maxlength="200" value="${esc(p.note || "")}" /></label>
    ${history.length > 1 ? `<details class="room-help form-help"><summary>History</summary><ul class="inv-history">${history.map((entry) => `<li><span>${esc(whenLabel(entry.at) || "")}</span> ${esc(entry.location || "No place")} · ${esc(STOCK_LABELS[entry.stock])}</li>`).join("")}</ul></details>` : ""}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${item ? "Save" : "Add item"}</button>
    ${item ? `<button class="danger-link" type="button" data-action="inv-delete-from-form" data-id="${esc(item.id)}">Delete item</button>` : ""}
  </form>`;
}

function inventoryContainerForm() {
  const c = modal.containerId ? findContainer(inventory, modal.containerId) : null;
  const draft = c || { name: "", placeId: modal.defaultPlaceId || "" };
  const places = distinctPlaces(inventory);
  const isNew = !c;
  return `<form id="inv-container-form">${modalHead(isNew ? "Add box" : "Box")}
    <label>Name<input name="name" required maxlength="80" value="${esc(draft.name)}" autocomplete="off" /></label>
    <label>Room<select name="placeId">
      <option value="">Not set yet</option>
      ${places.map((place) => `<option value="${esc(place.id)}"${draft.placeId === place.id ? " selected" : ""}>${esc(place.name)}</option>`).join("")}
    </select></label>
    ${c?.legacyLocation ? `<p class="helper">Original wording: ${esc(c.legacyLocation)}</p>` : ""}
    <p class="form-error" id="form-error"></p>
    <button class="primary wide" type="submit">${isNew ? "Add box" : "Save"}</button>
    ${c ? `<button type="button" class="danger-link" data-action="inv-delete-container" data-id="${esc(c.id)}">Delete box</button>` : ""}
  </form>`;
}

function saveInventoryPlace(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-place") return;
  const name = String(new FormData(event.target).get("name") || "").trim();
  if (!name) return showFormError("Give the room a name.");
  const editing = modal.placeId;
  const ok = changeInventory(() => {
    const at = new Date().toISOString();
    if (editing) renamePlace(inventory, editing, name, at);
    else ensurePlace(inventory, name, at);
    dedupeInventoryLocations(inventory);
  });
  if (!ok) return;
  modal = { kind: "inv-locations" };
  renderModal();
  showToast(editing ? "Room saved" : "Room added");
  inventoryQueue.schedule();
}

function saveInventoryPlaceDelete(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-place-delete") return;
  const placeId = modal.placeId;
  const moveTo = String(new FormData(event.target).get("moveTo") || "") || null;
  const label = findPlace(inventory, placeId)?.name || "Room";
  let ok = false;
  changeInventory(() => {
    const result = deletePlace(inventory, placeId, { moveToPlaceId: moveTo });
    ok = result.ok;
    if (ok) dedupeInventoryLocations(inventory);
  });
  if (!ok) return showFormError("Could not delete that room.");
  modal = { kind: "inv-locations" };
  renderModal();
  showToast(`Deleted ${label}`);
  inventoryQueue.schedule();
}

function saveInventoryContainerDelete(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-container-delete") return;
  const containerId = modal.containerId;
  const label = findContainer(inventory, containerId)?.name || "Box";
  let ok = false;
  changeInventory(() => {
    const result = deleteContainer(inventory, containerId);
    ok = result.ok;
    if (ok) dedupeInventoryLocations(inventory);
  });
  if (!ok) return showFormError("Could not delete that box.");
  modal = { kind: "inv-locations" };
  renderModal();
  showToast(`Deleted ${label}`);
  inventoryQueue.schedule();
}

function saveInventoryContainer(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-container") return;
  const data = new FormData(event.target);
  const name = String(data.get("name") || "").trim();
  const placeId = String(data.get("placeId") || "");
  if (!name) return showFormError("Give the box a name.");
  const isNew = !modal.containerId;
  const c = isNew ? null : findContainer(inventory, modal.containerId);
  changeInventory(() => {
    const at = new Date().toISOString();
    if (isNew) {
      ensureContainer(inventory, { name, placeId: placeId || null, needsPlace: !placeId }, at);
    } else if (c) {
      renameContainerRecord(inventory, c.id, name, at);
      if (placeId) moveContainerToPlace(inventory, c.id, placeId);
      else {
        c.placeId = null;
        c.needsPlace = true;
        c.updatedAt = at;
      }
    }
    syncItemLocationFields(inventory);
    dedupeInventoryLocations(inventory);
  });
  modal = { kind: "inv-locations" };
  renderModal();
  showToast(isNew ? `Added ${name}` : `Updated ${name}`);
  inventoryQueue.schedule();
}

function openInventoryContainer(containerId) {
  if (!findContainer(inventory, containerId)) return;
  modal = { kind: "inv-container", containerId };
  renderModal();
}

function returnToInventoryRow() {
  const back = inventoryReturnTo;
  inventoryReturnTo = null;
  requestAnimationFrame(() => {
    window.scrollTo(0, back.scrollY || 0);
    if (!back.itemId) return;
    const row = document.querySelector(`.inv-item-list [data-action="inv-edit"][data-id="${CSS.escape(back.itemId)}"], #inv-results [data-action="inv-edit"][data-id="${CSS.escape(back.itemId)}"], .block [data-action="inv-edit"][data-id="${CSS.escape(back.itemId)}"]`);
    if (!row) return;
    const box = row.getBoundingClientRect();
    const dock = document.querySelector(".dock")?.getBoundingClientRect().top || window.innerHeight;
    if (box.top < 0 || box.bottom > dock) row.scrollIntoView({ block: "center" });
    const card = row.closest(".swipe-row, .inv-result, .line") || row;
    card.classList.add("inv-row-flash");
    setTimeout(() => card.classList.remove("inv-row-flash"), 1600);
  });
}

function openInventoryItem(id, name = "") {
  const item = id ? inventoryItem(id) : null;
  inventoryReturnTo = { itemId: item?.id || null, scrollY: window.scrollY || document.documentElement.scrollTop || 0 };
  const dupOpen = document.querySelector(".inv-near-dup[open]");
  if (dupOpen) {
    inventoryDupUi = { open: true, scrollY: window.scrollY };
  }
  modal = {
    kind: "inv-item",
    afterSave: dupOpen ? "dup-panel" : null,
    proposal: item
      ? {
        itemId: item.id,
        name: item.name,
        location: item.location,
        stock: item.stock,
        count: item.count,
        minCount: item.minCount,
        expiryDate: item.expiryDate,
        valuePence: item.valuePence,
        note: item.note,
        placeId: item.placeId,
        containerId: item.containerId,
        awayPlaceId: item.awayPlaceId,
        awayContainerId: item.awayContainerId,
      }
      : { itemId: null, name: name ? name[0].toUpperCase() + name.slice(1) : "", stock: "plenty", count: null, minCount: null, note: "" },
  };
  renderModal();
}

function inventoryItemVisibleNow(item) {
  if (inventoryView === "shop") return false;
  if (inventorySearch.text.trim()) return false;
  const { placeId, containerId, view } = parseLocationFilter(inventoryBrowse.filter);
  if (view || placeId || containerId) {
    let items;
    if (view === "expiring") items = itemsExpiringSoon(inventory);
    else if (view === "away") items = itemsAway(inventory);
    else items = itemsInPlace(inventory, placeId, containerId);
    return items.some((row) => row.id === item.id);
  }
  return true;
}

function revealNewInventoryItem() {
  inventoryBrowse.filter = "";
  inventoryView = "items";
  inventorySearch = { text: "", found: null };
}

/** Voice/check saves honour pickId only — never a silent fuzzy merge at save time. */
function inventorySavePayloadFromProposal(row) {
  const pickId = row.pickId ?? (row.itemId || "new");
  const forceNew = pickId === "new" || row.forceNew === true;
  const itemId = forceNew ? null : (pickId !== "new" ? pickId : row.itemId || null);
  return { itemId, forceNew };
}

function saveInventoryChange(change, verb) {
  let saved = null;
  const returnDupPanel = modal?.afterSave === "dup-panel";
  const dupScrollY = inventoryDupUi.scrollY;
  const ok = changeInventory(() => {
    const result = applyUpdate(inventory, change, { forceNew: Boolean(change.forceNew) });
    saved = result.item;
    lastInventoryUndo = { id: result.item.id, before: result.before };
  });
  if (!ok || !saved) return;
  lastInventoryItemId = saved.id;
  // An edit keeps the filter, the search and your place in the list. Only a
  // brand-new item that the current filter or search would hide clears them,
  // so you can see what you just added.
  const created = !lastInventoryUndo?.before;
  if (created && !inventoryItemVisibleNow(saved)) {
    revealNewInventoryItem();
    inventoryReturnTo = { itemId: saved.id, scrollY: 0 };
  } else if (inventoryReturnTo) {
    inventoryReturnTo.itemId = saved.id;
  } else {
    inventoryReturnTo = { itemId: saved.id, scrollY: window.scrollY || 0 };
  }
  modal = null;
  if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
  if (returnDupPanel) inventoryDupUi.open = true;
  render();
  if (returnDupPanel) {
    requestAnimationFrame(() => {
      const panel = document.querySelector(".inv-near-dup");
      if (panel) panel.open = true;
      window.scrollTo(0, dupScrollY);
    });
  }
  showToast(inventorySaveToastLabel(verb, saved.name), { action: "inv-undo", actionLabel: "Undo" });
}


function saveInventoryQuickConfirm(event) {
  event.preventDefault();
  if (inventoryInlineUpdate.phase !== "confirm" || !inventoryInlineUpdate.proposal) return;
  snapshotInventoryForm();
  const p = inventoryInlineUpdate.proposal;
  if (!p.name.trim()) return showFormError("Give the item a name.", event.target);
  resolveLocationOnProposal(inventory, p);
  applyProposalLocationPick(inventory, p);
  const learnAlias = p.heardItemName && normaliseItemKey(p.heardItemName) !== normaliseItemKey(p.name) ? p.heardItemName : "";
  const rows = p.aiProposals?.length > 1 ? p.aiProposals : [p];
  const ok = changeInventory(() => {
    for (const row of rows) {
      const alias = row === p ? learnAlias : "";
      const payload = inventorySavePayloadFromProposal(row);
      const ex = payload.itemId ? inventoryItem(payload.itemId) : null;
      const locChange = manualLocationChangeFromForm(new FormData(event.target), ex);
      applyUpdate(inventory, {
        itemId: payload.itemId,
        name: row.name,
        ...locChange,
        containerId: locChange.containerId ?? row.containerId ?? null,
        placeId: locChange.placeId ?? row.placeId ?? null,
        stock: row.stock,
        count: row.count,
        note: row.note,
        learnAlias: alias,
        forceNew: payload.forceNew,
      });
    }
  });
  if (!ok) return;
  const savedNew = p.pickId === "new" || p.forceNew || !p.itemId;
  lastInventoryItemId = inventory.items.at(-1)?.id || lastInventoryItemId;
  revealNewInventoryItem();
  resetInlineInventoryUpdate();
  if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
  render();
  showToast(rows.length > 1 ? `Saved ${rows.length} items` : `${savedNew ? "Added" : "Updated"} ${p.name}`);
}

function saveInventoryUpdate(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-update") return;
  if (modal.phase !== "confirm") {
    stopListening();
    const said = new FormData(event.target).get("said");
    proposeInventoryUpdate(said);
    return;
  }
  snapshotInventoryForm();
  const p = modal.proposal;
  if (!p.name.trim()) return showFormError("Give the item a name.", event.target);
  resolveLocationOnProposal(inventory, p);
  applyProposalLocationPick(inventory, p);
  const learnAlias = p.heardItemName && normaliseItemKey(p.heardItemName) !== normaliseItemKey(p.name) ? p.heardItemName : "";
  const rows = p.aiProposals?.length > 1 ? p.aiProposals : [p];
  const ok = changeInventory(() => {
    for (const row of rows) {
      const alias = row === p ? learnAlias : "";
      applyProposalLocationPick(inventory, row);
      const payload = inventorySavePayloadFromProposal(row);
      const ex = payload.itemId ? inventoryItem(payload.itemId) : null;
      const locChange = manualLocationChangeFromForm(new FormData(event.target), ex);
      applyUpdate(inventory, {
        itemId: payload.itemId,
        name: row.name,
        ...locChange,
        containerId: locChange.containerId ?? row.containerId ?? null,
        placeId: locChange.placeId ?? row.placeId ?? null,
        stock: row.stock,
        count: row.count,
        note: row.note,
        learnAlias: alias,
        forceNew: payload.forceNew,
      });
    }
  });
  if (!ok) return;
  const savedNew = p.pickId === "new" || p.forceNew || !p.itemId;
  lastInventoryItemId = inventory.items.at(-1)?.id || lastInventoryItemId;
  revealNewInventoryItem();
  modal = null;
  if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
  render();
  showToast(rows.length > 1 ? `Saved ${rows.length} items` : `${savedNew ? "Added" : "Updated"} ${p.name}`);
}

function saveInventoryItem(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-item") return;
  snapshotInventoryForm();
  const p = modal.proposal;
  if (!p.name.trim()) return showFormError("Give the item a name.", event.target);
  const data = new FormData(event.target);
  const loc = manualLocationChangeFromForm(data, p.itemId ? inventoryItem(p.itemId) : null);
  const awayLoc = awayLocationChangeFromForm(data);
  const editing = Boolean(p.itemId);
  const pendingPhoto = modal.pendingPhoto;
  const existing = editing ? inventoryItem(p.itemId) : null;
  const clearPhoto = Boolean(modal.clearPhoto);
  const photoId = clearPhoto ? null : (pendingPhoto?.id || existing?.photoId || null);
  const stock = p.stock;
  const count = stock === "out" ? 0 : (parseCountField(data) ?? p.count);
  saveInventoryChange({
    itemId: editing ? p.itemId : null,
    name: p.name,
    stock,
    count,
    minCount: parseNamedCountField(data, "minCount"),
    expiryDate: String(data.get("expiryDate") || ""),
    valuePence: parseMoneyToPence(String(data.get("value") || "")),
    ...priceEstimateChangeFromForm(data, existing),
    photoId,
    ...awayLoc,
    note: p.note,
    aliases: String(p.aliasesText || "").split(",").map((alias) => alias.trim()).filter(Boolean),
    forceNew: !editing,
    ...loc,
  }, editing ? "Saved" : "Added");
  const itemId = editing ? p.itemId : lastInventoryItemId;
  if (editing && stock === "out" && itemId) {
    inventoryView = "shop";
    render();
    void maybeAutoPriceAfterRunOut(itemId);
  }
  if (clearPhoto && existing?.photoId) {
    const oldId = existing.photoId;
    if (inventoryMedia.blobs?.[oldId]) {
      const { [oldId]: dropped, ...rest } = inventoryMedia.blobs;
      inventoryMedia = { ...inventoryMedia, blobs: rest };
      mediaQueue.schedule();
    }
  }
  if (pendingPhoto && itemId) commitInventoryPhoto(pendingPhoto, itemId);
}

function removeInventoryItem(id) {
  let removed = null;
  changeInventory(() => { removed = removeItem(inventory, id); });
  if (!removed) return;
  lastInventoryUndo = { id, before: removed, deleted: true };
  modal = null;
  if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
  render();
  showToast(`Deleted ${removed.name}`, { action: "inv-undo", actionLabel: "Undo" });
}

function undoInventory() {
  const undo = lastInventoryUndo;
  lastInventoryUndo = null;
  if (!undo) return;
  changeInventory(() => {
    if (undo.scanBatch?.length) {
      for (const entry of undo.scanBatch) {
        if (entry.before) {
          const idx = inventory.items.findIndex((row) => row.id === entry.id);
          if (idx >= 0) inventory.items[idx] = structuredClone(entry.before);
          else restoreItem(inventory, entry.before, entry.before);
        } else {
          removeItem(inventory, entry.id);
        }
      }
      return;
    }
    if (undo.before) restoreItem(inventory, undo.before, undo.before);
    else removeItem(inventory, undo.id);
  });
  if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
  render();
  showToast("Undone");
}

function resolvedPlaceIdForSuggestForm(form) {
  if (!form) return null;
  const placeInput = form.querySelector('[data-inv-suggest="place"]');
  const placeName = String(placeInput?.value ?? (form.tagName === "FORM" ? new FormData(form).get("placeName") : "") ?? "").trim();
  if (!placeName) return null;
  const match = suggestPlacesForInput(inventory, placeName, 6)
    .find((row) => normaliseItemKey(row.name) === normaliseItemKey(placeName));
  return match?.id || null;
}

function renderInvSuggestList(input) {
  const kind = input?.dataset?.invSuggest;
  if (!kind) return;
  // A scan review has a Room and Box per row, so suggestions stay in the row.
  const form = input.closest("[data-inv-suggest-scope]") || input.closest("form");
  const list = form?.querySelector(`[data-inv-suggest-list="${kind}"]`);
  if (!list) return;
  const query = input.value;
  const rows = kind === "place"
    ? suggestPlacesForInput(inventory, query)
    : suggestContainersForInput(inventory, query, { placeId: resolvedPlaceIdForSuggestForm(form) });
  if (!query.trim() || !rows.length || document.activeElement !== input) {
    list.hidden = true;
    list.replaceChildren();
    return;
  }
  list.hidden = false;
  list.innerHTML = rows.map((row) => {
    const label = kind === "container" && row.placeName ? `${row.name} · ${row.placeName}` : row.name;
    return `<li><button type="button" class="inv-suggest-option" data-action="inv-suggest-pick" data-kind="${esc(kind)}" data-name="${esc(row.name)}"${row.placeName ? ` data-place="${esc(row.placeName)}"` : ""}>${esc(label)}</button></li>`;
  }).join("");
}

function updateScanNameParseHint(input) {
  if (!input?.dataset?.scanName || modal?.kind !== "inv-photo-scan-review") return;
  const key = input.dataset.scanName;
  const row = (modal.rows || []).find((item) => item.key === key);
  const locInput = document.querySelector(`input[name="scanPlace_${key}"]`);
  const boxInput = document.querySelector(`input[name="scanBox_${key}"]`);
  const amtInput = document.querySelector(`input[name="scanAmount_${key}"]`);
  const countInput = document.querySelector(`input[name="scanCount_${key}"]`);
  const parsed = parseScanCorrectionInName(input.value, {
    location: "",
    amount: amtInput?.value || "",
    count: Number(countInput?.value) || row?.count || 1,
  });
  const hint = scanNameParseHint(parsed.hints);
  const el = document.querySelector(`[data-scan-parse-hint="${key}"]`);
  if (!el) return;
  if (hint) {
    el.textContent = hint;
    el.hidden = false;
    if (parsed.location && locInput) {
      // A place typed after a comma in the name wins over the guess.
      const where = splitScanLocationGuess(inventory, parsed.location);
      locInput.value = where.placeName;
      if (boxInput) boxInput.value = where.containerName || "";
    }
    if (!amtInput?.value && parsed.amount && amtInput) amtInput.value = parsed.amount;
  } else {
    el.textContent = "";
    el.hidden = true;
  }
}

async function startPhotoScanFromFile(file) {
  if (!file || !inventoryReady()) return;
  const settings = readAiSettings(localStorage);
  if (!photoScanEnabled(settings)) {
    showToast("Add an API key under Smart understanding.");
    openInventoryAiSettings();
    return;
  }
  try {
    const compressed = await compressImageForScan(file);
    const previewSrc = mediaDataUrl({ mime: compressed.mime, data: compressed.data });
    // The upload copy is big and goes to the model only; this ~30 KB copy is
    // the one kept, with the items saved from this scan.
    const scanThumb = await compressScanThumb(file).catch(() => null);
    modal = {
      kind: "inv-photo-scan-busy",
      previewSrc,
      scanImage: { mime: compressed.mime, data: compressed.data },
    };
    renderModal({ focus: false });
    const result = await scanInventoryPhoto(
      { mime: compressed.mime, data: compressed.data },
      { settings, fetchImpl: fetch },
    );
    if (!result.ok) {
      modal = null;
      renderModal();
      showToast(result.message || "Could not scan that photo.");
      return;
    }
    const rows = buildScanReviewRows(inventory, result.payload);
    modal = {
      kind: "inv-photo-scan-review",
      previewSrc,
      scanThumb,
      rows,
    };
    renderModal();
  } catch (error) {
    modal = null;
    renderModal();
    showToast(error.message || "Could not scan that photo.");
  }
}

function savePhotoScanReview(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-photo-scan-review") return;
  const data = new FormData(event.target);
  const rows = rowsFromFormData(data, modal.rows, inventory).filter((row) => row.include);
  if (!rows.length) return showFormError("Include at least one item.", event.target);
  let touched = [];
  const thumb = modal.scanThumb?.data ? modal.scanThumb : null;
  const ok = changeInventory(() => {
    touched = applyScanRowsToInventory(inventory, rows, applyUpdate, { scanPhotoId: thumb?.id || null });
  });
  if (!ok || !touched.length) return;
  if (thumb) {
    scanMedia = {
      ...scanMedia,
      blobs: {
        ...scanMedia.blobs,
        [thumb.id]: { mime: thumb.mime, w: thumb.w || null, h: thumb.h || null, data: thumb.data, at: new Date().toISOString() },
      },
    };
    scanMediaQueue.schedule();
  }
  lastInventoryUndo = { scanBatch: touched };
  modal = null;
  renderModal();
  if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
  render();
  inventoryQueue.schedule();
  const n = touched.length;
  showToast(`Saved ${n} item${n === 1 ? "" : "s"} from scan`, { action: "inv-undo", actionLabel: "Undo" });
}

function markBought(id) {
  const item = inventoryItem(id);
  if (!item) return;
  const note = /left$/i.test(item.note || "") ? "" : item.note;
  changeInventory(() => {
    const result = applyUpdate(inventory, { itemId: id, name: item.name, location: item.location, stock: "plenty", note });
    lastInventoryUndo = { id, before: result.before };
  });
  render();
  showToast(`${item.name} back to Plenty`, { action: "inv-undo", actionLabel: "Undo" });
}

function mergeInventoryPairWithKeep(keepId, dropId) {
  const keep = inventoryItem(keepId);
  const drop = inventoryItem(dropId);
  if (!keep || !drop) return false;
  const keepName = keep.name;
  if (!changeInventory(() => {
    const a = inventoryItem(keepId);
    const b = inventoryItem(dropId);
    if (!a || !b) return;
    const merged = mergeTwoItems(a, b);
    merged.name = keepName;
    const index = inventory.items.findIndex((row) => row.id === keepId);
    if (index >= 0) inventory.items[index] = merged;
    removeItem(inventory, dropId);
  })) return false;
  modal = null;
  renderModal();
  render();
  showToast(`Merged into ${keepName}`);
  inventoryQueue.schedule();
  return true;
}

function dismissDupPair(idA, idB) {
  if (!changeInventory(() => recordNotDuplicate(inventory, idA, idB))) return;
  render();
  inventoryQueue.schedule();
}

function openInventoryDupMerge(idA, idB) {
  if (!inventoryItem(idA) || !inventoryItem(idB)) return;
  modal = { kind: "inv-dup-merge", idA, idB, keepId: idA };
  renderModal();
}

function openInventoryDupDismissAll() {
  const pairs = nearDuplicatePairs(inventory);
  if (!pairs.length) return;
  modal = { kind: "inv-dup-dismiss-all", pairs, count: pairs.length };
  renderModal();
}

function saveInventoryDupMerge(event) {
  event.preventDefault();
  if (modal?.kind !== "inv-dup-merge") return;
  const keepId = String(new FormData(event.target).get("keepId") || "");
  const { idA, idB } = modal;
  const dropId = keepId === idA ? idB : keepId === idB ? idA : "";
  if (!keepId || !dropId) return showFormError("Pick which name to keep.");
  mergeInventoryPairWithKeep(keepId, dropId);
}

function confirmDismissAllDupPairs() {
  const pairs = modal?.kind === "inv-dup-dismiss-all" ? modal.pairs : [];
  if (!pairs?.length) return;
  if (!changeInventory(() => {
    for (const pair of pairs) recordNotDuplicate(inventory, pair.a.id, pair.b.id);
  })) return;
  modal = null;
  renderModal();
  render();
  showToast("Dismissed duplicate suggestions");
  inventoryQueue.schedule();
}

async function maybeAutoPriceAfterRunOut(id) {
  const item = inventoryItem(id);
  if (!item) return;
  const settings = readAiSettings(localStorage);
  const plan = shouldAutoFetchPriceOnRunOut(item, settings);
  if (!plan.fetch) {
    const msg = runOutPriceToastMessage(plan.reason);
    if (msg) showToast(msg);
    return;
  }
  if (inventoryPriceBusy) return;
  inventoryPriceBusy = true;
  render();
  const result = await lookupUkPriceEstimate(item, { settings, fetchImpl: fetch, storage: localStorage });
  inventoryPriceBusy = false;
  if (!result.ok) {
    showToast(runOutPriceToastMessage("fetch", result.code));
    render();
    return;
  }
  if (result.cached) {
    render();
    return;
  }
  changeInventory(() => {
    applyUpdate(inventory, { itemId: id, priceEstimate: result.estimate });
  });
  inventoryQueue.schedule();
  render();
  showToast(`Rough estimate ${formatGbp(result.estimate.amount_gbp)}`);
}

async function runOutInventoryItem(id) {
  const item = inventoryItem(id);
  const change = buildRunOutUpdate(item);
  if (!change || inventoryRunOutBusy) return;
  inventoryRunOutBusy = true;
  try {
    const ok = changeInventory(() => {
      const result = applyUpdate(inventory, change);
      lastInventoryUndo = { id: result.item.id, before: result.before };
    });
    if (!ok) return;
    inventoryView = "shop";
    modal = null;
    if (inventorySearch.text.trim()) runInventorySearch(inventorySearch.text);
    render();
    inventoryQueue.schedule();
    showToast(`${item.name} · Run out · on To buy`, { action: "inv-undo", actionLabel: "Undo" });
    await maybeAutoPriceAfterRunOut(id);
  } finally {
    inventoryRunOutBusy = false;
  }
}

async function runItemPriceEstimate(id, { force = false } = {}) {
  const item = inventoryItem(id);
  if (!item || inventoryPriceBusy) return;
  const settings = readAiSettings(localStorage);
  if (!priceEstimatesEnabled(settings)) {
    showToast("Add an API key under Smart understanding.");
    openInventoryAiSettings();
    return;
  }
  inventoryPriceBusy = true;
  if (modal?.kind === "inv-item" && modal.proposal?.itemId === id) renderModal();
  else render();
  const result = await lookupUkPriceEstimate(item, { settings, fetchImpl: fetch, storage: localStorage, force });
  inventoryPriceBusy = false;
  if (!result.ok) {
    showToast(result.message || "Could not estimate.");
    render();
    if (modal?.kind === "inv-item") renderModal();
    return;
  }
  if (result.cached && !force) {
    showToast(`Already have ~${formatGbp(result.estimate.amount_gbp)}`);
    render();
    if (modal?.kind === "inv-item") renderModal();
    return;
  }
  changeInventory(() => {
    applyUpdate(inventory, { itemId: id, priceEstimate: result.estimate });
  });
  render();
  if (modal?.kind === "inv-item" && modal.proposal?.itemId === id) renderModal();
  showToast(`Rough estimate ${formatGbp(result.estimate.amount_gbp)}`);
  inventoryQueue.schedule();
}

async function runBulkToBuyPriceEstimates() {
  const items = shoppingList(inventory);
  const queue = items.filter((row) => estimateNeedsRefresh(row.priceEstimate));
  if (!queue.length) {
    showToast(items.length ? "To-buy estimates are up to date." : "Nothing on the to-buy list.");
    return;
  }
  const settings = readAiSettings(localStorage);
  if (!priceEstimatesEnabled(settings)) {
    showToast("Add an API key under Smart understanding.");
    openInventoryAiSettings();
    return;
  }
  inventoryPriceBusy = true;
  render();
  let done = 0;
  for (const item of queue) {
    const result = await lookupUkPriceEstimate(item, { settings, fetchImpl: fetch, storage: localStorage });
    if (result.ok && result.estimate && !result.cached) {
      changeInventory(() => {
        applyUpdate(inventory, { itemId: item.id, priceEstimate: result.estimate });
      });
      done += 1;
    }
  }
  inventoryPriceBusy = false;
  render();
  inventoryQueue.schedule();
  showToast(done ? `Estimated ${done} item${done === 1 ? "" : "s"}` : "No new estimates (check your key)");
}

async function shareShoppingList() {
  const lines = shoppingList(inventory).map((item) => `• ${item.name}${item.stock === "out" ? " (run out)" : " (low)"}`);
  const text = `To buy\n${lines.join("\n")}`;
  try {
    if (navigator.share) await navigator.share({ title: "To buy", text });
    else if (navigator.clipboard) { await navigator.clipboard.writeText(text); showToast("List copied"); }
  } catch { /* Share sheet dismissed. */ }
}

function handleInventoryClick(action, target, event) {
  const { id, extra } = target.dataset;
  if (action === "inv-update" || action === "inv-focus-quick") {
    event.preventDefault();
    focusInvQuickInput();
  }
  if (action === "inv-add") { event.preventDefault(); openInventoryItem(null, extra || ""); }
  if (action === "inv-prefill-add") {
    event.preventDefault();
    stopListening();
    const seed = String(extra || "").trim();
    resetInlineInventoryUpdate({ keepDraft: true });
    const line = seed ? `Add: ${seed}` : "";
    inventoryInlineUpdate.draftText = line;
    inventorySearch.text = line;
    render();
    focusInvQuickInput();
    runInventoryUnifiedInput(line);
  }
  if (action === "inv-edit") { event.preventDefault(); stopListening(); openInventoryItem(id); }
  if (action === "inv-view") { inventoryView = id === "shop" ? "shop" : "items"; render(); }
  if (action === "inv-reload") loadInventory().then(render);
  if (action === "inv-insurance-print") {
    event.preventDefault();
    openInsurancePrintReport();
  }
  if (action === "inv-photo-scan-pick") {
    event.preventDefault();
    if (!photoScanEnabled(readAiSettings(localStorage))) {
      showToast("Turn on Photo scan in Smart understanding (needs an API key).");
      openInventoryAiSettings();
      return;
    }
    document.getElementById("inv-photo-scan-file")?.click();
  }
  if (action === "inv-scan-thumb-toggle") {
    event.preventDefault();
    target.closest(".inv-scan-summary")?.classList.toggle("inv-scan-summary--big");
    return;
  }
  if (action === "inv-scan-count-delta" && id) {
    event.preventDefault();
    if (modal?.kind !== "inv-photo-scan-review") return;
    const input = document.querySelector(`input[name="scanCount_${id}"]`);
    if (!input) return;
    const step = Number(extra) || 0;
    const next = Math.max(1, Math.min(9999, (Number(input.value) || 1) + step));
    input.value = String(next);
  }
  if (action === "inv-run-out" && id) {
    event.preventDefault();
    void runOutInventoryItem(id);
  }
  if (action === "inv-price-estimate" && id) {
    event.preventDefault();
    const force = extra === "force";
    runItemPriceEstimate(id, { force });
  }
  if (action === "inv-price-estimate-bulk") {
    event.preventDefault();
    runBulkToBuyPriceEstimates();
  }
  if (action === "inv-photo-clear") {
    event.preventDefault();
    if (modal?.kind === "inv-item") {
      modal.pendingPhoto = null;
      modal.clearPhoto = true;
      renderModal();
    }
  }
  if (action === "inv-undo") { event.preventDefault(); undoInventory(); }
  if (action === "inv-share-list") shareShoppingList();
  if (action === "inv-unified-mic") {
    event.preventDefault();
    if (boxListening) { activeListen?.stop(); return; }
    startUnifiedListening();
  }
  if (action === "inv-preview-save") {
    event.preventDefault();
    if (inventoryInlineUpdate.phase === "think") return;
    const said = inventoryInlineUpdate.text || inventoryInlineUpdate.draftText;
    commitInventoryProposalFromSmart(said);
  }
  if (action === "inv-preview-edit") {
    event.preventDefault();
    const said = inventoryInlineUpdate.text || inventoryInlineUpdate.draftText;
    proposeInventoryUpdate(said);
  }
  if (action === "inv-listen") {
    event.preventDefault();
    if (modal?.listening) { activeListen?.stop(); return; }
    modal.text = document.querySelector("#inv-said")?.value || modal.text;
    startUpdateListening();
    renderModal({ focus: false });
  }
  if (action === "inv-again") {
    event.preventDefault();
    stopListening();
    resetInlineInventoryUpdate();
    render();
    focusInvQuickInput();
  }
  if (action === "inv-reword") {
    event.preventDefault();
    resetInlineInventoryUpdate({ keepDraft: true });
    render();
    focusInvQuickInput();
  }
  if (action === "inv-away-back" && id) {
    event.preventDefault();
    const item = inventoryItem(id);
    if (!itemIsAway(item)) return;
    const label = awayDisplayLabel(inventory, item);
    changeInventory(() => {
      const row = inventoryItem(id);
      if (row) clearItemAway(row);
    });
    render();
    showToast(`${item.name} back from ${label}`);
    inventoryQueue.schedule();
  }
  if (action === "inv-row-photo-pick" && id) {
    event.preventDefault();
    event.stopPropagation();
    invRowPhotoTargetId = id;
    document.getElementById("inv-row-photo-file")?.click();
  }
  if (action === "inv-row-photo-view" && id) {
    event.preventDefault();
    event.stopPropagation();
    modal = { kind: "inv-row-photo", itemId: id };
    renderModal();
  }
  if (action === "inv-row-photo-replace" && id) {
    event.preventDefault();
    invRowPhotoTargetId = id;
    modal = null;
    renderModal();
    document.getElementById("inv-row-photo-file")?.click();
  }
  if (action === "inv-row-photo-remove" && id) {
    event.preventDefault();
    const existing = inventoryItem(id);
    if (!existing?.photoId) return;
    const oldId = existing.photoId;
    changeInventory(() => {
      const row = inventoryItem(id);
      if (row) row.photoId = null;
    });
    if (inventoryMedia.blobs?.[oldId]) {
      const { [oldId]: dropped, ...rest } = inventoryMedia.blobs;
      inventoryMedia = { ...inventoryMedia, blobs: rest };
      mediaQueue.schedule();
    }
    modal = null;
    render();
    inventoryQueue.schedule();
    showToast("Photo removed");
  }
  if (action === "inv-dup-merge-open" && id && extra) {
    event.preventDefault();
    openInventoryDupMerge(id, extra);
  }
  if (action === "inv-dup-not-same" && id && extra) {
    event.preventDefault();
    dismissDupPair(id, extra);
  }
  if (action === "inv-dup-dismiss-all") {
    event.preventDefault();
    openInventoryDupDismissAll();
  }
  if (action === "inv-dup-dismiss-all-confirmed") {
    event.preventDefault();
    confirmDismissAllDupPairs();
  }
  if (action === "inv-name-fill" && extra) {
    event.preventDefault();
    const input = document.querySelector('#inv-quick-confirm-form input[name="name"], #inv-update-form input[name="name"]');
    if (input) input.value = extra;
    snapshotInventoryForm();
    const picked = findExistingByName(inventory, extra);
    const ctx = activeInventoryUpdateProposal();
    if (picked && ctx?.proposal) {
      ctx.proposal.pickId = picked.item.id;
      applyPickId(ctx.proposal, inventory);
    }
    if (inventoryInlineUpdate.phase === "confirm") render();
    else renderModal({ focus: false });
    input?.focus();
  }
  const pickCtx = activeInventoryUpdateProposal();
  if (action === "inv-pick-container" && pickCtx?.proposal) {
    event.preventDefault();
    snapshotInventoryForm();
    pickCtx.proposal.pickContainerId = id === "new" ? "new" : id;
    applyProposalLocationPick(inventory, pickCtx.proposal);
    if (inventoryInlineUpdate.phase === "confirm") render();
    else renderModal({ focus: false });
  }
  if (action === "inv-pick-place" && pickCtx?.proposal) {
    event.preventDefault();
    snapshotInventoryForm();
    pickCtx.proposal.pickPlaceId = id === "new" ? "new" : id;
    applyProposalLocationPick(inventory, pickCtx.proposal);
    if (inventoryInlineUpdate.phase === "confirm") render();
    else renderModal({ focus: false });
  }
  if (action === "inv-locations-manage") {
    event.preventDefault();
    openInventoryLocations();
  }
  if (action === "inv-add-place") {
    event.preventDefault();
    openInventoryPlace();
  }
  if (action === "inv-edit-place" && id) {
    event.preventDefault();
    openInventoryPlace(id);
  }
  if (action === "inv-delete-place" && id) {
    event.preventDefault();
    openDeletePlace(id);
  }
  if (action === "inv-show-place" && id) {
    event.preventDefault();
    filterInventoryToPlace(id);
  }
  if (action === "inv-show-container" && id) {
    event.preventDefault();
    filterInventoryToContainer(id);
  }
  if (action === "inv-add-container") {
    event.preventDefault();
    openAddContainer(extra || "");
  }
  if (action === "inv-delete-container" && id) {
    event.preventDefault();
    openDeleteContainerConfirm(id);
  }
  if (action === "inv-merge-locations") {
    event.preventDefault();
    let merged = { placesMerged: 0, containersMerged: 0 };
    changeInventory(() => {
      merged = dedupeInventoryLocations(inventory);
    });
    renderModal({ focus: false });
    showToast(merged.placesMerged || merged.containersMerged
      ? `Merged ${merged.placesMerged} rooms, ${merged.containersMerged} boxes`
      : "No duplicates found");
    inventoryQueue.schedule();
  }
  if (action === "inv-edit-container" && id) {
    event.preventDefault();
    openInventoryContainer(id);
  }
  if (action === "inv-fix-place-save" && id) {
    event.preventDefault();
    saveContainerPlace(id);
  }
  if (action === "inv-pick" && pickCtx?.proposal) {
    event.preventDefault();
    snapshotInventoryForm();
    const p = pickCtx.proposal;
    p.pickId = id === "new" ? "new" : id;
    applyPickId(p, inventory);
    const picked = id === "new" ? null : inventoryItem(id);
    if (picked) {
      if (!p.stockHeard) p.stock = picked.stock;
      p.ambiguous = false;
      p.location = formatItemLocation(inventory, picked);
      p.locationRaw = p.location ? `in ${p.location}` : "";
      resolveLocationOnProposal(inventory, p);
      applyProposalLocationPick(inventory, p);
    } else {
      clearResolvedLocationFromProposal(p);
    }
    const input = document.querySelector('#inv-quick-confirm-form input[name="name"], #inv-update-form input[name="name"]');
    if (input) input.value = p.name;
    if (inventoryInlineUpdate.phase === "confirm") render();
    else renderModal({ focus: false });
  }
  if (action === "inv-suggest-pick") {
    event.preventDefault();
    const form = target.closest("[data-inv-suggest-scope]") || target.closest("form");
    if (!form) return;
    const kind = target.dataset.kind;
    const name = target.dataset.name || "";
    const place = target.dataset.place || "";
    const placeInput = form.querySelector('[data-inv-suggest="place"]') || form.querySelector('[name="placeName"]');
    const boxInput = form.querySelector('[data-inv-suggest="container"]') || form.querySelector('[name="containerName"]');
    if (kind === "place" && placeInput) {
      placeInput.value = name;
      renderInvSuggestList(placeInput);
    } else if (kind === "container" && boxInput) {
      boxInput.value = name;
      if (place && placeInput) placeInput.value = place;
      renderInvSuggestList(boxInput);
    }
    const list = form.querySelector(`[data-inv-suggest-list="${kind}"]`);
    if (list) {
      list.hidden = true;
      list.replaceChildren();
    }
    return;
  }
  if (action === "inv-place") {
    event.preventDefault();
    const input = document.querySelector('#inv-quick-confirm-form input[name="placeName"], .modal input[name="placeName"]');
    if (input) {
      input.value = extra || "";
      renderInvSuggestList(input);
    }
  }
  if (action === "inv-delete-from-form") { event.preventDefault(); removeInventoryItem(id); }
}

document.addEventListener("change", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target || !target.matches("select")) return;
  const { action } = target.dataset;
  if (action === "inv-fix-place-select") {
    const cid = target.dataset.id;
    const input = document.querySelector(`[data-new-place-for="${cid}"]`);
    if (input) input.hidden = target.value !== "__new__";
  }
  if (action === "inv-filter-location") {
    inventoryBrowse.filter = target.value || "";
    render();
  }
  if (action === "inv-manual-place" || action === "inv-manual-container") {
    const form = target.closest("form");
    if (!form) return;
    const which = action === "inv-manual-place" ? "place" : "container";
    const pick = String(target.value || "");
    const newInput = form.querySelector(`[data-new-for="${which}"]`);
    if (newInput) {
      const hide = pick !== "__new__";
      newInput.hidden = hide;
      newInput.classList.toggle("inv-is-hidden", hide);
      if (hide) newInput.setAttribute("tabindex", "-1");
      else {
        newInput.removeAttribute("tabindex");
        newInput.removeAttribute("aria-hidden");
      }
    }
    if (action === "inv-manual-container" && pick && pick !== "__new__") {
      const box = findContainer(inventory, pick);
      const placeSelect = form.querySelector('[name="placeId"]');
      if (box?.placeId && placeSelect) placeSelect.value = box.placeId;
    }
  }
  if (action === "inv-away-place" || action === "inv-away-container") {
    const form = target.closest("form");
    if (!form) return;
    const which = action === "inv-away-place" ? "away-place" : "away-container";
    const pick = String(target.value || "");
    const newInput = form.querySelector(`[data-new-for="${which}"]`);
    if (newInput) {
      const hide = pick !== "__new__";
      newInput.hidden = hide;
      newInput.classList.toggle("inv-is-hidden", hide);
      if (hide) newInput.setAttribute("tabindex", "-1");
      else {
        newInput.removeAttribute("tabindex");
        newInput.removeAttribute("aria-hidden");
      }
    }
    if (action === "inv-away-container" && pick && pick !== "__new__") {
      const box = findContainer(inventory, pick);
      const placeSelect = form.querySelector('[name="awayPlaceId"]');
      if (box?.placeId && placeSelect) placeSelect.value = box.placeId;
    }
  }
});

document.addEventListener("toggle", (event) => {
  const panel = event.target;
  if (!panel?.classList?.contains("inv-near-dup")) return;
  inventoryDupUi.open = panel.open;
  if (panel.open) inventoryDupUi.scrollY = window.scrollY;
}, true);

let invRowPhotoPress = null;
document.addEventListener("pointerdown", (event) => {
  const btn = event.target.closest(".inv-row-photo-btn");
  if (!btn || event.pointerType === "mouse") return;
  const id = btn.dataset.id;
  if (!id) return;
  invRowPhotoPress = window.setTimeout(() => {
    invRowPhotoPress = null;
    const item = inventoryItem(id);
    if (item?.photoId) {
      modal = { kind: "inv-row-photo", itemId: id };
      renderModal();
    }
  }, 480);
});
document.addEventListener("pointerup", () => {
  if (invRowPhotoPress) {
    clearTimeout(invRowPhotoPress);
    invRowPhotoPress = null;
  }
});
document.addEventListener("pointercancel", () => {
  if (invRowPhotoPress) {
    clearTimeout(invRowPhotoPress);
    invRowPhotoPress = null;
  }
});

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(new URL("./tab-sw.js", import.meta.url), { scope: "./" }).catch(() => {});
}

bootApp();
