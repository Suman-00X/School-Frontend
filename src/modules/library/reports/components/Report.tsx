import { useState, type ReactNode } from "react";
import { FileDown } from "lucide-react";
import { api, isApiError, type Query } from "@/common/api";
import { useApiList, useListParams, useMoney } from "@/common/hooks";
import { Button, Card, ErrorState, Select, TextInput, roleLabel, useToast } from "@/common/ui";
import { addDays } from "@/common/utils/dates";
import { todayIso } from "@/common/utils/format";
import { BORROWER_ROLES, isWhole } from "../../shared/utils/labels";
import { PAGED, PERIOD, startOfMonth, startOfYear, type ReportId } from "../utils/reports";
import { ReportBody } from "./ReportBody";

/* One report: its parameters, exports and body */
export function Report({ id, about }: { id: ReportId; about: string }) {
  const toast = useToast();
  const money = useMoney();
  const defaults = {
    from: id === "acquisitions" ? startOfYear() : id === "most-borrowed" ? addDays(todayIso(), -90) : startOfMonth(),
    to: todayIso(),
    since: addDays(todayIso(), -90),
    role: "",
    /* "Top N": sent as the API's limit, but not named limit in the URL (that is the page size) */
    top: "20"
  };
  const { params, setParam, setPage } = useListParams(defaults, { limit: 50 });
  const [exporting, setExporting] = useState<"csv" | "xlsx" | null>(null);

  /* The parameters this report takes, checked before the call */
  const query: Query = {};
  const errors: Record<string, string> = {};
  if (PERIOD.has(id)) {
    query.from = params.from;
    query.to = params.to;
    if (!params.from) errors.from = "Pick a start date";
    if (!params.to) errors.to = "Pick an end date";
    else if (params.from && params.to < params.from) errors.to = "must be on or after the start";
  }
  if (id === "most-borrowed") {
    if (!isWhole(params.top) || Number(params.top) < 1 || Number(params.top) > 100) errors.top = "1 to 100";
    query.limit = params.top;
  }
  if (id === "inactive-borrowers") {
    query.since = params.since;
    if (params.role) query.role = params.role;
    if (!params.since) errors.since = "Pick a date";
  }
  /* Lists that grow with the school come a page at a time (the figures above cover them all) */
  const paged = PAGED.has(id);
  const valid = !Object.keys(errors).length;
  const path = `/library/reports/${id}`;
  const q = useApiList<unknown>(path, paged ? { ...query, page: params.page, limit: params.limit } : query, {
    enabled: valid
  });
  /* The server's own field errors (e.g. to before from) next to the field */
  const serverField = isApiError(q.error) && q.error.isValidation ? q.error.fieldErrors() : {};
  const fieldError = (k: string) => errors[k] ?? serverField[k];

  const download = async (format: "csv" | "xlsx") => {
    setExporting(format);
    try {
      await api.download(path, { ...query, format }, `library-${id}.${format}`);
    } catch (err) {
      toast.error(err);
    } finally {
      setExporting(null);
    }
  };

  const bar: ReactNode[] = [];
  if (PERIOD.has(id))
    bar.push(
      <TextInput
        key="from"
        label="From"
        type="date"
        className="input-sm"
        value={params.from}
        max={params.to || undefined}
        onChange={e => setParam("from", e.target.value)}
        error={fieldError("from")}
      />,
      <TextInput
        key="to"
        label="To"
        type="date"
        className="input-sm"
        value={params.to}
        min={params.from || undefined}
        onChange={e => setParam("to", e.target.value)}
        error={fieldError("to")}
      />
    );
  if (id === "most-borrowed")
    bar.push(
      <Select
        key="top"
        label="Show"
        className="select-sm"
        value={params.top}
        onChange={e => setParam("top", e.target.value)}
        options={["10", "20", "50", "100"].map(n => ({ value: n, label: `Top ${n}` }))}
        error={errors.top ?? serverField.limit}
      />
    );
  if (id === "inactive-borrowers")
    bar.push(
      <TextInput
        key="since"
        label="No loan since"
        type="date"
        className="input-sm"
        value={params.since}
        max={todayIso()}
        onChange={e => setParam("since", e.target.value)}
        error={fieldError("since")}
      />,
      <Select
        key="role"
        label="Who"
        className="select-sm"
        value={params.role}
        onChange={e => setParam("role", e.target.value)}
        placeholder="Every borrower"
        options={BORROWER_ROLES.map(r => ({ value: r, label: roleLabel(r) }))}
        error={fieldError("role")}
      />
    );

  const data = q.rows as never;
  const pager = paged ? { meta: q.meta, onPageChange: setPage } : {};
  return (
    <div className="stack">
      <div className="lib-intro">
        <p className="muted" title={about}>
          {about}
        </p>
        <div className="row lib-intro-actions">
          <Button
            icon={<FileDown />}
            onClick={() => void download("csv")}
            loading={exporting === "csv"}
            disabled={!valid}
          >
            Export CSV
          </Button>
          <Button
            icon={<FileDown />}
            onClick={() => void download("xlsx")}
            loading={exporting === "xlsx"}
            disabled={!valid}
          >
            Export Excel
          </Button>
        </div>
      </div>
      <Card flush>
        {bar.length > 0 && <div className="lib-params lib-params-bar">{bar}</div>}
        <div style={{ padding: 14 }} className="stack">
          {q.error && !Object.keys(serverField).length ? (
            <ErrorState error={q.error} onRetry={() => void q.refetch()} />
          ) : (
            <ReportBody id={id} data={data} loading={valid && q.isLoading} money={money} pager={pager} />
          )}
        </div>
      </Card>
    </div>
  );
}
