import { SECTION_SUBJECTS_PATH } from "../../section-subjects/api/sectionSubjects";
import { TEACHER_ASSIGNMENTS_PATH } from "../../teacher-assignments/api/teacherAssignments";
import { CLASS_SUBJECTS_PATH } from "../api/classSubjects";

/* What a curriculum change refreshes: the section's and class's subjects and the teacher assignments */
export const CURRICULUM_INVALIDATE = [SECTION_SUBJECTS_PATH, CLASS_SUBJECTS_PATH, TEACHER_ASSIGNMENTS_PATH];
