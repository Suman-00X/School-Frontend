/* The administration module's public API for other modules (its pages: ./routes.ts) */
/* For other modules: pick an employee (staff or teacher) */
export { PersonPicker, usePersonById } from "./access/components/PersonPicker";
export { useEmployees, type Person } from "./access/api/people";

/* For other modules: time zone, currency and country choices */
export { countryOptions, currencyOptions, timeZoneOptions } from "./settings/utils/regions";
