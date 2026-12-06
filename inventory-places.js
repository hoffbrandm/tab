/**
 * Places and containers: two-level storage location model.
 */

import { cleanupItemNames } from "./inventory-name-cleanup.js";
import { formatDisplayName, normalise, tokens } from "./inventory-text.js";
import { itemSimilarityScore, rankItemsEnhanced, normaliseItemKey } from "./inventory-match.js";

const ROOM_WORDS = /\b(?:upstairs|downstairs|loft|attic|garage|shed|kitchen|utility|hall|hallway|landing|bathroom|ensuite|en suite|bedroom|nursery|office|study|lounge|living room|dining room|playroom|conservatory|garden|porch|cellar|basement|walk[-\s]?in|workshop|car|boot|room)\b/;
const DEICTIC_LOCATION = /^(?:here|there|over here|over there|right here|down here|up here|in here|in there|this one|that one|it|them|this|that)\b/i;
const FURNITURE_WORDS = /\b(?:cupboard|wardrobe|closet|cabinet|shelf|shelves|shelving|unit|dresser|desk|sideboard|chest|bookcase|rack|fridge|freezer|larder|pantry|airing|stairs|sink|bed|table|counter|worktop|island|cot|sofa)\b/;
const CONTAINER_WORDS = /\b(?:box|tub|bag|tin|jar|basket|crate|drawer|caddy|case|pouch|tray|bin|bucket|organiser|organizer|pot|container|envelope|folder|file|toolbox|holdall)\b/;

function clean(value, max = 80) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function recordLocationTombstone(inventory, id, at) {
  if (!id) return;
  inventory.deleted = [...(inventory.deleted || []).filter((entry) => entry.id !== id), { id, at }];
}

function looksLikePlace(text) {
  const n = normalise(text);
  if (ROOM_WORDS.test(n) && !CONTAINER_WORDS.test(n)) return true;
  if (FURNITURE_WORDS.test(n) && !CONTAINER_WORDS.test(n)) return true;
  return /\b(?:under the sink|utility room|walk[-\s]?in)\b/.test(n);
}

function looksLikeContainer(text) {
  const n = normalise(text);
  if (/^(?:one|two|three|four|five|six|seven|eight|nine|ten|a couple|a few)\s+of\s+(?:them|those|these|it)\b/.test(n)) return false;
  return CONTAINER_WORDS.test(n) || /\b(?:drawer|toolbox)\b/.test(n);
}

/** Split a legacy flat location into container + place names. */
export function parseLegacyLocationParts(raw) {
  const legacy = clean(raw, 160);
  if (!legacy) return { containerName: "", placeName: "", legacy, needsPlace: false };
  if (legacy.includes("›")) {
    const parts = legacy.split("›").map((p) => clean(p, 80)).filter(Boolean);
    if (parts.length >= 2) {
      const left = parts[0];
      const right = parts[parts.length - 1];
      const leftPlace = looksLikePlace(left) && !looksLikeContainer(left);
      const rightPlace = looksLikePlace(right) && !looksLikeContainer(right);
      if (leftPlace && !rightPlace) return { containerName: right, placeName: left, legacy, needsPlace: false };
      if (rightPlace && !leftPlace) return { containerName: left, placeName: right, legacy, needsPlace: false };
      return { containerName: right, placeName: left, legacy, needsPlace: false };
    }
  }
  if (legacy.includes(" · ")) {
    const [a, b] = legacy.split(" · ").map((p) => clean(p, 80));
    return { containerName: a, placeName: b, legacy, needsPlace: !b };
  }
  const inMatch = legacy.match(/^(.+?)\s+in\s+(?:the\s+)?(.+)$/i);
  if (inMatch) {
    const left = clean(inMatch[1], 80);
    const right = clean(inMatch[2], 80);
    if (looksLikePlace(right) && !looksLikePlace(left)) {
      return { containerName: left, placeName: right, legacy, needsPlace: false };
    }
    if (looksLikePlace(left) && !looksLikePlace(right)) {
      return { containerName: right, placeName: left, legacy, needsPlace: false };
    }
  }
  if (looksLikePlace(legacy) && !looksLikeContainer(legacy)) {
    return { containerName: "", placeName: legacy, legacy, needsPlace: false };
  }
  return { containerName: legacy, placeName: "", legacy, needsPlace: true };
}

export function findPlace(inventory, id) {
  return (inventory.places || []).find((row) => row.id === id) || null;
}

export function findContainer(inventory, id) {
  return (inventory.containers || []).find((row) => row.id === id) || null;
}

export function placeDisplayName(inventory, placeId) {
  return placeId ? findPlace(inventory, placeId)?.name || "" : "";
}

