import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/common/api";
import { useApiList, useListParams } from "@/common/hooks";
import { Card, DataTable, PageHeader, Pagination, Select, type Column, Explained } from "@/common/ui";
import { CONSENTS_PATH, CONSENT_PURPOSES, PURPOSE_LABELS, type ConsentOverviewRow } from "../api/privacy";
import { ConsentBadge } from "../components/ConsentBadge";
import { sectionTitle } from "@/modules/academics";

type SectionOption = { id: string; sectionName: string; class?: { className: string; classOrder: number } };

/* AUD-034: every student's consent status per purpose (a section, or the whole school) */
export default function ConsentOverviewPage() {
  const { params, setParam, setPage } = useListParams({ sectionId: "" }, { limit: 50 });
  const sections = useQuery({
    queryKey: ["/academics/sections", { limit: 100, privacy: true }],
    staleTime: 60_000,
    queryFn: async () => (await api.get<SectionOption[]>("/academics/sections", { limit: 100 })).data
  });
  const rows = useApiList<ConsentOverviewRow>(`${CONSENTS_PATH}/overview`, {
    sectionId: params.sectionId || undefined,
    page: params.page,
    limit: params.limit
  });

  const columns: Column<ConsentOverviewRow>[] = [
    {
      key: "student",
      header: "Student",
      render: r => (
        <Link to={`/users/students/${r.id}?tab=consents`}>
          {r.firstName} {r.lastName} <span className="muted mono small">{r.studentCode}</span>
        </Link>
      )
    },
    ...CONSENT_PURPOSES.map(purpose => ({
      key: purpose,
      header: <Explained text={PURPOSE_LABELS[purpose].label}>{PURPOSE_LABELS[purpose].short}</Explained>,
      render: (r: ConsentOverviewRow) => <ConsentBadge status={r.consents[purpose]} />
    }))
  ];

  return (
    <div className="stack">
      <PageHeader title="Consents" subtitle="What each student's parents decided, purpose by purpose" />
      <Card
        flush
        actions={
          <Select
            className="select-sm"
            aria-label="Section"
            value={params.sectionId}
            placeholder="Whole school"
            options={(sections.data ?? [])
              .slice()
              .sort(
                (a, b) =>
                  (a.class?.classOrder ?? 0) - (b.class?.classOrder ?? 0) || a.sectionName.localeCompare(b.sectionName)
              )
              .map(s => ({ value: s.id, label: sectionTitle(s) }))}
            onChange={e => setParam("sectionId", e.target.value)}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={rows.rows}
          rowKey={r => r.id}
          loading={rows.isLoading}
          error={rows.error}
          onRetry={() => void rows.refetch()}
        />
        {rows.meta && <Pagination meta={rows.meta} onPageChange={setPage} />}
      </Card>
    </div>
  );
}
