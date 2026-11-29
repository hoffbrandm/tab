/** iOS-safe background scroll lock while sheets are open. */

let savedY = 0;

export function lockBodyScroll() {
  if (document.body.dataset.sheetScrollLock === "1") return;
  savedY = window.scrollY || document.documentElement.scrollTop || 0;
  document.body.dataset.sheetScrollLock = "1";
  document.body.style.position = "fixed";
  document.body.style.top = `-${savedY}px`;
  document.body.style.left = "0";
  document.body.style.right = "0";
  document.body.style.width = "100%";
  document.body.style.overflow = "hidden";
  document.documentElement.style.overflow = "hidden";
}

export function unlockBodyScroll() {
  if (document.body.dataset.sheetScrollLock !== "1") return;
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.left = "";
  document.body.style.right = "";
  document.body.style.width = "";
  document.body.style.overflow = "";
  document.documentElement.style.overflow = "";
  delete document.body.dataset.sheetScrollLock;
  window.scrollTo(0, savedY);
}