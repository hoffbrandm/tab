/**
 * Sticky primary save bar for modal sheets and inline confirm forms.
 * Restructures once per open so scroll content never hides behind Save.
 */

function isActionBlock(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.classList.contains("confirm-actions") || el.classList.contains("inv-inline-confirm-actions")) return true;
  if (el.matches("button.primary.wide")) return true;
  if (el.closest("#home-card-form") && el.matches("button[type=\"submit\"]")) return true;
  return false;
}

function formFingerprint(form) {
  try {
    const data = new FormData(form);
    return [...data.entries()].map(([k, v]) => `${k}=${v}`).join("&");
  } catch {
    return "";
  }
}

function wireDirty(actionHost) {
  const bar = actionHost.querySelector(".sheet-save-bar");
  if (!bar || actionHost.dataset.sheetDirty === "1") return;
  actionHost.dataset.sheetDirty = "1";
  let baseline = formFingerprint(actionHost);
  const mark = () => {
    const dirty = formFingerprint(actionHost) !== baseline;
    bar.classList.toggle("sheet-save-bar--dirty", dirty);
  };
  actionHost.addEventListener("input", mark);
  actionHost.addEventListener("change", mark);
  actionHost.addEventListener("reset", () => {
    baseline = formFingerprint(actionHost);
    bar.classList.remove("sheet-save-bar--dirty");
  });
}

/**
 * @param {HTMLElement | null} host — `.modal`, a `<form>`, or `.inv-inline-confirm` form
 */
export function enhanceSheetSave(host) {
  if (!host || host.dataset.sheetEnhanced === "1") return;
  const actionHost = host.classList?.contains("modal")
    ? host.querySelector("form, .delete-confirm")
    : host;
  if (!actionHost || actionHost.querySelector(".sheet-scroll")) return;

  const kids = [...actionHost.children];
  const hasActions = kids.some(isActionBlock);
  if (!hasActions) return;

  const scroll = document.createElement("div");
  scroll.className = "sheet-scroll";
  const bar = document.createElement("div");
  bar.className = "sheet-save-bar";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Save");

  for (const child of kids) {
    if (isActionBlock(child)) bar.appendChild(child);
    else scroll.appendChild(child);
  }

  actionHost.appendChild(scroll);
  actionHost.appendChild(bar);
  if (host.classList?.contains("modal")) pairSaveWithDiscard(bar);
  actionHost.dataset.sheetEnhanced = "1";
  if (host.classList?.contains("modal")) host.dataset.sheetEnhanced = "1";
  else host.dataset.sheetEnhanced = "1";

  if (actionHost.tagName === "FORM") {
    wireDirty(actionHost);
    wireStickySubmit(actionHost);
  }
}

const CLOSE_SELECTOR = '[data-action="close-modal"], [data-action="modal-close"]';

/**
 * Save and Discard sit next to each other, Discard on the left. A sheet that
 * saves gets a Discard if it had none; an old stacked Cancel joins the row and
 * is renamed. A Done-only sheet (nothing to save) is left as it is.
 */
export function pairSaveWithDiscard(bar) {
  if (!bar || bar.querySelector(".sheet-save-pair") || bar.querySelector(".confirm-actions")) return;
  const save = bar.querySelector('button[type="submit"]')
    || [...bar.querySelectorAll("button.primary")].find((btn) => !btn.matches(CLOSE_SELECTOR));
  if (!save) return;
  let discard = [...bar.querySelectorAll(CLOSE_SELECTOR)].find((btn) => btn !== save);
  if (!discard) {
    discard = document.createElement("button");
    discard.type = "button";
    discard.dataset.action = "close-modal";
  }
  discard.className = "secondary sheet-discard";
  if (/^(cancel|close)$/i.test(discard.textContent.trim()) || !discard.textContent.trim()) discard.textContent = "Discard";
  const pair = document.createElement("div");
  pair.className = "sheet-save-pair";
  pair.append(discard, save);
  bar.prepend(pair);
}

/** A sheet with nothing to save still needs a way out now there is no X. */
export function ensureSheetExit(modalEl) {
  if (!modalEl || modalEl.querySelector(CLOSE_SELECTOR) || modalEl.querySelector('button[type="submit"]')) return;
  const host = modalEl.querySelector("form, .delete-confirm") || modalEl.firstElementChild || modalEl;
  let bar = host.querySelector(".sheet-save-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "sheet-save-bar";
    bar.setAttribute("role", "group");
    host.appendChild(bar);
  }
  const close = document.createElement("button");
  close.type = "button";
  close.className = "secondary sheet-close-only";
  close.dataset.action = "close-modal";
  close.textContent = "Close";
  bar.appendChild(close);
}

/** WebKit sometimes drops implicit submit when Save sits in a sticky flex footer. */
function wireStickySubmit(form) {
  if (form.dataset.sheetSubmitWired === "1") return;
  form.dataset.sheetSubmitWired = "1";
  form.querySelectorAll(".sheet-save-bar button[type=\"submit\"], .sheet-save-bar button[type=submit]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      if (!form.contains(btn)) return;
      event.preventDefault();
      if (typeof form.requestSubmit === "function") form.requestSubmit(btn);
      else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
  });
}

function wirePrebuiltSheetForms() {
  document.querySelectorAll("#modal-root form[data-sheet-enhanced]").forEach((form) => {
    if (form.querySelector(".sheet-save-bar")) wireStickySubmit(form);
  });
}

export function enhanceAllSheetSaves() {
  const modal = document.querySelector("#modal-root .modal");
  if (modal) {
    enhanceSheetSave(modal);
    ensureSheetExit(modal);
  }
  const inline = document.getElementById("inv-quick-confirm-form");
  if (inline) enhanceSheetSave(inline);
  const homeCard = document.getElementById("home-card-form");
  if (homeCard) enhanceSheetSave(homeCard);
  wirePrebuiltSheetForms();
}