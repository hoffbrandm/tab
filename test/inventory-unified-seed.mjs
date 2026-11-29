/** Synthetic workbook: Walk-in + Workshop with Ethernet / Electrical spares boxes. */
const at = "2026-11-29T12:00:00.000Z";

export const UNIFIED_LAYOUT_SEED = {
  version: 2,
  places: [
    { id: "walk", name: "Walk-in", createdAt: at, updatedAt: at },
    { id: "workshop", name: "Workshop", createdAt: at, updatedAt: at },
  ],
  containers: [
    {
      id: "eth",
      name: "Ethernet box",
      placeId: "walk",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "elec",
      name: "Electrical spares box",
      placeId: "workshop",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
  ],
  items: [
    {
      id: "i1",
      name: "RJ45 plug",
      stock: "plenty",
      count: 12,
      containerId: "eth",
      placeId: "walk",
      location: "Walk-in › Ethernet box",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "i2",
      name: "Picture hook",
      stock: "low",
      count: 2,
      placeId: "walk",
      location: "Walk-in",
      createdAt: at,
      updatedAt: at,
    },
  ],
  deleted: [],
};