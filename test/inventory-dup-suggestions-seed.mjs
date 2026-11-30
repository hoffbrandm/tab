/** Synthetic near-duplicate pair for UI screenshots (no real household data). */
const at = "2026-11-29T12:00:00.000Z";

export const DUP_SUGGESTIONS_SEED = {
  version: 2,
  places: [{ id: "loft", name: "Loft", createdAt: at, updatedAt: at }],
  containers: [
    {
      id: "bits",
      name: "Fixings tub",
      placeId: "loft",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
  ],
  items: [
    {
      id: "h1",
      name: "Picture hook (small)",
      stock: "plenty",
      count: 8,
      containerId: "bits",
      placeId: "loft",
      location: "Loft › Fixings tub",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "h2",
      name: "Small picture hook",
      stock: "low",
      count: 2,
      placeId: "loft",
      location: "Loft",
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "m1",
      name: "Male plug socket",
      stock: "plenty",
      count: 1,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "f1",
      name: "Female plug socket",
      stock: "plenty",
      count: 1,
      createdAt: at,
      updatedAt: at,
    },
  ],
  deleted: [],
  notDuplicates: [],
};