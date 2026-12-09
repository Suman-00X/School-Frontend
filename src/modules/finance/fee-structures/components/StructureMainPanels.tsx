import { useMemo } from "react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { Card, Field, RadioGroup, Select, SkeletonBlock, TextInput, Textarea, type Option } from "@/common/ui";
import { useFeeHeadOptions } from "../../fee-heads";
import { useClassOptions } from "../../shared";
import { useUsageStructure, type FeeStructure, type StructureKind } from "../api/feeStructures";
import type { StructureDraft } from "../hooks/useStructureDraft";
import { EVERY_CLASS, FROZEN, type PanelErrors } from "../utils/structureForm";
import { ItemsGrid } from "./ItemsGrid";

/* A fee structure's details, and its fee items (class fees) or the fee head its charges are billed under */
export function StructureMainPanels({
  structure,
  draft,
  canEdit,
  panelErrors,
  setPanelErrors
}: {
  structure: FeeStructure | null;
  draft: StructureDraft;
  canEdit: boolean;
  panelErrors: PanelErrors;
  setPanelErrors: (update: (p: PanelErrors) => PanelErrors) => void;
}) {
  const { form, kind, setKind, usage, frozen, items, setItems, feeHeadId, setFeeHeadId } = draft;
  const { selected: year } = useAcademicYear();
  const heads = useFeeHeadOptions();
  const classes = useClassOptions(!structure && canEdit);
  /* A head removed since keeps its row: the structure still names it */
  const headOptions: Option[] = useMemo(() => {
    const known = new Set(heads.options.map(o => o.value));
    const gone = (structure?.items ?? [])
      .filter(i => !known.has(i.feeHeadId))
      .map(i => ({ value: i.feeHeadId, label: i.feeHead.name, description: i.feeHead.code }));
    return [...heads.options, ...gone];
  }, [heads.options, structure]);
  const classOptions: Option[] = useMemo(
    () => [{ value: EVERY_CLASS, label: "Every class" }, ...classes.options],
    [classes.options]
  );
  const itemsReadOnly = !canEdit || frozen;
  /* One transport and one hostel structure a year, so nobody is billed twice */
  const transport = useUsageStructure("TRANSPORT", !structure && canEdit);
  const hostel = useUsageStructure("HOSTEL", !structure && canEdit);
  const taken = kind === "TRANSPORT" ? transport : kind === "HOSTEL" ? hostel : null;
  const hasOne = (s: FeeStructure | null, fallback: string) =>
    s ? `${year?.yearName ?? "This year"} already has one: ${s.name}` : fallback;

  return (
    <>
      <Card title="Details">
        <div className="form-grid">
          {!structure && (
            <Field
              label="What it bills"
              className="span-2"
              error={
                taken &&
                `A year has one ${kind === "TRANSPORT" ? "transport" : "hostel"} fee structure, so nobody is billed twice. Edit ${taken.name} instead.`
              }
            >
              <RadioGroup<StructureKind>
                aria-label="What it bills"
                value={kind}
                onChange={setKind}
                disabled={!canEdit}
                options={[
                  { value: "CLASS", label: "Class fees", description: "Annual amounts per fee head" },
                  {
                    value: "TRANSPORT",
                    label: "Transport",
                    description: hasOne(transport, "Each student's stop fee, by month")
                  },
                  { value: "HOSTEL", label: "Hostel", description: hasOne(hostel, "Each student's room fee, by month") }
                ]}
              />
            </Field>
          )}
          <TextInput
            label="Name"
            required
            autoFocus={!structure}
            maxLength={100}
            placeholder={`Class 6 fees ${year?.yearName ?? ""}`.trim()}
            disabled={!canEdit}
            {...form.text("name")}
          />
          {structure ? (
            <TextInput
              label="Class"
              value={structure.class?.className ?? "Every class"}
              disabled
              readOnly
              hint="The class can't change once created"
            />
          ) : (
            <Select
              label="Class"
              options={classOptions}
              required
              hint={
                usage
                  ? `Or every class: everyone with ${kind === "TRANSPORT" ? "a bus seat" : "a hostel bed"}`
                  : "Or every class, for fees everyone pays"
              }
              disabled={!canEdit}
              {...form.text("classId")}
            />
          )}
          <Textarea
            label="Description"
            rows={2}
            maxLength={1000}
            fieldClassName="span-2"
            disabled={!canEdit}
            {...form.text("description")}
          />
        </div>
      </Card>
      {usage ? (
        <Card
          title="Charges"
          subtitle={
            kind === "TRANSPORT" ? "From each student's transport assignment" : "From each student's hostel allocation"
          }
        >
          <div className="stack-sm">
            <Select
              label="Fee head"
              options={headOptions}
              value={feeHeadId}
              onChange={e => {
                setFeeHeadId(e.target.value);
                form.setErrors(er => ({ ...er, feeHeadId: "" }));
              }}
              required
              disabled={!canEdit || frozen}
              error={form.errors.feeHeadId}
              hint={frozen ? FROZEN : "Invoices list the charge under this head"}
            />
            <p className="small muted">
              Each installment bills the months from its due date&apos;s month until the next installment, at the
              monthly fee of the student&apos;s {kind === "TRANSPORT" ? "stop (or the stop's fee slab)" : "room"}. A
              month used only in part follows the pro-rata rule in Finance settings, and unpaid invoices are re-priced
              when a student joins, leaves or moves.
            </p>
          </div>
        </Card>
      ) : (
        <Card title="Fee items" subtitle="The annual amount of each fee head">
          {heads.isLoading ? (
            <SkeletonBlock lines={4} />
          ) : (
            <ItemsGrid
              rows={items}
              onChange={next => {
                setItems(next);
                setPanelErrors(p => ({ ...p, items: undefined }));
                form.setErrors(e => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith("items."))));
              }}
              headOptions={headOptions}
              errors={form.errors}
              message={panelErrors.items ?? null}
              readOnly={itemsReadOnly}
              frozenNote={frozen ? (panelErrors.items ?? FROZEN) : null}
            />
          )}
        </Card>
      )}
    </>
  );
}
