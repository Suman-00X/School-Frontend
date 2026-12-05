import { useApiGet, useDebounce } from "@/common/hooks";
import type { RaiserApi, ReaderFaq } from "../api/helpdesk";

/* The raise drawer's suggestions (the usual helpdesk "check these articles first"): up to five FAQs of the
   chosen category (and general ones) matching the subject being typed */
export function useFaqSuggestions(
  rapi: RaiserApi,
  { enabled, categoryId, subject }: { enabled: boolean; categoryId: string; subject: string }
) {
  const q = useDebounce(subject.trim(), 400);
  const asked = enabled && (!!categoryId || q.length >= 3);
  const list = useApiGet<ReaderFaq[]>(asked ? rapi.faqsPath : null, {
    categoryId: categoryId || undefined,
    q: q || undefined,
    limit: 5
  });
  return asked ? (list.data ?? []) : [];
}
