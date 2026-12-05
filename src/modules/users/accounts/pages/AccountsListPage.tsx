import { useState } from "react";
import { RotateCcw, Users } from "lucide-react";
import { ROLES, type Account } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiList, useApiMutation, useListParams } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Page,
  PageHeader,
  PersonCell,
  RoleBadge,
  Select,
  StatusBadge,
  roleLabel,
  useToast,
  type Column
} from "@/common/ui";
import { formatDateTime, fullName, relativeTime } from "@/common/utils/format";
import { InviteButton } from "@/modules/auth";
import { hasPassword } from "@/modules/users/shared";
import { restoreAccount } from "../api/accounts";

/* "Deactivated" (INACTIVE) lists the accounts that were deactivated, each with Restore */
const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Deactivated" },
  { value: "BLOCKED", label: "Blocked" }
];

/* AD-06 · User accounts (the module's activity log is its own header tab) */
export default function AccountsListPage() {
  return (
    <Page>
      <PageHeader title="Accounts" subtitle="Every sign-in account in the school, whatever its role." />
      <AccountsTable />
    </Page>
  );
}

function AccountsTable() {
  const { can } = useAuth();
  const { params, setParam, setPage } = useListParams({ role: "", status: "", sort: "" });
  const list = useApiList<Account>("/users", params);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  /* Names of everyone selected, across pages, for the "Not invited" table */
  const [names, setNames] = useState<Record<string, string>>({});
  const deactivated = params.status === "INACTIVE";
  const canInvite = can("auth.credentials.invite") && !deactivated;
  const toast = useToast();
  const restore = useApiMutation(restoreAccount, { invalidate: ["/users"] });
  const [restoring, setRestoring] = useState<string | null>(null);
  const select = (next: Set<string>) => {
    setSelected(next);
    const picked = (list.rows ?? []).filter(a => next.has(a.id));
    setNames(n => ({ ...n, ...Object.fromEntries(picked.map(a => [a.id, fullName(a)])) }));
  };

  const columns: Column<Account>[] = [
    {
      key: "name",
      sortKey: "name",
      header: "Name",
      render: a => <PersonCell name={fullName(a)} sub={a.phone ?? undefined} />
    },
    { key: "email", sortKey: "email", header: "Email" },
    { key: "role", sortKey: "role", header: "Role", render: a => <RoleBadge role={a.role} /> },
    { key: "status", sortKey: "status", header: "Status", render: a => <StatusBadge status={a.status} /> },
    {
      key: "lastLoginAt",
      header: "Last sign-in",
      render: a =>
        a.lastLoginAt ? (
          <span title={formatDateTime(a.lastLoginAt)} className="nowrap">
            {relativeTime(a.lastLoginAt)}
          </span>
        ) : (
          <span className="muted">Never</span>
        )
    },
    deactivated
      ? {
          key: "updatedAt",
          header: "Deactivated",
          render: a =>
            a.updatedAt ? (
              <span className="nowrap">{formatDateTime(a.updatedAt)}</span>
            ) : (
              <span className="muted">—</span>
            )
        }
      : {
          key: "passwordChangedAt",
          header: "Password set",
          render: a => (hasPassword(a) ? <Badge tone="success">Yes</Badge> : <Badge>No</Badge>)
        },
    ...(deactivated && can("users.accounts.restore")
      ? ([
          {
            key: "restore",
            header: "",
            align: "right",
            render: a => (
              <div className="row-actions" onClick={e => e.stopPropagation()}>
                <Button
                  size="sm"
                  icon={<RotateCcw />}
                  loading={restoring === a.id}
                  onClick={() => {
                    setRestoring(a.id);
                    restore.mutate(a.id, {
                      onSuccess: res => toast.success(res.message),
                      onError: e => toast.error(e),
                      onSettled: () => setRestoring(null)
                    });
                  }}
                >
                  Restore
                </Button>
              </div>
            )
          }
        ] satisfies Column<Account>[])
      : [])
  ];

  return (
    <Card flush>
      <div className="filter-bar">
        <Select
          label="Role"
          className="select-sm"
          value={params.role}
          onChange={e => setParam("role", e.target.value)}
          placeholder="All roles"
          options={ROLES.map(r => ({ value: r, label: roleLabel(r) }))}
        />
        <Select
          label="Status"
          className="select-sm"
          value={params.status}
          onChange={e => setParam("status", e.target.value)}
          placeholder="Any status"
          options={STATUS_OPTIONS}
        />
      </div>
      <DataTable
        columns={columns}
        rows={list.rows}
        rowKey={a => a.id}
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        meta={list.meta}
        onPageChange={setPage}
        sort={params.sort}
        onSortChange={s => setParam("sort", s)}
        rowHref={a => `/users/${a.id}`}
        selection={canInvite ? { selected, onChange: select } : undefined}
        bulkActions={
          <InviteButton
            size="sm"
            variant="primary"
            userIds={[...selected]}
            names={names}
            onDone={() => setSelected(new Set())}
          />
        }
        empty={
          deactivated ? (
            <EmptyState
              icon={<Users />}
              title="No deactivated accounts"
              message="Accounts deactivated from their page are listed here, to restore one."
            />
          ) : (
            <EmptyState icon={<Users />} title="No accounts match these filters." />
          )
        }
      />
    </Card>
  );
}
