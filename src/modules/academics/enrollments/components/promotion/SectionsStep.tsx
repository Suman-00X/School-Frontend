import { ButtonLink, Card, EmptyState, Select, type Option } from "@/common/ui";
import { SectionSelect } from "../../../shared/components/SectionSelect";
import { SETUP_PATHS } from "../../../shared/utils/paths";

/* Step 1: the section to promote, the year and the section everyone moves into */
export function SectionsStep({
  yearName,
  yearOptions,
  fromSection,
  toYear,
  toSection,
  fromHint,
  sectionOptions,
  sectionsLoading,
  onFromSection,
  onToYear,
  onToSection
}: {
  yearName: string;
  yearOptions: Option[];
  fromSection: string;
  toYear: string;
  toSection: string;
  fromHint: string;
  sectionOptions: Option[];
  sectionsLoading: boolean;
  onFromSection: (sectionId: string) => void;
  onToYear: (yearId: string) => void;
  onToSection: (sectionId: string) => void;
}) {
  return (
    <Card title="Sections">
      {!yearOptions.length ? (
        <EmptyState
          title="There is no year to promote into"
          message="Create next year and its sections first."
          actions={<ButtonLink to={SETUP_PATHS.academicYears}>Academic years</ButtonLink>}
        />
      ) : (
        <div className="form-grid">
          <SectionSelect
            label={`From (${yearName})`}
            value={fromSection}
            required
            hint={fromHint}
            onChange={e => onFromSection(e.target.value)}
          />
          <div />
          <Select
            label="Into year"
            required
            options={yearOptions}
            value={toYear}
            placeholder="Pick the year"
            hint="Students are enrolled in this year"
            onChange={e => onToYear(e.target.value)}
          />
          <Select
            label="Into section"
            required
            searchable
            options={sectionOptions}
            value={toSection}
            disabled={!toYear}
            placeholder={
              !toYear
                ? "Pick the year first"
                : sectionsLoading
                  ? "Loading sections…"
                  : sectionOptions.length
                    ? "Pick the section"
                    : "That year has no sections yet"
            }
            hint="Where everyone goes unless you say otherwise"
            onChange={e => onToSection(e.target.value)}
          />
        </div>
      )}
    </Card>
  );
}
