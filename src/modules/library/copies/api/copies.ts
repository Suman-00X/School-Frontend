import { api, segment } from "@/common/api";
import { useApiMutation } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";
import type { Copy } from "../../shared/api/types";
import { codeQuery } from "../../shared/utils/labels";

export const COPIES_PATH = "/library/copies";

export type AddCopiesInput = ApiBody<"/library/books/{bookId}/copies", "post"> & { bookId: string };
export type CopyChanges = ApiBody<"/library/copies/{copyId}", "patch">;
/* Copy writes change the book's counts and the catalogue too */
const invalidate = [COPIES_PATH, "/library/books", "/library/catalogue", "/library/holds"];

/* Returns the new copies, with their accession numbers (an array) */
export const useAddCopies = () =>
  useApiMutation(
    ({ bookId, ...body }: AddCopiesInput) => api.post<Copy[]>(`/library/books/${segment(bookId)}/copies`, body),
    {
      invalidate
    }
  );

export const useUpdateCopy = () =>
  useApiMutation(
    ({ id, ...body }: CopyChanges & { id: string }) => api.patch<Copy>(`${COPIES_PATH}/${segment(id)}`, body),
    {
      invalidate
    }
  );

/* A scanned accession number or barcode -> the copy (null when none has it) */
export async function findCopy(code: string): Promise<Copy | null> {
  const res = await api.get<Copy[]>(COPIES_PATH, { ...codeQuery(code), limit: 1 });
  return res.data[0] ?? null;
}
