import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { MailPlus, Pencil } from "lucide-react";
import { errorMessage } from "@/common/api";
import {
  Alert,
  Badge,
  Button,
  Card,
  DescriptionList,
  ErrorState,
  FormActions,
  Page,
  PageHeader,
  PageLoader,
  StatusBadge,
  TextInput,
  useToast
} from "@/common/ui";
import { formatDate, formatDateTime, fullName, formatNumber } from "@/common/utils/format";
import {
  useInviteAdmin,
  useModuleCatalogue,
  useSchool,
  useSetModules,
  useSetStudentCount,
  type Invitation,
  type OptionalModuleKey,
  type SchoolDetail
} from "../api/schools";
import { AuditTrail } from "../components/AuditTrail";
import { InvitationPanel } from "../components/InvitationPanel";
import { CodeCard, DeletionCard, ExportsCard, LifecycleBanner, SuspensionCard } from "../components/lifecycle";
import { ModuleSwitchboard } from "../components/ModuleSwitchboard";
import { OnboardedBanner, type Onboarded } from "../components/OnboardedBanner";

/* PL-04. One school: its profile, administrators, modules, access (suspend/resume), exports,
   deletion, code and its entries in the platform audit trail */
export default function SchoolDetailPage() {
  const { schoolId = "" } = useParams();
  const school = useSchool(schoolId);
  /* Just onboarded (U8): the invitation, shown once. It is taken out of the history entry, so
     a reload or coming back to the page doesn't show it again. */
  const location = useLocation();
  const navigate = useNavigate();
  const handed = (location.state as { onboarded?: Onboarded } | null)?.onboarded ?? null;
  const [onboarded, setOnboarded] = useState(handed);
  useEffect(() => {
    if (handed) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [handed, navigate, location.pathname, location.search]);

  if (school.error)
    return (
      <Page>
        <ErrorState error={school.error} onRetry={() => void school.refetch()} />
      </Page>
    );
  if (!school.data) return <PageLoader />;
  const s = school.data;

  return (
    <Page>
      <PageHeader
        title={s.name}
        subtitle={
          <span className="inline-icon">
            <span className="mono">{s.code}</span> · onboarded {formatDate(s.createdAt)}{" "}
            <StatusBadge status={s.status} />
          </span>
        }
        breadcrumbs={[{ label: "Tenants", to: "/adminConsole" }, { label: s.name }]}
      />
      <div className="stack">
        {onboarded && <OnboardedBanner school={s} onboarded={onboarded} onDismiss={() => setOnboarded(null)} />}
        <LifecycleBanner school={s} />
        <div className="detail-layout">
          <div className="stack">
            {/* A new answer from the server (a save, another system admin's change) starts the switches afresh */}
            <ModulesCard key={s.modules.join(",")} school={s} />
            <ExportsCard school={s} />
            <Card title="Audit trail" subtitle="What system admins and the platform did to this school">
              <AuditTrail schoolId={s.id} limit={10} />
            </Card>
          </div>
          <div className="stack">
            <StudentsCard key={s.studentCount ?? "none"} school={s} />
            <ProfileCard school={s} />
            <AdminsCard school={s} />
            <SuspensionCard school={s} />
            <CodeCard school={s} />
            <DeletionCard school={s} />
          </div>
        </div>
      </div>
    </Page>
  );
}

function ModulesCard({ school }: { school: SchoolDetail }) {
  const catalogue = useModuleCatalogue();
  const save = useSetModules(school.id);
  const toast = useToast();
  const saved = useMemo(
    () => school.moduleStates.filter(m => !m.core && m.enabled).map(m => m.key),
    [school.moduleStates]
  );
  const [value, setValue] = useState(saved);
  const dirty = value.length !== saved.length || value.some(k => !saved.includes(k));
  const switchedOff = saved.filter(k => !value.includes(k));
  const labelOf = (key: string) => catalogue.data?.find(m => m.key === key)?.label ?? key;

  return (
    <Card title="Modules" subtitle="The school sees and uses only the modules switched on. Changes apply at once.">
      {catalogue.error ? (
        <ErrorState error={catalogue.error} onRetry={() => void catalogue.refetch()} />
      ) : !catalogue.data ? (
        <PageLoader />
      ) : (
        <div className="stack">
          <ModuleSwitchboard catalogue={catalogue.data} value={value} onChange={setValue} disabled={save.isPending} />
          {switchedOff.length > 0 && (
            <Alert tone="warning" title={`Switching off ${switchedOff.map(labelOf).join(", ")}`}>
              Its pages disappear for everyone in the school. Its records are kept and come back if you switch it on
              again.
            </Alert>
          )}
          <FormActions error={save.error ? errorMessage(save.error) : null}>
            <Button disabled={!dirty || save.isPending} onClick={() => setValue(saved)}>
              Discard changes
            </Button>
            <Button
              variant="primary"
              loading={save.isPending}
              disabled={!dirty}
              onClick={() =>
                save.mutate(value as OptionalModuleKey[], { onSuccess: res => toast.success(res.message) })
              }
            >
              Save modules
            </Button>
          </FormActions>
        </div>
      )}
    </Card>
  );
}

/* What the school is charged for, and how many students it has on its roll now */
function StudentsCard({ school }: { school: SchoolDetail }) {
  const save = useSetStudentCount(school.id);
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(school.studentCount?.toString() ?? "");
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= 1_000_000;
  const over =
    school.studentCount !== null && school.enrolledStudents !== null && school.enrolledStudents > school.studentCount;

  return (
    <Card
      title="Students"
      actions={
        !editing && (
          <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditing(true)}>
            Change
          </Button>
        )
      }
    >
      {editing ? (
        <form
          noValidate
          className="stack-sm"
          onSubmit={e => {
            e.preventDefault();
            if (!valid) return;
            save.mutate(n, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
          }}
        >
          <TextInput
            label="Number of students"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000000}
            step={1}
            autoFocus
            value={value}
            onChange={e => setValue(e.target.value)}
            error={value && !valid ? "a whole number from 1 to 1,000,000" : undefined}
            hint="What the school is charged for."
          />
          <div className="row">
            <Button onClick={() => setEditing(false)} disabled={save.isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={save.isPending}
              disabled={!valid || n === school.studentCount}
            >
              Save
            </Button>
          </div>
        </form>
      ) : (
        <div className="stack-sm">
          <div className="student-figures">
            <div>
              <div className="student-figure">{formatNumber(school.studentCount) || "—"}</div>
              <div className="small muted">Charged for</div>
            </div>
            <div>
              <div className="student-figure">{formatNumber(school.enrolledStudents) || "—"}</div>
              <div className="small muted">On the roll now</div>
            </div>
          </div>
          {school.studentCount === null && (
            <p className="small muted">Onboarded before the number of students was asked. Set it with Change.</p>
          )}
          {over && <Alert tone="warning">The school has more students on its roll than it is charged for.</Alert>}
        </div>
      )}
    </Card>
  );
}

function ProfileCard({ school }: { school: SchoolDetail }) {
  const p = school.profile;
  return (
    <Card title="School details">
      {p ? (
        <DescriptionList
          columns={1}
          items={[
            { label: "Contact email", value: p.contactEmail ?? "—" },
            { label: "Contact phone", value: p.contactPhone ?? "—" },
            { label: "Address", value: p.address ?? "—" },
            { label: "Description", value: p.description, hidden: !p.description },
            { label: "Region", value: `${p.timezone.replace(/_/g, " ")} · ${p.currency} · ${p.country}` }
          ]}
        />
      ) : (
        <p className="muted">The school is suspended: its details are hidden until it is reactivated.</p>
      )}
    </Card>
  );
}

function AdminsCard({ school }: { school: SchoolDetail }) {
  const invite = useInviteAdmin(school.id);
  const toast = useToast();
  const [sent, setSent] = useState<{ invitation: Invitation; email: string } | null>(null);
  if (!school.profile) return null;
  return (
    <Card title="Administrators" subtitle="The school's administrators manage everyone else from inside the school">
      <div className="stack">
        {school.admins.map(a => (
          <div key={a.id} className="admin-row">
            <div className="school-cell">
              <span className="school-cell-name">{fullName(a, true)}</span>
              <span className="small muted">
                {a.email}
                {a.phone ? ` · ${a.phone}` : ""}
              </span>
              <span className="small muted">
                {a.lastLoginAt ? `Last signed in ${formatDateTime(a.lastLoginAt)}` : "Has not signed in yet"}
              </span>
            </div>
            {a.invitationPending ? (
              <span className="stack-sm admin-row-end">
                <Badge tone="warning">Invitation pending</Badge>
                <Button
                  size="sm"
                  icon={<MailPlus size={14} />}
                  loading={invite.isPending && invite.variables === a.id}
                  onClick={() =>
                    invite.mutate(a.id, {
                      onSuccess: res => {
                        toast.success(res.message);
                        setSent({ invitation: res.data, email: a.email });
                      },
                      onError: err => toast.error(err)
                    })
                  }
                >
                  New link
                </Button>
              </span>
            ) : (
              <Badge tone="success">Active</Badge>
            )}
          </div>
        ))}
        {sent && <InvitationPanel invitation={sent.invitation} email={sent.email} />}
      </div>
    </Card>
  );
}
