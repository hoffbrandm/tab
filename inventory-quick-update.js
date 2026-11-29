/** Inline inventory update UI state (top-of-screen box + confirm panel). */

/** Single inventory box: search or stock-take in one field. */
export const INV_UNIFIED_PLACEHOLDER =
  "Search or say what you're adding";

/** @deprecated split UI; tests may still import. */
export const INV_QUICK_PLACEHOLDER = INV_UNIFIED_PLACEHOLDER;

export const INV_SEARCH_PLACEHOLDER =
  "Have we got… / Where are… / How many…";

export function emptyQuickUpdateState() {
  return { phase: "idle", text: "", draftText: "", error: "", proposal: null, intentMode: "none" };
}

/** Proposal target while confirming an inline update (not the modal). */
export function inlineUpdateConfirm(state) {
  return state?.phase === "confirm" && state.proposal ? state : null;
}