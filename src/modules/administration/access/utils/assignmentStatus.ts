import type { Assignment } from "../api/access";

export const isLive = (a: Assignment) => a.status === "ACTIVE" || a.status === "SCHEDULED";
