import { useState } from "react";
import { api, errorMessage, isApiError, type Query } from "@/common/api";

/* Download one export: the file is fetched with the token and saved under the server's name.
   Field errors (VALIDATION_ERROR) come back per field; anything else is the card's message. */
export function useExportDownload(path: string, fallbackName: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const run = async (query: Query) => {
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await api.download(path, query, fallbackName);
    } catch (e) {
      if (isApiError(e) && e.isValidation && e.details.length) {
        setFieldErrors(e.fieldErrors());
        setError("Check the highlighted fields.");
      } else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const clear = (field?: string) => {
    setError(null);
    if (field) setFieldErrors(f => ({ ...f, [field]: "" }));
  };
  return { run, busy, error, fieldErrors, clear };
}
