import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/common/api";
import { useApiGet, useDebounce, useForm } from "@/common/hooks";
import {
  Button,
  Checkbox,
  Drawer,
  Field,
  RadioGroup,
  Select,
  TextInput,
  Textarea,
  useToast,
  type Option
} from "@/common/ui";
import {
  MAX_TICKET_FILES,
  TICKET_PRIORITIES,
  TICKET_TYPES,
  personName,
  type PickableStudent,
  type RaisableCategory,
  type RaiserApi,
  type RaiserTicketDetail,
  type TicketPriority,
  type TicketType
} from "../api/helpdesk";
import { useFaqSuggestions } from "../hooks/useFaqSuggestions";
import { FaqSuggestions } from "./FaqViews";
import { FilePicker } from "./TicketFiles";
import "./helpdesk.css";

type Values = {
  type: TicketType;
  categoryId: string;
  priority: TicketPriority;
  subject: string;
  description: string;
  studentId: string;
  isAnonymous: boolean;
};

const EMPTY: Values = {
  type: "QUERY",
  categoryId: "",
  priority: "MEDIUM",
  subject: "",
  description: "",
  studentId: "",
  isAnonymous: false
};

/* HD-01 / PO-16 · Raise a ticket: the type (segmented), the category (only those the person's
   role may use), priority, subject, description, the student it is about, files, and "stay
   anonymous" where the category allows it (then no student can be named). Below, the FAQs that
   match the category and subject ("check these articles first").
   students: a parent's children (null: no picker; a student's tickets are about themselves).
   studentSearch: staff, who search the students they may name (D-89: a teacher's sections,
   anyone enrolled for other staff). */
