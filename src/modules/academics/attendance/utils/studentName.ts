/* A student's name as the registers show it */
export const studentName = (s: { firstName?: string; lastName?: string }) => [s.firstName, s.lastName].filter(Boolean).join(" ") || "Student";
