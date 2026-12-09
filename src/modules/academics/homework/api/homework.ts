import { useQuery } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { fetchAll } from "../../shared/api/fetchAll";

/* GET /academics/homework rows (header's year) and GET /academics/homework/:homeworkId */
export type Homework = Omit<Schemas["HomeworkRow"], "submissions"> &
  Partial<Pick<Schemas["HomeworkRow"], "submissions">> &
  Partial<Pick<Schemas["HomeworkDetail"], "attachments" | "assessment">>;

export type StoredFile = Schemas["StoredFile"];

/* bucketId: counts toward a scheme bucket (needs maxMarks) */
export type HomeworkInput = ApiBody<"/academics/homework", "post">;
/* bucketId null takes the homework out of its bucket; maxMarks null makes it feedback only */
export type HomeworkChanges = ApiBody<"/academics/homework/{homeworkId}", "patch">;
type GradingInput = ApiBody<"/academics/homework/{homeworkId}/submissions/{submissionId}/grading", "post">;
export type SubmissionStatus = "NOT_SUBMITTED" | "SUBMITTED" | "LATE" | "GRADED" | "RETURNED";

export type Submission = Schemas["HomeworkSubmissionWithFiles"];

/* GET /academics/homework/:homeworkId/submissions: every student of the section */
export type Submissions = Schemas["HomeworkSubmissions"];

export const HOMEWORK_PATH = "/academics/homework";
export const homeworkPath = (id: string) => `${HOMEWORK_PATH}/${segment(id)}`;

export const createHomework = (body: HomeworkInput) => api.post<Homework>(HOMEWORK_PATH, body);
export const updateHomework = ({ id, version, ...body }: HomeworkChanges & { id: string; version?: string }) =>
  api.patch<Homework>(homeworkPath(id), body, { version });
export const deleteHomework = (id: string) => api.delete<null>(homeworkPath(id));

export const uploadAttachment = ({ id, file }: { id: string; file: File }) => {
  const form = new FormData();
  form.append("file", file);
  return api.upload<StoredFile>(`${homeworkPath(id)}/attachments`, form);
};
export const removeAttachment = ({ id, fileId }: { id: string; fileId: string }) =>
  api.delete<null>(`${homeworkPath(id)}/attachments/${segment(fileId)}`);
/* A signed link valid for 5 minutes; needs no token */
export const attachmentUrl = (id: string, fileId: string) =>
  api.get<{ url: string; fileName: string }>(`${homeworkPath(id)}/attachments/${segment(fileId)}/download-url`);
/* The same for a file a student attached to their submission */
export const submissionAttachmentUrl = (id: string, submissionId: string, fileId: string) =>
  api.get<{ url: string; fileName: string }>(
    `${homeworkPath(id)}/submissions/${segment(submissionId)}/attachments/${segment(fileId)}/download-url`
  );

export const gradeSubmission = ({ id, submissionId, ...body }: GradingInput & { id: string; submissionId: string }) =>
  api.post<Submission>(`${homeworkPath(id)}/submissions/${segment(submissionId)}/grading`, body);

/* What the backend accepts for attachments (files module, category ATTACHMENT) */
export const ATTACHMENT_RULE = {
  accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,image/jpeg,image/png,image/webp",
  maxBytes: 10 * 1024 * 1024,
  hint: "PDF, Office, text or an image, up to 10 MB"
};

export const SUBMISSION_LABELS: Record<SubmissionStatus, string> = {
  NOT_SUBMITTED: "Not submitted",
  SUBMITTED: "Submitted",
  LATE: "Late",
  GRADED: "Graded",
  RETURNED: "Returned"
};

/* School-wide subjects, for names and the filter without a section */
export type SubjectRow = { id: string; subjectName: string; subjectCode: string };
export function useSubjects() {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["/academics/subjects", { all: true }],
    enabled: can("academics.subjects.read"),
    staleTime: 5 * 60_000,
    queryFn: async () =>
      (await fetchAll<SubjectRow>("/academics/subjects")).sort((a, b) => a.subjectName.localeCompare(b.subjectName))
  });
}

/* Opens an uploaded file through its signed link (a tab is opened first so popup blockers allow it) */
export async function openSigned(get: () => Promise<{ data: { url: string } }>) {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const res = await get();
    if (tab) tab.location.href = res.data.url;
    else window.open(res.data.url, "_blank", "noopener");
  } catch (e) {
    tab?.close();
    throw e;
  }
}
