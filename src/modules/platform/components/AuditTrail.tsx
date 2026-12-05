import { useState } from "react";
import { Badge, DataTable, EmptyState, Select, type Column } from "@/common/ui";
import { describeUserAgent, formatDateTime } from "@/common/utils/format";
import { useAuditLog, type AuditEntry, type AuditFilters } from "../api/schools";

/* What each action is called in the console */
const ACTION_LABELS: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.login.failed": "Sign-in failed",
  "auth.locked": "Sign-in locked",
  "auth.logout": "Signed out",
  "auth.totp.enrol": "Set up an authenticator app",
  "auth.recovery-codes.regenerate": "New recovery codes",
  "school.create": "Onboarded the school",
  "school.update": "Changed the number of students",
  "school.modules": "Changed modules",
  "school.admin.invite": "Sent an administrator invitation",
  "school.suspend": "Suspended the school",
  "school.resume": "Resumed the school",
  "school.export.request": "Asked for an export",
  "school.export.ready": "Export made",
  "school.export.download": "Download link issued",
  "school.export.expire": "Export removed (expired)",
  "school.delete.request": "Confirmed the deletion",
  "school.delete.cancel": "Cancelled the deletion",
  "school.delete": "Deleted the school",
  "school.recode": "Changed the school code",
  "system-admin.create": "System admin created",
  "system-admin.password": "System admin password set",
  "system-admin.reset-2fa": "System admin authenticator reset",
  "system-admin.disable": "System admin disabled"
};

const FAMILIES = [
  { value: "auth.", label: "Sign-ins" },
  { value: "school.", label: "School changes" },
  { value: "school.export.", label: "Exports" },
  { value: "school.delete", label: "Deletions" },
  { value: "system-admin.", label: "System admins" }
];

const actionLabel = (action: string) => ACTION_LABELS[action] ?? action;

/* A short reading of an entry's details (no secrets are ever in them) */
function describe(entry: AuditEntry): string {
  const d = entry.details ?? {};
  const parts: string[] = [];
  const add = (label: string, value: unknown) => {
    if (value === undefined || value === null || value === "") return;
    parts.push(`${label}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`);
  };
  if (entry.action === "school.recode") add("code", `${String(d.from)} → ${String(d.to)}`);
  else {
    add("reason", d.reason);
    add("step", d.step);
    add("email", d.email);
    add("due", d.dueAt ? formatDateTime(String(d.dueAt)) : undefined);
    add("override", d.exportOverridden ? (d.overrideReason ?? "yes") : undefined);
    add("from", d.from);
    add("to", d.to);
    add("sessions ended", d.sessionsEnded);
    add("second factor", d.secondFactor);
    add("files removed", d.filesRemoved);
  }
  return parts.join(" · ");
}

/* The platform audit trail, newest first: everyone's, or one school's */
export function AuditTrail({ schoolId, limit = 20 }: { schoolId?: string; limit?: number }) {
  const [family, setFamily] = useState("");
  const [outcome, setOutcome] = useState("");
  const [page, setPage] = useState(1);
  const log = useAuditLog({
    ...(schoolId && { schoolId }),
    ...(family && { action: family }),
    ...(outcome && { outcome: outcome as AuditFilters["outcome"] }),
    page,
    limit
  });

  const columns: Column<AuditEntry>[] = [
    { key: "when", header: "When", width: 170, render: e => formatDateTime(e.occurredAt) },
    {
      key: "action",
      header: "What",
      primary: true,
      render: e => (
        <span className="school-cell">
          <span className="inline-icon">
            {actionLabel(e.action)} {e.outcome === "FAILURE" && <Badge tone="danger">Failed</Badge>}
          </span>
          {describe(e) && <span className="audit-details">{describe(e)}</span>}
        </span>
      )
    },
    {
      key: "who",
      header: "Who",
      render: e => (
        <span className="school-cell">
          <span>
            {e.actor.label ??
              (e.actor.type === "ANONYMOUS" ? "Unknown" : e.actor.type === "SYSTEM" ? "The platform" : "—")}
          </span>
          {e.actor.type === "CLI" && <span className="small muted">Command line</span>}
        </span>
      )
    },
    ...(schoolId
      ? []
      : [
          {
            key: "school",
            header: "School",
            width: 110,
            render: (e: AuditEntry) => <span className="mono">{e.school?.code ?? "—"}</span>
          }
        ]),
    {
      key: "from",
      header: "From",
      hideOnPhone: true,
      render: e => (
        <span className="school-cell">
          <span className="mono small">{e.ipAddress ?? "—"}</span>
          {e.userAgent && <span className="small muted">{describeUserAgent(e.userAgent)}</span>}
        </span>
      )
    }
  ];

  return (
    <div className="stack-sm">
      <div className="platform-filters">
        <Select
          aria-label="Kind of action"
          placeholder="Every action"
          options={FAMILIES}
          value={family}
          onChange={e => {
            setFamily(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Outcome"
          placeholder="Any outcome"
          options={[
            { value: "SUCCESS", label: "Succeeded" },
            { value: "FAILURE", label: "Failed" }
          ]}
          value={outcome}
          onChange={e => {
            setOutcome(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <DataTable
        columns={columns}
        rows={log.data?.rows}
        rowKey={e => e.id}
        loading={log.isPending}
        error={log.error}
        onRetry={() => void log.refetch()}
        meta={log.data?.meta}
        onPageChange={setPage}
        empty={<EmptyState title="Nothing recorded yet" message="Sign-ins and changes to schools appear here." />}
      />
    </div>
  );
}