export function formatItemLocation(inventory, item) {
  if (!item) return "";
  const container = item.containerId ? findContainer(inventory, item.containerId) : null;
  let placeId = item.placeId || container?.placeId || null;
  const place = placeId ? findPlace(inventory, placeId) : null;
  if (container && place) return `${container.name} · ${place.name}`;
  if (container) return container.name;
  if (place) return place.name;
  return item.legacyLocation || item.location || "";
}

export function syncItemLocationFields(inventory) {
  for (const item of inventory.items || []) {
    item.location = formatItemLocation(inventory, item);
  }
  return inventory;
}

/** Normalised key for places/containers (case, articles, spacing). */
export function locationEntityKey(name) {
  let t = normalise(String(name || "")).replace(/\s+/g, " ").trim();
  t = t.replace(/^(?:the|a|an)\s+/, "");
  t = t.replace(/\bwalk\s+in\b/g, "walk-in");
  return tokens(t).join(" ");
}

function placeKey(name) {
  return locationEntityKey(name) || normaliseItemKey(name);
}

function containerKey(name) {
  return locationEntityKey(name) || normaliseItemKey(name);
}

/** Fuzzy identity for spoken box names (spare/spares/parts, ethanet, leading “e”). */
export function containerSemanticKey(name) {
  let t = String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
  t = t.replace(/^(?:the|a|an)\s+/, "");
  if (!t) return "";
  t = t.replace(/\be\s+ethanet\b/g, "ethernet");
  t = t.replace(/\bethanet\b/g, "ethernet");
  let isBox = /\b(?:box|drawer|tub|crate|bag|bin)\b/.test(t);
  if (!isBox && /\b(?:spare parts|spares?)\b/.test(t)) isBox = true;
  let head = t.replace(/\s+(?:box|drawer|tub|crate|bag|bin)\s*$/, "").trim();
  head = head.replace(/\bspare parts\b/g, " ");
  head = head.replace(/\bspares\b/g, " ");
  head = head.replace(/\bspare\b/g, " ");
  head = head.replace(/\bparts\b/g, " ");
  head = head.replace(/\s+/g, " ").trim();
  if (!head) return isBox ? "box" : t;
  return isBox ? `${head} box` : head;
}

