/**
 * Photo scan: parse model JSON, match existing items, prepare review rows.
 * Synthetic fixtures only in tests.
 */

import { findExistingByName, normaliseItemKey } from "./inventory-match.js";

function cleanString(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function clampScanCount(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(9999, Math.round(n)));
}

export function clampConfidence(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function validatePhotoScanPayload(data) {
  if (!data || typeof data !== "object") return null;
  const list = Array.isArray(data.items) ? data.items : null;
  if (!list || !list.length) return null;
  const items = [];
  for (const row of list.slice(0, 40)) {
    if (!row || typeof row !== "object") continue;
    const name = cleanString(row.name, 80);
    if (!name) continue;
    items.push({
      name,
      count: clampScanCount(row.count),
      locationGuess: cleanString(row.location_guess || row.location || row.category, 120),
      category: cleanString(row.category, 80),
      confidence: clampConfidence(row.confidence),
      note: cleanString(row.note, 200),
    });
  }
  return items.length ? { items } : null;
}

/** Case-insensitive exact key match (lighter than fuzzy for tests). */
export function exactNameMatch(inventory, name) {
  const key = normaliseItemKey(name);
  if (!key) return null;
  for (const item of inventory?.items || []) {
    if (normaliseItemKey(item.name) === key) return item;
    for (const alias of item.aliases || []) {
      if (normaliseItemKey(alias) === key) return item;
    }
  }
  return null;
}

export function proposeScanMatch(inventory, scanName) {
  const exact = exactNameMatch(inventory, scanName);
  if (exact) return { item: exact, score: 1, exactKey: true };
  return findExistingByName(inventory, scanName, { minScore: 0.76 });
}

export function buildScanReviewRows(inventory, payload) {
  return payload.items.map((row, index) => {
    const match = proposeScanMatch(inventory, row.name);
    return {
      key: `scan-${index}`,
      name: row.name,
      count: row.count,
      note: row.note,
      confidence: row.confidence,
      locationGuess: row.locationGuess,
      include: true,
      mode: match ? "existing" : "new",
      existingId: match?.item?.id ?? null,
      existingName: match?.item?.name ?? null,
      matchScore: match?.score ?? 0,
    };
  });
}

export function rowsFromFormData(data, modalRows) {
  return (modalRows || []).map((base) => {
    const rowKey = base.key;
    const include = data.get(`scanInclude_${rowKey}`) === "on";
    const name = cleanString(data.get(`scanName_${rowKey}`) || base.name, 80);
    const count = clampScanCount(data.get(`scanCount_${rowKey}`));
    const modeRaw = data.get(`scanMode_${rowKey}`);
    const mode = modeRaw === "new" || !base.existingId ? "new" : "existing";
    return {
      ...base,
      name,
      count,
      include,
      mode,
    };
  }).filter((row) => row.name);
}

export function applyScanRowsToInventory(inventory, rows, applyUpdate) {
  const touched = [];
  for (const row of rows) {
    if (!row.include) continue;
    if (row.mode === "existing" && row.existingId) {
      const ex = inventory.items.find((item) => item.id === row.existingId);
      if (!ex) continue;
      const before = structuredClone(ex);
      const newCount = (ex.count ?? 0) + row.count;
      const result = applyUpdate(inventory, {
        itemId: row.existingId,
        name: ex.name,
        stock: ex.stock,
        count: newCount,
        note: row.note || ex.note,
      });
      touched.push({ id: row.existingId, before, created: false });
      void result;
    } else {
      const result = applyUpdate(inventory, {
        name: row.name,
        count: row.count,
        note: row.note,
        location: row.locationGuess || "",
        forceNew: true,
        stock: "plenty",
      });
      touched.push({ id: result.item.id, before: result.before, created: !result.before });
    }
  }
  return touched;
}