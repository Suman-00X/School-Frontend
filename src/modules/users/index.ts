/* The users module's public API for other modules (its pages: ./routes.ts) */
/* For other modules: pick and name a student */
export { StudentSelect } from "./shared/components/StudentSelect";
export {
  useStudentSearch,
  useStudentRecord,
  studentName,
  studentOption,
  type StudentRef
} from "./shared/api/studentSearch";
