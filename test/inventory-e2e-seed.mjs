/** Synthetic inventory for Playwright / local workbook (not in gist). */
const at = "2026-12-05T00:00:00.000Z";

export const INVENTORY_E2E_SEED = {
  version: 2,
  places: [{ id: "p-w", name: "Workshop", createdAt: at, updatedAt: at }],
  containers: [{
    id: "c-e",
    name: "Electrical spares box",
    placeId: "p-w",
    needsPlace: false,
    createdAt: at,
    updatedAt: at,
  }],
  items: [
    {
      id: "sock",
      name: "Single gang plug socket",
      stock: "plenty",
      count: 2,
      containerId: "c-e",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "legacy-screws",
      name: "Plug socket screws",
      stock: "plenty",
      count: null,
      location: "Electrical spares box · Workshop",
      legacyLocation: "Electrical spares box · Workshop",
      aliases: [],
      history: [],
      createdAt: at,
      updatedAt: at,
    },
  ],
  deleted: [],
  notDuplicates: [],
};