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
  actionHost.dataset.sheetEnhanced = "1";
  if (host.classList?.contains("modal")) host.dataset.sheetEnhanced = "1";
  else host.dataset.sheetEnhanced = "1";

  if (actionHost.tagName === "FORM") {
    wireDirty(actionHost);
    wireStickySubmit(actionHost);
  }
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
  if (modal) enhanceSheetSave(modal);
  const inline = document.getElementById("inv-quick-confirm-form");
  if (inline) enhanceSheetSave(inline);
  const homeCard = document.getElementById("home-card-form");
  if (homeCard) enhanceSheetSave(homeCard);
  wirePrebuiltSheetForms();
}