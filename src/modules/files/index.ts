import type { RouteObject } from "react-router-dom";
import { routes as documentRoutes } from "./documents";
import { routes as activityRoutes } from "./activity";

/* Routes of the files module: documents (FL-01) and the module's activity log */
export const routes: RouteObject[] = [...documentRoutes, ...activityRoutes];

/* Typed student and staff documents (AUD-067), shared with the student profile's Documents tab */
export { DocumentTypeFields } from "./documents/components/DocumentTypeFields";
export { DOCUMENT_TYPES, documentTypeLabel, needsAadhaarConfirmation } from "./documents/utils/documentTypes";
