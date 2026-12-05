import { useApiList } from "@/common/hooks";

/* With a child picked, the API returns only that child's rows */
export function useOwnList<T>(
  path: string,
  query: Record<string, string | number | boolean | undefined>,
  who: string,
  page: number
) {
  return useApiList<T>(path, { ...query, borrowerUserId: who || undefined, page, limit: 20 });
}
