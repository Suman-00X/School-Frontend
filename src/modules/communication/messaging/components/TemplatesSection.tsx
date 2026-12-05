import { useState } from "react";
import { Copy } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  DescriptionList,
  Drawer,
  Select,
  TextInput,
  useConfirm,
  useToast,
  type Column
} from "@/common/ui";
import {
  MESSAGING_PATH,
  removeTemplate,
  saveTemplate,
  type MessageTemplate,
  type MessagingSettings,
  type Registration,
  type TemplateChannel
} from "../api/messaging";

const CHANNEL_TITLES: Record<TemplateChannel, { title: string; subtitle: string }> = {
  SMS: {
    title: "SMS templates (DLT)",
    subtitle: "Register each text exactly as shown, with {#var#} for every variable"
  },
  WHATSAPP: {
    title: "WhatsApp templates",
    subtitle: "Submit each text in WhatsApp Manager (category Utility), with {{1}}, {{2}}… for the variables"
  }
};

/* Common WhatsApp template languages; any other code can be typed */
const LANGUAGES = [
  { value: "en", label: "en", description: "English" },
  { value: "en_US", label: "en_US", description: "English (US)" },
  { value: "en_GB", label: "en_GB", description: "English (UK)" },
  { value: "hi", label: "hi", description: "Hindi" },
  { value: "ta", label: "ta", description: "Tamil" },
  { value: "te", label: "te", description: "Telugu" },
  { value: "kn", label: "kn", description: "Kannada" },
  { value: "ml", label: "ml", description: "Malayalam" },
  { value: "mr", label: "mr", description: "Marathi" },
  { value: "bn", label: "bn", description: "Bengali" },
  { value: "gu", label: "gu", description: "Gujarati" }
];

/* "DLT 1207…" / "absent_today (en)" / null */
function registrationText(channel: TemplateChannel, r: Partial<Registration> | null) {
  if (!r) return null;
  if (channel === "SMS")
    return r.dltTemplateId
      ? `DLT ${r.dltTemplateId}${r.providerTemplateId ? ` · provider ${r.providerTemplateId}` : ""}`
      : null;
  return r.whatsappName ? `${r.whatsappName} (${r.whatsappLanguage || "en"})` : null;
}

const inForce = (t: MessageTemplate) => (t.source === "SCHOOL" ? t.school : t.platform);

function RegisteredBadge({ t }: { t: MessageTemplate }) {
  return t.registered ? <Badge tone="success">Registered</Badge> : <Badge tone="warning">Not registered</Badge>;
}

/* Every fixed text the platform sends by SMS or WhatsApp, with its registration. A school using
   the platform's sender sees the platform's registrations; with its own sender it enters its own. */
