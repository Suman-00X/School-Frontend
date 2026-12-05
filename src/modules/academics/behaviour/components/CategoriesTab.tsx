import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Ban, MoreHorizontal, Plus, RotateCcw, Tags, Trash2 } from "lucide-react";
import { useApiMutation, useForm } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  EmptyState,
  Field,
  Menu,
  MenuItem,
  PageIntro,
  RadioGroup,
  TextInput,
  Textarea,
  useConfirm,
  useToast,
  type Column
} from "@/common/ui";
import {
  CATEGORIES_PATH,
  MAX_POINTS,
  POLARITIES,
  createCategory,
  deleteCategory,
  reorderCategories,
  updateCategory,
  useBehaviourCategories,
  type BehaviourCategory,
  type CategoryPolarity
} from "../api/behaviour";

const POLARITY_LABEL = Object.fromEntries(POLARITIES.map(p => [p.value, p.label])) as Record<CategoryPolarity, string>;

/* AC-18 › Categories (principal, admin): the school's own list of what remarks are about, in
   the order teachers see it. A category some entries use is deactivated, not removed. */
export function CategoriesTab() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useBehaviourCategories(true);
  const [editing, setEditing] = useState<{ category: BehaviourCategory | null } | null>(null);
  const reorder = useApiMutation(reorderCategories, { invalidate: [CATEGORIES_PATH] });
  const toggle = useApiMutation(updateCategory, { invalidate: [CATEGORIES_PATH] });
  const remove = useApiMutation(deleteCategory, { invalidate: [CATEGORIES_PATH] });
  const rows = list.data ?? [];

  const move = (index: number, by: -1 | 1) => {
    const ids = rows.map(c => c.id);
    [ids[index], ids[index + by]] = [ids[index + by]!, ids[index]!];
    reorder.mutate(ids, { onError: err => toast.error(err) });
  };

  const setActive = (c: BehaviourCategory, active: boolean) =>
    toggle.mutate(
      { id: c.id, active },
      { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) }
    );

  const drop = async (c: BehaviourCategory) => {
    if (
      await confirm({
        title: `Remove "${c.label}"?`,
        message: "No entry uses it, so it is removed from the list for good.",
        confirmLabel: "Remove"
      })
    )
      remove.mutate(c.id, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
  };

  const columns: Column<BehaviourCategory>[] = [
    {
      key: "order",
      header: "Order",
      width: 84,
      render: c => {
        const i = rows.indexOf(c);
        return (
          <div className="row" style={{ gap: 2, flexWrap: "nowrap" }} onClick={e => e.stopPropagation()}>
            <Button
              size="sm"
              variant="ghost"
              icon={<ArrowUp />}
              aria-label="Move up"
              disabled={i === 0 || reorder.isPending}
              onClick={() => move(i, -1)}
            />
            <Button
              size="sm"
              variant="ghost"
              icon={<ArrowDown />}
              aria-label="Move down"
              disabled={i === rows.length - 1 || reorder.isPending}
              onClick={() => move(i, 1)}
            />
          </div>
        );
      }
    },
    {
      key: "label",
      primary: true,
      header: "Category",
      render: c => (
        <div style={{ minWidth: 160 }}>
          <strong>{c.label}</strong>
          {c.description && <div className="small muted">{c.description}</div>}
        </div>
      )
    },
    { key: "polarity", header: "Used for", render: c => <span className="nowrap">{POLARITY_LABEL[c.polarity]}</span> },
    { key: "points", header: "Default points", align: "right", render: c => c.defaultPoints },
    { key: "inUse", header: "Entries", align: "right", render: c => c.inUse },
    {
      key: "status",
      header: "Status",
      render: c => (c.active ? <Badge tone="success">Active</Badge> : <Badge>Deactivated</Badge>)
    },
    {
      key: "actions",
      header: "",
      width: 48,
      render: c => (
        <div onClick={e => e.stopPropagation()}>
          <Menu
            trigger={open => (
              <Button
                variant="ghost"
                size="sm"
                icon={<MoreHorizontal />}
                aria-label="Category actions"
                onClick={open}
              />
            )}
          >
            {close => (
              <>
                {c.active ? (
                  <MenuItem
                    icon={<Ban />}
                    onClick={() => {
                      close();
                      setActive(c, false);
                    }}
                  >
                    Deactivate
                  </MenuItem>
                ) : (
                  <MenuItem
                    icon={<RotateCcw />}
                    onClick={() => {
                      close();
                      setActive(c, true);
                    }}
                  >
                    Use again
                  </MenuItem>
                )}
                {c.inUse === 0 && (
                  <MenuItem
                    icon={<Trash2 />}
                    danger
                    onClick={() => {
                      close();
                      void drop(c);
                    }}
                  >
                    Remove
                  </MenuItem>
                )}
              </>
            )}
          </Menu>
        </div>
      )
    }
  ];

  const addButton = (
    <Button variant="primary" icon={<Plus />} onClick={() => setEditing({ category: null })}>
      Add a category
    </Button>
  );

  return (
    <>
      <PageIntro actions={addButton}>
        What remarks are about, in the order teachers pick from. Points are earned on appreciation and lost on concerns.
        Open one to change it.
      </PageIntro>
      <Card flush>
        <DataTable
          rows={list.data}
          rowKey={c => c.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          onRowClick={c => setEditing({ category: c })}
          columns={columns}
          empty={
            <EmptyState
              icon={<Tags />}
              title="No categories"
              message="Add what your teachers write remarks about."
              actions={addButton}
            />
          }
        />
      </Card>
      <CategoryDialog open={!!editing} category={editing?.category ?? null} onClose={() => setEditing(null)} />
    </>
  );
}

type Values = { label: string; description: string; polarity: CategoryPolarity; defaultPoints: string };

function CategoryDialog({
  open,
  category,
  onClose
}: {
  open: boolean;
  category: BehaviourCategory | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const form = useForm<Values>({ label: "", description: "", polarity: "NEUTRAL", defaultPoints: "1" });
  const { values, errors } = form;
  const create = useApiMutation(createCategory, { invalidate: [CATEGORIES_PATH] });
  const update = useApiMutation(updateCategory, { invalidate: [CATEGORIES_PATH] });

  /* Filled when the dialog opens or shows another category */
  const fill = useEffectEvent(() => {
    form.reset(
      category
        ? {
            label: category.label,
            description: category.description ?? "",
            polarity: category.polarity,
            defaultPoints: String(category.defaultPoints)
          }
        : { label: "", description: "", polarity: "NEUTRAL", defaultPoints: "1" }
    );
  });
  useEffect(() => {
    if (open) fill();
  }, [open, category?.id]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    const points = Number(values.defaultPoints);
    const errs: Record<string, string> = {};
    if (!values.label.trim()) errs.label = "Name the category";
    if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS)
      errs.defaultPoints = `Whole points from 0 to ${MAX_POINTS}`;
    form.setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = {
      label: values.label.trim(),
      description: values.description.trim(),
      polarity: values.polarity,
      defaultPoints: points
    };
    const done = (res: { message: string }) => {
      toast.success(res.message);
      onClose();
    };
    if (!category) return create.mutate(body, { onSuccess: done, onError: err => form.setServerErrors(err) });
    const patch: Parameters<typeof updateCategory>[0] = { id: category.id };
    if (body.label !== category.label) patch.label = body.label;
    if (body.description !== (category.description ?? "")) patch.description = body.description;
    if (body.polarity !== category.polarity) patch.polarity = body.polarity;
    if (body.defaultPoints !== category.defaultPoints) patch.defaultPoints = body.defaultPoints;
    if (Object.keys(patch).length === 1) return onClose();
    update.mutate(patch, { onSuccess: done, onError: err => form.setServerErrors(err) });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={category ? "Edit category" : "Add a category"}
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="category-form" loading={create.isPending || update.isPending}>
            {category ? "Save" : "Add category"}
          </Button>
        </>
      }
    >
      <form id="category-form" className="stack" onSubmit={submit} noValidate>
        <TextInput label="Name" required maxLength={60} {...form.text("label")} placeholder="e.g. Sports & games" />
        <Textarea
          label="Description"
          rows={2}
          maxLength={300}
          {...form.text("description")}
          placeholder="Optional: what teachers should file here"
        />
        <Field label="Used for" required>
          <RadioGroup
            name="polarity"
            aria-label="Used for"
            options={POLARITIES}
            value={values.polarity}
            onChange={v => form.set("polarity", v)}
          />
        </Field>
        <TextInput
          label="Default points"
          required
          type="number"
          min={0}
          max={MAX_POINTS}
          step={1}
          {...form.text("defaultPoints")}
          error={errors.defaultPoints}
          hint="Earned on an appreciation, lost on a concern or incident, unless the teacher changes them"
        />
        {category && category.inUse > 0 && (
          <p className="small muted">{category.inUse} entries use this category; a new name shows on them too.</p>
        )}
      </form>
    </Dialog>
  );
}
