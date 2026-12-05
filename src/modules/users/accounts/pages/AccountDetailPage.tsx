import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AtSign, ExternalLink, Mail, Pencil, Phone, RotateCcw, ShieldPlus, UserCog, UserX } from "lucide-react";
import { EMPLOYEE_ROLES, isApiError, type Account } from "@/common/api";
import { useAuth } from "@/common/auth";
import { ActivityLog } from "@/common/components/activity-log";
import { useApiMutation, useForm } from "@/common/hooks";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  DescriptionList,
  Drawer,
  ErrorState,
  Page,
  RoleBadge,
  Select,
  SkeletonBlock,
  TextInput,
  StatusBadge,
  useConfirm,
  useTabParam,
  useToast,
  roleLabel
} from "@/common/ui";
import { enumLabel, formatDate, formatDateTime, fullName } from "@/common/utils/format";
import { DrillHeader } from "@/common/layout/ShellHeader";
import { InviteButton, SignInMethodsCard, SlipsButton } from "@/modules/auth";
import {
  DrillName,
  hasPassword,
  passwordSetText,
  EffectiveAccess,
  PERSON_TEXT_KEYS,
  RecordHeader,
  PersonFields,
  patchFrom,
  personFromAccount,
  USERNAME_HINT,
  USERNAME_PATTERN,
  validatePerson
} from "@/modules/users/shared";
import { changeRole, deactivateAccount, restoreAccount, updateAccount, useAccount, useRoleProfile, type NewRole } from "../api/accounts";

