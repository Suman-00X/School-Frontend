import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Button, Card, DataTable, Drawer, Field, RadioGroup, Select, useToast, type Column } from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import {
  CONSENT_PURPOSES,
  PURPOSE_LABELS,
  recordConsents,
  useStudentConsents,
  type ConsentPurpose,
  type ConsentRecord,
  type ConsentState
} from "../api/privacy";
import { ConsentBadge } from "./ConsentBadge";

type Parent = { id: string; name: string; relation: string };

/* Student profile › Consents (AUD-034): the status per purpose, the history as evidence, and the
   office recording a parent's decision (a paper form, a call) */
export function StudentConsentsTab({ studentId, parents }: { studentId: string; parents: Parent[] }) {
  const { can } = useAuth();
  const consents = useStudentConsents(studentId);
  const [recording, setRecording] = useState(false);
  const parentName = (id: string | null) => (id ? (parents.find(p => p.id === id)?.name ?? "A parent") : "—");

  const current: Column<ConsentState>[] = [
    { key: "purpose", header: "What for", render: c => c.label },
    { key: "status", header: "Status", render: c => <ConsentBadge status={c.status} /> },
    { key: "by", header: "Decided by", render: c => parentName(c.givenByParentId) },
    { key: "at", header: "Since", render: c => (c.at ? formatDate(c.at) : "—") },
    { key: "notice", header: "Notice", render: c => (c.noticeVersion ? `v${c.noticeVersion}` : "—") }
  ];
  const history: Column<ConsentRecord>[] = [
    { key: "createdAt", header: "When", render: r => formatDateTime(r.createdAt) },
    { key: "purpose", header: "What for", render: r => PURPOSE_LABELS[r.purpose]?.short ?? r.purpose },
    { key: "status", header: "Decision", render: r => <ConsentBadge status={r.status} /> },
    { key: "by", header: "By", render: r => parentName(r.givenByParentId) },
    { key: "channel", header: "How", render: r => r.channel.replaceAll("_", " ").toLowerCase() }
  ];

  return (
    <div className="stack">
      <Card
        flush
        title="Consents"
        actions={
          can("privacy.consents.record") && (
            <Button size="sm" variant="primary" icon={<ClipboardCheck />} onClick={() => setRecording(true)}>
              Record a decision
            </Button>
          )
        }
      >
        <DataTable
          columns={current}
          rows={consents.data?.purposes}
          rowKey={c => c.purpose}
          loading={consents.isLoading}
          error={consents.error}
          onRetry={() => void consents.refetch()}
        />
      </Card>
      <Card flush title="History" subtitle="Every decision, as recorded: the evidence of consent">
        <DataTable columns={history} rows={consents.data?.history} rowKey={r => r.id} loading={consents.isLoading} />
      </Card>
      {recording && <RecordDrawer studentId={studentId} parents={parents} onClose={() => setRecording(false)} />}
    </div>
  );
}

function RecordDrawer({ studentId, parents, onClose }: { studentId: string; parents: Parent[]; onClose: () => void }) {
  const toast = useToast();
  const [purpose, setPurpose] = useState<ConsentPurpose | "">("");
  const [status, setStatus] = useState<"GIVEN" | "REFUSED" | "WITHDRAWN" | "">("");
  const [parentId, setParentId] = useState("");
  const [channel, setChannel] = useState<"PAPER_FORM" | "OFFICE">("PAPER_FORM");
  const [error, setError] = useState<string | null>(null);
  const record = useApiMutation(recordConsents, { invalidate: ["/privacy/consents"] });

  const save = () => {
    if (!purpose || !status) return setError("Choose what for and the decision.");
    setError(null);
    record.mutate(
      { studentId, channel, consents: [{ purpose, status, ...(parentId && { givenByParentId: parentId }) }] },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: e => setError(e instanceof Error ? e.message : "Could not record it.")
      }
    );
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Record a consent decision"
      footerStatus={error}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={record.isPending} onClick={save}>
            Record
          </Button>
        </>
      }
    >
      <div className="stack">
        <Field label="What for" required>
          <Select
            value={purpose}
            placeholder="Choose a purpose"
            options={CONSENT_PURPOSES.map(p => ({ value: p, label: PURPOSE_LABELS[p].label }))}
            onChange={e => setPurpose(e.target.value as ConsentPurpose)}
          />
        </Field>
        <Field label="Decision" required>
          <RadioGroup
            value={status}
            onChange={setStatus}
            options={[
              { value: "GIVEN", label: "Given" },
              { value: "REFUSED", label: "Refused" },
              { value: "WITHDRAWN", label: "Withdrawn", description: "Given before, taken back now" }
            ]}
          />
        </Field>
        <Field label="Decided by">
          <Select
            value={parentId}
            placeholder={parents.length ? "Choose a parent" : "No parent linked"}
            options={parents.map(p => ({ value: p.id, label: `${p.name} (${p.relation.toLowerCase()})` }))}
            onChange={e => setParentId(e.target.value)}
          />
        </Field>
        <Field label="How">
          <RadioGroup
            value={channel}
            onChange={setChannel}
            options={[
              { value: "PAPER_FORM", label: "Signed form", description: "Keep the form in the student's documents" },
              { value: "OFFICE", label: "At the office or by phone" }
            ]}
          />
        </Field>
      </div>
    </Drawer>
  );
}
