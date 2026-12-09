/**
 * Client-side photo compression and media blob store (separate gist file).
 *
 * GitHub gist limits (approx): 1 MB per file, 10 MB total per gist, 300 files.
 * Target ~100 KB × 100 photos ≈ 10 MB — at the gist total cap; split or prune if needed.
 */

export const INVENTORY_MEDIA_FILENAME = "inventory-media.json";
/**
 * Photo-scan thumbnails live in their own file so neither inventory.json nor
 * the item photos file grows with them: ~30 KB each, so a few hundred scans
 * before the gist's per-file comfort zone.
 */
export const INVENTORY_SCANS_FILENAME = "inventory-scans.json";
export const SCAN_THUMB_TARGET_BYTES = 30_000;
export const SCAN_THUMB_MAX_EDGE = 720;
export const MEDIA_MAX_EDGE = 1280;
export const MEDIA_TARGET_BYTES = 100_000;
export const MEDIA_MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export function emptyMediaStore() {
  return { version: 1, blobs: {} };
}

export function parseMediaStore(raw) {
  const out = emptyMediaStore();
  if (!raw || typeof raw !== "object") return out;
  const blobs = raw.blobs && typeof raw.blobs === "object" ? raw.blobs : {};
  for (const [id, row] of Object.entries(blobs)) {
    if (!id || !row || typeof row !== "object") continue;
    const mime = String(row.mime || "");
    if (!/^image\/(jpeg|webp)$/i.test(mime)) continue;
    const data = String(row.data || "");
    if (!data || data.length > 140_000) continue;
    out.blobs[id] = {
      mime,
      w: Number(row.w) || null,
      h: Number(row.h) || null,
      data,
      at: String(row.at || ""),
    };
  }
  return out;
}

export function mediaToContent(store) {
  return `${JSON.stringify(parseMediaStore(store), null, 2)}\n`;
}

export function estimateMediaBytes(store) {
  return Object.values(store?.blobs || {}).reduce((sum, row) => sum + (row.data?.length || 0), 0);
}

export function scanPhotoId() {
  return `sc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Small kept copy of a scanned photo (about 30 KB), stored with the scan's items. */
export async function compressScanThumb(file) {
  let out = await compressImageFile(file, { targetBytes: SCAN_THUMB_TARGET_BYTES, maxEdge: SCAN_THUMB_MAX_EDGE });
  // parseMediaStore drops anything over 140k base64 characters; a busy photo
  // that will not squeeze to size at 720px goes smaller instead.
  if (out.data.length > 120_000) out = await compressImageFile(file, { targetBytes: SCAN_THUMB_TARGET_BYTES, maxEdge: 480 });
  return { ...out, id: scanPhotoId() };
}

export function mediaPhotoId() {
  return `ph-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/** Compress to ~100KB JPEG or WebP in the browser. */
/** Ephemeral scan upload — larger budget, not stored in the gist. */
export async function compressImageForScan(file) {
  return compressImageFile(file, { targetBytes: 320_000, maxEdge: MEDIA_MAX_EDGE });
}

export async function compressImageFile(file, { targetBytes = MEDIA_TARGET_BYTES, maxEdge = MEDIA_MAX_EDGE } = {}) {
  if (!file || !/^image\//i.test(file.type)) throw new Error("Choose a photo (JPEG, PNG, or WebP).");
  if (file.size > MEDIA_MAX_UPLOAD_BYTES) throw new Error("That photo is too large to upload here.");
  const img = await loadImageFromFile(file);
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);
  const tryMime = canvas.toDataURL("image/webp").startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
  let quality = 0.82;
  let blob = await canvasToBlob(canvas, tryMime, quality);
  while (blob && blob.size > targetBytes && quality > 0.35) {
    quality -= 0.08;
    blob = await canvasToBlob(canvas, tryMime, quality);
  }
  if (!blob) throw new Error("Could not compress that photo.");
  const data = await blob.arrayBuffer().then((buf) => {
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  });
  return {
    id: mediaPhotoId(),
    mime: tryMime,
    w,
    h,
    data,
    bytes: blob.size,
  };
}

export function mediaDataUrl(blob) {
  if (!blob?.data) return "";
  return `data:${blob.mime};base64,${blob.data}`;
}