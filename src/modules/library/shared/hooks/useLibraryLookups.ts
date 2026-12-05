import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/common/auth";
import { useServerSearch } from "@/common/hooks";
import { roleLabel, type Option } from "@/common/ui";
import { formatMoney } from "@/common/utils/format";
import { useEmployees } from "@/modules/administration";
import { useStudentSearch } from "@/modules/users";
import { fetchAllPages, useSchoolCurrency } from "@/modules/users/shared";
import type { Book, CatalogueEntry } from "../api/types";

/* Money in the school's currency: const money = useMoney(); money(12.5) -> "₹12.50" */
export function useMoney() {
  const currency = useSchoolCurrency();
  return useCallback((n: number | null | undefined) => (n === null || n === undefined ? "" : formatMoney(n, currency)), [currency]);
}

/* Someone who may borrow (a student or an employee) */
export type Borrower = { userId: string; name: string; role: string; className?: string; admissionNumber?: string };

/* GET /library/borrowers rows */
type DirectoryRow = { userId: string; name: string; role: string; className: string | null; admissionNumber: string | null };

export const BORROWERS_PATH = "/library/borrowers";

/* People who may borrow, for the borrower picker, searched on the server as the person types
   (20 matches, never the whole directory). With library.loans.read: GET /library/borrowers?search=
   (every active student and employee, with the class and admission number). Others: the student
   list's search and (for admins) the staff and teacher lists. `known` adds people already on
   screen (the chosen one included), so their names show whatever the search. */
export function useBorrowers(known: Borrower[] = []) {
  const { can } = useAuth();
  const viaDesk = can("library.loans.read");
  const desk = useServerSearch<DirectoryRow>(BORROWERS_PATH, { enabled: viaDesk, idOf: r => r.userId });
  const students = useStudentSearch([], !viaDesk);
  const employees = useEmployees(!viaDesk);
  const [query, setQuery] = useState("");
  const onSearch = useCallback(
    (q: string) => {
      setQuery(q);
      if (viaDesk) desk.setSearch(q);
      else students.onSearch(q);
    },
    [viaDesk, desk, students]
  );

  /* Callers pass a new array each render: keep the list until its people change */
  const knownKey = known.map(k => k.userId).join();
  const [stableKnown, setStableKnown] = useState({ key: knownKey, known });
  if (stableKnown.key !== knownKey) setStableKnown({ key: knownKey, known });
  const borrowers = useMemo(() => {
    const byId = new Map<string, Borrower>();
    if (viaDesk)
      for (const r of desk.matches)
        byId.set(r.userId, { userId: r.userId, name: r.name, role: r.role, className: r.className ?? undefined, admissionNumber: r.admissionNumber ?? undefined });
    else {
      const q = query.trim().toLowerCase();
      for (const s of students.matches)
        byId.set(s.userId, { userId: s.userId, name: `${s.user.firstName} ${s.user.lastName}`.trim(), role: "STUDENT", admissionNumber: s.admissionNumber });
      for (const p of employees.people)
        if (p.role !== "PARENT" && (!q || p.name.toLowerCase().includes(q))) byId.set(p.id, { userId: p.id, name: p.name, role: p.role ?? "" });
    }
    for (const k of stableKnown.known) if (!byId.has(k.userId)) byId.set(k.userId, k);
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [viaDesk, desk.matches, students.matches, employees.people, query, stableKnown]);

  const options = useMemo<Option[]>(
    () =>
      borrowers.map(b => ({
        value: b.userId,
        label: b.name,
        description: [roleLabel(b.role), b.className, b.admissionNumber].filter(Boolean).join(" · ")
      })),
    [borrowers]
  );
  const byId = useMemo(() => new Map(borrowers.map(b => [b.userId, b])), [borrowers]);
  const isLoading = viaDesk ? desk.isLoading : students.isLoading || employees.isLoading;
  /* Staff can be picked only through the borrower list or the staff lists */
  const coversStaff = viaDesk || can("users.staff.read") || can("users.teachers.read");
  return { borrowers, options, byId, isLoading, coversStaff, onSearch };
}

/* Every title, for book pickers (the staff list when allowed, else the public catalogue) */
export function useBookOptions(enabled = true) {
  const { can } = useAuth();
  const staff = can("library.books.read");
  const path = staff ? "/library/books" : "/library/catalogue";
  const q = useQuery({
    queryKey: [path, "all"],
    enabled: enabled && (staff || can("library.books.browse")),
    staleTime: 60_000,
    queryFn: async () => (await fetchAllPages<Book | CatalogueEntry>(path, {}, 1000)).rows
  });
  const books = q.data;
  const options = useMemo<Option[]>(
    () =>
      (books ?? [])
        .map(b => ({ value: b.id, label: b.title, description: [b.authors.join(", "), b.isbn].filter(Boolean).join(" · ") }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [books]
  );
  const byId = useMemo(() => new Map((books ?? []).map(b => [b.id, b])), [books]);
  /* Categories already used, for the category picker and filter */
  const categories = useMemo(
    () => [...new Set((books ?? []).map(b => b.category).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b)),
    [books]
  );
  return { books: books ?? [], options, byId, categories, isLoading: q.isLoading };
}

/* Subjects (for the book's subject and the catalogue filter) */
export function useSubjectOptions() {
  const { can } = useAuth();
  const q = useQuery({
    queryKey: ["/academics/subjects", "all"],
    enabled: can("academics.subjects.read"),
    staleTime: 5 * 60_000,
    queryFn: async () => (await fetchAllPages<{ id: string; subjectName: string; subjectCode: string }>("/academics/subjects", {}, 500)).rows
  });
  return useMemo<Option[]>(
    () => (q.data ?? []).map(s => ({ value: s.id, label: s.subjectName, description: s.subjectCode })).sort((a, b) => a.label.localeCompare(b.label)),
    [q.data]
  );
}

/* Classes (for class-specific circulation rules) */
export function useClassOptions() {
  const { can } = useAuth();
  const q = useQuery({
    queryKey: ["/academics/classes", "all"],
    enabled: can("academics.classes.read"),
    staleTime: 5 * 60_000,
    queryFn: async () => (await fetchAllPages<{ id: string; className: string; classOrder: number }>("/academics/classes", {}, 500)).rows
  });
  return useMemo<Option[]>(
    () => [...(q.data ?? [])].sort((a, b) => a.classOrder - b.classOrder).map(c => ({ value: c.id, label: c.className })),
    [q.data]
  );
}
