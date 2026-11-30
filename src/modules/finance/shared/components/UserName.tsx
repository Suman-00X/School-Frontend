import { useAuth } from "@/common/auth";
import { usePersonById } from "@/modules/administration";

/* Who did something (receivedBy, assignedBy, grantedBy, updatedBy are user ids). The API sends
   the name alongside (receivedByName…); without one: "You", the employee's name when the person
   may list staff and teachers, else a dash with the id on hover */
export function UserName({ id, name }: { id: string | null | undefined; name?: string | null }) {
  const { me } = useAuth();
  const person = usePersonById(name ? null : id);
  if (!id) return <span className="muted">—</span>;
  if (name) return <>{name}</>;
  if (id === me?.account.id) return <>You</>;
  if (person && !person.name.startsWith("User ")) return <>{person.name}</>;
  return (
    <span className="muted" title={`User ${id}`}>
      Staff member
    </span>
  );
}
