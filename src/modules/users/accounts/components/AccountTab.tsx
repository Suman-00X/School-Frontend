import { ExternalLink } from "lucide-react";
import type { Account } from "@/common/api";
import { useAuth } from "@/common/auth";
import { ButtonLink, Card, DescriptionList, RoleBadge, StatusBadge } from "@/common/ui";
import { enumLabel, formatDate, formatDateTime } from "@/common/utils/format";
import { SignInMethodsCard } from "@/modules/auth";
import { hasPassword, passwordSetText } from "@/modules/users/shared";
import { useRoleProfile } from "../api/accounts";
import { FAMILY_ROLES } from "../utils/roles";

/* AD-06 · Account tab: personal details, sign-in and a link to the person's profile */
export function AccountTab({ account: a }: { account: Account }) {
  const { can } = useAuth();
  const profile = useRoleProfile(a);
  const label = profile.kind === "teacher" ? "Teacher profile" : profile.kind === "staff" ? "Staff profile" : null;
  return (
    <div className="grid-2">
      <Card title="Personal details">
        <DescriptionList
          items={[
            { label: "First name", value: a.firstName },
            { label: "Middle name", value: a.middleName },
            { label: "Last name", value: a.lastName },
            { label: "Email", value: a.email },
            { label: "Phone", value: a.phone },
            { label: "Gender", value: enumLabel(a.gender) },
            { label: "Date of birth", value: formatDate(a.dob) },
            { label: "Address", value: a.address, wide: true }
          ]}
        />
      </Card>
      <div className="stack">
        <Card title="Sign-in">
          <DescriptionList
            items={[
              { label: "Status", value: <StatusBadge status={a.status} /> },
              { label: "Role", value: <RoleBadge role={a.role} /> },
              {
                label: "Username",
                value: a.username ? <span className="mono">{a.username}</span> : <span className="muted">None</span>
              },
              {
                label: "Last sign-in",
                value: a.lastLoginAt ? formatDateTime(a.lastLoginAt) : <span className="muted">Never</span>
              },
              {
                label: "Password set",
                value: hasPassword(a) ? (
                  passwordSetText(a, "", formatDateTime)
                ) : (
                  <span className="muted">
                    {FAMILY_ROLES.includes(a.role)
                      ? "Not yet: send an invitation or print a slip"
                      : "Not yet: send an invitation"}
                  </span>
                )
              },
              { label: "Created", value: formatDateTime(a.createdAt) }
            ]}
          />
        </Card>
        {/* AUD-013: which ways work (email, username, mobile code), and why a student's are off */}
        {can("auth.credentials.invite") && <SignInMethodsCard userId={a.id} />}
        <Card title="Profile">
          {/* One line high whether it is looking up, found or not found */}
          <div className="row" style={{ minHeight: 36 }}>
            {profile.to ? (
              <ButtonLink to={profile.to} icon={<ExternalLink />}>
                Open {label?.toLowerCase()}
                {profile.code ? ` (${profile.code})` : ""}
              </ButtonLink>
            ) : profile.isLoading ? (
              <span className="muted">Looking up the profile…</span>
            ) : profile.searchable ? (
              <span className="muted">No {label?.toLowerCase()} found for this account.</span>
            ) : profile.kind === "student" || profile.kind === "parent" ? (
              <span className="muted">
                Open the {profile.kind}'s profile from the {profile.kind === "student" ? "Students" : "Parents"} list.
              </span>
            ) : (
              <span className="muted">You can't open this person's profile.</span>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
