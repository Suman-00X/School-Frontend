import { useMemo, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation, useListParams } from "@/common/hooks";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormActions,
  PageHeader,
  RadioGroup,
  SearchInput,
  Select,
  SkeletonBlock,
  roleLabel,
  useToast,
  useUnsavedGuard
} from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import { saveRolePolicy, useRolePolicies, useRolePolicy, type PolicyPermission, type RolePolicy } from "../api/access";

type Show = "changes" | "held" | "all";

/* Role policies (AR-C2A-4): what this school took from a built-in employee role or added to it.
   The server decides what may be taken or added; a box that can't change is disabled. */
export default function RolePoliciesPage() {
  const policies = useRolePolicies();
  const { params, setParam } = useListParams({ role: "" });
  const role = params.role || policies.data?.[0]?.role || "";

  return (
    <div className="stack">
      <PageHeader
        title="Role policies"
        subtitle="Take permissions away from a built-in role, or give it more, for this school only. Administrators always keep everything."
      />
      {policies.error ? (
        <ErrorState error={policies.error} onRetry={() => void policies.refetch()} />
      ) : (
        <Card flush>
          <div className="filter-bar">
            <Select
              label="Role"
              className="select-sm"
              value={role}
              placeholder="Choose a role"
              options={(policies.data ?? []).map(p => ({
                value: p.role,
                label: roleLabel(p.role),
                description:
                  p.removed.length || p.added.length
                    ? `${p.removed.length} taken away, ${p.added.length} added`
                    : "Built-in"
              }))}
              onChange={e => setParam("role", e.target.value)}
            />
          </div>
          {role ? <PolicyEditor key={role} role={role} /> : <SkeletonBlock lines={6} />}
        </Card>
      )}
    </div>
  );
}

function PolicyEditor({ role }: { role: string }) {
  const policy = useRolePolicy(role);
  if (policy.error) return <ErrorState error={policy.error} onRetry={() => void policy.refetch()} />;
  if (!policy.data) return <SkeletonBlock lines={8} />;
  /* Keyed on the saved state, so a save starts from what the server kept */
  return <PolicyForm key={policy.data.updatedAt ?? "default"} policy={policy.data} />;
}

function PolicyForm({ policy }: { policy: RolePolicy }) {
  const { can } = useAuth();
  const toast = useToast();
  const canManage = can("administration.access.managePolicies");
  const entries = useMemo(() => policy.modules.flatMap(m => m.resources.flatMap(r => r.permissions)), [policy]);
  const [held, setHeld] = useState(() => new Set(entries.filter(p => p.held).map(p => p.key)));
  const [show, setShow] = useState<Show>("held");
  const [search, setSearch] = useState("");
  const save = useApiMutation(saveRolePolicy, { invalidate: ["/administration/access"] });

  const removed = entries.filter(p => p.byDefault && !held.has(p.key)).map(p => p.key);
  const added = entries.filter(p => !p.byDefault && held.has(p.key)).map(p => p.key);
  const dirty = entries.some(p => p.held !== held.has(p.key));
  useUnsavedGuard(dirty);

  const changed = (p: PolicyPermission) => p.byDefault !== held.has(p.key);
  const words = search.trim().toLowerCase();
  const visible = (p: PolicyPermission) =>
    (show === "all" || (show === "held" ? held.has(p.key) || changed(p) : changed(p))) &&
    (!words || `${p.label} ${p.key}`.toLowerCase().includes(words));

  const toggle = (key: string, on: boolean) =>
    setHeld(current => {
      const next = new Set(current);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  const submit = (body: { removed: string[]; added: string[] }) =>
    save.mutate(
      { role: policy.role, ...body },
      {
        onSuccess: res => toast.success(res.message),
        onError: e => toast.error(e)
      }
    );

  const modules = policy.modules
    .map(m => ({
      ...m,
      resources: m.resources
        .map(r => ({ ...r, permissions: r.permissions.filter(visible) }))
        .filter(r => r.permissions.length)
    }))
    .filter(m => m.resources.length);

  return (
    <div className="stack" style={{ padding: 16 }}>
      <div className="row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
        <RadioGroup<Show>
          aria-label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: "held", label: "What it holds" },
            { value: "changes", label: "Changes only" },
            { value: "all", label: "Everything it can hold" }
          ]}
        />
        <SearchInput
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Find a permission"
          aria-label="Find a permission"
        />
      </div>
      <div className="small muted">
        {removed.length || added.length
          ? `${removed.length} taken away from the built-in ${roleLabel(policy.role)} role, ${added.length} added.`
          : `The built-in ${roleLabel(policy.role)} role, unchanged.`}{" "}
        A change applies to everyone with this role from their next action. Operator roles and module ownership given to
        a person are not affected.
      </div>
      {!canManage && <Alert tone="info">Only an administrator can change role policies.</Alert>}
      {modules.length === 0 ? (
        <EmptyState title={show === "changes" ? "No changes from the built-in role" : "No permissions match"} />
      ) : (
        <div className="perm-tree">
          {modules.map(m => (
            <div key={m.module} className="perm-group">
              <div className="perm-group-head">
                <span style={{ fontWeight: 600 }}>{m.label}</span>
              </div>
              <div className="perm-items">
                {m.resources.flatMap(r =>
                  r.permissions.map(p => {
                    const locked = !canManage || (p.byDefault ? !p.removable : !p.addable);
                    return (
                      <div key={p.key} className="perm-item">
                        <label
                          className="check"
                          title={locked && canManage ? "This permission can't be changed for this role" : undefined}
                        >
                          <input
                            type="checkbox"
                            checked={held.has(p.key)}
                            disabled={locked || save.isPending}
                            onChange={e => toggle(p.key, e.target.checked)}
                          />
                          <span>
                            {r.label}: {p.label}
                            <span className="perm-key">{p.key}</span>
                          </span>
                        </label>
                        {changed(p) && (
                          <Badge tone={held.has(p.key) ? "success" : "warning"}>
                            {held.has(p.key) ? "Added" : "Taken away"}
                          </Badge>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {canManage && (
        <FormActions>
          {(policy.removed.length > 0 || policy.added.length > 0) && (
            <Button icon={<RotateCcw />} disabled={save.isPending} onClick={() => submit({ removed: [], added: [] })}>
              Back to the built-in role
            </Button>
          )}
          <Button
            variant="primary"
            icon={<Save />}
            disabled={!dirty}
            loading={save.isPending}
            onClick={() => submit({ removed, added })}
          >
            Save
          </Button>
        </FormActions>
      )}
      {policy.updatedAt && <div className="small muted">Last changed {formatDateTime(policy.updatedAt)}</div>}
    </div>
  );
}
