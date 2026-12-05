/* FI-03 · Fee structure (detail and create): items, offered plans and late fee of one structure */
import { useParams } from "react-router-dom";
import { isApiError } from "@/common/api";
import { DrillHeader } from "@/common/layout/ShellHeader";
import { Card, ErrorState, NotFound, Page, SkeletonBlock } from "@/common/ui";
import { SETUP_PATHS } from "../../shared";
import { useStructure } from "../api/feeStructures";
import { StructureEditor } from "../components/StructureEditor";
import "../components/feeStructures.css";

export default function FeeStructurePage() {
  const { feeStructureId } = useParams();
  const isNew = !feeStructureId;
  const structure = useStructure(feeStructureId ?? null);

  return (
    <Page>
      <DrillHeader
        back={SETUP_PATHS.feeStructures}
        backLabel="Back to fee structures"
        title={isNew ? "New fee structure" : (structure.data?.name ?? "Fee structure")}
      />
      {isNew ? (
        <StructureEditor structure={null} />
      ) : structure.error ? (
        isApiError(structure.error) && structure.error.status === 404 ? (
          <NotFound message="This fee structure does not exist or was removed." />
        ) : (
          <ErrorState error={structure.error} onRetry={() => void structure.refetch()} />
        )
      ) : !structure.data ? (
        <div className="structure-layout">
          <div>
            <Card title="Fee items">
              <SkeletonBlock lines={6} />
            </Card>
          </div>
          <div>
            <Card title="Plans">
              <SkeletonBlock lines={3} />
            </Card>
            <Card title="Late fee">
              <SkeletonBlock lines={2} />
            </Card>
          </div>
        </div>
      ) : (
        <StructureEditor key={structure.data.id} structure={structure.data} />
      )}
    </Page>
  );
}
