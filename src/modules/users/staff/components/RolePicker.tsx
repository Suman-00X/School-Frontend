import { Field } from "@/common/ui";
import { useAuth } from "@/common/auth";
import { STAFF_ROLES, STAFF_ROLE_INFO, mayKeepStaff } from "../api/staff";

/* Every staff role with a one-line description; the module manager roles read "Owner of …" */
export function RolePicker({
  value,
  onChange,
  error
}: {
  value: string;
  onChange: (role: string) => void;
  error?: string;
}) {
  /* The HR manager adds everyone but administrators, principals and HR managers */
  const { me } = useAuth();
  const roles = STAFF_ROLES.filter(r => mayKeepStaff(me?.role, r));
  return (
    <Field label="Role" required error={error} hint="An administrator can change it later, on the account's page.">
      <div className="stack-sm" role="radiogroup" aria-label="Role">
        {roles.map(r => (
          <label key={r} className="check" style={{ alignItems: "flex-start" }}>
            <input
              type="radio"
              name="role"
              value={r}
              checked={value === r}
              onChange={() => onChange(r)}
              style={{ marginTop: 2 }}
            />
            <span>
              <span style={{ fontWeight: 550 }}>{STAFF_ROLE_INFO[r].label}</span>
              <span className="small muted"> · {STAFF_ROLE_INFO[r].description}</span>
            </span>
          </label>
        ))}
      </div>
    </Field>
  );
}
