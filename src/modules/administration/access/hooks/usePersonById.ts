import { useMemo } from "react";
import { useEmployees, type Person } from "../api/people";

/* The person a resolved id stands for (from the employee lists or known people) */
export function usePersonById(id: string | null | undefined, known: Person[] = []) {
  const { people } = useEmployees();
  return useMemo<Person | null>(() => {
    if (!id) return null;
    return people.find(p => p.id === id) ?? known.find(p => p.id === id) ?? { id, name: `User ${id.slice(0, 8)}…` };
  }, [id, people, known]);
}
