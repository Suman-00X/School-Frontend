import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { api, type Query } from "@/common/api";
import { useApiList } from "./useApi";
import { useDebounce } from "./useDebounce";

/* A picker over a list too long to load whole (students, parents, staff): the server is asked
   for `limit` matches of what is typed (debounced, GET path?search=), and the chosen records
   are fetched by id (GET path/:id, cached) when they are not among the matches, so their names
   always show. Nothing is truncated silently: `total` says how many match.

     const s = useServerSearch<Student>("/users/students", { chosen: [value], idOf: r => r.id });
     <Select options={[...s.chosen, ...s.matches].map(toOption)} onSearch={s.setSearch} /> */
export function useServerSearch<T>(
  path: string,
  {
    chosen = [],
    enabled = true,
    query = {},
    limit = 20,
    idOf
  }: {
    chosen?: (string | null | undefined)[];
    enabled?: boolean;
    query?: Query;
    limit?: number;
    idOf: (row: T) => string;
  }
) {
  const [search, setSearch] = useState("");
  const term = useDebounce(search.trim(), 250);
  const found = useApiList<T>(path, { ...query, search: term || undefined, limit }, { enabled });
  const matches = found.rows ?? [];
  const byId = useRecordsById<T>(
    path,
    chosen.filter(id => !matches.some(r => idOf(r) === id)),
    { enabled, idOf }
  );
  for (const r of matches) byId.set(idOf(r), r);
  const picked = chosen.map(id => (id ? byId.get(id) : undefined)).filter((r): r is T => !!r);
  return {
    search,
    setSearch,
    /* The server's matches for what is typed (the first `limit`) */
    matches,
    /* The chosen records, in the order given, whether or not they match */
    chosen: picked,
    total: found.meta?.total ?? matches.length,
    isLoading: found.isLoading,
    isFetching: found.isFetching,
    error: found.error,
    refetch: found.refetch
  };
}

/* Records by id (GET path/:id each, cached and shared with useApiGet), for the few rows a screen
   names: the chosen ones in a picker, the owners on one page of a list. -> Map id -> record */
export function useRecordsById<T>(
  path: string,
  ids: (string | null | undefined)[],
  { enabled = true, idOf }: { enabled?: boolean; idOf: (row: T) => string }
) {
  const wanted = [...new Set(ids.filter((id): id is string => !!id))];
  /* The same key as useApiGet(`${path}/${id}`), so a record page and the picker share it */
  const records = useQueries({
    queries: wanted.map(id => ({
      queryKey: [`${path}/${id}`, {}],
      enabled,
      staleTime: 60_000,
      retry: false,
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        (await api.get<T>(`${path}/${id}`, undefined, { signal })).data
    }))
  });
  const byId = new Map<string, T>();
  for (const r of records) if (r.data) byId.set(idOf(r.data), r.data);
  return byId;
}
