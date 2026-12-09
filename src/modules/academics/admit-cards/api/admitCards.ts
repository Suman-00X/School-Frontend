import { api, LONG_REQUEST_TIMEOUT_MS, segment } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";

/* An exam's admit cards (backend academics/admit-cards). Generating makes them match who is
   eligible today: cards for eligible students, withdrawn from those no longer eligible. */

export type AdmitCardStatus = "ISSUED" | "WITHDRAWN";

export type AdmitCardPaper = {
  subjectName: string;
  component: string | null;
  displayCode: string;
  examDate: string | null;
  startTime: string | null;
  endTime: string | null;
  room: string | null;
};

export type AdmitCard = {
  id: string;
  examId: string;
  studentId: string;
  sectionId: string;
  status: AdmitCardStatus;
  issuedAt: string;
  withdrawnAt: string | null;
  withdrawnReason: string | null;
  /* What the card prints, as of the last generation */
  student: {
    firstName: string | null;
    lastName: string | null;
    admissionNumber: string | null;
    rollNumber: string | null;
    section: string;
  };
  exam: { examName: string; startDate: string | null; endDate: string | null };
  papers: AdmitCardPaper[];
};

export type GenerateResult = {
  exam: { id: string; examName: string };
  issued: number;
  refreshed: number;
  withdrawn: number;
  notEligible: number;
};

export const admitCardsPath = (examId: string) => `/academics/exams/${segment(examId)}/admit-cards`;

export const generateAdmitCards = ({
  examId,
  sectionId
}: ApiBody<"/academics/exams/{examId}/admit-cards", "post"> & { examId: string }) =>
  api.post<GenerateResult>(admitCardsPath(examId), sectionId ? { sectionId } : {}, {
    timeoutMs: LONG_REQUEST_TIMEOUT_MS
  });

export const downloadAdmitCard = (card: AdmitCard) =>
  api.download(`${admitCardsPath(card.examId)}/${segment(card.id)}/pdf`, undefined, "admit-card.pdf");

/* Every issued card of a section, two to a page when they fit */
export const downloadSectionAdmitCards = (examId: string, sectionId: string) =>
  api.download(`${admitCardsPath(examId)}/pdf`, { sectionId }, "admit-cards.pdf");

/* GET /exams/:examId/admit-cards/holders?sectionId=: who in a section holds a card (U26) */
export type AdmitCardHolders = {
  /* false while the exam uses no admit cards: nobody is flagged then */
  cardsIssued: boolean;
  students: { studentId: string; status: AdmitCardStatus; withdrawnReason: string | null }[];
};

/* A student with no issued card for an exam that has cards: why, in a few words, or null */
export type NoCardMark = { label: string; reason: string };

/* Who in a section may not sit the exam, for the marks grid and the class sheet: once an exam
   has any admit card, a student without an issued one. -> studentId -> mark */
export function useNoAdmitCard(examId: string | null | undefined, sectionId: string | null | undefined) {
  const { can } = useAuth();
  const on = !!examId && !!sectionId && can("academics.admitCards.holders");
  const holders = useApiGet<AdmitCardHolders>(on ? `${admitCardsPath(examId!)}/holders` : null, { sectionId });
  const data = holders.data;
  return (studentId: string): NoCardMark | null => {
    if (!data?.cardsIssued) return null;
    const card = data.students.find(s => s.studentId === studentId);
    if (card?.status === "ISSUED") return null;
    return card
      ? {
          label: "Card withdrawn",
          reason: `Admit card withdrawn${card.withdrawnReason ? `: ${card.withdrawnReason}` : ""}`
        }
      : { label: "No admit card", reason: "No admit card for this exam: not eligible to sit it" };
  };
}

/* Has the exam any issued card (its papers' dates are printed on them)? null while unknown */
export function useAdmitCardsIssued(examId: string) {
  const { can } = useAuth();
  const cards = useApiGet<AdmitCard[]>(can("academics.admitCards.read") ? admitCardsPath(examId) : null);
  return cards.data ? cards.data.some(c => c.status === "ISSUED") : null;
}
