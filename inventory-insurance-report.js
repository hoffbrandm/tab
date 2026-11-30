import { findContainer, findPlace } from "./inventory-places.js";
import { inventoryValueTotals } from "./inventory-extended.js";
import { mediaDataUrl } from "./inventory-media.js";

function esc(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatGbp(pence) {
  if (pence == null) return "—";
  return `£${(pence / 100).toFixed(2)}`;
}

function itemWhere(inventory, item) {
  const container = item.containerId ? findContainer(inventory, item.containerId) : null;
  const place = item.placeId ? findPlace(inventory, item.placeId)
    : (container?.placeId ? findPlace(inventory, container.placeId) : null);
  if (place && container) return `${place.name} › ${container.name}`;
  if (container) return container.name;
  if (place) return place.name;
  return item.location || "—";
}

/**
 * Printable HTML for browser print (insurance-style listing).
 */
export function buildInsuranceReportHtml(inventory, media, { title = "Household inventory", generatedAt = new Date() } = {}) {
  const items = [...(inventory?.items || [])].sort((a, b) => a.name.localeCompare(b.name));
  const { householdPence, byRoom } = inventoryValueTotals(inventory);
  const when = generatedAt.toISOString().slice(0, 10);
  const rows = items.map((item) => {
    const thumb = item.photoId && media?.blobs?.[item.photoId]
      ? `<img src="${esc(mediaDataUrl(media.blobs[item.photoId]))}" alt="" width="56" height="56" />`
      : "";
    return `<tr>
      <td class="thumb">${thumb}</td>
      <td>${esc(item.name)}</td>
      <td>${esc(itemWhere(inventory, item))}</td>
      <td>${esc(formatGbp(item.valuePence))}</td>
    </tr>`;
  }).join("");
  const roomLines = byRoom.map((row) => `<li>${esc(row.label)} — ${esc(formatGbp(row.pence))}</li>`).join("");
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8" />
    <title>${esc(title)}</title>
    <style>
      body { font: 14px/1.4 system-ui, sans-serif; margin: 1.2rem; color: #111; }
      h1 { font-size: 1.25rem; margin: 0 0 0.25rem; }
      .meta { color: #444; margin-bottom: 1rem; }
      table { width: 100%; border-collapse: collapse; }
      th, td { text-align: left; padding: 0.35rem 0.5rem; border-bottom: 1px solid #ddd; vertical-align: top; }
      th { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.03em; color: #555; }
      .thumb img { object-fit: cover; border-radius: 4px; display: block; }
      ul { margin: 0.5rem 0 0; padding-left: 1.2rem; }
      @media print { body { margin: 0.5in; } }
    </style></head><body>
    <h1>${esc(title)}</h1>
    <p class="meta">Generated ${esc(when)} · Household total ${esc(formatGbp(householdPence))}</p>
  ${roomLines ? `<ul>${roomLines}</ul>` : ""}
  <table><thead><tr><th></th><th>Item</th><th>Where</th><th>Value</th></tr></thead><tbody>${rows}</tbody></table>
  </body></html>`;
}