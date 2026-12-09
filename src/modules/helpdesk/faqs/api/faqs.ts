import { api, segment } from "@/common/api";
import type { Name, RaiserGroup } from "../../shared/api/helpdesk";

/* /helpdesk/faqs: writing the FAQs (helpdesk.faqs.manage: helpdesk managers and admins), drafts
   included. Readers use {base}/faqs (shared/api/helpdesk.ts). */
export const FAQS_PATH = "/helpdesk/faqs";

export type FaqStatus = "PUBLISHED" | "DRAFT";

export type ManagedFaq = {
  id: string;
  question: string;
  /* Plain text; blank lines between paragraphs */
  answer: string;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  audience: RaiserGroup[];
  isPublished: boolean;
  publishedAt: string | null;
  sortOrder: number;
  updater: Name | null;
  updatedAt: string;
  votes: { helpful: number; notHelpful: number };
};

export type FaqInput = {
  question: string;
  answer: string;
  categoryId: string | null;
  audience: RaiserGroup[];
  isPublished: boolean;
  sortOrder: number;
};

/* Every reader list (staff and portal) refreshes after a change */
export const FAQ_INVALIDATE = [FAQS_PATH, "/helpdesk/me/faqs", "/me/helpdesk/faqs"];

export const createFaq = (body: FaqInput) => api.post<ManagedFaq>(FAQS_PATH, body);
export const updateFaq = ({ id, ...body }: Partial<FaqInput> & { id: string }) =>
  api.patch<ManagedFaq>(`${FAQS_PATH}/${segment(id)}`, body);
export const removeFaq = (id: string) => api.delete<null>(`${FAQS_PATH}/${segment(id)}`);
