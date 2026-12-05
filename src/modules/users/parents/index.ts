/* users/parents: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* Used by the students submodule (admission, profile) */
export { createParent, type Parent, type ParentProfileBody } from "./api/parents";
export { ParentPicker } from "./components/ParentPicker";
export { ParentProfileFields } from "./components/ParentProfileFields";
export * from "./utils/profile";
