/* academics/scheduling: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* For the timetable and exam pages: their ways into the generators */
export { GenerateTimetableLink } from "./components/GenerateTimetableLink";
export { GenerateExamTimetableButton, ExamTimetableDrawer } from "./components/ExamTimetableDrawer";
export { GENERATE_TIMETABLE_PATH } from "./api/scheduling";
