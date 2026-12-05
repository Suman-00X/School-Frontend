/* Shared by the users submodules (and other modules that collect a person's details) */
export { PersonFields, EmploymentFields } from "./components/PersonFields";
export * from "./utils/person";
export { EffectiveAccess } from "./components/EffectiveAccess";
export { DeactivatedAccountAlert, deactivatedAccountOf } from "./components/DeactivatedAccountAlert";
export { DrillName, InlineSkeleton, RecordHeader } from "./components/RecordHeader";
export { useUserAccess } from "./api/access";
export * from "./utils/patch";
export { fetchAllPages, matchesSearch, type UserSummary } from "./api/profiles";
/* Temporary re-export for pages not yet switched to "@/common/hooks" (remove with the last importer) */
export { useSchoolCurrency } from "@/common/hooks";