export function TemplatesSection({
  templates,
  settings
}: {
  templates: MessageTemplate[];
  settings: MessagingSettings;
}) {
  const [open, setOpen] = useState<{ key: string; channel: TemplateChannel } | null>(null);
  const current = open ? templates.find(t => t.key === open.key && t.channel === open.channel) : undefined;

  const columns: Column<MessageTemplate>[] = [
    {
      key: "label",
      header: "Template",
      primary: true,
      render: t => (
        <div>
          <div>{t.label}</div>
          <div className="small muted">{t.usedFor}</div>
        </div>
      )
    },
    {
      key: "body",
      header: "Text to register",
      render: t => (
        <span
          className="small mono"
          style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
          title={t.body}
        >
          {t.body}
        </span>
      )
    },
    {
      key: "registration",
      header: "Registration",
      width: 200,
      render: t => registrationText(t.channel, inForce(t)) ?? <span className="muted">—</span>
    },
    { key: "registered", header: "Status", width: 130, render: t => <RegisteredBadge t={t} /> }
  ];

  const missing = templates.filter(t => !t.registered).length;
  return (
    <div className="stack">
      {missing > 0 && (
        <Alert tone="warning" title={`${missing} template${missing === 1 ? " is" : "s are"} not registered`}>
          A message that needs an unregistered template is not sent on that channel: staff are told when they send,
          alerts are marked skipped and the next channel of the fallback order is tried.
        </Alert>
      )}
      {(["SMS", "WHATSAPP"] as const).map(channel => {
        const rows = templates.filter(t => t.channel === channel);
        const own = channel === "SMS" ? settings.sms.ownSender : settings.whatsapp.ownNumber;
        return (
          <Card
            key={channel}
            flush
            title={CHANNEL_TITLES[channel].title}
            subtitle={
              own
                ? CHANNEL_TITLES[channel].subtitle
                : `The school uses the platform's ${channel === "SMS" ? "sender" : "number"}: these are the platform's registrations (read-only)`
            }
          >
            <DataTable
              rows={rows}
              rowKey={t => `${t.channel}:${t.key}`}
              columns={columns}
              onRowClick={t => setOpen({ key: t.key, channel: t.channel })}
            />
          </Card>
        );
      })}
      {current && (
        <TemplateDrawer key={`${current.channel}:${current.key}`} t={current} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

function TemplateDrawer({ t, onClose }: { t: MessageTemplate; onClose: () => void }) {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const editable = t.source === "SCHOOL" && can("communication.messaging.manage");
  const sms = t.channel === "SMS";
  const [v, setV] = useState({
    dltTemplateId: t.school?.dltTemplateId ?? "",
    providerTemplateId: t.school?.providerTemplateId ?? "",
    whatsappName: t.school?.whatsappName ?? "",
    whatsappLanguage: t.school?.whatsappLanguage ?? "en"
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const save = useApiMutation(saveTemplate, { invalidate: [MESSAGING_PATH] });
  const remove = useApiMutation(removeTemplate, { invalidate: [MESSAGING_PATH] });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(t.body);
      toast.success("Text copied");
    } catch {
      toast.error("The browser didn't allow copying: select the text instead");
    }
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (sms) {
      if (!/^\d{10,25}$/.test(v.dltTemplateId.trim()))
        e.dltTemplateId = "must be the DLT template id (10 to 25 digits)";
    } else {
      if (!/^[a-z0-9_]{1,512}$/.test(v.whatsappName.trim()))
        e.whatsappName = "must be the template's name (a-z, 0-9, _)";
      if (v.whatsappLanguage.trim() && !/^[a-z]{2,3}(_[A-Z]{2})?$/.test(v.whatsappLanguage.trim()))
        e.whatsappLanguage = "must be a language code such as en or hi";
    }
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length) return;
    const body = sms
      ? { dltTemplateId: v.dltTemplateId.trim(), providerTemplateId: v.providerTemplateId.trim() || null }
      : { whatsappName: v.whatsappName.trim(), whatsappLanguage: v.whatsappLanguage.trim() || null };
    save.mutate(
      { channel: t.channel, key: t.key, ...body },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: err => {
          if (isApiError(err) && err.isValidation) setErrors(err.fieldErrors());
          else setFormError(isApiError(err) ? err.message : String(err));
        }
      }
    );
  };

  const clear = async () => {
    const ok = await confirm({
      title: `Remove the registration of “${t.label}” (${sms ? "SMS" : "WhatsApp"})?`,
      message: "Messages that need this template stop going by this channel until it is registered again.",
      confirmLabel: "Remove"
    });
    if (!ok) return;
    remove.mutate(
      { channel: t.channel, key: t.key },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: err => toast.error(err)
      }
    );
  };

  const shown = inForce(t);
  return (
    <Drawer
      open
      wide
      onClose={onClose}
      title={t.label}
      subtitle={
        <>
          {sms ? "SMS" : "WhatsApp"} · {t.usedFor}
        </>
      }
      footerStatus={formError}
      footer={
        editable ? (
          <>
            {t.school && (
              <Button variant="danger" loading={remove.isPending} onClick={() => void clear()}>
                Remove registration
              </Button>
            )}
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" loading={save.isPending} onClick={submit}>
              Save
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Close</Button>
        )
      }
    >
      <div className="stack">
        <Card
          title="Text to register"
          subtitle={`Variables, in order: ${t.variables.join(", ")} (each at most 30 characters)`}
          actions={
            <Button size="sm" icon={<Copy />} onClick={() => void copy()}>
              Copy
            </Button>
          }
        >
          <pre className="mono small" style={{ whiteSpace: "pre-wrap", margin: 0 }}>
            {t.body}
          </pre>
        </Card>
        {t.source === "PLATFORM" ? (
          <>
            <Alert tone="info">
              The school sends {sms ? "SMS from the platform's sender" : "WhatsApp messages from the platform's number"}
              , so the platform's registration is used. To register your own, switch to your own{" "}
              {sms ? "sender" : "number"} under Sender.
            </Alert>
            <DescriptionList
              columns={1}
              items={[
                { label: "Status", value: <RegisteredBadge t={t} /> },
                {
                  label: "Platform's registration",
                  value: registrationText(t.channel, shown) ?? <span className="muted">Not registered yet</span>
                },
                { label: "Your own registration", value: registrationText(t.channel, t.school), hidden: !t.school }
              ]}
            />
          </>
        ) : editable ? (
          <div className="stack-sm">
            <div className="row" style={{ gap: 8 }}>
              <RegisteredBadge t={t} />
              <span className="small muted">
                {sms
                  ? "Register the text on your DLT platform under your principal entity, then enter the template id it gives."
                  : "Submit the text in WhatsApp Manager; once approved, enter its name and language."}
              </span>
            </div>
            {sms ? (
              <div className="form-grid">
                <TextInput
                  label="DLT template id"
                  required
                  inputMode="numeric"
                  maxLength={25}
                  className="mono"
                  value={v.dltTemplateId}
                  error={errors.dltTemplateId}
                  hint="Digits, from the DLT platform"
                  onChange={e => setV(x => ({ ...x, dltTemplateId: e.target.value.replace(/\D/g, "") }))}
                />
                <TextInput
                  label="Provider template id"
                  maxLength={100}
                  className="mono"
                  value={v.providerTemplateId}
                  error={errors.providerTemplateId}
                  hint="Only if your SMS provider gives its own id"
                  onChange={e => setV(x => ({ ...x, providerTemplateId: e.target.value }))}
                />
              </div>
            ) : (
              <div className="form-grid">
                <TextInput
                  label="Template name"
                  required
                  maxLength={512}
                  className="mono"
                  value={v.whatsappName}
                  error={errors.whatsappName}
                  hint="As approved, e.g. absent_today"
                  onChange={e =>
                    setV(x => ({ ...x, whatsappName: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_") }))
                  }
                />
                <Select
                  label="Language"
                  creatable
                  options={LANGUAGES}
                  value={v.whatsappLanguage}
                  error={errors.whatsappLanguage}
                  hint="The language it was approved in"
                  onChange={e => setV(x => ({ ...x, whatsappLanguage: e.target.value }))}
                />
              </div>
            )}
          </div>
        ) : (
          <DescriptionList
            columns={1}
            items={[
              { label: "Status", value: <RegisteredBadge t={t} /> },
              {
                label: "School's registration",
                value: registrationText(t.channel, shown) ?? <span className="muted">Not registered yet</span>
              }
            ]}
          />
        )}
      </div>
    </Drawer>
  );
}
