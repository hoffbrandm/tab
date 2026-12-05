/**
 * Decide whether one inventory utterance is search, add, or ambiguous.
 * Uses the same rule parsers as understandSearch / understandUpdate.
 */

import { detectStock, emptyInventory, understandSearch, understandUpdate } from "./inventory.js";
import { finalizeInventoryProposal } from "./inventory-match.js";
import {
  clearResolvedLocationFromProposal,
  findContainer,
  findPlace,
  proposalHadSpokenLocation,
  resolveLocationOnProposal,
} from "./inventory-places.js";
import { normalizeProposalQuantityAndName } from "./inventory-name-cleanup.js";
import { formatDisplayName, normalise, singular } from "./inventory-text.js";

const DEICTIC = /^(?:here|there|over here|over there|in here|in there|this one|that one|it|them|this|that)\b/i;

const ADD_SIGNAL =
  /\b(?:put|placed|moved|stashed|stored|added|i(?:'ve| have) (?:got|put)|we(?:'ve| have) (?:got|put)|got \d+|have \d+)\b/i;
const QUESTION_SIGNAL =
  /[?]\s*$|^(?:where(?:'s| is| are|'re| did| was| were)|how many|how much|have we got|do we have|do we still have|is there|are there|what(?:'s| is) in|looking for|find(?: me)?|show me|need (?:any |some )?|something to|anything to)\b/i;

function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

/** @returns {"search"|"add"|"ambiguous"|"none"} */
export function classifyInventoryIntent(text, inventory = emptyInventory()) {
  const said = String(text || "").trim();
  if (!said) return "none";
  const t = said.replace(/\s+/g, " ");
  const searchParsed = understandSearch(text);
  const question = QUESTION_SIGNAL.test(t) || searchParsed.purpose || Boolean(searchParsed.place && !searchParsed.query);
  const addVerb = ADD_SIGNAL.test(t) && !/^(?:where|how|what|do we|have we|is there|are there)\b/i.test(t);
  const update = understandUpdate(said, inventory);
  const hasAddShape = Boolean(
    addVerb
    || update.stockHeard
    || (update.itemText && (update.locationRaw || update.count != null || update.location))
    || (update.count != null && update.itemText),
  );
  const bareNoun = !question
    && wordCount(t) <= 4
    && Boolean(update.itemText)
    && !update.locationRaw
    && update.count == null
    && !addVerb
    && !update.stockHeard;

  if (question) {
    const stockStatement = /\b(?:running (?:low|out)|run out|out of|only \d+ left|we(?:'ve| have) (?:got|run)|i(?:'ve| have) got)\b/i.test(t);
    if (stockStatement && update.itemText) return "add";
    return addVerb && /\b(?:put|moved|stashed)\b/i.test(t) ? "ambiguous" : "search";
  }
  if (bareNoun) return "ambiguous";
  if (hasAddShape) return "add";
  if (wordCount(t) <= 3 && update.itemText) return "ambiguous";
  return "search";
}

/** Room line for the add preview — never invent "New room" without spoken place text. */
export function previewRoomForProposal(inventory, proposal) {
  if (proposal.locationIsHere) return "not set";
  const placeText = String(proposal.placeText || "").trim();
  if (placeText && DEICTIC.test(normalise(placeText))) return "not set";
  if (proposal.placeId) {
    return findPlace(inventory, proposal.placeId)?.name || proposal.placeText || "not set";
  }
  if (proposal.containerId) {
    const container = findContainer(inventory, proposal.containerId);
    if (container?.placeId) {
      return findPlace(inventory, container.placeId)?.name || "not set";
    }
  }
  const spokenPlace = String(proposal.placeText || "").trim();
  if (spokenPlace && (proposal.showPlacePicker || proposal.needsPlace)) {
    if (proposal.pickPlaceId === "new" || !proposal.placeId) return `New room: ${spokenPlace}`;
    return spokenPlace;
  }
  return "not set";
}

function previewStockLabel(proposal) {
  return proposal.stock || "plenty";
}

export function previewBoxForProposal(inventory, proposal) {
  if (proposal.locationIsHere) return "not set";
  const boxText = String(proposal.containerText || "").trim();
  if (boxText && DEICTIC.test(normalise(boxText))) return "not set";
  if (proposal.containerId) {
    const c = findContainer(inventory, proposal.containerId);
    return c?.name || proposal.containerText || "—";
  }
  if (proposal.pickContainerId === "new" && proposal.containerText) return `New box: ${proposal.containerText}`;
  if (proposal.containerText && proposal.showContainerPicker) return `New box: ${proposal.containerText}`;
  return proposal.containerText ? proposal.containerText : "not set";
}

export function displayItemTitle(proposal) {
  const raw = proposal.name || proposal.itemText || "";
  if (!raw) return "";
  const trimmed = raw.replace(/\s+/g, " ").trim();
  const words = trimmed.split(" ");
  if (words.length === 1) {
    words[0] = singular(words[0].toLowerCase());
  }
  return formatDisplayName(words.join(" "));
}

/** Rules-only add preview for the unified box (no save). */
export function buildRulesAddProposal(text, inventory = emptyInventory(), { lastItemId = null } = {}) {
  const proposal = understandUpdate(text, inventory, { lastItemId });
  finalizeInventoryProposal(proposal, inventory);
  if (!proposal.locationIsHere) resolveLocationOnProposal(inventory, proposal);
  if ((proposal.pickId === "new" || proposal.forceNew || proposal.isNew)
    && !proposalHadSpokenLocation(proposal)) {
    clearResolvedLocationFromProposal(proposal);
  }
  polishRulesProposal(proposal, text);
  return proposal;
}

export function polishRulesProposal(proposal, text) {
  const said = String(text || proposal.said || "");
  const stock = detectStock(said) || detectStock(proposal.itemText || proposal.name || "");
  if (stock?.level) proposal.stock = stock.level;
  if (stock?.count != null) proposal.count = stock.count;
  normalizeProposalQuantityAndName(proposal, said);
  if (stock?.level === "plenty" && stock.count == null
    && /\b(?:quite a few|loads|lots|plenty|a lot)\b/i.test(stock.phrase || said)) {
    proposal.count = null;
  }
  if (stock?.level === "low" && stock.count == null && /\ba couple\b/i.test(stock.phrase || said)) {
    proposal.count = 2;
  }
  proposal.name = displayItemTitle(proposal);
  proposal.stockHeard = proposal.stockHeard || Boolean(stock);
  return proposal;
}

/** Test and debug: intent plus parsed display fields. */
export function describeInventoryUtterance(text, inventory = emptyInventory(), { lastItemId = null } = {}) {
  const intent = classifyInventoryIntent(text, inventory);
  const search = understandSearch(text);
  const proposal = buildRulesAddProposal(text, inventory, { lastItemId });
  return {
    intent,
    searchQuery: search.query || search.place || "",
    item: proposal.name || proposal.itemText || "",
    count: proposal.count ?? null,
    room: previewRoomForProposal(inventory, proposal),
    box: previewBoxForProposal(inventory, proposal),
    stock: previewStockLabel(proposal),
    note: proposal.note || "",
  };
}