/**
 * Strip spoken quantity phrases from item titles; extract counts for storage.
 */

import { formatDisplayName, normalise, tokens } from "./inventory-text.js";

const NUM_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12 };
const NUM = "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|dozen)";

const STRIP_FROM_NAME = [
  new RegExp(`\\b(?:${NUM}) of (?:them|those|these|'em|it)\\b`, "gi"),
  new RegExp(`\\bwe(?:'ve| have) (?:got |)(?:only |)(?:about |around |roughly )?${NUM}(?: of (?:them|those|these|'em|it))?(?: left| remaining)?\\b`, "gi"),
  new RegExp(`\\bwe(?:'ve| have) only(?: got| have)? (?:about |around )?${NUM}(?: of (?:them|those|these|'em|it))?(?: left| remaining)?\\b`, "gi"),
  new RegExp(`\\b(?:there(?:'s| is| are)|they(?:'re| are)|i(?:'ve| have)) (?:only |)(?:about |around )?${NUM}(?: left| remaining| of them)?\\b`, "gi"),
  new RegExp(`\\b(?:got|have) (?:only |)(?:about |around )?${NUM}(?: left| remaining| of them)?\\b`, "gi"),
  /\bwe have only a (?:couple|few|handful)(?: of them)?\b/gi,
  /\bwe have (?:got )?(?:a )?(?:couple|few|handful|loads|plenty)(?: of them)?\b/gi,
  /\b(?:left|remaining)(?:\s+of\s+them)?$/gi,
  /\s+(?:we(?:'ve| have)|they(?:'re| are)|i(?:'ve| have))(?:\s+only)?(?:\s+got|\s+have)?\b.*$/i,
];

/** Remove quantity clutter from a stored or proposed item name. */
export function stripQuantityPhrasesFromName(name) {
  let text = String(name || "").replace(/\s+/g, " ").trim();
  for (const re of STRIP_FROM_NAME) text = text.replace(re, " ").replace(/\s+/g, " ").trim();
  const cleaned = formatDisplayName(text);
  return cleaned || formatDisplayName(name);
}

/** Name used for fuzzy matching (deduped pollution). */
export function matchLabelForItem(item) {
  if (!item) return "";
  const base = stripQuantityPhrasesFromName(item.name);
  return base || item.name;
}

function parseCountToken(raw) {
  if (!raw) return null;
  const t = String(raw).toLowerCase().replace(/^a /, "");
  if (/^\d+$/.test(t)) return Number(t);
  return NUM_WORDS[t] ?? null;
}

/** Pull a numeric count from an utterance or polluted name. */
export function extractQuantityCount(text) {
  const t = normalise(String(text || ""));
  const m = t.match(new RegExp(`\\bwe(?:'ve| have) (?:got |)(?:only |)(?:about |around )?(${NUM}) of (?:them|those|these|'em|it)\\b`));
  if (m) return parseCountToken(m[1]);
  const m2 = t.match(new RegExp(`\\b(?:about |around )?(${NUM})(?: left| remaining)\\b`));
  if (m2) return parseCountToken(m2[1]);
  const m3 = t.match(new RegExp(`\\bwe have (${NUM}) of them\\b`));
  if (m3) return parseCountToken(m3[1]);
  const mWe = t.match(new RegExp(`\\bwe have (${NUM})\\b`));
  if (mWe) return parseCountToken(mWe[1]);
  const m4 = t.match(new RegExp(`\\b(${NUM})\\s+of\\s+(?:them|those|these|'em|it)\\b`));
  if (m4) return parseCountToken(m4[1]);
  const mOne = t.match(/\bone of them\b/);
  if (mOne) return 1;
  return null;
}

/** One-off cleanup of polluted names in loaded gist data. */
export function cleanupItemNames(inventory) {
  let changed = 0;
  for (const item of inventory.items || []) {
    const cleaned = stripQuantityPhrasesFromName(item.name);
    if (cleaned && cleaned !== item.name) {
      item.name = cleaned.slice(0, 80);
      changed += 1;
    }
    if (item.count == null) {
      const fromNote = item.note?.match(/about (\d+) left/i);
      const fromName = extractQuantityCount(item.legacyName || item.name);
      const c = fromNote ? Number(fromNote[1]) : fromName;
      if (c != null) item.count = c;
    }
  }
  return changed;
}