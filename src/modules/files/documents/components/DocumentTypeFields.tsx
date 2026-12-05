import { Alert, Checkbox, Select } from "@/common/ui";
import { DOCUMENT_TYPES, needsAadhaarConfirmation } from "../utils/documentTypes";

/* The type picker for a student's or staff member's document, with the Aadhaar warning */
export function DocumentTypeFields({
  documentType,
  onDocumentType,
  aadhaarMasked,
  onAadhaarMasked,
  error
}: {
  documentType: string;
  onDocumentType: (type: string) => void;
  aadhaarMasked: boolean;
  onAadhaarMasked: (masked: boolean) => void;
  error?: string;
}) {
  return (
    <>
      <Select
        label="Document type"
        required
        value={documentType}
        placeholder="What is it?"
        options={DOCUMENT_TYPES.map(t => ({
          value: t.value,
          label: t.label,
          ...("description" in t && { description: t.description })
        }))}
        onChange={e => onDocumentType(e.target.value)}
        error={error}
      />
      {needsAadhaarConfirmation(documentType) && (
        <Alert tone="warning" title="Aadhaar must be masked">
          <p>
            Do not upload an Aadhaar card unless it is masked: only the last 4 digits of the Aadhaar number may be
            visible (a masked Aadhaar from UIDAI, or the first 8 digits covered). The school's app never stores Aadhaar
            numbers.
          </p>
          <Checkbox
            checked={aadhaarMasked}
            onChange={e => onAadhaarMasked(e.target.checked)}
            label="This file has no Aadhaar number, or only a masked one"
          />
        </Alert>
      )}
    </>
  );
}
