/* academics/timetable: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* For other modules (PO-10 "my timetable"): the read-only weekly grid and its data shape */
export { TimetableGrid } from "./components/TimetableGrid";
export { MY_TIMETABLE_PATH, type TeacherTimetable, type TimetableGridData } from "./api/timetable";
