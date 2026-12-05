/* What a student's or staff member's document is (AUD-067): access and retention follow it.
   Identity documents and address proofs carry the Aadhaar warning and need the uploader's
   word that any Aadhaar in them is masked. The backend's DOCUMENT_TYPES. */
export const DOCUMENT_TYPES = [
  { value: "BIRTH_CERTIFICATE", label: "Birth certificate", description: "Office and management only" },
  { value: "TRANSFER_CERTIFICATE", label: "Transfer certificate" },
  { value: "ADDRESS_PROOF", label: "Address proof", description: "Office and management only" },
  { value: "IDENTITY_DOCUMENT", label: "Identity document", description: "Office and management only" },
  { value: "MEDICAL", label: "Medical record", description: "Office and management only" },
  { value: "QUALIFICATION", label: "Qualification certificate" },
  { value: "OTHER", label: "Other" }
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number]["value"] | "PHOTOGRAPH";

const AADHAAR_TYPES = new Set(["IDENTITY_DOCUMENT", "ADDRESS_PROOF"]);
export const needsAadhaarConfirmation = (type: string) => AADHAAR_TYPES.has(type);

export const documentTypeLabel = (type: string | null | undefined) =>
  type === "PHOTOGRAPH"
    ? "Photograph"
    : (DOCUMENT_TYPES.find(t => t.value === type)?.label ?? (type ? type : "Not typed"));
