/** Inline inventory update UI state (top-of-screen box + confirm panel). */

export const INV_QUICK_PLACEHOLDER =
  "Add: 3 RJ45 plugs in the Ethernet box";

export const INV_SEARCH_PLACEHOLDER =
  "Have we got… / Where are… / How many…";

export function emptyQuickUpdateState() {
  return { phase: "idle", text: "", draftText: "", error: "", proposal: null };
}

/** Proposal target while confirming an inline update (not the modal). */
export function inlineUpdateConfirm(state) {
  return state?.phase === "confirm" && state.proposal ? state : null;
}