import { FilePlus2, Receipt, Trash2 } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useMoney } from "@/common/hooks";
import { Badge, Button, ButtonLink } from "@/common/ui";
import type { FeeStructure, StructureKind } from "../api/feeStructures";
import { KIND_LABELS } from "../utils/structureForm";
import { itemsTotal, type ItemRow } from "../utils/itemRows";

/* The bar above a fee structure: its class, year and total, with its invoices and remove */
export function StructureSummary({
  structure,
  usage,
  kind,
  items,
  frozen,
  canEdit,
  onRemove,
  removing
}: {
  structure: FeeStructure | null;
  usage: boolean;
  kind: StructureKind;
  items: ItemRow[];
  frozen: boolean;
  canEdit: boolean;
  onRemove: () => void;
  removing: boolean;
}) {
  const { can } = useAuth();
  const money = useMoney();
  const { selected: year, readOnly: archived } = useAcademicYear();
  return (
    <div className="structure-summary">
      {structure ? (
        <>
          <span>
            <span className="muted">Class</span> <strong>{structure.class?.className ?? "Every class"}</strong>
          </span>
          <span>
            <span className="muted">Year</span>{" "}
            <strong>{year?.id === structure.academicYearId ? year.yearName : "Another year"}</strong>
          </span>
          {usage ? (
            <span>
              <span className="muted">Billed</span> <strong>{KIND_LABELS[kind]}, by month</strong>
            </span>
          ) : (
            <span>
              <span className="muted">Annual total</span> <strong className="amount">{money(itemsTotal(items))}</strong>
            </span>
          )}
          {frozen && <Badge tone="warning">Invoices issued</Badge>}
          <span style={{ marginLeft: "auto" }} className="row">
            {can("finance.invoices.read") && (
              <ButtonLink icon={<Receipt />} to={`/finance/invoices?feeStructureId=${structure.id}`}>
                Invoices
              </ButtonLink>
            )}
            {can("finance.invoices.issue") && !archived && year?.id === structure.academicYearId && (
              <ButtonLink icon={<FilePlus2 />} to={`/finance/invoices?generate=${structure.id}`}>
                Generate invoices
              </ButtonLink>
            )}
            {canEdit && (
              <Button
                icon={<Trash2 />}
                variant="ghost"
                onClick={onRemove}
                loading={removing}
                disabled={structure.inUse}
                title={
                  structure.inUse ? "Invoices have been issued from it: cancel them before removing it" : undefined
                }
              >
                Remove
              </Button>
            )}
          </span>
        </>
      ) : (
        <span className="muted">
          For {year?.yearName ?? "the selected year"}. Students of the class are billed from it, one invoice per
          installment of their plan.
        </span>
      )}
    </div>
  );
}
