import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AtSign, Mail, Pencil, Phone, RotateCcw, ShieldPlus, UserCog, UserX } from "lucide-react";
import { EMPLOYEE_ROLES, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { ActivityLog } from "@/common/components/activity-log";
import { useApiMutation } from "@/common/hooks";
import {
  Alert,
  Button,
  ButtonLink,
  ErrorState,
  Page,
  RoleBadge,
  SkeletonBlock,
  StatusBadge,
  useConfirm,
  useTabParam,
  useToast,
  Explained
} from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { DrillHeader } from "@/common/layout/ShellHeader";
import { InviteButton, SlipsButton } from "@/modules/auth";
import { DrillName, EffectiveAccess, RecordHeader } from "@/modules/users/shared";
import { deactivateAccount, restoreAccount, useAccount } from "../api/accounts";
import { AccountTab } from "../components/AccountTab";
import { ChangeRoleDrawer } from "../components/ChangeRoleDrawer";
import { EditAccountDrawer } from "../components/EditAccountDrawer";
import { FAMILY_ROLES } from "../utils/roles";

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
  const header = (
    <DrillHeader
      back="/users"
      backLabel="Back to accounts"
      title={<DrillName name={name} />}
      tabs={tabs}
      value={tab}
      onChange={setTab}
    />
  );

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
      qc.removeQueries({ queryKey: [`/users/${segment(userId)}`] });
      void qc.invalidateQueries({
        predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("/users")
      });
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
                <Explained className="row mono" style={{ gap: 4 }} text="Username">
                  <AtSign size={14} aria-hidden /> {a.username}
                </Explained>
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
                <Button
                  variant="danger"
                  icon={<UserX />}
                  disabled={!a}
                  loading={deactivate.isPending}
                  onClick={() => void onDeactivate()}
                >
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
                can("administration.access.manage") &&
                a.role !== "ADMIN" && (
                  <ButtonLink
                    size="sm"
                    icon={<ShieldPlus />}
                    to={`/administration/access/assignments?userId=${a.id}&add=operator`}
                  >
                    Add operator role
                  </ButtonLink>
                )
              }
            />
          )}
          {tab === "activity" && (
            <ActivityLog
              basePath="/administration/audit-logs"
              fixed={{ userId: a.id }}
              compact
              title={`What ${a.firstName} did`}
            />
          )}
          <EditAccountDrawer account={a} open={editing} onClose={() => setEditing(false)} />
          {changingRole && <ChangeRoleDrawer account={a} onClose={() => setChangingRole(false)} />}
        </>
      )}
    </Page>
  );
}
