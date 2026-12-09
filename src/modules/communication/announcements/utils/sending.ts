import type { AnnouncementStatus } from "../api/announcements";

/* Scheduled for now or earlier: the fan-out is under way ("Publish now" lands here first and
   becomes Published once everyone has it, B5) */
export const isSending = (a: { status: AnnouncementStatus; publishAt?: string | null }) =>
  a.status === "SCHEDULED" && !!a.publishAt && new Date(a.publishAt).getTime() <= Date.now();
