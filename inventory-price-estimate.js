/**
 * Optional rough UK retail price estimates per inventory item.
 * Synthetic test data only — no real household fixtures.
 */

const MS_DAY = 86400000;

export const ESTIMATE_CACHE_DAYS = 30;
export const ESTIMATE_SOURCE_AR = "AR bot (rough UK retail)";
export const ESTIMATE_SOURCE_MANUAL = "Manual override";

function cleanString(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function isoOr(value, fallback) {
  const text = String(value ?? "").trim();
  if (!text) return fallback;
  const t = Date.parse(text);
  return Number.isNaN(t) ? fallback : new Date(t).toISOString();
}

/** Round to sensible GBP for display/storage (whole pounds, max 9999). */
export function roundEstimateGbp(raw) {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  const clamped = Math.min(9999, n);
  return Math.round(clamped * 100) / 100;
}

export function parseGbpField(raw) {
  const text = String(raw ?? "").replace(/[£,\s]/g, "").trim();
  if (!text) return null;
  return roundEstimateGbp(Number(text));
}

export function parsePriceEstimate(raw) {
  if (raw == null || raw === false) return null;
  if (typeof raw !== "object") return null;
  const amount = roundEstimateGbp(raw.amount_gbp);
  if (amount == null) return null;
  const low = roundEstimateGbp(raw.range_low_gbp);
  const high = roundEstimateGbp(raw.range_high_gbp);
  const checkedAt = isoOr(raw.checked_at, new Date().toISOString());
  return {
    amount_gbp: amount,
    range_low_gbp: low != null ? Math.min(low, amount) : amount,
    range_high_gbp: high != null ? Math.max(high, amount) : amount,
    source_label: cleanString(raw.source_label, 80) || ESTIMATE_SOURCE_AR,
    checked_at: checkedAt,
    user_override: Boolean(raw.user_override),
  };
}

export function applyPriceEstimateField(item, source) {
  if (!("priceEstimate" in source)) return;
  if (source.priceEstimate === null || source.priceEstimate === false) {
    item.priceEstimate = null;
    return;
  }
  const parsed = parsePriceEstimate({ ...item.priceEstimate, ...source.priceEstimate });
  item.priceEstimate = parsed;
}

export function estimateNeedsRefresh(estimate, { force = false } = {}) {
  if (force) return true;
  if (!estimate?.checked_at) return true;
  if (estimate.user_override) return false;
  const age = Date.now() - Date.parse(estimate.checked_at);
  return age > ESTIMATE_CACHE_DAYS * MS_DAY;
}

export function formatGbp(amount) {
  const n = roundEstimateGbp(amount);
  if (n == null) return "";
  if (Math.abs(n - Math.round(n)) < 0.005) return `£${Math.round(n)}`;
  return `£${n.toFixed(2)}`;
}

export function formatEstimateChip(estimate) {
  if (!estimate?.amount_gbp) return "";
  return `~${formatGbp(estimate.amount_gbp)}`;
}

export function formatEstimateDetail(estimate) {
  if (!estimate?.amount_gbp) return "";
  const main = formatGbp(estimate.amount_gbp);
  const low = formatGbp(estimate.range_low_gbp);
  const high = formatGbp(estimate.range_high_gbp);
  const range = low && high && (low !== main || high !== main)
    ? ` (${low}–${high})`
    : "";
  const when = estimate.checked_at
    ? new Date(estimate.checked_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";
  const src = cleanString(estimate.source_label, 80);
  return `${main}${range} · ${src}${when ? ` · ${when}` : ""}`;
}

export function shoppingEstimateTotal(items) {
  let total = 0;
  let withEstimate = 0;
  for (const item of items || []) {
    const amount = item?.priceEstimate?.amount_gbp;
    if (amount == null) continue;
    total += amount;
    withEstimate += 1;
  }
  return {
    total_gbp: roundEstimateGbp(total) ?? 0,
    withEstimate,
    itemCount: items?.length || 0,
  };
}

export function itemPriceQueryText(item) {
  const parts = [cleanString(item?.name, 80)];
  const note = cleanString(item?.note, 120);
  if (note) parts.push(note);
  return parts.filter(Boolean).join(" — ");
}