function findContainerBySemantic(inventory, name, placeId = undefined) {
  const target = containerSemanticKey(name);
  if (!target) return null;
  const matches = (inventory.containers || []).filter((row) => {
    if (containerSemanticKey(row.name) !== target) return false;
    if (placeId !== undefined && placeId !== null) return row.placeId === placeId;
    if (placeId === null) return !row.placeId;
    return true;
  });
  if (!matches.length) return null;
  if (placeId) return matches[0];
  return matches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

function findPlaceByName(inventory, name) {
  const key = placeKey(name);
  return (inventory.places || []).find((row) => placeKey(row.name) === key) || null;
}

function findContainerByName(inventory, name, placeId = undefined) {
  const key = containerKey(name);
  return (inventory.containers || []).find((row) => {
    if (containerKey(row.name) !== key) return false;
    if (placeId) return row.placeId === placeId;
    if (placeId === null) return !row.placeId;
    return true;
  }) || null;
}

/**
 * Merge duplicate places/containers by normalised name; rewire item and container refs.
 * @returns {{ changed: boolean, placesMerged: number, containersMerged: number }}
 */
export function dedupeInventoryLocations(inventory, { now = new Date() } = {}) {
  const at = now.toISOString();
  const placeRemap = new Map();
  const containerRemap = new Map();
  let placesMerged = 0;
  let containersMerged = 0;

  const placesSorted = [...(inventory.places || [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const keptPlaces = [];
  const placeByKey = new Map();
  for (const place of placesSorted) {
    const key = placeKey(place.name);
    const kept = placeByKey.get(key);
    if (!kept) {
      placeByKey.set(key, place);
      keptPlaces.push(place);
    } else {
      placeRemap.set(place.id, kept.id);
      recordLocationTombstone(inventory, place.id, at);
      placesMerged += 1;
      if (formatDisplayName(place.name).length > kept.name.length) kept.name = formatDisplayName(place.name);
      if (place.updatedAt > kept.updatedAt) kept.updatedAt = place.updatedAt;
    }
  }
  inventory.places = keptPlaces;

  for (const c of inventory.containers || []) {
    if (c.placeId && placeRemap.has(c.placeId)) c.placeId = placeRemap.get(c.placeId);
  }

  const remapPlaceId = (id) => (id && placeRemap.has(id) ? placeRemap.get(id) : id);

  const containersSorted = [...(inventory.containers || [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const keptContainers = [];
  const containerByKey = new Map();
  for (const container of containersSorted) {
    const pid = remapPlaceId(container.placeId) || (container.placeId ? container.placeId : null);
    const mergeKey = pid ? `${containerSemanticKey(container.name)}|${pid}` : containerSemanticKey(container.name);
    const kept = containerByKey.get(mergeKey);
    if (!kept) {
      container.placeId = pid;
      containerByKey.set(mergeKey, container);
      keptContainers.push(container);
    } else {
      containerRemap.set(container.id, kept.id);
      recordLocationTombstone(inventory, container.id, at);
      containersMerged += 1;
      if (!kept.placeId && pid) {
        kept.placeId = pid;
        kept.needsPlace = false;
      }
      if (container.legacyLocation && !kept.legacyLocation) kept.legacyLocation = container.legacyLocation;
      if (container.updatedAt > kept.updatedAt) kept.updatedAt = container.updatedAt;
    }
  }
  inventory.containers = keptContainers;

  for (const item of inventory.items || []) {
    if (item.placeId && placeRemap.has(item.placeId)) item.placeId = placeRemap.get(item.placeId);
    if (item.containerId && containerRemap.has(item.containerId)) item.containerId = containerRemap.get(item.containerId);
  }

  const changed = placesMerged > 0 || containersMerged > 0;
  if (changed) syncItemLocationFields(inventory);
  return { changed, placesMerged, containersMerged, at };
}

/** Deduped places sorted by name for UI. */
export function distinctPlaces(inventory) {
  const seen = new Set();
  const rows = [];
  for (const place of inventory.places || []) {
    const key = placeKey(place.name);
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(place);
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export function locationFilterOptions(inventory) {
  const places = distinctPlaces(inventory);
  const containers = inventory.containers || [];
  const rooms = places.map((place) => ({ type: "place", id: place.id, label: place.name }));
  const boxes = [];
  for (const place of places) {
    const inRoom = containers
      .filter((c) => c.placeId === place.id)
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const c of inRoom) {
      boxes.push({ type: "container", id: c.id, placeId: place.id, label: `${c.name} · ${place.name}` });
    }
  }
  for (const c of containers.filter((row) => row.needsPlace && !row.placeId)) {
    boxes.push({ type: "container", id: c.id, label: `${c.name} (no room yet)` });
  }
  return { rooms, boxes };
}

export function ensurePlace(inventory, name, at) {
  if (!inventory.places) inventory.places = [];
  if (!name) return null;
  const display = formatDisplayName(name);
  const key = placeKey(display);
  let place = findPlaceByName(inventory, display);
  if (!place) {
    place = { id: newId("plc"), name: display, createdAt: at, updatedAt: at };
    inventory.places.push(place);
  } else {
    place.updatedAt = at;
  }
  return place;
}

export function ensureContainer(inventory, { name, placeId = null, needsPlace = false, legacyLocation = "" }, at) {
  if (!inventory.containers) inventory.containers = [];
  if (!name) return null;
  const display = formatDisplayName(name);
  const key = containerKey(display);
  let container = null;
  if (placeId) {
    container = findContainerByName(inventory, display, placeId) || findContainerBySemantic(inventory, display, placeId);
  } else {
    container = findContainerBySemantic(inventory, display);
    if (!container) {
      container = (inventory.containers || []).find((row) => containerKey(row.name) === key && (!row.placeId || row.needsPlace));
    }
    if (!container) {
      container = (inventory.containers || []).find((row) => containerKey(row.name) === key);
    }
  }
  if (!container) {
    container = {
      id: newId("ctr"),
      name: display,
      placeId,
      needsPlace: Boolean(needsPlace && !placeId),
      legacyLocation: clean(legacyLocation, 160),
      createdAt: at,
      updatedAt: at,
    };
    inventory.containers.push(container);
  } else {
    container.updatedAt = at;
    if (placeId) {
      container.placeId = placeId;
      container.needsPlace = false;
    }
    if (legacyLocation && !container.legacyLocation) container.legacyLocation = clean(legacyLocation, 160);
  }
  return container;
}

/** In-app migration v1 → v2; returns stats (no household data). */
export function upgradeInventoryModel(inventory, { now = new Date() } = {}) {
  const at = now.toISOString();
  const needsWork = (inventory.version || 1) < 2
    || !(inventory.places && inventory.containers)
    || (inventory.items || []).some((item) => {
      if (item.containerId || item.placeId) return false;
      return Boolean(item.legacyLocation || item.location);
    });
  const stats = {
    itemsTotal: 0,
    placeOnly: 0,
    containerAndPlace: 0,
    containerNeedsPlace: 0,
    placesCreated: 0,
    containersCreated: 0,
  };
  if (!inventory.places) inventory.places = [];
  if (!inventory.containers) inventory.containers = [];
  if (!inventory.notDuplicates) inventory.notDuplicates = [];
  if (!needsWork) {
    inventory.version = 2;
    const dedupe = dedupeInventoryLocations(inventory, { now });
    stats.placesMerged = dedupe.placesMerged;
    stats.containersMerged = dedupe.containersMerged;
    stats.namesCleaned = cleanupItemNames(inventory);
    syncItemLocationFields(inventory);
    return stats;
  }
  const placesBefore = inventory.places.length;
  const containersBefore = inventory.containers.length;

  for (const item of inventory.items || []) {
    stats.itemsTotal += 1;
    const legacy = item.legacyLocation || item.location || "";
    if (!item.legacyLocation && legacy) item.legacyLocation = legacy;
    if (item.containerId || item.placeId) {
      if (item.containerId && !item.placeId) {
        const c = findContainer(inventory, item.containerId);
        if (c?.needsPlace) stats.containerNeedsPlace += 1;
        else if (item.containerId && (item.placeId || c?.placeId)) stats.containerAndPlace += 1;
      } else if (!item.containerId && item.placeId) stats.placeOnly += 1;
      continue;
    }
    const parts = parseLegacyLocationParts(legacy);
    if (parts.containerName && parts.placeName) {
      const place = ensurePlace(inventory, parts.placeName, at);
      const container = ensureContainer(inventory, { name: parts.containerName, placeId: place.id, legacyLocation: legacy }, at);
      item.containerId = container.id;
      item.placeId = null;
      stats.containerAndPlace += 1;
    } else if (parts.placeName) {
      const place = ensurePlace(inventory, parts.placeName, at);
      item.placeId = place.id;
      item.containerId = null;
      stats.placeOnly += 1;
    } else if (parts.containerName) {
      const container = ensureContainer(inventory, {
        name: parts.containerName,
        needsPlace: parts.needsPlace,
        legacyLocation: legacy,
      }, at);
      item.containerId = container.id;
      item.placeId = null;
      if (parts.needsPlace) stats.containerNeedsPlace += 1;
    }
  }
  stats.placesCreated = inventory.places.length - placesBefore;
  stats.containersCreated = inventory.containers.length - containersBefore;
  inventory.version = 2;
  const dedupe = dedupeInventoryLocations(inventory, { now });
  stats.placesMerged = dedupe.placesMerged;
  stats.containersMerged = dedupe.containersMerged;
  stats.namesCleaned = cleanupItemNames(inventory);
  syncItemLocationFields(inventory);
  return stats;
}

export function listPlaceNames(inventory) {
  return (inventory.places || [])
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((row) => row.name);
}

/** Case-insensitive match at start of any word in the name ("Ele" → Electrical spares box). */
export function entityMatchesQuery(name, query) {
  const q = normalise(String(query || "")).trim();
  if (!q) return false;
  const hay = normalise(name);
  if (hay.startsWith(q)) return true;
  return hay.split(/\s+/).some((word) => word.startsWith(q));
}

export function suggestPlacesForInput(inventory, query, limit = 8) {
  const rows = (inventory.places || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const q = normalise(String(query || "")).trim();
  const filtered = !q ? rows : rows.filter((p) => entityMatchesQuery(p.name, query));
  return filtered.slice(0, limit).map((p) => ({ id: p.id, name: p.name }));
}

export function suggestContainersForInput(inventory, query, { placeId = null } = {}, limit = 8) {
  let rows = (inventory.containers || []).map((c) => ({
    id: c.id,
    name: c.name,
    placeId: c.placeId,
    placeName: placeDisplayName(inventory, c.placeId),
  }));
  if (placeId) {
    rows.sort((a, b) => (a.placeId === placeId ? 0 : 1) - (b.placeId === placeId ? 0 : 1));
  }
  const q = normalise(String(query || "")).trim();
  if (q) rows = rows.filter((r) => entityMatchesQuery(r.name, q));
  return rows.slice(0, limit);
}

/** True when the utterance named a place/box (not just fuzzy inventory resolve). */
export function proposalHadSpokenLocation(proposal) {
  if (!proposal || proposal.locationIsHere) return false;
  if (String(proposal.locationRaw || "").trim()) return true;
  if (String(proposal.containerText || "").trim()) return true;
  if (String(proposal.placeText || "").trim()) return true;
  const said = String(proposal.said || "").trim();
  if (/\b(?:in|into|at|inside|on|onto|under)\s+(?:the\s+)?[a-z0-9]/i.test(said)) return true;
  if (/\b(?:belongs in|put in|moved to|back in)\b/i.test(said)) return true;
  return false;
}

export function clearResolvedLocationFromProposal(proposal) {
  if (!proposal) return proposal;
  proposal.containerId = null;
  proposal.placeId = null;
  proposal.containerText = "";
  proposal.placeText = "";
  proposal.location = "";
  proposal.pickContainerId = "new";
  proposal.pickPlaceId = "";
  proposal.showContainerPicker = false;
  proposal.showPlacePicker = false;
  proposal.needsPlace = false;
  return proposal;
}

export function locationNamesFromProposal(inventory, item, proposal = {}) {
  const addingNewLine = proposal.pickId === "new" || proposal.forceNew === true;
  if (addingNewLine && !proposalHadSpokenLocation(proposal)) {
    return {
      placeName: String(proposal.placeText || "").trim(),
      containerName: String(proposal.containerText || "").trim(),
    };
  }
  let placeName = String(proposal.placeText || "").trim();
  let containerName = String(proposal.containerText || "").trim();
  if (proposal.placeId) placeName = findPlace(inventory, proposal.placeId)?.name || placeName;
  if (proposal.containerId) {
    const c = findContainer(inventory, proposal.containerId);
    containerName = c?.name || containerName;
    if (!placeName && c?.placeId) {
      placeName = findPlace(inventory, c.placeId)?.name || "";
    }
  }
  if ((!placeName || !containerName) && (item?.placeId || item?.containerId)) {
    if (!placeName && item.placeId) placeName = findPlace(inventory, item.placeId)?.name || "";
    if (!containerName && item.containerId) {
      containerName = findContainer(inventory, item.containerId)?.name || "";
      const c = findContainer(inventory, item.containerId);
      if (!placeName && c?.placeId) placeName = findPlace(inventory, c.placeId)?.name || "";
    }
  }
  if (!placeName && !containerName) {
    const legacy = proposal.location || item?.legacyLocation || item?.location || "";
    const parts = parseLegacyLocationParts(legacy);
    placeName = placeName || parts.placeName || "";
    containerName = containerName || parts.containerName || "";
  }
  return { placeName, containerName };
}

export function listContainers(inventory) {
  return inventory.containers || [];
}

export function rankContainers(text, inventory) {
  const query = String(text || "").trim();
  const queryKey = containerSemanticKey(query);
  return (inventory.containers || [])
    .map((c) => {
      const pseudo = { name: c.name, aliases: [], location: "", stock: "plenty" };
      let score = itemSimilarityScore(query, pseudo);
      if (entityMatchesQuery(c.name, query)) score = Math.max(score, 0.9);
      const rowKey = containerSemanticKey(c.name);
      if (queryKey && rowKey === queryKey) score = Math.max(score, 0.96);
      else if (queryKey && rowKey && queryKey.replace(/\s+box$/, "") === rowKey.replace(/\s+box$/, "")) {
        score = Math.max(score, 0.88);
      }
      return { item: { id: c.id, name: c.name, location: placeDisplayName(inventory, c.placeId) }, score };
    })
    .filter((row) => row.score > 0.32)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

export function rankPlaces(text, inventory) {
  const rows = (inventory.places || []).map((p) => ({ id: p.id, name: p.name, location: "", stock: "plenty" }));
  return rankItemsEnhanced(text, rows).map((row) => {
    if (entityMatchesQuery(row.item.name, text)) return { ...row, score: Math.max(row.score, 0.9) };
    return row;
  }).sort((a, b) => b.score - a.score).slice(0, 4);
}

export function moveContainerToPlace(inventory, containerId, placeId, { now = new Date() } = {}) {
  const container = findContainer(inventory, containerId);
  const place = placeId ? findPlace(inventory, placeId) : null;
  if (!container) return false;
  const at = now.toISOString();
  container.placeId = place?.id || null;
  container.needsPlace = !container.placeId;
  container.updatedAt = at;
  for (const item of inventory.items || []) {
    if (item.containerId === containerId) {
      item.placeId = null;
      item.updatedAt = at;
      item.location = formatItemLocation(inventory, item);
    }
  }
  return true;
}

export function attachItemLocation(inventory, item, { containerId, placeId, containerName, placeName } = {}) {
  if (containerId) {
    item.containerId = containerId;
    item.placeId = null;
  } else if (containerName) {
    const at = item.updatedAt || new Date().toISOString();
    let place = placeId ? findPlace(inventory, placeId) : null;
    if (!place && placeName) place = ensurePlace(inventory, placeName, at);
    const container = ensureContainer(inventory, {
      name: containerName,
      placeId: place?.id || null,
      needsPlace: !place && !placeName,
    }, at);
    item.containerId = container.id;
    item.placeId = null;
  } else if (placeId || placeName) {
    const at = item.updatedAt || new Date().toISOString();
    const place = placeId ? findPlace(inventory, placeId) : ensurePlace(inventory, placeName, at);
    item.placeId = place?.id || null;
    item.containerId = null;
  }
  item.location = formatItemLocation(inventory, item);
  return item;
}

function sanitiseLocationParts(parts, inventory) {
  const strip = (text) => {
    const t = clean(text, 80);
    if (!t) return "";
    if (DEICTIC_LOCATION.test(normalise(t))) return "";
    return t;
  };
  parts.containerName = strip(parts.containerName);
  parts.placeName = strip(parts.placeName);
  if (parts.containerName && !parts.placeName && !looksLikeContainer(parts.containerName)) {
    const placeRank = rankPlaces(parts.containerName, inventory);
    if (placeRank[0]?.score >= 0.78) {
      parts.placeName = placeRank[0].item.name;
      parts.containerName = "";
      parts.needsPlace = false;
    } else {
      parts.placeName = parts.containerName;
      parts.containerName = "";
      parts.needsPlace = false;
    }
  }
  return parts;
}

/** Resolve spoken / formatted location text onto proposal fields. */
export function resolveLocationOnProposal(inventory, proposal) {
  if (proposal.locationIsHere) {
    proposal.containerText = "";
    proposal.placeText = "";
    proposal.showContainerPicker = false;
    proposal.showPlacePicker = false;
    proposal.needsPlace = false;
    proposal.containerId = null;
    proposal.placeId = null;
    proposal.pickContainerId = "new";
    proposal.pickPlaceId = "";
    return proposal;
  }
  let parts;
  if (proposal.containerText || proposal.placeText) {
    parts = {
      containerName: String(proposal.containerText || "").trim(),
      placeName: String(proposal.placeText || "").trim(),
      legacy: proposal.location || "",
      needsPlace: Boolean(proposal.containerText && !proposal.placeText),
    };
  } else {
    const raw = proposal.locationRaw || proposal.location || "";
    const formatted = proposal.location || "";
    parts = parseLegacyLocationParts(formatted || raw);
    proposal.containerText = parts.containerName;
    proposal.placeText = parts.placeName;
  }
  const boxRankText = parts.containerName || parts.legacy || "";
  parts = sanitiseLocationParts(parts, inventory);
  proposal.containerText = parts.containerName;
  proposal.placeText = parts.placeName;
  proposal.needsPlace = parts.needsPlace && !parts.placeName;

  const ranked = boxRankText ? rankContainers(boxRankText, inventory) : [];
  proposal.containerCandidates = ranked.map((row) => ({
    id: row.item.id,
    name: row.item.name,
    place: row.item.location,
    score: Number(row.score.toFixed(2)),
  }));

  const placeRanked = rankPlaces(parts.placeName, inventory);
  proposal.placeCandidates = placeRanked.map((row) => ({
    id: row.item.id,
    name: row.item.name,
    score: Number(row.score.toFixed(2)),
  }));

  let pickContainer = "new";
  let containerId = null;
  let pickPlace = "";
  let placeId = null;
  const spokenBoxNorm = normalise(parts.containerName || boxRankText || "");
  if (ranked[0] && spokenBoxNorm && !proposal.forceNewContainer) {
    const topNorm = normalise(ranked[0].item.name);
    const confident = ranked[0].score >= 0.95 || spokenBoxNorm === topNorm;
    if (ranked[0].score >= 0.78 && confident) {
      pickContainer = ranked[0].item.id;
      containerId = ranked[0].item.id;
      const matched = findContainer(inventory, containerId);
      if (matched?.placeId) {
        placeId = matched.placeId;
        proposal.placeText = findPlace(inventory, placeId)?.name || proposal.placeText;
        proposal.needsPlace = false;
        pickPlace = placeId;
      }
    }
  }
  if (!containerId && parts.containerName) pickContainer = "new";

  if (parts.placeName && placeRanked[0]?.score >= 0.88) {
    pickPlace = placeRanked[0].item.id;
    placeId = placeRanked[0].item.id;
    proposal.needsPlace = false;
  } else if (!placeId && proposal.needsPlace) {
    pickPlace = "new";
  }

  proposal.pickContainerId = pickContainer;
  proposal.pickPlaceId = placeId ? pickPlace : (proposal.needsPlace ? (pickPlace || "new") : "");
  proposal.containerId = containerId;
  proposal.placeId = placeId;

  const placeResolved = Boolean(placeId);
  proposal.showContainerPicker = false;
  proposal.showPlacePicker = false;

  if (containerId) {
    const c = findContainer(inventory, containerId);
    const place = c?.placeId ? findPlace(inventory, c.placeId) : (placeId ? findPlace(inventory, placeId) : null);
    proposal.location = c && place ? `${c.name} · ${place.name}` : (c?.name || "");
  } else if (parts.containerName && parts.placeName) {
    proposal.location = `${formatDisplayName(parts.containerName)} · ${formatDisplayName(parts.placeName)}`;
  } else if (parts.containerName) {
    proposal.location = formatDisplayName(parts.containerName);
  } else if (parts.placeName) {
    proposal.location = formatDisplayName(parts.placeName);
  }
  return proposal;
}

export function applyProposalLocationPick(inventory, proposal) {
  const at = new Date().toISOString();
  let container = null;
  let place = null;

  if (proposal.pickContainerId && proposal.pickContainerId !== "new") {
    container = findContainer(inventory, proposal.pickContainerId);
  } else if (proposal.containerText) {
    container = ensureContainer(inventory, { name: proposal.containerText, needsPlace: proposal.needsPlace }, at);
    proposal.pickContainerId = container.id;
  }

  if (container) proposal.containerId = container.id;

  if (proposal.pickPlaceId === "new" && proposal.placeText) {
    place = ensurePlace(inventory, proposal.placeText, at);
    proposal.pickPlaceId = place.id;
    if (container) {
      container.placeId = place.id;
      container.needsPlace = false;
    }
  } else if (proposal.pickPlaceId && proposal.pickPlaceId !== "new") {
    place = findPlace(inventory, proposal.pickPlaceId);
    if (container && place) {
      container.placeId = place.id;
      container.needsPlace = false;
    }
  } else if (proposal.placeText && !container) {
    place = ensurePlace(inventory, proposal.placeText, at);
    proposal.placeId = place.id;
  }

  if (place && !container) proposal.placeId = place.id;

  const scratch = {
    containerId: proposal.containerId || null,
    placeId: proposal.placeId || (container ? null : place?.id || null),
    legacyLocation: proposal.legacyLocation || "",
  };
  proposal.location = formatItemLocation(inventory, { ...scratch, location: "" });
  return proposal;
}

/** Match typed location text to existing room/box before creating orphans. */
export function resolveLocationText(inventory, rawText) {
  const loc = clean(rawText, 160);
  if (!loc) return { containerId: null, placeId: null, containerName: "", placeName: "" };

  if (loc.includes(" · ")) {
    const parts = parseLegacyLocationParts(loc);
    return {
      containerId: null,
      placeId: null,
      containerName: parts.containerName,
      placeName: parts.placeName,
      needsPlace: parts.needsPlace,
    };
  }

  const containerRank = rankContainers(loc, inventory);
  if (containerRank[0]?.score >= 0.78) {
    const c = findContainer(inventory, containerRank[0].item.id);
    if (c) return { containerId: c.id, placeId: null, containerName: "", placeName: "" };
  }

  const placeRank = rankPlaces(loc, inventory);
  if (placeRank[0]?.score >= 0.88) {
    return { containerId: null, placeId: placeRank[0].item.id, containerName: "", placeName: "" };
  }

  const parts = parseLegacyLocationParts(loc);
  if (parts.containerName && containerRank[0]?.score >= 0.65) {
    const c = findContainer(inventory, containerRank[0].item.id);
    if (c) return { containerId: c.id, placeId: null, containerName: "", placeName: "" };
  }

  return {
    containerId: null,
    placeId: null,
    containerName: parts.containerName,
    placeName: parts.placeName,
    needsPlace: parts.needsPlace,
  };
}

export function applyChangeLocation(inventory, change, item, at) {
  if (change.containerId != null || change.placeId != null || change.containerName || change.placeName) {
    attachItemLocation(inventory, item, {
      containerId: change.containerId,
      placeId: change.placeId,
      containerName: change.containerName,
      placeName: change.placeName,
    });
    return;
  }
  if (change.location != null) {
    const loc = clean(change.location, 160);
    if (!loc) {
      item.containerId = null;
      item.placeId = null;
      item.location = "";
      return;
    }
    item.legacyLocation = item.legacyLocation || loc;
    const resolved = resolveLocationText(inventory, loc);
    if (resolved.containerId || resolved.placeId) {
      attachItemLocation(inventory, item, {
        containerId: resolved.containerId,
        placeId: resolved.placeId,
      });
      return;
    }
    attachItemLocation(inventory, item, {
      containerName: resolved.containerName,
      placeName: resolved.placeName,
    });
    if (resolved.needsPlace && item.containerId) {
      const c = findContainer(inventory, item.containerId);
      if (c) c.needsPlace = true;
    }
  }
}

export function mergePlacesAndContainers(local, remote, tombstones = new Map()) {
  const mergeById = (a, b) => {
    const map = new Map();
    for (const row of [...b, ...a]) {
      const held = map.get(row.id);
      if (!held || held.updatedAt <= row.updatedAt) map.set(row.id, { ...row });
    }
    return [...map.values()].filter((row) => !(tombstones.has(row.id) && tombstones.get(row.id) >= row.updatedAt));
  };
  return {
    places: mergeById(local.places || [], remote.places || []),
    containers: mergeById(local.containers || [], remote.containers || []),
  };
}

function itemInPlace(inventory, item, placeId, containerId) {
  if (containerId) {
    return item.containerId === containerId || item.awayContainerId === containerId;
  }
  if (!placeId) return true;
  if (item.placeId === placeId || item.awayPlaceId === placeId) return true;
  const home = item.containerId ? findContainer(inventory, item.containerId) : null;
  if (home?.placeId === placeId) return true;
  const away = item.awayContainerId ? findContainer(inventory, item.awayContainerId) : null;
  return away?.placeId === placeId;
}

export function itemsInPlace(inventory, placeId, containerId) {
  return (inventory.items || []).filter((item) => itemInPlace(inventory, item, placeId, containerId));
}

export function countItemsForPlace(inventory, placeId) {
  if (!placeId) return 0;
  return itemsInPlace(inventory, placeId, "").length;
}

export function countItemsForContainer(inventory, containerId) {
  if (!containerId) return 0;
  return itemsInPlace(inventory, "", containerId).length;
}

export function countContainersForPlace(inventory, placeId) {
  return (inventory.containers || []).filter((c) => c.placeId === placeId).length;
}

export function renamePlace(inventory, placeId, name, at) {
  const place = findPlace(inventory, placeId);
  if (!place || !name) return false;
  place.name = formatDisplayName(name).slice(0, 80);
  place.updatedAt = at;
  syncItemLocationFields(inventory);
  return true;
}

export function renameContainerRecord(inventory, containerId, name, at) {
  const container = findContainer(inventory, containerId);
  if (!container || !name) return false;
  container.name = formatDisplayName(name).slice(0, 80);
  container.updatedAt = at;
  syncItemLocationFields(inventory);
  return true;
}

/**
 * Delete a room. Boxes and room-only items move to moveToPlaceId, or become unplaced when absent.
 */
export function deletePlace(inventory, placeId, { moveToPlaceId = null, now = new Date() } = {}) {
  const place = findPlace(inventory, placeId);
  if (!place) return { ok: false };
  if (moveToPlaceId === placeId) return { ok: false };
  const at = now.toISOString();
  for (const container of inventory.containers || []) {
    if (container.placeId !== placeId) continue;
    if (moveToPlaceId) moveContainerToPlace(inventory, container.id, moveToPlaceId, { now });
    else {
      container.placeId = null;
      container.needsPlace = true;
      container.updatedAt = at;
    }
  }
  for (const item of inventory.items || []) {
    if (item.placeId !== placeId || item.containerId) continue;
    if (moveToPlaceId) item.placeId = moveToPlaceId;
    else item.placeId = null;
    item.updatedAt = at;
    item.location = formatItemLocation(inventory, item);
  }
  inventory.places = (inventory.places || []).filter((row) => row.id !== placeId);
  recordLocationTombstone(inventory, placeId, at);
  syncItemLocationFields(inventory);
  return { ok: true };
}

/** Delete a box; items keep the box's room (placeId), not the box. */
export function deleteContainer(inventory, containerId, { now = new Date() } = {}) {
  const container = findContainer(inventory, containerId);
  if (!container) return { ok: false };
  const at = now.toISOString();
  const roomId = container.placeId || null;
  for (const item of inventory.items || []) {
    if (item.containerId !== containerId) continue;
    item.containerId = null;
    item.placeId = roomId;
    item.updatedAt = at;
    item.location = formatItemLocation(inventory, item);
  }
  inventory.containers = (inventory.containers || []).filter((row) => row.id !== containerId);
  recordLocationTombstone(inventory, containerId, at);
  syncItemLocationFields(inventory);
  return { ok: true };
}