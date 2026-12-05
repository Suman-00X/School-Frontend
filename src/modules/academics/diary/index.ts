/* academics/diary: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* A day's lines and the date picker, for the portal (PO-15) */
export { DiaryLines, DateNav, NoLines } from "./components/DiaryLines";
export { dayLabel, shiftDate, type DiaryEntry, type DiaryHomework, type DiarySignature } from "./api/diary";
