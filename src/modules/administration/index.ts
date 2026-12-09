/* The administration module's public API for other modules (its pages: ./routes.ts) */
/* For other modules: pick an employee (staff or teacher) */
export { PersonPicker } from "./access/components/PersonPicker";
export { usePersonById } from "./access/hooks/usePersonById";
export { useEmployees, type Person } from "./access/api/people";

/* For other modules: time zone, currency and country choices */
export {
  TIME_FORMATS,
  countryOptions,
  currencyOptions,
  defaultFormats,
  groupingOptions,
  timeZoneOptions
} from "./settings/utils/regions";
