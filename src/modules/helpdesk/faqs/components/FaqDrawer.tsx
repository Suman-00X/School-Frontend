import { useEffect, useEffectEvent, type FormEvent } from "react";
import { isApiError } from "@/common/api";
import { useApiGet, useApiMutation, useForm } from "@/common/hooks";
import { Button, Checkbox, Drawer, Field, Select, Switch, TextInput, Textarea, useToast } from "@/common/ui";
import { CATEGORIES_PATH, type HelpdeskCategory } from "../../categories/api/categories";
import { RAISER_GROUPS, type RaiserGroup } from "../../shared/api/helpdesk";
import { FAQ_INVALIDATE, createFaq, updateFaq, type FaqInput, type ManagedFaq } from "../api/faqs";

type Values = {
  question: string;
  answer: string;
  categoryId: string;
  audience: RaiserGroup[];
  isPublished: boolean;
  sortOrder: string;
};

const EMPTY: Values = {
  question: "",
  answer: "",
  categoryId: "",
  audience: ["PARENT", "STUDENT", "TEACHER", "STAFF"],
  isPublished: true,
  sortOrder: "0"
};

const toValues = (f: ManagedFaq): Values => ({
  question: f.question,
  answer: f.answer,
  categoryId: f.categoryId ?? "",
  audience: f.audience,
  isPublished: f.isPublished,
  sortOrder: String(f.sortOrder)
});

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every(x => b.includes(x));

/* HD-08 drawer (helpdesk managers and admins): write a FAQ (faq = null) or change one: the
   question, a plain-text answer, its category ("General" for none), who reads it, published or
   draft, and its place in the list */
export function FaqDrawer({ open, faq, onClose }: { open: boolean; faq: ManagedFaq | null; onClose: () => void }) {
  const toast = useToast();
  const form = useForm<Values>(EMPTY);
  const categories = useApiGet<HelpdeskCategory[]>(open ? CATEGORIES_PATH : null);
  const create = useApiMutation(createFaq, { invalidate: FAQ_INVALIDATE });
  const update = useApiMutation(updateFaq, { invalidate: FAQ_INVALIDATE });
  const v = form.values;

  /* Fill the form when the drawer opens or shows another FAQ, not when the same one refetches */
  const fill = useEffectEvent(() => form.reset(faq ? toValues(faq) : EMPTY));
  useEffect(() => {
    if (open) fill();
  }, [open, faq?.id]);

  const categoryOptions = [
    { value: "", label: "General", description: "Shown with every category" },
    ...(categories.data ?? []).map(c => ({ value: c.id, label: c.name + (c.isEnabled ? "" : " (disabled)") }))
  ];

  const body = (): FaqInput => ({
    question: v.question.trim(),
    answer: v.answer.trim(),
    categoryId: v.categoryId || null,
    audience: v.audience,
    isPublished: v.isPublished,
    sortOrder: Number(v.sortOrder)
  });

  const changes = (): Partial<FaqInput> => {
    if (!faq) return {};
    const now = body();
    const out: Partial<FaqInput> = {};
    if (now.question !== faq.question) out.question = now.question;
    if (now.answer !== faq.answer) out.answer = now.answer;
    if (now.categoryId !== faq.categoryId) out.categoryId = now.categoryId;
    if (!sameSet(now.audience, faq.audience)) out.audience = now.audience;
    if (now.isPublished !== faq.isPublished) out.isPublished = now.isPublished;
    if (now.sortOrder !== faq.sortOrder) out.sortOrder = now.sortOrder;
    return out;
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!v.question.trim()) e.question = "Write the question";
    if (!v.answer.trim()) e.answer = "Write the answer";
    if (!v.audience.length) e.audience = "Choose who reads it";
    const order = Number(v.sortOrder);
    if (!Number.isInteger(order) || order < 0 || order > 10000) e.sortOrder = "A whole number, 0 to 10000";
    form.setErrors(e);
    return !Object.keys(e).length;
  };

  const onError = (err: unknown) => {
    if (isApiError(err) && err.status === 409) {
      form.setErrors({ question: err.message });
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
    if (!faq) return create.mutate(body(), { onSuccess: done, onError });
    const c = changes();
    if (!Object.keys(c).length) return onClose();
    update.mutate({ id: faq.id, ...c }, { onSuccess: done, onError });
  };

  const toggleGroup = (g: RaiserGroup, on: boolean) =>
    form.set(
      "audience",
      on
        ? RAISER_GROUPS.map(o => o.value).filter(x => x === g || v.audience.includes(x))
        : v.audience.filter(x => x !== g)
    );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={faq ? "Edit FAQ" : "New FAQ"}
      subtitle="People read it before raising a ticket"
      wide
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={create.isPending || update.isPending} onClick={() => submit()}>
            {faq ? "Save" : v.isPublished ? "Publish" : "Save draft"}
          </Button>
        </>
      }
    >
      <form noValidate className="stack" onSubmit={submit}>
        <TextInput
          label="Question"
          required
          maxLength={200}
          placeholder="For example: How do I pay fees online?"
          {...form.text("question")}
        />
        <Textarea
          label="Answer"
          required
          rows={8}
          maxLength={5000}
          hint="Plain text. Leave a blank line between paragraphs"
          {...form.text("answer")}
        />
        <Select
          label="Category"
          options={categoryOptions}
          required
          hint="Shown when someone raises a ticket in it"
          {...form.text("categoryId")}
        />
        <Field label="Who reads it" required error={form.errors.audience}>
          <div className="grid-2">
            {RAISER_GROUPS.map(g => (
              <Checkbox
                key={g.value}
                label={g.label}
                checked={v.audience.includes(g.value)}
                onChange={e => toggleGroup(g.value, e.target.checked)}
              />
            ))}
          </div>
        </Field>
        <div className="grid-2">
          <Field label="Status" hint="A draft is seen only by helpdesk managers and admins">
            <Switch
              label={v.isPublished ? "Published" : "Draft"}
              checked={v.isPublished}
              onChange={on => form.set("isPublished", on)}
            />
          </Field>
          <TextInput
            label="Order"
            type="number"
            min={0}
            max={10000}
            hint="Lower numbers come first"
            {...form.text("sortOrder")}
          />
        </div>
      </form>
    </Drawer>
  );
}
