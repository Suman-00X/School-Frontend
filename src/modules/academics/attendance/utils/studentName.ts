import { fullName } from "@/common/utils/format";

/* A student's name as the registers show it */
export const studentName = (s: { firstName?: string; lastName?: string }) => fullName(s) || "Student";
