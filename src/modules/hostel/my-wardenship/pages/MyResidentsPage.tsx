/* HO-05 · Hostel residents: a warden's read-only list of who sleeps where in the hostels they
   look after (U37). Changes go through the hostel office. */
import { useState } from "react";
import { BedDouble } from "lucide-react";
import {
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  Page,
  PageHeader,
  SearchInput,
  SkeletonBlock,
  type Column
} from "@/common/ui";
import { formatDate, formatPhone, plural } from "@/common/utils/format";
import { useMyWardenship, type WardenHostel, type WardenResident } from "../api/myWardenship";

const columns = (when: "now" | "later"): Column<WardenResident>[] => [
  { key: "room", header: "Room", render: r => <span className="nowrap">Room {r.room.roomNumber}</span> },
  { key: "bed", header: "Bed", align: "right", render: r => r.bedNumber },
  {
    key: "student",
    header: "Student",
    render: r => (
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 550 }}>{r.student.name}</div>
        <div className="small muted mono">{r.student.studentCode}</div>
      </div>
    )
  },
  {
    key: "admission",
    header: "Admission no.",
    hideOnPhone: true,
    render: r => r.student.admissionNumber ?? <span className="muted">—</span>
  },
  when === "now"
    ? {
        key: "until",
        header: "Until",
        render: r => <span className="nowrap">{r.toDate ? formatDate(r.toDate) : "No end date"}</span>
      }
    : { key: "from", header: "From", render: r => <span className="nowrap">{formatDate(r.fromDate)}</span> }
];

const matches = (r: WardenResident, q: string) =>
  !q ||
  [r.student.name, r.student.studentCode, r.student.admissionNumber ?? "", `room ${r.room.roomNumber}`].some(t =>
    t.toLowerCase().includes(q)
  );

export default function MyResidentsPage() {
  const list = useMyWardenship();
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();

  return (
    <Page>
      <PageHeader
        title="Hostel residents"
        subtitle="Who sleeps where in the hostels you are warden of. The hostel office makes any changes."
      />
      {list.error ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : !list.data ? (
        <Card>
          <SkeletonBlock lines={8} />
        </Card>
      ) : !list.data.length ? (
        <Card>
          <EmptyState
            icon={<BedDouble />}
            title="You aren't the warden of any hostel"
            message="The hostel office appoints wardens. Once you are one, its residents show here."
          />
        </Card>
      ) : (
        <div className="stack">
          <Card flush>
            <div className="filter-bar" style={{ borderBottom: 0 }}>
              <Field label="Search" className="filter-wide">
                <SearchInput
                  placeholder="Name, student code or room"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </Field>
            </div>
          </Card>
          {list.data.map(h => (
            <HostelCard key={h.hostel.id} entry={h} q={q} />
          ))}
        </div>
      )}
    </Page>
  );
}

function HostelCard({ entry, q }: { entry: WardenHostel; q: string }) {
  const residents = entry.residents.filter(r => matches(r, q));
  const upcoming = entry.upcoming.filter(r => matches(r, q));
  const phone = entry.hostel.contactPhone;
  return (
    <Card
      flush
      title={`${entry.hostel.name} (${entry.hostel.code})`}
      actions={
        <span className="small muted">
          {plural(entry.residents.length, "resident")}
          {phone ? ` · Office ${formatPhone(phone)}` : ""}
        </span>
      }
    >
      <DataTable
        columns={columns("now")}
        rows={residents}
        rowKey={r => r.allocationId}
        empty={<EmptyState icon={<BedDouble />} title={q ? "No resident matches" : "No one is staying today"} />}
      />
      {upcoming.length > 0 && (
        <>
          <div className="section-title" style={{ padding: "12px 14px 0" }}>
            Booked ahead
          </div>
          <DataTable columns={columns("later")} rows={upcoming} rowKey={r => r.allocationId} />
        </>
      )}
    </Card>
  );
}
