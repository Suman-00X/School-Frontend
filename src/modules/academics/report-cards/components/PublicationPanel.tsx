import { useState } from "react";
import { BellRing, CheckCircle2, EyeOff, Megaphone, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useApiList } from "@/common/hooks";
import { Badge, Button, Card, DataTable, EmptyState, useConfirm, useToast, type Column, Explained } from "@/common/ui";
import { formatDateTime, plural } from "@/common/utils/format";
import {
  checkIntegrity,
  notifyRevision,
  PUBLICATION_STATUS_LABELS,
  PUBLICATION_STATUS_TONES,
  publish,
  publishVersion,
  withdraw,
  type Integrity,
  type Publication,
  type Source
} from "../api/reportCards";

/* Every query this page shows that publishing changes */
const RESULT_QUERY_PREFIXES = ["/academics/exams", "/academics/assessment-schemes", "/academics/report-cards"];

/* AC-15 Publication: publish, publish a corrected version, withdraw; every version with its integrity check */
export function PublicationPanel({
  source,
  canPublish,
  sectionCount,
  versions
}: {
  source: Source;
  canPublish: boolean;
  sectionCount: number | null;
  versions: ReturnType<typeof useApiList<Publication>>;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const { readOnly } = useAcademicYear();
  const [busy, setBusy] = useState<"publish" | "version" | "withdraw" | "notify" | null>(null);
  const [checks, setChecks] = useState<Record<number, Integrity | "checking">>({});
  const rows = versions.rows ?? [];
  const current = rows.find(v => v.status === "CURRENT");
  const latest = rows[0];
  const published = !!source.publishedAt;
  const actions = canPublish && !readOnly;

  const refresh = () =>
    qc.invalidateQueries({
      predicate: q =>
        typeof q.queryKey[0] === "string" && RESULT_QUERY_PREFIXES.some(p => (q.queryKey[0] as string).startsWith(p))
    });

  /* fn(allowIncomplete): with report cards still waiting for marks the server refuses
     (RESULTS_INCOMPLETE, the sections in its details); the user may then publish anyway */
  const run = async <R extends { message: string }>(
    kind: "publish" | "version" | "withdraw",
    fn: (allowIncomplete: boolean) => Promise<R>
  ): Promise<R | undefined> => {
    setBusy(kind);
    try {
      let res: R;
      try {
        res = await fn(false);
      } catch (err) {
        if (!(isApiError(err) && err.code === "RESULTS_INCOMPLETE")) throw err;
        const sections = err.details.map(d => d.message).filter(Boolean);
        const anyway = await confirm({
          title: "Some report cards are incomplete",
          message: (
            <>
              <p style={{ marginTop: 0 }}>
                These report cards are waiting for marks. Families see "Incomplete (marks pending)", and{" "}
                {kind === "publish" ? "they are notified now" : "you can then tell the families whose cards changed"}.
              </p>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {sections.map(s => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          ),
          confirmLabel: "Publish anyway",
          cancelLabel: "Enter marks first",
          focusCancel: true
        });
        if (!anyway) return;
        res = await fn(true);
      }
      toast.success(res.message);
      return res;
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(null);
      await refresh();
    }
  };

  const doPublish = async () => {
    const ok = await confirm({
      title: `Publish ${source.name} results?`,
      message: `Students and parents${sectionCount ? ` of ${sectionCount} section${sectionCount === 1 ? "" : "s"}` : ""} are notified once and see these results. Every report card is frozen as version ${(latest?.version ?? 0) + 1}.`,
      confirmLabel: "Publish results",
      tone: "primary"
    });
    if (ok) await run("publish", allowIncomplete => publish(source, { allowIncomplete }));
  };

  const doVersion = async () => {
    const ok = await confirm({
      title: `Publish a new version of ${source.name}?`,
      message: `Today's results replace version ${current?.version ?? latest?.version ?? ""} on the portal. Earlier versions are kept for staff. Afterwards you can tell the families whose results changed.`,
      confirmLabel: "Publish new version",
      tone: "primary"
    });
    if (!ok) return;
    const res = await run("version", allowIncomplete => publishVersion(source, { allowIncomplete }));
    const affected = res?.data.affectedStudents ?? 0;
    if (res && affected > 0) await offerNotify(res.data.version, affected, res.data.changedCount ?? affected);
  };

  /* U24: a new version reaches families only when someone says so, and only those whose card changed.
     affected: students whose own marks, result or rank changed; changed: every report card that
     differs, also those where only a section-wide figure (the section average) moved */
  const offerNotify = async (version: number, affected?: number, changed?: number) => {
    const others = affected && changed && changed > affected ? changed - affected : 0;
    const ok = await confirm({
      title: affected
        ? `Notify the families of ${plural(affected, "student")}?`
        : `Notify the families whose results changed in version ${version}?`,
      message: affected
        ? `${plural(changed ?? affected, "report card")} changed in version ${version}. ${
            others
              ? `For ${plural(affected, "student")} their own marks, result or rank changed; the other ${others} changed only in section-wide figures, such as the section average, or ${others === 1 ? "is" : "are"} of students who have left.`
              : `For each of these students their own marks, result or rank changed.`
          } The students and their families get a message to look again; nobody else is told.`
        : "Only the families of students whose report card changed are told, once.",
      confirmLabel: "Notify families",
      cancelLabel: "Not now",
      tone: "primary"
    });
    if (!ok) return;
    setBusy("notify");
    try {
      const res = await notifyRevision(source, version);
      toast.success(res.message);
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(null);
      /* The row then shows the families were told */
      await versions.refetch();
    }
  };

  const doWithdraw = async () => {
    const ok = await confirm({
      title: `Withdraw ${source.name} results?`,
      message: "Results disappear from the portal; staff keep every version.",
      confirmLabel: "Withdraw results"
    });
    if (ok) await run("withdraw", () => withdraw(source));
  };

  const check = async (v: Publication) => {
    setChecks(c => ({ ...c, [v.version]: "checking" }));
    try {
      const res = await checkIntegrity(source, v.version);
      setChecks(c => ({ ...c, [v.version]: res.data }));
      if (res.data.intact) toast.success(res.message);
      else toast.error(res.message);
    } catch (err) {
      setChecks(c => {
        const next = { ...c };
        delete next[v.version];
        return next;
      });
      toast.error(isApiError(err) ? err : "Couldn't check this version");
    }
  };

  const columns: Column<Publication>[] = [
    { key: "version", header: "Version", width: 90, render: v => <strong>v{v.version}</strong> },
    {
      key: "status",
      header: "Status",
      render: v => (
        <Badge tone={PUBLICATION_STATUS_TONES[v.status]} dot>
          {PUBLICATION_STATUS_LABELS[v.status]}
        </Badge>
      )
    },
    {
      key: "publishedAt",
      header: "Published",
      render: v => (
        <div>
          <div className="nowrap">{formatDateTime(v.publishedAt)}</div>
          {v.publisher && (
            <div className="small muted">
              by {v.publisher.firstName} {v.publisher.lastName}
            </div>
          )}
        </div>
      )
    },
    { key: "reportCount", header: "Report cards", align: "right", render: v => v.reportCount },
    {
      key: "changedCount",
      header: "Changed",
      align: "right",
      render: v => (v.changedCount === null ? <span className="muted">First</span> : v.changedCount)
    },
    ...(actions && source.kind === "exam"
      ? [
          {
            key: "notify",
            header: "",
            width: 150,
            render: (v: Publication) =>
              v.status === "CURRENT" && v.version > 1 ? (
                v.familiesNotified ? (
                  <span className="small muted nowrap">Families notified</span>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<BellRing />}
                    loading={busy === "notify"}
                    disabled={!!busy}
                    onClick={() => void offerNotify(v.version)}
                  >
                    Notify families
                  </Button>
                )
              ) : null
          }
        ]
      : []),
    {
      key: "end",
      header: "Ended",
      render: v =>
        v.withdrawnAt ? (
          <span className="small nowrap">Withdrawn {formatDateTime(v.withdrawnAt)}</span>
        ) : v.supersededAt ? (
          <span className="small nowrap muted">Replaced {formatDateTime(v.supersededAt)}</span>
        ) : (
          <span className="muted">—</span>
        )
    },
    ...(canPublish
      ? [
          {
            key: "integrity",
            header: "Integrity",
            width: 210,
            render: (v: Publication) => {
              const c = checks[v.version];
              if (c && c !== "checking")
                return c.intact ? (
                  <span
                    className="row nowrap rc-intact"
                    style={{ gap: 4 }}
                    title={`All ${c.expected} report cards match their seals`}
                  >
                    <ShieldCheck size={15} /> Intact ({c.verified}/{c.expected})
                  </span>
                ) : (
                  <Explained
                    className="row nowrap rc-tampered"
                    style={{ gap: 4 }}
                    text={`${c.tampered.length} changed, ${c.missing.length} missing, ${c.unexpected.length} not part of the publication`}
                  >
                    <ShieldAlert size={15} aria-hidden /> Failed: {c.tampered.length} changed, {c.missing.length}{" "}
                    missing
                  </Explained>
                );
              return (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<ShieldCheck />}
                  loading={c === "checking"}
                  onClick={() => void check(v)}
                >
                  Check integrity
                </Button>
              );
            }
          }
        ]
      : [])
  ];

  const statusText = published
    ? `Published as version ${current?.version ?? "…"}${current ? ` on ${formatDateTime(current.publishedAt)}` : ""}. Families see these results.`
    : latest
      ? `Withdrawn: version ${latest.version} is hidden from the portal. Publishing again makes version ${latest.version + 1}.`
      : "Not published. Students and parents see nothing until you publish.";

  return (
    <div className="stack">
      <Card>
        <div className="row-between" style={{ gap: 16, flexWrap: "wrap" }}>
          <div className="row" style={{ gap: 10, minWidth: 0, flex: 1, flexWrap: "nowrap" }}>
            {published ? <CheckCircle2 className="rc-status-icon is-on" /> : <EyeOff className="rc-status-icon" />}
            <span className="rc-status-text" title={statusText}>
              {versions.isLoading ? "Loading versions…" : statusText}
            </span>
          </div>
          {actions && (
            <div className="row">
              {published ? (
                <>
                  <Button
                    icon={<EyeOff />}
                    loading={busy === "withdraw"}
                    disabled={!!busy}
                    onClick={() => void doWithdraw()}
                  >
                    Withdraw
                  </Button>
                  <Button
                    variant="primary"
                    icon={<RefreshCw />}
                    loading={busy === "version"}
                    disabled={!!busy}
                    onClick={() => void doVersion()}
                  >
                    Publish new version
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  icon={<Megaphone />}
                  loading={busy === "publish"}
                  disabled={!!busy}
                  onClick={() => void doPublish()}
                >
                  Publish results
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>
      <Card flush title="Versions" subtitle="Each publication freezes every report card; the newest is first">
        <DataTable
          columns={columns}
          rows={versions.rows}
          rowKey={v => v.id}
          loading={versions.isLoading}
          error={versions.error}
          onRetry={() => void versions.refetch()}
          empty={
            <EmptyState
              icon={<Megaphone />}
              title="Never published"
              message={`Versions appear here once ${source.name} results are published.`}
            />
          }
        />
      </Card>
    </div>
  );
}
