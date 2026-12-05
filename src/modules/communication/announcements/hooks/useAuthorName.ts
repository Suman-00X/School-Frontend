import { useMemo } from "react";
import { useAuth } from "@/common/auth";
import { useEmployees } from "@/modules/administration";

/* The author's name: "You", a staff member or teacher the viewer can list, else nothing */
export function useAuthorName() {
  const { me } = useAuth();
  const { people } = useEmployees();
  const byId = useMemo(() => new Map(people.map(p => [p.id, p.name])), [people]);
  return (userId: string) => (userId === me?.account.id ? "You" : (byId.get(userId) ?? null));
}
