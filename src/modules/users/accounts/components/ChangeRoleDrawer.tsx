import { useState } from "react";
import { EMPLOYEE_ROLES, isApiError, type Account } from "@/common/api";
import { useApiMutation } from "@/common/hooks";
import { Button, Drawer, Select, roleLabel, useToast } from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { changeRole, type NewRole } from "../api/accounts";

/* An employee's role (ADMIN). The server checks the rules (a teacher hands over their classes
   first) and says what happened to the profile. */
export function ChangeRoleDrawer({ account, onClose }: { account: Account; onClose: () => void }) {
  const toast = useToast();
  const [role, setRole] = useState("");
  const [error, setError] = useState<string | null>(null);
  const save = useApiMutation(changeRole, { invalidate: ["/users", "/administration/access"] });
  const toTeacher = role === "TEACHER";
  const fromTeacher = account.role === "TEACHER";

  const submit = () => {
    if (!role) return setError("Choose the new role");
    setError(null);
    save.mutate(
      { userId: account.id, role: role as NewRole },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: e => setError(isApiError(e) ? e.message : String(e))
      }
    );
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={`Change ${fullName(account)}'s role`}
      subtitle={<>Now {roleLabel(account.role)}</>}
      footerStatus={error}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            Change role
          </Button>
        </>
      }
    >
      <div className="stack">
        <Select
          label="New role"
          required
          value={role}
          placeholder="Choose a role"
          options={EMPLOYEE_ROLES.filter(r => r !== account.role).map(r => ({ value: r, label: roleLabel(r) }))}
          onChange={e => setRole(e.target.value)}
        />
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
          <li>They are signed out of every device; their next sign-in has the new role's access.</li>
          {fromTeacher && (
            <li>
              A teacher must hand over their class, deputy and subject duties first. Their teaching history stays as it
              was.
            </li>
          )}
          {toTeacher && (
            <li>A teacher profile is created from their employment details; their staff record and documents stay.</li>
          )}
          {!fromTeacher && !toTeacher && role && <li>Their staff profile stays as it is.</li>}
          <li>Operator roles and module ownership they hold are not changed; review them on the Access tab.</li>
        </ul>
      </div>
    </Drawer>
  );
}
