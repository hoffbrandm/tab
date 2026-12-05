/**
 * Photo scan: parse model JSON, match existing items, prepare review rows.
 * Synthetic fixtures only in tests.
 */

import { findExistingByName, normaliseItemKey } from "./inventory-match.js";
import { splitLeadingQuantityFromName, stripQuantityPhrasesFromName } from "./inventory-name-cleanup.js";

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

/** Default add-to-existing only on an exact name match, not a fuzzy lookalike. */
export function defaultScanRowMode(inventory, scanName) {
  const match = proposeScanMatch(inventory, scanName);
  if (!match) return { mode: "new", match: null };
  const exact = Boolean(match.exactKey)
    || normaliseItemKey(match.item.name) === normaliseItemKey(scanName);
  return { mode: exact ? "existing" : "new", match };
}

/**
 * Pull count, size, and location out of a corrected name ("2L brake fluid, garage").
 * Form fields win when already filled; leftover text becomes the item name only.
 */
export function parseScanCorrectionInName(rawName, { location = "", amount = "", count = 1 } = {}) {
  let name = cleanString(rawName, 80);
  let outLocation = cleanString(location, 120);
  let outAmount = cleanString(amount, 80);
  let outCount = clampScanCount(count);
  const hints = [];

  if (!name) {
    return { name: "", location: outLocation, amount: outAmount, count: outCount, hints };
  }

  const commaSplit = name.split(/\s*[,|]\s*/).map((part) => part.trim()).filter(Boolean);
  if (commaSplit.length >= 2) {
    const tail = commaSplit[commaSplit.length - 1];
    const head = commaSplit.slice(0, -1).join(", ");
    if (tail.length <= 60 && !/^\d/.test(tail) && !/\b\d+(?:\.\d+)?\s*(?:l|ml|kg|g)\b/i.test(tail)) {
      if (!outLocation) {
        outLocation = cleanString(tail, 120);
        hints.push("location");
      }
      name = head;
    }
  }

  const volumes = [...name.matchAll(/\b(\d+(?:\.\d+)?)\s*(?:l|ml|cl|litres?|liters?|kg|g|packs?)\b/gi)];
  for (const vol of volumes) {
    if (!outAmount) {
      outAmount = cleanString(vol[0], 80);
      hints.push("amount");
    }
    name = name.replace(vol[0], " ").replace(/\s+/g, " ").trim();
  }

  const split = splitLeadingQuantityFromName(name);
  if (split.count != null) {
    if (outCount === 1) outCount = clampScanCount(split.count);
    name = split.name;
    hints.push("count");
  }
  name = stripQuantityPhrasesFromName(name);
  name = cleanString(name, 80);

  return { name, location: outLocation, amount: outAmount, count: outCount, hints };
}

export function scanNameParseHint(hints) {
  if (!hints?.length) return "";
  const parts = [];
  if (hints.includes("location")) parts.push("location");
  if (hints.includes("amount")) parts.push("size");
  if (hints.includes("count")) parts.push("how many");
  if (!parts.length) return "";
  return `Moved ${parts.join(" and ")} out of the name — check those fields below.`;
}

export function resolveScanRowMode(base, editedName, inventory, modeRaw) {
  if (modeRaw === "new") return "new";
  const { match } = defaultScanRowMode(inventory, editedName);
  const fuzzyId = base.existingId || match?.item?.id;
  if (modeRaw === "existing" && fuzzyId) {
    const target = (inventory?.items || []).find((item) => item.id === fuzzyId);
    if (target && normaliseItemKey(target.name) === normaliseItemKey(editedName)) return "existing";
    if (match?.item?.id === fuzzyId && normaliseItemKey(editedName) === normaliseItemKey(match.item.name)) {
      return "existing";
    }
    return "new";
  }
  return defaultScanRowMode(inventory, editedName).mode;
}

export function buildScanReviewRows(inventory, payload) {
  return payload.items.map((row, index) => {
    const { mode, match } = defaultScanRowMode(inventory, row.name);
    return {
      key: `scan-${index}`,
      name: row.name,
      count: row.count,
      note: row.note,
      amountText: "",
      confidence: row.confidence,
      locationGuess: row.locationGuess,
      include: true,
      mode,
      existingId: match?.item?.id ?? null,
      existingName: match?.item?.name ?? null,
      matchScore: match?.score ?? 0,
      fuzzyOnly: Boolean(match && mode === "new"),
    };
  });
}

export function rowsFromFormData(data, modalRows, inventory = null) {
  return (modalRows || []).map((base) => {
    const rowKey = base.key;
    const include = data.get(`scanInclude_${rowKey}`) === "on";
    const rawName = data.get(`scanName_${rowKey}`) || base.name;
    const formLocation = cleanString(data.get(`scanLocation_${rowKey}`), 120);
    const formAmount = cleanString(data.get(`scanAmount_${rowKey}`), 80);
    const formNote = cleanString(data.get(`scanNote_${rowKey}`), 200);
    const parsed = parseScanCorrectionInName(rawName, {
      location: formLocation || base.locationGuess || "",
      amount: formAmount || base.amountText || "",
      count: clampScanCount(data.get(`scanCount_${rowKey}`) || base.count),
    });
    const name = parsed.name || cleanString(rawName, 80);
    const count = clampScanCount(data.get(`scanCount_${rowKey}`) || parsed.count);
    const location = formLocation || parsed.location || base.locationGuess || "";
    const amountText = formAmount || parsed.amount || base.amountText || "";
    const modeRaw = data.get(`scanMode_${rowKey}`);
    const mode = inventory
      ? resolveScanRowMode(base, name, inventory, modeRaw)
      : (modeRaw === "new" || !base.existingId ? "new" : "existing");
    const parseHint = scanNameParseHint(parsed.hints);
    return {
      ...base,
      name,
      count,
      location,
      amountText,
      note: formNote || base.note,
      include,
      mode,
      parseHint,
    };
  }).filter((row) => row.name);
}

function scanRowNote(row) {
  return [row.amountText, row.note].filter(Boolean).join(" · ");
}

export function applyScanRowsToInventory(inventory, rows, applyUpdate) {
  const touched = [];
  for (const row of rows) {
    if (!row.include) continue;
    const location = row.location || row.locationGuess || "";
    const note = scanRowNote(row);
    const matchId = row.mode === "existing" && row.existingId
      ? row.existingId
      : defaultScanRowMode(inventory, row.name).match?.item?.id;
    if (row.mode === "existing" && matchId) {
      const ex = inventory.items.find((item) => item.id === matchId);
      if (!ex) continue;
      const before = structuredClone(ex);
      const newCount = (ex.count ?? 0) + row.count;
      applyUpdate(inventory, {
        itemId: matchId,
        name: ex.name,
        stock: ex.stock,
        count: newCount,
        note: note || ex.note,
        location: location || undefined,
      });
      touched.push({ id: matchId, before, created: false });
    } else {
      const result = applyUpdate(inventory, {
        name: row.name,
        count: row.count,
        note,
        location,
        forceNew: true,
        stock: "plenty",
      });
      touched.push({ id: result.item.id, before: result.before, created: !result.before });
    }
  }
  return touched;
}