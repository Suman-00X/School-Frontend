import { useEffect, useEffectEvent, type FormEvent } from "react";
import { isApiError } from "@/common/api";
import { useApiGet, useApiMutation, useForm } from "@/common/hooks";
import {
  Button,
  Checkbox,
  Drawer,
  Field,
  MultiSelect,
  Switch,
  TextInput,
  Textarea,
  roleLabel,
  useToast
} from "@/common/ui";
import { RAISER_GROUPS, personName, type Person, type RaiserGroup } from "../../shared/api/helpdesk";
import {
  CATEGORIES_PATH,
  HANDLER_OPTIONS_PATH,
  createCategory,
  updateCategory,
  type CategoryInput,
  type HelpdeskCategory
} from "../api/categories";

type Values = {
  name: string;
  description: string;
  raiserGroups: RaiserGroup[];
  handlerIds: string[];
  allowAnonymous: boolean;
  isEnabled: boolean;
};

const EMPTY: Values = {
  name: "",
  description: "",
  raiserGroups: ["PARENT", "STUDENT", "TEACHER", "STAFF"],
  handlerIds: [],
  allowAnonymous: false,
  isEnabled: true
};

const toValues = (c: HelpdeskCategory): Values => ({
  name: c.name,
  description: c.description ?? "",
  raiserGroups: c.raiserGroups,
  handlerIds: c.handlers.map(h => h.id),
  allowAnonymous: c.allowAnonymous,
  isEnabled: c.isEnabled
});

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every(x => b.includes(x));

/* HD-06 drawer: create (category = null; admins only) or edit a category: who may raise in it,
   its handlers, anonymous tickets, and whether it takes new tickets (SLA disabled, D-89: no hours) */
export function CategoryDrawer({
  open,
  category,
  onClose
}: {
  open: boolean;
  category: HelpdeskCategory | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const form = useForm<Values>(EMPTY);
  const people = useApiGet<Person[]>(open ? HANDLER_OPTIONS_PATH : null);
  const create = useApiMutation(createCategory, {
    invalidate: [CATEGORIES_PATH, "/helpdesk/me/categories", "/me/helpdesk/categories"]
  });
  const update = useApiMutation(updateCategory, {
    invalidate: [CATEGORIES_PATH, "/helpdesk/me/categories", "/me/helpdesk/categories", "/helpdesk/tickets"]
  });
  const v = form.values;

  /* Fill the form when the drawer opens or shows another category, not when the same one refetches */
  const fill = useEffectEvent(() => form.reset(category ? toValues(category) : EMPTY));
  useEffect(() => {
    if (open) fill();
  }, [open, category?.id]);

  /* Handlers who left keep showing until removed */
  const options = [
    ...(people.data ?? []).map(p => ({ value: p.id, label: personName(p), description: roleLabel(p.role) })),
    ...(category?.handlers ?? [])
      .filter(h => !people.data?.some(p => p.id === h.id))
      .map(h => ({ value: h.id, label: personName(h), description: "Inactive" }))
  ];

  const validate = () => {
    const e: Record<string, string> = {};
    if (!v.name.trim()) e.name = "Enter a name";
    if (!v.raiserGroups.length) e.raiserGroups = "Choose who may raise tickets here";
    form.setErrors(e);
    return !Object.keys(e).length;
  };

  const body = (): CategoryInput => ({
    name: v.name.trim(),
    description: v.description.trim(),
    raiserGroups: v.raiserGroups,
    handlerIds: v.handlerIds,
    allowAnonymous: v.allowAnonymous,
    isEnabled: v.isEnabled
  });

  const changes = (): Partial<CategoryInput> => {
    if (!category) return {};
    const now = body();
    const out: Partial<CategoryInput> = {};
    if (now.name !== category.name) out.name = now.name;
    /* "" clears the description (the API refuses null) */
    if (now.description !== (category.description ?? "")) out.description = now.description;
    if (!sameSet(now.raiserGroups, category.raiserGroups)) out.raiserGroups = now.raiserGroups;
    if (
      !sameSet(
        now.handlerIds,
        category.handlers.map(h => h.id)
      )
    )
      out.handlerIds = now.handlerIds;
    if (now.allowAnonymous !== category.allowAnonymous) out.allowAnonymous = now.allowAnonymous;
    if (now.isEnabled !== category.isEnabled) out.isEnabled = now.isEnabled;
    return out;
  };

  const onError = (err: unknown) => {
    if (isApiError(err) && err.status === 409) {
      form.setErrors({ name: err.message });
      form.setFormError(null);
    } else form.setServerErrors(err);
  };
  const done = (res: { message: string }) => {
    toast.success(res.message);
    onClose();
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    form.setFormError(null);
    if (!validate()) return;
    if (!category) {
      const b = body();
      if (!b.description) delete b.description;
      create.mutate(b, { onSuccess: done, onError });
    } else {
      const c = changes();
      if (!Object.keys(c).length) return onClose();
      update.mutate({ id: category.id, ...c }, { onSuccess: done, onError });
    }
  };

  const toggleGroup = (g: RaiserGroup, on: boolean) =>
    form.set(
      "raiserGroups",
      on
        ? RAISER_GROUPS.map(o => o.value).filter(x => x === g || v.raiserGroups.includes(x))
        : v.raiserGroups.filter(x => x !== g)
    );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={category ? category.name : "New category"}
      subtitle="What tickets are about, who raises them and who handles them"
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={create.isPending || update.isPending} onClick={() => submit()}>
            {category ? "Save" : "Create category"}
          </Button>
        </>
      }
    >
      <form noValidate className="stack" onSubmit={submit}>
        <TextInput label="Name" required maxLength={80} placeholder="For example: Transport" {...form.text("name")} />
        <Textarea
          label="Description"
          rows={2}
          maxLength={300}
          hint="Shown to raisers when they pick a category"
          {...form.text("description")}
        />
        <Field label="Who may raise tickets" required error={form.errors.raiserGroups}>
          <div className="grid-2">
            {RAISER_GROUPS.map(g => (
              <Checkbox
                key={g.value}
                label={g.label}
                checked={v.raiserGroups.includes(g.value)}
                onChange={e => toggleGroup(g.value, e.target.checked)}
              />
            ))}
          </div>
        </Field>
        <MultiSelect
          label="Handlers"
          placeholder={people.isLoading ? "Loading…" : "Choose staff or teachers"}
          options={options}
          value={v.handlerIds}
          onChange={ids => form.set("handlerIds", ids)}
          noun="handlers"
          hint={
            v.handlerIds.length
              ? "They see and work this category's tickets and are told of new ones"
              : "Without handlers, helpdesk managers and admins are told of new tickets"
          }
          max={50}
        />
        {/* SLA disabled (D-89): first-reply and resolve-within hours */}
        <Field
          label="Anonymous tickets"
          hint="For grievances: handlers and admins never see who raised an anonymous ticket"
        >
          <Switch
            label={v.allowAnonymous ? "Raisers may stay anonymous" : "Raisers are always named"}
            checked={v.allowAnonymous}
            onChange={on => form.set("allowAnonymous", on)}
          />
        </Field>
        <Field label="Status" hint="A disabled category takes no new tickets; its tickets stay">
          <Switch
            label={v.isEnabled ? "Takes new tickets" : "Disabled"}
            checked={v.isEnabled}
            onChange={on => form.set("isEnabled", on)}
          />
        </Field>
      </form>
    </Drawer>
  );
}