/* AD-06 · One user account: Account, Access and Activity tabs in the drill-in header */
export default function AccountDetailPage() {
  const { userId = "" } = useParams();
  const { can, session } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const account = useAccount(userId);
  const [editing, setEditing] = useState(false);
  const [changingRole, setChangingRole] = useState(false);

  const a = account.data;
  /* A deactivated account is read-only here until it is restored */
  const removed = a?.isActive === false;
  /* Operator roles go to employees only; students and parents hold just their built-in role */
  const holdsAccess = !a || EMPLOYEE_ROLES.includes(a.role);
  const tabs = [
    { id: "account", label: "Account" },
    { id: "access", label: "Access", hidden: !can("administration.access.read") || !holdsAccess },
    { id: "activity", label: "Activity", hidden: !can("administration.auditLogs.read") }
  ];
  const [tab, setTab] = useTabParam(tabs);

  const qc = useQueryClient();
  /* Invalidated by hand after leaving: refetching this page's account would only 404 */
  const deactivate = useApiMutation(() => deactivateAccount(userId));
  const restore = useApiMutation(() => restoreAccount(userId), { invalidate: ["/users"] });

  const name = a ? fullName(a) : "";
  const isSelf = session?.user.id === userId;
  /* The drill-in header is there from the first frame; only its title waits for the record */
  const header = <DrillHeader back="/users" backLabel="Back to accounts" title={<DrillName name={name} />} tabs={tabs} value={tab} onChange={setTab} />;

  if (account.error || (!account.isLoading && !a))
    return (
      <Page>
        {header}
        <ErrorState error={account.error} onRetry={() => void account.refetch()} />
      </Page>
    );

  const onDeactivate = async () => {
    const ok = await confirm({
      title: `Deactivate ${name}?`,
      message: "They are signed out at once and can no longer sign in.",
      confirmLabel: "Deactivate"
    });
    if (!ok) return;
    try {
      const res = await deactivate.mutateAsync(undefined);
      toast.success(res.message || `${name} deactivated`);
      navigate("/users");
      qc.removeQueries({ queryKey: [`/users/${userId}`] });
      void qc.invalidateQueries({ predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("/users") });
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <Page>
      {header}
      <RecordHeader
        loading={!a}
        name={name}
        facts={
          a && (
            <>
              <RoleBadge role={a.role} />
              <StatusBadge status={a.status} />
            </>
          )
        }
        contact={
          a && (
            <>
              {a.email && (
                <span className="row" style={{ gap: 4 }}>
                  <Mail size={14} /> {a.email}
                </span>
              )}
              {a.username && (
                <span className="row mono" style={{ gap: 4 }} title="Username">
                  <AtSign size={14} /> {a.username}
                </span>
              )}
              {a.phone && (
                <span className="row" style={{ gap: 4 }}>
                  <Phone size={14} /> {a.phone}
                </span>
              )}
            </>
          )
        }
        actions={
          removed ? (
            can("users.accounts.restore") && (
              <Button
                variant="primary"
                icon={<RotateCcw />}
                loading={restore.isPending}
                onClick={() =>
                  restore.mutate(undefined, {
                    onSuccess: res => toast.success(res.message),
                    onError: e => toast.error(e)
                  })
                }
              >
                Restore account
              </Button>
            )
          ) : (
          <>
            <InviteButton userIds={[userId]} names={{ [userId]: name }} disabled={!a} />
            {/* AUD-013: students and parents without email get a printed slip instead */}
            {a && FAMILY_ROLES.includes(a.role) && <SlipsButton userIds={[userId]} />}
            {can("users.accounts.update") && (
              <Button icon={<Pencil />} disabled={!a} onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
            {/* Employees only: students and parents keep their role; nobody changes their own */}
            {can("users.accounts.changeRole") && !isSelf && a && EMPLOYEE_ROLES.includes(a.role) && (
              <Button icon={<UserCog />} onClick={() => setChangingRole(true)}>
                Change role
              </Button>
            )}
            {can("users.accounts.deactivate") && !isSelf && (
              <Button variant="danger" icon={<UserX />} disabled={!a} loading={deactivate.isPending} onClick={() => void onDeactivate()}>
                Deactivate
              </Button>
            )}
          </>
          )
        }
      />
      {removed && (
        <Alert tone="warning" title="This account is deactivated">
          {a.firstName} can't sign in. Restoring the account brings back the same sign-in, profile and history.
        </Alert>
      )}
      {!a ? (
        <SkeletonBlock lines={8} />
      ) : (
        <>
          {tab === "account" && <AccountTab account={a} />}
          {tab === "access" && (
            <EffectiveAccess
              userId={a.id}
              actions={
                /* The administrator already holds everything */
                can("administration.access.manage") && a.role !== "ADMIN" && (
                  <ButtonLink size="sm" icon={<ShieldPlus />} to={`/administration/access/assignments?userId=${a.id}&add=operator`}>
                    Add operator role
                  </ButtonLink>
                )
              }
            />
          )}
          {tab === "activity" && <ActivityLog basePath="/administration/audit-logs" fixed={{ userId: a.id }} compact title={`What ${a.firstName} did`} />}
          <EditAccountDrawer account={a} open={editing} onClose={() => setEditing(false)} />
          {changingRole && <ChangeRoleDrawer account={a} onClose={() => setChangingRole(false)} />}
        </>
      )}
    </Page>
  );
}

const FAMILY_ROLES = ["STUDENT", "PARENT"];

function AccountTab({ account: a }: { account: Account }) {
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
              { label: "Username", value: a.username ? <span className="mono">{a.username}</span> : <span className="muted">None</span> },
              { label: "Last sign-in", value: a.lastLoginAt ? formatDateTime(a.lastLoginAt) : <span className="muted">Never</span> },
              {
                label: "Password set",
                value: hasPassword(a) ? (
                  passwordSetText(a, "", formatDateTime)
                ) : (
                  <span className="muted">{FAMILY_ROLES.includes(a.role) ? "Not yet: send an invitation or print a slip" : "Not yet: send an invitation"}</span>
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
            <span className="muted">Open the {profile.kind}'s profile from the {profile.kind === "student" ? "Students" : "Parents"} list.</span>
          ) : (
            <span className="muted">You can't open this person's profile.</span>
          )}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* An employee's role (ADMIN). The server checks the rules (a teacher hands over their classes
   first) and says what happened to the profile. */
function ChangeRoleDrawer({ account, onClose }: { account: Account; onClose: () => void }) {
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
          {fromTeacher && <li>A teacher must hand over their class, deputy and subject duties first. Their teaching history stays as it was.</li>}
          {toTeacher && <li>A teacher profile is created from their employment details; their staff record and documents stay.</li>}
          {!fromTeacher && !toTeacher && role && <li>Their staff profile stays as it is.</li>}
          <li>Operator roles and module ownership they hold are not changed; review them on the Access tab.</li>
        </ul>
      </div>
    </Drawer>
  );
}

/* Name, email, username, mobile number and the rest of the person fields (ADMIN). Students and
   parents may have no email (AUD-013): theirs, the phone and the username can be cleared. */
function EditAccountDrawer({ account, open, onClose }: { account: Account; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const family = FAMILY_ROLES.includes(account.role);
  const original = { ...personFromAccount(account), username: account.username ?? "" };
  const form = useForm(original);
  const save = useApiMutation((body: Record<string, string | null>) => updateAccount(account.id, body, account.updatedAt), {
    invalidate: ["/users", "/auth/sign-in-methods"]
  });
  const emailChanged = form.values.email.trim().toLowerCase() !== (account.email ?? "").toLowerCase();

  const close = () => {
    form.reset(original);
    onClose();
  };

  const submit = async () => {
    const values = { ...form.values, username: form.values.username.trim().toLowerCase() };
    const invalid: Record<string, string> = validatePerson(values, family ? (account.role === "PARENT" ? "emailOrPhone" : "none") : "email");
    if (values.username && !USERNAME_PATTERN.test(values.username)) invalid.username = `must be ${USERNAME_HINT}, starting with a letter or digit`;
    /* Cleared with null: the phone and username of anyone, the email of a student or parent */
    const clearable = ["phone", "username", ...(family ? ["email"] : [])];
    const { body, errors } = patchFrom(original, values, [...PERSON_TEXT_KEYS, ...clearable]);
    if (Object.keys(invalid).length || Object.keys(errors).length) {
      form.setErrors({ ...errors, ...invalid });
      return;
    }
    if (!Object.keys(body).length) return close();
    const nulled = Object.fromEntries(Object.entries(body).map(([k, v]) => [k, v === "" && clearable.includes(k) ? null : v]));
    try {
      const res = await save.mutateAsync(nulled);
      toast.success(res.message);
      onClose();
    } catch (e) {
      form.setServerErrors(e);
      /* 409: the email or username belongs to another account, or (PARENT_PHONE_TAKEN) another parent has the number */
      if (isApiError(e) && e.status === 409 && e.code !== "VERSION_CONFLICT") {
        const field = e.details.find(d => d.field)?.field ?? (/username/i.test(e.message) ? "username" : "email");
        form.setErrors({ [field]: e.message });
      }
    }
  };

  return (
    <Drawer
      open={open}
      onClose={close}
      title={`Edit ${fullName(account)}`}
      subtitle="Personal details and sign-in names on the account"
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => void submit()}>
            Save
          </Button>
        </>
      }
    >
      <form
        noValidate
        className="stack"
        onSubmit={e => {
          e.preventDefault();
          void submit();
        }}
      >
        {/* The email warning is the email field's hint (its line is reserved), not a banner that pushes the form down */}
        <PersonFields
          form={form}
          contact={family ? (account.role === "PARENT" ? "emailOrPhone" : "none") : "email"}
          emailHint={emailChanged && account.email ? "Saving a new email signs them out everywhere" : undefined}
        />
        <div className="form-grid">
          <TextInput
            label="Username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={40}
            className="mono"
            hint={family ? `Signs in with a password, no email needed · ${USERNAME_HINT}` : USERNAME_HINT}
            {...form.text("username")}
          />
        </div>
        <div className="small muted">
          Changing the email signs this person out everywhere, cancels their open links and tells the old address.
          {family && " A student or parent can sign in with a code sent to an Indian mobile number."}
        </div>
      </form>
    </Drawer>
  );
}
