import { useState } from "react";
import { FilePlus2, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  Field,
  PageHeader,
  SkeletonBlock,
  TextInput,
  Textarea,
  useConfirm,
  useToast,
  type Column
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import {
  NOTICES_PATH,
  createNoticeDraft,
  deleteNoticeDraft,
  publishNotice,
  updateNoticeDraft,
  useNoticeTemplate,
  useNotices,
  type PrivacyNotice
} from "../api/privacy";
import { NoticeText } from "../components/NoticeText";

/* AUD-034: the school's privacy notice. Start from the product's template (to be reviewed by the
   school) or the notice in force, edit the draft, publish it as the next version: everyone
   acknowledges it at their next sign-in. */
export default function PrivacyNoticePage() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const notices = useNotices();
  const list = notices.data?.notices ?? [];
  const inForce = list.find(n => n.inForce) ?? null;
  const draft = list.find(n => n.status === "DRAFT") ?? null;
  const template = useNoticeTemplate(!!notices.data && !inForce);
  const manage = can("privacy.notices.manage");
  const done = {
    onSuccess: (res: { message: string }) => toast.success(res.message),
    onError: (e: unknown) => toast.error(e)
  };
  const create = useApiMutation(createNoticeDraft, { invalidate: [NOTICES_PATH] });
  const publish = useApiMutation(publishNotice, { invalidate: [NOTICES_PATH, "/me/privacy"] });
  const remove = useApiMutation(deleteNoticeDraft, { invalidate: [NOTICES_PATH] });

  if (notices.error) return <ErrorState error={notices.error} onRetry={() => void notices.refetch()} />;
  if (!notices.data) return <SkeletonBlock lines={10} />;

  const shown = inForce ?? template.data;
  const versions: Column<PrivacyNotice>[] = [
    {
      key: "version",
      header: "Version",
      render: n => (n.version ? `v${n.version}` : <Badge tone="warning">Draft</Badge>)
    },
    { key: "title", header: "Title", render: n => n.title },
    { key: "publishedAt", header: "Published", render: n => (n.publishedAt ? formatDate(n.publishedAt) : "—") },
    {
      key: "acks",
      header: "Acknowledged by",
      align: "right",
      render: n => (n.status === "PUBLISHED" ? n.acknowledgements : "—")
    },
    { key: "inForce", header: "", render: n => n.inForce && <Badge tone="success">In force</Badge> }
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Privacy notice"
        actions={
          manage &&
          !draft && (
            <>
              <Button
                icon={<FilePlus2 />}
                loading={create.isPending}
                onClick={() => create.mutate({ fromTemplate: true }, done)}
              >
                Draft from the template
              </Button>
              {inForce && (
                <Button
                  variant="primary"
                  icon={<FilePlus2 />}
                  loading={create.isPending}
                  onClick={() => create.mutate({}, done)}
                >
                  New version
                </Button>
              )}
            </>
          )
        }
      />
      {!inForce && (
        <Alert tone="warning" title="No notice published yet">
          Families and staff see the product's template below, marked as not yet published by the school. Review it with
          your legal adviser, adapt it to your school, and publish it.
        </Alert>
      )}
      {draft && manage && (
        <DraftEditor
          key={`${draft.id}:${draft.updatedAt ?? ""}`}
          draft={draft}
          publishing={publish.isPending}
          onPublish={async () => {
            const ok = await confirm({
              title: "Publish this notice",
              message:
                "It becomes the notice in force. Everyone is asked to acknowledge it at their next sign-in. A published version cannot be changed.",
              confirmLabel: "Publish"
            });
            if (ok) publish.mutate(draft.id!, done);
          }}
          onDelete={() => remove.mutate(draft.id!, done)}
        />
      )}
      {shown && (
        <Card title={inForce ? `In force: version ${inForce.version}` : "Template (to be reviewed by the school)"}>
          <h2>{shown.title}</h2>
          <NoticeText body={shown.body} />
        </Card>
      )}
      <Card flush title="Versions">
        <DataTable columns={versions} rows={list} rowKey={n => n.id!} />
      </Card>
    </div>
  );
}

function DraftEditor({
  draft,
  publishing,
  onPublish,
  onDelete
}: {
  draft: PrivacyNotice;
  publishing: boolean;
  onPublish: () => void;
  onDelete: () => void;
}) {
  const toast = useToast();
  /* Starts from the saved draft; a save remounts the editor with it (key) */
  const [title, setTitle] = useState(draft.title);
  const [body, setBody] = useState(draft.body);
  const save = useApiMutation(updateNoticeDraft, { invalidate: [NOTICES_PATH] });
  const dirty = title !== draft.title || body !== draft.body;

  return (
    <Card
      title="Draft"
      subtitle={
        draft.fromTemplate
          ? "Still the unchanged template: edit it for your school before publishing"
          : "Not published yet"
      }
      footer={
        <div className="row">
          <Button icon={<Trash2 />} variant="ghost" onClick={onDelete}>
            Delete draft
          </Button>
          <Button
            loading={save.isPending}
            disabled={!dirty}
            onClick={() =>
              save.mutate(
                { id: draft.id!, title, body },
                { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) }
              )
            }
          >
            Save draft
          </Button>
          <Button
            variant="primary"
            icon={<Send />}
            loading={publishing}
            disabled={dirty || draft.fromTemplate}
            onClick={onPublish}
          >
            Publish
          </Button>
        </div>
      }
    >
      <div className="stack">
        <Field label="Title" required>
          <TextInput value={title} maxLength={150} onChange={e => setTitle(e.target.value)} />
        </Field>
        <Field
          label="Text"
          hint="Plain text. Leave a blank line between paragraphs; a short line on its own above a paragraph is its heading."
        >
          <Textarea rows={18} value={body} onChange={e => setBody(e.target.value)} />
        </Field>
      </div>
    </Card>
  );
}
