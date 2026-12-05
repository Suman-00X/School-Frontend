import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download } from "lucide-react";
import { errorMessage, isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { Button, Checkbox, Dialog, FileDrop, Select, TextInput, useToast } from "@/common/ui";
import { downloadTemplate, useImportTypes, useUpload, type ImportKind, type UploadOptions } from "../api/imports";

const MAX_BYTES = 5 * 1024 * 1024;

const DATE_OPTIONS: Record<string, string> = { asOfDate: "Balances as of", dueDate: "Due on" };

/* AUD-031: one dialog for every kind the user may import. The kind's options (year, dates,
   keeping old admission numbers) come from GET /administration/imports/types. */
export function UploadDialog({
  open,
  onClose,
  slug: initialSlug
}: {
  open: boolean;
  onClose: () => void;
  slug?: string;
}) {
  const toast = useToast();
  const navigate = useNavigate();
  const { years, current } = useAcademicYear();
  const types = useImportTypes();
  const upload = useUpload();
  const [slug, setSlug] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<UploadOptions>({});
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<{ message: string; noYear?: boolean } | null>(null);

  const kinds = types.data ?? [];
  /* The only kind the user may run is chosen for them */
  const chosen = slug || (kinds.length === 1 ? kinds[0].slug : "");
  const kind: ImportKind | undefined = kinds.find(k => k.slug === chosen);
  const has = (option: string) => !!kind?.options.some(o => o.option === option);
  const describe = (option: string) => kind?.options.find(o => o.option === option)?.label;
  /* A kind's options start from the API's defaults (the current year, today) */
  const defaults = (): UploadOptions => ({ academicYearId: current?.id, continueSeries: true });

  /* Starts afresh when the dialog opens (or its kind or the current year changes while open),
     adjusted while rendering, not in an effect */
  const [seenOpen, setSeenOpen] = useState<{ open: boolean; initialSlug?: string; yearId?: string } | null>(null);
  if (!seenOpen || seenOpen.open !== open || seenOpen.initialSlug !== initialSlug || seenOpen.yearId !== current?.id) {
    setSeenOpen({ open, initialSlug, yearId: current?.id });
    if (open) {
      setFile(null);
      setError(null);
      setSlug(initialSlug ?? "");
      setOptions({ academicYearId: current?.id, continueSeries: true });
    }
  }

  const chooseKind = (next: string) => {
    setSlug(next);
    setError(null);
    setOptions(defaults());
  };

  const set = (option: string, value: string | boolean | undefined) => setOptions(o => ({ ...o, [option]: value }));

  const template = async () => {
    if (!kind) return;
    setDownloading(true);
    try {
      await downloadTemplate(kind.slug);
    } catch (e) {
      toast.error(e);
    } finally {
      setDownloading(false);
    }
  };

  const submit = () => {
    if (!kind) return setError({ message: "Choose what to import." });
    if (!file) return setError({ message: "Choose a CSV file to import." });
    setError(null);
    /* Only the options this kind has; continueSeries only matters when numbers are kept */
    const sent: UploadOptions = {};
    for (const { option } of kind.options) sent[option] = options[option];
    if (has("keepAdmissionNumbers") && options.keepAdmissionNumbers) {
      sent.keepAdmissionNumbers = true;
      if (options.continueSeries === false) sent.continueSeries = false;
    } else delete sent.keepAdmissionNumbers;
    upload.mutate(
      { slug: kind.slug, file, options: sent },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
          navigate(`/administration/imports/${res.data.id}`);
        },
        onError: e =>
          setError({
            message: errorMessage(e),
            noYear: isApiError(e) && e.status === 422 && /academic year/i.test(e.message)
          })
      }
    );
  };

  const yearOptions = years
    .filter(y => !y.archivedAt)
    .map(y => ({ value: y.id, label: `${y.yearName}${y.isCurrent ? " (current)" : ""}` }));
  const students = kind?.type === "STUDENTS";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={kind ? `Import ${kind.label.toLowerCase()}` : "Import from a file"}
      /* Errors take the footer's status line, so the dialog never grows */
      footerStatus={
        error && (
          <>
            {error.message}
            {error.noYear && (
              <>
                {" "}
                <Link to="/academics/academic-years">Set up academic years</Link>
              </>
            )}
          </>
        )
      }
      footer={
        <>
          <Button onClick={onClose} disabled={upload.isPending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} loading={upload.isPending} disabled={!file || !kind}>
            Upload and match columns
          </Button>
        </>
      }
    >
      <div className="stack">
        <Select
          label="What to import"
          value={chosen}
          onChange={e => chooseKind(e.target.value)}
          options={kinds.map(k => ({ value: k.slug, label: k.label }))}
          placeholder={types.isLoading ? "Loading…" : "Choose"}
          hint={kind?.description}
        />
        {kind && (
          <div className="row-between small">
            <span className="muted">Start from the template: its example row imports as it is.</span>
            <Button size="sm" icon={<Download />} loading={downloading} onClick={() => void template()}>
              Template
            </Button>
          </div>
        )}
        {has("academicYearId") && yearOptions.length > 0 && (
          <Select
            label={students ? "Admit into academic year" : "Bill in academic year"}
            value={String(options.academicYearId ?? "")}
            onChange={e => set("academicYearId", e.target.value || undefined)}
            options={yearOptions}
            placeholder={current ? undefined : "The current year"}
            hint={
              students
                ? "Each row is enrolled in its class and section of this year."
                : "The previous dues are invoices of this year."
            }
          />
        )}
        {kind && (has("asOfDate") || has("dueDate")) && (
          <div className="form-grid">
            {Object.keys(DATE_OPTIONS)
              .filter(has)
              .map(option => (
                <TextInput
                  key={option}
                  type="date"
                  label={
                    kind.type === "INVENTORY_STOCK" && option === "asOfDate" ? "Stock counted on" : DATE_OPTIONS[option]
                  }
                  value={String(options[option] ?? "")}
                  onChange={e => set(option, e.target.value || undefined)}
                  hint={describe(option)}
                />
              ))}
          </div>
        )}
        {has("keepAdmissionNumbers") && (
          <div className="stack" style={{ gap: 6 }}>
            <Checkbox
              label="Keep the admission numbers from the old system"
              checked={!!options.keepAdmissionNumbers}
              onChange={e => set("keepAdmissionNumbers", e.target.checked)}
            />
            {options.keepAdmissionNumbers && (
              <Checkbox
                label="New admissions continue after the highest kept number"
                checked={options.continueSeries !== false}
                onChange={e => set("continueSeries", e.target.checked)}
              />
            )}
          </div>
        )}
        <FileDrop
          accept=".csv,text/csv"
          maxBytes={MAX_BYTES}
          file={file}
          onFile={f => {
            setError(null);
            setFile(f);
          }}
          onReject={message => setError({ message })}
          hint="CSV, up to 5 MB and 5,000 rows"
        />
      </div>
    </Dialog>
  );
}
