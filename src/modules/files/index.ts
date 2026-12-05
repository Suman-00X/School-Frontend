/* The files module's public API for other modules (its pages: ./routes.ts) */
/* Typed student and staff documents (AUD-067), shared with the student profile's Documents tab */
export { DocumentTypeFields } from "./documents/components/DocumentTypeFields";
export { DOCUMENT_TYPES, documentTypeLabel, needsAadhaarConfirmation } from "./documents/utils/documentTypes";
