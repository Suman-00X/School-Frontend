import { api, segment } from "@/common/api";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";
import type { DeliveryStatus } from "../../shared/utils/channels";

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type AnnouncementStatus = Announcement["status"];

/* Per channel, every delivery status (AUD-033: QUEUED, DELIVERED, STANDBY and NOT_NEEDED too) */
export type DeliveryCounts = Partial<Record<DeliveryStatus, number>>;

/* createdBy is the author's user id (no name embedded); publishAt is set once published or
   scheduled; recipientCount is known after the fan-out */
export type Announcement = Schemas["Announcement"];
/* GET by id: a published one carries its delivery report */
export type AnnouncementDetail = Schemas["AnnouncementDetail"];

type NewAnnouncement = ApiBody<"/communication/announcements", "post">;
/* The app always sends the channels (IN_APP among them) */
export type AnnouncementInput = NewAnnouncement & { channels: NonNullable<NewAnnouncement["channels"]> };
export type AnnouncementChanges = ApiBody<"/communication/announcements/{announcementId}", "patch">;
export type AnnouncementFilters = ApiQuery<"/communication/announcements">;

export const ANNOUNCEMENTS_PATH = "/communication/announcements";

export const createAnnouncement = (body: AnnouncementInput) => api.post<Announcement>(ANNOUNCEMENTS_PATH, body);

export const updateAnnouncement = ({ id, ...body }: AnnouncementChanges & { id: string }) =>
  api.patch<Announcement>(`${ANNOUNCEMENTS_PATH}/${segment(id)}`, body);

export const deleteAnnouncement = (id: string) => api.delete<null>(`${ANNOUNCEMENTS_PATH}/${segment(id)}`);

/* No publishAt publishes now; a future time schedules (or reschedules) it */
export const publishAnnouncement = ({
  id,
  publishAt
}: { id: string } & ApiBody<"/communication/announcements/{announcementId}/publication", "post">) =>
  api.post<Announcement>(`${ANNOUNCEMENTS_PATH}/${segment(id)}/publication`, publishAt ? { publishAt } : {});

export const isEditable = (a: Pick<Announcement, "status">) => a.status !== "PUBLISHED";
