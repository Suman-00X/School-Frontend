import { Button, Select } from "@/common/ui";

type Option = { value: string; label: string; description?: string };

/* The marks entry picks: exam, section, one paper or all of them, and the paper */
export function MarksFilters({
  examId,
  sectionId,
  paperId,
  allPapers,
  examsLoading,
  examOptions,
  sectionOptions,
  paperOptions,
  onExam,
  onSection,
  onAllPapers,
  onPaper
}: {
  examId: string;
  sectionId: string;
  paperId: string;
  allPapers: boolean;
  examsLoading: boolean;
  examOptions: Option[];
  sectionOptions: Option[];
  paperOptions: Option[];
  onExam: (examId: string) => void;
  onSection: (sectionId: string) => void;
  onAllPapers: (all: boolean) => void;
  onPaper: (paperId: string) => void;
}) {
  return (
    <div className="filter-bar">
      <Select
        label="Exam"
        className="select-sm"
        value={examId}
        options={examOptions}
        placeholder={examsLoading ? "Loading exams…" : "Pick an exam"}
        required
        onChange={e => onExam(e.target.value)}
      />
      <Select
        label="Section"
        className="select-sm"
        value={sectionId}
        options={sectionOptions}
        placeholder={!examId ? "Pick the exam first" : "Pick a section"}
        required
        disabled={!examId || !sectionOptions.length}
        onChange={e => onSection(e.target.value)}
      />
      <div className="field">
        <span className="field-label">Show</span>
        <div className="mg-toggle" role="group" aria-label="Show">
          <Button
            size="sm"
            variant={!allPapers ? "primary" : "default"}
            aria-pressed={!allPapers}
            onClick={() => onAllPapers(false)}
          >
            One paper
          </Button>
          <Button
            size="sm"
            variant={allPapers ? "primary" : "default"}
            aria-pressed={allPapers}
            onClick={() => onAllPapers(true)}
          >
            All papers
          </Button>
        </div>
      </div>
      <Select
        label="Paper"
        className="select-sm"
        value={!allPapers ? paperId : ""}
        options={paperOptions}
        placeholder={allPapers ? "Every paper of the section" : "Pick a paper"}
        required
        disabled={allPapers || !paperOptions.length}
        onChange={e => onPaper(e.target.value)}
      />
    </div>
  );
}
