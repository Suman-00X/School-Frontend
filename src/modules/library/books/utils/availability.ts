import type { CatalogueEntry } from "../../shared/api/types";

/* "2 of 5 available · 3 waiting" */
export const availabilityLine = (a: CatalogueEntry["availability"]) =>
  [
    a.total ? `${a.available} of ${a.total} available` : "No copies yet",
    a.holdsWaiting ? `${a.holdsWaiting} waiting` : ""
  ]
    .filter(Boolean)
    .join(" · ");
