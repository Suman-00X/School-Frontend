import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api, isVersionConflict, type ListMeta, type Query } from "@/common/api";

/* academicYearId: this call's X-Academic-Year-Id instead of the header switcher's (part of the key) */
type ReadOptions = { enabled?: boolean; key?: QueryKey; academicYearId?: string };
const keyOf = (path: string | null, query: Query, opts: ReadOptions): QueryKey =>
  opts.key ?? (opts.academicYearId ? [path, query, { academicYearId: opts.academicYearId }] : [path, query]);

/* A list caches { rows, meta }, unlike useApiGet and hand-written reads, which cache the API's data
   as it is: its key ends in "list" so the two shapes never share one cache entry (a screen reading
   an array found { rows, meta } and crashed). Prefix invalidation by path still reaches it. */
const LIST_KEY = "list";
export const listKeyOf = (path: string, query: Query = {}, opts: ReadOptions = {}): QueryKey =>
  opts.key ?? [...keyOf(path, query, opts), LIST_KEY];

/* Not answered yet: fetching, or waiting for the network ("paused" while offline). TanStack's own
   isLoading is false while paused, which made screens show "nothing here" when offline; with
   this, a paused read shows its loading state (and DataTable says it is offline) until it can run.
   A disabled read (enabled: false) is idle, not loading. */
const loadingOf = (q: { isPending: boolean; fetchStatus: string }) => q.isPending && q.fetchStatus !== "idle";

/* GET a paginated list: { rows, meta, ...query } */
export function useApiList<T>(path: string, query: Query = {}, opts: ReadOptions = {}) {
  const q = useQuery({
    queryKey: listKeyOf(path, query, opts),
    enabled: opts.enabled ?? true,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      const res = await api.get<T[]>(path, query, { signal, academicYearId: opts.academicYearId });
      return { rows: res.data, meta: res.meta as ListMeta | undefined };
    }
  });
  return { ...q, isLoading: loadingOf(q), rows: q.data?.rows, meta: q.data?.meta };
}

/* GET one record */
export function useApiGet<T>(path: string | null, query?: Query, opts: ReadOptions = {}) {
  const q = useQuery({
    queryKey: keyOf(path, query ?? {}, opts),
    enabled: !!path && (opts.enabled ?? true),
    queryFn: async ({ signal }) =>
      (await api.get<T>(path!, query, { signal, academicYearId: opts.academicYearId })).data
  });
  return { ...q, isLoading: loadingOf(q) };
}

/* A query whose path is `path` or a path under it ("/hr/payroll-runs/r1", ".../r1/payslips") */
const isUnder = (query: { queryKey: QueryKey }, paths: string[]) => {
  const first = query.queryKey[0];
  return typeof first === "string" && paths.some(p => first === p || first.startsWith(`${p}/`));
};

/* A write that refreshes every query whose key starts with one of `invalidate` (path prefixes).
   `removes`: the API paths of records the write deleted (B11). Their reads are never refetched
   (that only fetched a 404 and put "Not found" on the screen), `onSuccess` runs before the refresh
   so the caller can leave the record's screen first, and each read leaves the cache once nothing
   shows it any more. */
export function useApiMutation<TVars, TData = unknown>(
  fn: (vars: TVars) => Promise<{ data: TData; message: string }>,
  opts: {
    invalidate?: string[];
    removes?: (vars: TVars) => string[];
    onSuccess?: (res: { data: TData; message: string }, vars: TVars) => void;
  } = {}
) {
  const qc = useQueryClient();
  const refresh = (removed: string[] = []) =>
    opts.invalidate?.length
      ? qc.invalidateQueries({
          predicate: query => {
            const first = query.queryKey[0];
            return (
              typeof first === "string" &&
              opts.invalidate!.some(p => first.startsWith(p)) &&
              !isUnder(query, removed)
            );
          }
        })
      : Promise.resolve();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (res, vars) => {
      const removed = opts.removes?.(vars) ?? [];
      if (!removed.length) {
        await refresh();
        opts.onSuccess?.(res, vars);
        return;
      }
      opts.onSuccess?.(res, vars);
      forget(qc, removed);
      await refresh(removed);
    },
    /* Someone else saved the record first (409 VERSION_CONFLICT): reload it behind the form,
       which keeps what was typed, so saving again applies the edits over the latest version */
    onError: async err => {
      if (isVersionConflict(err)) await refresh();
    }
  });
}

/* Drop the deleted records' reads from the cache: now if nothing shows them, else as soon as the
   last screen showing one goes (removing a read a mounted screen still uses would make it fetch
   the record again) */
function forget(qc: ReturnType<typeof useQueryClient>, paths: string[]) {
  const cache = qc.getQueryCache();
  const drop = () => {
    for (const query of cache.findAll({ predicate: q => isUnder(q, paths) }))
      if (!query.getObserversCount()) cache.remove(query);
    return cache.findAll({ predicate: q => isUnder(q, paths) }).length > 0;
  };
  if (!drop()) return;
  const stop = cache.subscribe(event => {
    if (event.type === "observerRemoved" && isUnder(event.query, paths) && !drop()) stop();
  });
}
