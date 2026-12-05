/**
 * Shared JSON schema, validation and proposal mapping for every understanding path.
 */

import {
  emptyInventory,
  knownLocations,
  matchLocation,
  rankItems,
} from "./inventory.js";
import { formatDisplayName } from "./inventory-text.js";
import { findExistingByName } from "./inventory-match.js";
import { modelTokensConflict } from "./inventory-model-tokens.js";
import { stripQuantityPhrasesFromName } from "./inventory-name-cleanup.js";
import { findPlace, resolveLocationOnProposal } from "./inventory-places.js";

const STOCK_MAP = { plenty: "plenty", low: "low", out: "out", unchanged: null };
const ACTIONS = new Set(["add", "move", "update_stock", "took_out", "remove"]);

export function compactInventoryContext(inventory) {
  const items = (inventory?.items || []).slice(0, 200).map((item) => ({
    name: item.name,
    aliases: (item.aliases || []).slice(0, 8),
  }));
  const inv = inventory || emptyInventory();
  const places = knownLocations(inv).slice(0, 80);
  const containers = (inv.containers || []).slice(0, 80).map((row) => ({
    name: row.name,
    place: row.placeId ? findPlace(inv, row.placeId)?.name || null : null,
  }));
  return { items, places, containers };
}

const UPDATE_SCHEMA = `{
  "changes": [
    {
      "action": "add|move|update_stock|took_out|remove",
      "item": "exact existing name when the same thing, else clean title with 3D/AA/USB capitals",
      "container": "box, drawer, or bag name when mentioned, else empty string",
      "place": ["room","area","path"],
      "stock": "plenty|low|out|unchanged",
      "count": 0,
      "note": ""
    }
  ]
}`;

const SEARCH_SCHEMA = `{
  "matches": [
    { "item": "exact name from list", "reason": "short" }
  ]
}`;

const PHOTO_SCAN_SCHEMA = `{
  "items": [
    {
      "name": "short item name",
      "count": 1,
      "location_guess": "",
      "category": "",
      "confidence": 0.0,
      "note": ""
    }
  ]
}`;

const PRICE_SCHEMA = `{
  "amount_gbp": 0,
  "range_low_gbp": 0,
  "range_high_gbp": 0,
  "note": "short"
}`;

export function systemPrompt(mode, context) {
  const ctx = JSON.stringify(context);
  if (mode === "photo-scan") {
    return `You count and identify household inventory items visible in a photo (drawer, box, pile). `
      + `Output ONLY valid JSON (no markdown):\n${PHOTO_SCAN_SCHEMA}\n`
      + `Rules: name each distinct item type (not each physical piece unless clearly separate products). `
      + `count is your best estimate of how many visible units. confidence 0–1. location_guess is a room/box if obvious. `
      + `These counts are estimates — be conservative when unsure. UK English names.`;
  }
  if (mode === "price") {
    return `You estimate typical UK high-street or major online retail prices for one household item. `
      + `Output ONLY valid JSON (no markdown):\n${PRICE_SCHEMA}\n`
      + `amount_gbp: best single typical price today (whole pounds where sensible). range_*: plausible retail spread. `
      + `This is a rough guide only — ignore warranty or insurance value.`;
  }
  if (mode === "update") {
    return `You parse household inventory updates from dictated English. Output ONLY valid JSON matching this schema (no markdown):\n${UPDATE_SCHEMA}\n`
      + `Rules: copy item names from the user's words exactly — strip quantity and stock phrases OUT of item (never in item), including any trailing "of them/of those/of these/of 'em/them": "plug socket screws quite a few of them" → item "plug socket screws", stock plenty, count empty; "a couple" → count 2; "a dozen" → count 12; "running low/few left" → stock low; "none left" → stock out; numeric counts go in count. `
      + `Do not paraphrase or merge quantity phrases into the item name; put counts in count (integer) when stated ("three of them" → count 3). `
      + `Use exact item names from context only when they mean the same thing (same model/size codes: CR2016≠CR2032, AA≠AAA, M3≠M4, 1.75mm≠2.85mm); `
      + `Set container and place separately when you can: container is the box/drawer/bag; place is the room/area only (array of path segments, outer first). Example: sticky stuff box in the walk-in → container "Sticky stuff box", place ["Walk-in"]. Do not put the room inside container. `
      + `stock plenty|low|out|unchanged; action add for new items, move when location changes, update_stock when only quantity changes, took_out when removed from storage but kept on list, remove when deleted. `
      + `Split multiple items in one utterance into multiple changes. Ignore filler like "it belongs in". Map "don't have any"/"none left" to stock out. `
      + `Known items and places: ${ctx}`;
  }
  return `You rank inventory search queries. Output ONLY valid JSON:\n${SEARCH_SCHEMA}\n`
    + `Pick names only from the item list; rank best first. Known: ${ctx}`;
}

