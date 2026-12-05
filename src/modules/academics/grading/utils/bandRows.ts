import type { BandInput, GradeBand } from "../api/gradeScales";

/* A band row while editing: numbers kept as typed */
export type BandRow = {
  key: number;
  grade: string;
  minPercent: string;
  maxPercent: string;
  gradePoint: string;
  remark: string;
  isPassing: boolean;
};

let seq = 0;
export const bandRow = (b?: Partial<GradeBand>): BandRow => ({
  key: ++seq,
  grade: b?.grade ?? "",
  minPercent: b?.minPercent !== undefined ? String(b.minPercent) : "",
  maxPercent: b?.maxPercent !== undefined ? String(b.maxPercent) : "",
  gradePoint: b?.gradePoint !== undefined && b.gradePoint !== null ? String(b.gradePoint) : "",
  remark: b?.remark ?? "",
  isPassing: b?.isPassing ?? true
});

/* Best band first, as schools read a scale */
export const rowsOf = (bands: GradeBand[]) => [...bands].sort((a, b) => b.minPercent - a.minPercent).map(bandRow);

export const toBands = (rows: BandRow[]): BandInput[] =>
  rows.map(r => {
    const b: BandInput = {
      grade: r.grade.trim(),
      minPercent: Number(r.minPercent),
      maxPercent: Number(r.maxPercent),
      isPassing: r.isPassing
    };
    if (r.gradePoint.trim() !== "") b.gradePoint = Number(r.gradePoint);
    if (r.remark.trim()) b.remark = r.remark.trim();
    return b;
  });
