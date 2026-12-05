/* The portal module's public API for other modules (its pages: ./routes.ts) */
/* Home: the low-attendance warning for families (D-85), the family cards (AUD-102) */
export { AttendanceWarning, FamilyHome } from "./learning";
/* The child picked in the portal layout, for pages other modules nest in it (a child's Privacy page) */
export { usePortalStudent } from "./shared/components/PortalLayout";