export function parseJsonLoose(text) {
  const raw = String(text || "").trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1].trim() : raw;
  return JSON.parse(body);
}

export function validateUpdatePayload(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.changes) || !data.changes.length) return null;
  const changes = [];
  for (const row of data.changes) {
    if (!row || typeof row !== "object") return null;
    const action = String(row.action || "").toLowerCase();
    if (!ACTIONS.has(action)) return null;
    const item = String(row.item || "").trim().slice(0, 80);
    if (!item) return null;
    let stock = String(row.stock || "unchanged").toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(STOCK_MAP, stock)) stock = "unchanged";
    const container = String(row.container || "").trim().slice(0, 80);
    const place = Array.isArray(row.place)
      ? row.place.map((p) => String(p || "").trim()).filter(Boolean).slice(0, 6)
      : [];
    const note = String(row.note || "").trim().slice(0, 200);
    const rawCount = row.count;
    const count = rawCount === null || rawCount === undefined || rawCount === ""
      ? null
      : Math.max(0, Math.min(9999, Math.round(Number(rawCount))));
    changes.push({ action, item, container, place, stock, note, count: Number.isFinite(count) ? count : null });
  }
  return { changes };
}

export function validateSearchPayload(data, inventory) {
  if (!data || typeof data !== "object" || !Array.isArray(data.matches)) return null;
  const names = new Set((inventory?.items || []).map((item) => item.name));
  const matches = data.matches
    .map((row) => ({
      item: String(row?.item || "").trim(),
      reason: String(row?.reason || "").trim().slice(0, 120),
    }))
    .filter((row) => row.item && names.has(row.item));
  return matches.length ? { matches } : null;
}

function placePathToLocation(segments, inventory) {
  if (!segments?.length) return { location: "", matched: null, suggestions: [] };
  const joined = segments.map((part) => formatDisplayName(part)).join(" › ");
  return matchLocation(joined, knownLocations(inventory || emptyInventory()));
}

function actionToStock(action, stockToken, existing) {
  const mapped = STOCK_MAP[stockToken];
  if (mapped) return mapped;
  if (action === "took_out" || action === "remove") return "out";
  return existing?.stock || "plenty";
}

export function aiChangeToProposal(change, inventory, said, { lastItemId = null } = {}) {
  const items = inventory?.items || [];
  const displayName = stripQuantityPhrasesFromName(formatDisplayName(change.item));
  let item = null;
  const exact = items.find((row) => row.name === change.item);
  if (exact) item = exact;
  else {
    const found = findExistingByName(inventory, displayName);
    if (found) item = found.item;
    else {
      const ranked = rankItems(displayName, items);
      const top = ranked[0];
      if (top?.score >= 0.72 && !modelTokensConflict(displayName, top.item.name)) item = top.item;
    }
  }
  const placed = placePathToLocation(change.place, inventory);
  let location = placed.location;
  const containerText = change.container ? formatDisplayName(change.container) : "";
  const placeText = change.place?.length
    ? formatDisplayName(change.place.map((p) => formatDisplayName(p)).join(" › "))
    : "";
  if (containerText && placeText) location = `${containerText} · ${placeText}`;
  else if (containerText) location = containerText;
  else if (placeText) location = placeText;
  if (change.action === "took_out") location = item?.location || location;
  else if (change.action === "move" && !location && item) location = item.location;
  else if (!location && item && (change.action === "update_stock" || change.stock !== "unchanged")) {
    location = item.location;
  }
  const stock = actionToStock(change.action, change.stock, item);
  const candidates = rankItems(displayName, items).slice(0, 4).map((row) => ({
    id: row.item.id,
    name: row.item.name,
    location: row.item.location,
    stock: row.item.stock,
    score: Number(row.score.toFixed(2)),
  }));
  const proposal = {
    said,
    itemText: displayName,
    itemId: item?.id || null,
    name: item ? item.name : displayName,
    isNew: !item,
    pronoun: false,
    ambiguous: false,
    needsSplit: false,
    candidates,
    location,
    locationMatched: placed.matched,
    locationSuggestions: placed.suggestions,
    locationIsHere: false,
    locationKept: Boolean(item && location && location === item.location),
    stock,
    stockHeard: change.stock !== "unchanged",
    stockPhrase: "",
    count: change.count != null ? change.count : null,
    note: change.note || "",
    tookOut: change.action === "took_out",
    aiAction: change.action,
    containerText,
    placeText,
  };
  resolveLocationOnProposal(inventory, proposal);
  return proposal;
}

export function proposalsFromAiPayload(payload, inventory, said, opts) {
  return payload.changes.map((change) => aiChangeToProposal(change, inventory, said, opts));
}
