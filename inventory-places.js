/**
 * Places and containers: two-level storage location model.
 */

import { formatDisplayName, normalise, tokens } from "./inventory-text.js";
import { rankItemsEnhanced, normaliseItemKey } from "./inventory-match.js";

const ROOM_WORDS = /\b(?:upstairs|downstairs|loft|attic|garage|shed|kitchen|utility|hall|hallway|landing|bathroom|ensuite|en suite|bedroom|nursery|office|study|lounge|living room|dining room|playroom|conservatory|garden|porch|cellar|basement|walk[-\s]?in|car|boot|room)\b/;
const FURNITURE_WORDS = /\b(?:cupboard|wardrobe|closet|cabinet|shelf|shelves|shelving|unit|dresser|desk|sideboard|chest|bookcase|rack|fridge|freezer|larder|pantry|airing|stairs|sink|bed|table|counter|worktop|island|cot|sofa)\b/;
const CONTAINER_WORDS = /\b(?:box|tub|bag|tin|jar|basket|crate|drawer|caddy|case|pouch|tray|bin|bucket|organiser|organizer|pot|container|envelope|folder|file|toolbox|holdall)\b/;

function clean(value, max = 80) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function looksLikePlace(text) {
  const n = normalise(text);
  if (ROOM_WORDS.test(n) && !CONTAINER_WORDS.test(n)) return true;
  if (FURNITURE_WORDS.test(n) && !CONTAINER_WORDS.test(n)) return true;
  return /\b(?:under the sink|utility room|walk[-\s]?in)\b/.test(n);
}

function looksLikeContainer(text) {
  const n = normalise(text);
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

function placeKey(name) {
  return normaliseItemKey(name);
}

function containerKey(name) {
  return normaliseItemKey(name);
}

export function ensurePlace(inventory, name, at) {
  if (!inventory.places) inventory.places = [];
  if (!name) return null;
  const display = formatDisplayName(name);
  const key = placeKey(display);
  let place = (inventory.places || []).find((row) => placeKey(row.name) === key);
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
  let container = (inventory.containers || []).find((row) => containerKey(row.name) === key);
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
    || (inventory.items || []).some((item) => item.location && !item.containerId && !item.placeId);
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
  if (!needsWork) {
    inventory.version = 2;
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
  syncItemLocationFields(inventory);
  return stats;
}

export function listPlaceNames(inventory) {
  return (inventory.places || [])
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((row) => row.name);
}

export function listContainers(inventory) {
  return inventory.containers || [];
}

export function rankContainers(text, inventory) {
  const rows = (inventory.containers || []).map((c) => ({ id: c.id, name: c.name, location: placeDisplayName(inventory, c.placeId), stock: "plenty" }));
  return rankItemsEnhanced(text, rows).slice(0, 4);
}

export function rankPlaces(text, inventory) {
  const rows = (inventory.places || []).map((p) => ({ id: p.id, name: p.name, location: "", stock: "plenty" }));
  return rankItemsEnhanced(text, rows).slice(0, 4);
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

/** Resolve spoken / formatted location text onto proposal fields. */
export function resolveLocationOnProposal(inventory, proposal) {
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
  proposal.needsPlace = parts.needsPlace && !parts.placeName;

  const ranked = rankContainers(parts.containerName, inventory);
  proposal.containerCandidates = ranked.map((row) => ({
    id: row.item.id,
    name: row.item.name,
    place: row.item.location,
    score: Number(row.score.toFixed(2)),
  }));

  const placeRanked = rankPlaces(parts.placeName || parts.containerName, inventory);
  proposal.placeCandidates = placeRanked.map((row) => ({
    id: row.item.id,
    name: row.item.name,
    score: Number(row.score.toFixed(2)),
  }));

  let pickContainer = "new";
  let containerId = null;
  if (ranked[0]?.score >= 0.78 && !proposal.forceNewContainer) {
    pickContainer = ranked[0].item.id;
    containerId = ranked[0].item.id;
  } else if (parts.containerName) pickContainer = "new";

  let pickPlace = "new";
  let placeId = null;
  if (parts.placeName && placeRanked[0]?.score >= 0.88) {
    pickPlace = placeRanked[0].item.id;
    placeId = placeRanked[0].item.id;
  } else if (!parts.placeName && containerId) {
    const c = findContainer(inventory, containerId);
    placeId = c?.placeId || null;
    pickPlace = placeId || (proposal.needsPlace ? "new" : "");
  }

  proposal.pickContainerId = pickContainer;
  proposal.pickPlaceId = proposal.needsPlace && !placeId ? (pickPlace || "new") : (placeId ? pickPlace : "");
  proposal.containerId = containerId;
  proposal.placeId = placeId;

  proposal.showContainerPicker = Boolean(parts.containerName || ranked.length);
  proposal.showPlacePicker = Boolean(proposal.needsPlace || parts.placeName || proposal.showContainerPicker);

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
    const parts = parseLegacyLocationParts(loc);
    item.legacyLocation = item.legacyLocation || loc;
    attachItemLocation(inventory, item, {
      containerName: parts.containerName,
      placeName: parts.placeName,
    });
    if (parts.needsPlace && item.containerId) {
      const c = findContainer(inventory, item.containerId);
      if (c) c.needsPlace = true;
    }
  }
}

export function mergePlacesAndContainers(local, remote) {
  const mergeById = (a, b) => {
    const map = new Map();
    for (const row of [...b, ...a]) {
      const held = map.get(row.id);
      if (!held || held.updatedAt <= row.updatedAt) map.set(row.id, { ...row });
    }
    return [...map.values()];
  };
  return {
    places: mergeById(local.places || [], remote.places || []),
    containers: mergeById(local.containers || [], remote.containers || []),
  };
}

export function itemsInPlace(inventory, placeId, containerId) {
  return (inventory.items || []).filter((item) => {
    if (containerId) return item.containerId === containerId;
    if (!placeId) return true;
    if (item.placeId === placeId) return true;
    const c = item.containerId ? findContainer(inventory, item.containerId) : null;
    return c?.placeId === placeId;
  });
}