export function RaiseTicketDrawer({
  rapi,
  open,
  onClose,
  students,
  defaultStudentId,
  studentSearch = false,
  onRaised
}: {
  rapi: RaiserApi;
  open: boolean;
  onClose: () => void;
  students?: Option[] | null;
  defaultStudentId?: string;
  studentSearch?: boolean;
  onRaised?: (ticket: RaiserTicketDetail) => void;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const categories = useApiGet<RaisableCategory[]>(open ? rapi.categoriesPath : null);
  const form = useForm<Values>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const v = form.values;
  const category = categories.data?.find(c => c.id === v.categoryId);
  const anonymousAllowed = !!category?.allowAnonymous;
  const suggestions = useFaqSuggestions(rapi, { enabled: open, categoryId: v.categoryId, subject: v.subject });

  /* Staff: the students they may name, searched on the server as they type */
  const [studentQuery, setStudentQuery] = useState("");
  const [picked, setPicked] = useState<PickableStudent | null>(null);
  const studentQ = useDebounce(studentQuery.trim());
  const found = useApiGet<PickableStudent[]>(open && studentSearch ? rapi.studentsPath : null, {
    q: studentQ || undefined,
    limit: 20
  });
  const studentOption = (s: PickableStudent): Option => ({
    value: s.id,
    label: personName(s),
    description: `${s.admissionNumber} · ${s.section}`
  });
  const staffStudentOptions = [
    ...(picked && !found.data?.some(s => s.id === picked.id) ? [picked] : []),
    ...(found.data ?? [])
  ].map(studentOption);

  /* Start afresh when the drawer opens or is given another student (while rendering, so the first
     frame already shows it) */
  const [shown, setShown] = useState<{ open: boolean; defaultStudentId?: string } | null>(null);
  if (!shown || shown.open !== open || shown.defaultStudentId !== defaultStudentId) {
    setShown({ open, defaultStudentId });
    if (open) {
      form.reset({ ...EMPTY, studentId: defaultStudentId ?? "" });
      setFiles([]);
      setPicked(null);
      setStudentQuery("");
    }
  }

  const close = () => {
    if (!busy) onClose();
  };

  const submit = async () => {
    const errors: Record<string, string> = {};
    if (!v.categoryId) errors.categoryId = "Choose what it is about";
    if (!v.subject.trim()) errors.subject = "Give it a short subject";
    if (!v.description.trim()) errors.description = "Tell the school what happened or what you need";
    if (Object.keys(errors).length) return form.setErrors(errors);
    form.setFormError(null);
    setBusy(true);
    const anonymous = anonymousAllowed && v.isAnonymous;
    try {
      const res = await rapi.raise({
        categoryId: v.categoryId,
        type: v.type,
        priority: v.priority,
        subject: v.subject.trim(),
        description: v.description.trim(),
        ...((students || studentSearch) && v.studentId && !anonymous && { studentId: v.studentId }),
        ...(anonymous && { isAnonymous: true })
      });
      for (const file of files) {
        try {
          await rapi.upload({ id: res.data.id, file });
        } catch (e) {
          toast.error(`${file.name}: ${errorMessage(e)}`);
        }
      }
      await qc.invalidateQueries({
        predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(rapi.ticketsPath)
      });
      toast.success(res.message);
      onClose();
      onRaised?.(res.data);
    } catch (e) {
      form.setServerErrors(e);
    } finally {
      setBusy(false);
    }
  };

  const categoryOptions: Option[] = (categories.data ?? []).map(c => ({
    value: c.id,
    label: c.name,
    description: c.description ?? undefined
  }));

  return (
    <Drawer
      open={open}
      onClose={close}
      title="Raise a ticket"
      subtitle="A query, request, complaint, grievance or suggestion for the school"
      wide
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={() => void submit()}>
            Raise ticket
          </Button>
        </>
      }
    >
      <div className="stack">
        <Field label="Type" hint={TICKET_TYPES.find(t => t.value === v.type)?.description}>
          <div className="hd-segmented" role="radiogroup" aria-label="Type">
            {TICKET_TYPES.map(t => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={v.type === t.value}
                title={t.description}
                onClick={() => form.set("type", t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Field>
        <Select
          label="Category"
          required
          placeholder={categories.isLoading ? "Loading…" : "What is it about?"}
          options={categoryOptions}
          hint={
            categories.error
              ? errorMessage(categories.error)
              : anonymousAllowed
                ? "You may stay anonymous in this category"
                : "Only the categories you may raise in are listed"
          }
          {...form.text("categoryId")}
          onChange={e => {
            form.set("categoryId", e.target.value);
            if (!categories.data?.find(c => c.id === e.target.value)?.allowAnonymous) form.set("isAnonymous", false);
          }}
        />
        <Field label="Priority">
          <RadioGroup
            aria-label="Priority"
            options={TICKET_PRIORITIES}
            value={v.priority}
            onChange={p => form.set("priority", p)}
          />
        </Field>
        <TextInput
          label="Subject"
          required
          maxLength={150}
          placeholder="In a few words"
          hint={
            suggestions.length
              ? `${suggestions.length} FAQ${suggestions.length === 1 ? "" : "s"} may answer this: see below`
              : undefined
          }
          {...form.text("subject")}
        />
        <Textarea
          label="Description"
          required
          rows={6}
          maxLength={5000}
          placeholder="What happened, when, and what you would like the school to do"
          hint={v.description.length > 4500 ? `${5000 - v.description.length} characters left` : undefined}
          {...form.text("description")}
        />
        {students && (
          <Select
            label="About which child"
            placeholder="Not about one child"
            options={students}
            disabled={v.isAnonymous}
            hint={v.isAnonymous ? "An anonymous ticket can't name a child" : "Optional"}
            {...form.text("studentId")}
          />
        )}
        {studentSearch && (
          <Select
            label="About a student"
            placeholder="Not about a student"
            options={staffStudentOptions}
            onSearch={setStudentQuery}
            disabled={v.isAnonymous}
            hint={
              v.isAnonymous
                ? "An anonymous ticket can't name a student"
                : "Optional. Search by name or admission number"
            }
            {...form.text("studentId")}
            onChange={e => {
              form.set("studentId", e.target.value);
              setPicked(found.data?.find(s => s.id === e.target.value) ?? (e.target.value ? picked : null));
            }}
          />
        )}
        <Field label="Files" hint={undefined}>
          <FilePicker files={files} onChange={setFiles} max={MAX_TICKET_FILES} onReject={m => form.setFormError(m)} />
        </Field>
        {/* Always the same height: the checkbox where the category allows it, else why not */}
        <div style={{ minHeight: 44 }}>
          {anonymousAllowed ? (
            <div className="stack-sm">
              <Checkbox
                label="Stay anonymous"
                checked={v.isAnonymous}
                onChange={e => {
                  form.set("isAnonymous", e.target.checked);
                  if (e.target.checked) form.set("studentId", "");
                }}
              />
              <span className="small muted">
                Your name is hidden from school staff, including the people handling it. You still follow and answer it
                here.
              </span>
            </div>
          ) : (
            <span className="small muted">
              {category ? `${category.name} tickets are not anonymous: the people handling it see who raised it.` : ""}
            </span>
          )}
        </div>
        <FaqSuggestions rapi={rapi} faqs={suggestions} />
      </div>
    </Drawer>
  );
}
