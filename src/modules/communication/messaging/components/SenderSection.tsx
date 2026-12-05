import { useState, type ReactNode } from "react";
import { Mail, MessageCircle, Smartphone } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Alert, Button, Card, Field, PasswordInput, RadioGroup, TextInput, useToast } from "@/common/ui";
import {
  MESSAGING_PATH,
  driverNote,
  updateMessagingSettings,
  type MessagingSettings,
  type MessagingSettingsChanges
} from "../api/messaging";

const SCHOOL_NAME_MAX = 30;

/* Only what changed; "" clears (sent as null) */
function changed<T extends Record<string, string | boolean>>(
  before: T,
  now: T
): Partial<Record<keyof T, string | boolean | null>> {
  const out: Partial<Record<keyof T, string | boolean | null>> = {};
  for (const key of Object.keys(now) as (keyof T)[]) {
    const a = before[key];
    const b = now[key];
    if (typeof b === "string" ? b.trim() !== String(a ?? "").trim() : b !== a)
      out[key] = typeof b === "string" ? b.trim() || null : b;
  }
  return out;
}

function useSave(section: keyof MessagingSettingsChanges, setErrors: (e: Record<string, string>) => void) {
  const toast = useToast();
  const save = useApiMutation(updateMessagingSettings, { invalidate: [MESSAGING_PATH] });
  const run = (body: Record<string, unknown>, onSaved?: () => void) => {
    if (!Object.keys(body).length) return;
    setErrors({});
    save.mutate({ [section]: body } as MessagingSettingsChanges, {
      onSuccess: res => {
        toast.success(res.message);
        onSaved?.();
      },
      onError: err => {
        /* "sms.senderId" -> "senderId"; a 422 (own sender without its ids) is said on the card */
        if (isApiError(err) && err.isValidation)
          setErrors(Object.fromEntries(err.details.map(d => [d.field.replace(/^\w+\./, ""), d.message])));
        else setErrors({ _form: isApiError(err) ? err.message : String(err) });
      }
    });
  };
  return { run, pending: save.isPending };
}

function SenderCard({
  icon,
  title,
  subtitle,
  note,
  error,
  editable,
  dirty,
  pending,
  onSave,
  children
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  note: string | null;
  error?: string;
  editable: boolean;
  dirty: boolean;
  pending: boolean;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <Card
      title={
        <span className="row" style={{ gap: 8 }}>
          {icon}
          {title}
        </span>
      }
      subtitle={subtitle}
      footer={
        editable && (
          <div className="row-between" style={{ width: "100%" }}>
            <span className="field-error small">{error}</span>
            <Button variant="primary" disabled={!dirty} loading={pending} onClick={onSave}>
              Save
            </Button>
          </div>
        )
      }
    >
      <div className="stack">
        {note && <Alert tone="warning">{note}</Alert>}
        {children}
      </div>
    </Card>
  );
}

/* SMS: the platform's sender, or the school's own DLT header and principal entity id */
function SmsCard({ s, editable }: { s: MessagingSettings["sms"]; editable: boolean }) {
  const initial = {
    ownSender: s.ownSender,
    senderId: s.senderId ?? "",
    entityId: s.entityId ?? "",
    schoolName: s.schoolName ?? ""
  };
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSave("sms", setErrors);
  const diff = changed(initial, v);
  const set = (key: keyof typeof v, value: string | boolean) => setV(x => ({ ...x, [key]: value }));

  const submit = () => {
    const e: Record<string, string> = {};
    if (v.ownSender && !v.senderId.trim()) e.senderId = "is required for the school's own sender";
    else if (v.senderId.trim() && !/^[A-Za-z0-9]{3,11}$/.test(v.senderId.trim()))
      e.senderId = "must be the registered header (usually 6 letters)";
    if (v.ownSender && !v.entityId.trim()) e.entityId = "is required for the school's own sender";
    else if (v.entityId.trim() && !/^\d{10,25}$/.test(v.entityId.trim())) e.entityId = "must be the DLT id (digits)";
    if (v.schoolName.trim() && v.schoolName.trim().length < 2) e.schoolName = "needs at least 2 characters";
    if (Object.keys(e).length) return setErrors(e);
    save.run(diff);
  };

  const platform = s.platform.senderId ? `header ${s.platform.senderId}` : "no header set yet";
  return (
    <SenderCard
      icon={<Smartphone size={16} />}
      title="SMS"
      subtitle="Indian operators deliver only texts registered on a DLT platform under the sender's entity"
      note={driverNote(s.driver, "SMS")}
      error={errors._form}
      editable={editable}
      dirty={Object.keys(diff).length > 0}
      pending={save.pending}
      onSave={submit}
    >
      <Field label="Who sends">
        <RadioGroup
          aria-label="SMS sender"
          disabled={!editable}
          value={v.ownSender ? "own" : "platform"}
          onChange={x => set("ownSender", x === "own")}
          options={[
            {
              value: "platform",
              label: "The platform's sender",
              description: `Its ${platform} and its registered templates. Nothing to register.`
            },
            {
              value: "own",
              label: "The school's own sender",
              description: "Your DLT header and principal entity id; register each template under Templates."
            }
          ]}
        />
      </Field>
      {v.ownSender && (
        <div className="form-grid">
          <TextInput
            label="Sender id (header)"
            required
            maxLength={11}
            className="mono"
            placeholder="e.g. GRNVLY"
            disabled={!editable}
            value={v.senderId}
            error={errors.senderId}
            hint="As registered on the DLT platform"
            onChange={e => set("senderId", e.target.value.toUpperCase())}
          />
          <TextInput
            label="Principal entity id"
            required
            inputMode="numeric"
            maxLength={25}
            className="mono"
            disabled={!editable}
            value={v.entityId}
            error={errors.entityId}
            hint="The school's DLT registration (digits)"
            onChange={e => set("entityId", e.target.value.replace(/\D/g, ""))}
          />
        </div>
      )}
      <TextInput
        label="School name in messages"
        maxLength={SCHOOL_NAME_MAX}
        disabled={!editable}
        value={v.schoolName}
        error={errors.schoolName}
        placeholder={s.effectiveSchoolName}
        hint={`At most ${SCHOOL_NAME_MAX} characters (the DLT limit for a variable). Empty: “${s.effectiveSchoolName}”.`}
        onChange={e => set("schoolName", e.target.value)}
      />
    </SenderCard>
  );
}

/* WhatsApp: the platform's number, or the school's own (phone number id and access token) */
function WhatsAppCard({ w, editable }: { w: MessagingSettings["whatsapp"]; editable: boolean }) {
  const initial = { ownNumber: w.ownNumber, phoneNumberId: w.phoneNumberId ?? "" };
  const [v, setV] = useState(initial);
  const [token, setToken] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSave("whatsapp", setErrors);
  const diff = changed(initial, v);
  const set = (key: keyof typeof v, value: string | boolean) => setV(x => ({ ...x, [key]: value }));

  const submit = () => {
    const e: Record<string, string> = {};
    if (v.ownNumber && !v.phoneNumberId.trim()) e.phoneNumberId = "is required for the school's own number";
    else if (v.phoneNumberId.trim() && !/^\d{5,25}$/.test(v.phoneNumberId.trim()))
      e.phoneNumberId = "must be the phone number id (digits)";
    if (v.ownNumber && !w.accessTokenSet && !token.trim()) e.accessToken = "is required for the school's own number";
    else if (token.trim() && token.trim().length < 20) e.accessToken = "looks too short for an access token";
    if (Object.keys(e).length) return setErrors(e);
    save.run({ ...diff, ...(token.trim() && { accessToken: token.trim() }) }, () => setToken(""));
  };

  return (
    <SenderCard
      icon={<MessageCircle size={16} />}
      title="WhatsApp"
      subtitle="Conversations start only with templates approved in WhatsApp Manager, and only to families who opted in"
      note={driverNote(w.driver, "WhatsApp")}
      error={errors._form}
      editable={editable}
      dirty={Object.keys(diff).length > 0 || !!token.trim()}
      pending={save.pending}
      onSave={submit}
    >
      <Field label="Who sends">
        <RadioGroup
          aria-label="WhatsApp sender"
          disabled={!editable}
          value={v.ownNumber ? "own" : "platform"}
          onChange={x => set("ownNumber", x === "own")}
          options={[
            {
              value: "platform",
              label: "The platform's number",
              description: w.platform.phoneNumberId
                ? "Its WhatsApp Business number and approved templates."
                : "Not set up by the platform yet."
            },
            {
              value: "own",
              label: "The school's own number",
              description: "Your WhatsApp Business number; add each approved template's name under Templates."
            }
          ]}
        />
      </Field>
      {v.ownNumber && (
        <div className="form-grid">
          <TextInput
            label="Phone number id"
            required
            inputMode="numeric"
            maxLength={25}
            className="mono"
            disabled={!editable}
            value={v.phoneNumberId}
            error={errors.phoneNumberId}
            hint="From WhatsApp Manager (digits, not the phone number)"
            onChange={e => set("phoneNumberId", e.target.value.replace(/\D/g, ""))}
          />
          <PasswordInput
            label="Access token"
            required={!w.accessTokenSet}
            autoComplete="off"
            maxLength={1000}
            disabled={!editable}
            value={token}
            error={errors.accessToken}
            placeholder={w.accessTokenSet ? "Saved: type a new one to replace it" : undefined}
            hint={w.accessTokenSet ? "A token is saved (it is never shown)" : "A permanent token of a system user"}
            onChange={e => setToken(e.target.value)}
          />
        </div>
      )}
    </SenderCard>
  );
}

/* Email: always the platform's address; the school sets the name shown and where replies go */
function EmailCard({ m, editable }: { m: MessagingSettings["email"]; editable: boolean }) {
  const initial = { fromName: m.fromName ?? "", replyTo: m.replyTo ?? "" };
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSave("email", setErrors);
  const diff = changed(initial, v);

  const submit = () => {
    const e: Record<string, string> = {};
    if (v.fromName.trim() && v.fromName.trim().length < 2) e.fromName = "needs at least 2 characters";
    if (v.replyTo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.replyTo.trim())) e.replyTo = "must be a valid email";
    if (Object.keys(e).length) return setErrors(e);
    save.run(diff);
  };

  return (
    <SenderCard
      icon={<Mail size={16} />}
      title="Email"
      subtitle={`Sent from ${m.platformFrom}`}
      note={driverNote(m.driver, "Email")}
      error={errors._form}
      editable={editable}
      dirty={Object.keys(diff).length > 0}
      pending={save.pending}
      onSave={submit}
    >
      <div className="form-grid">
        <TextInput
          label="From name"
          maxLength={80}
          disabled={!editable}
          value={v.fromName}
          error={errors.fromName}
          hint="The sender name families see. Empty: the platform's."
          onChange={e => setV(x => ({ ...x, fromName: e.target.value }))}
        />
        <TextInput
          label="Reply-to address"
          type="email"
          maxLength={254}
          disabled={!editable}
          value={v.replyTo}
          error={errors.replyTo}
          hint="Where replies go, e.g. the school office"
          onChange={e => setV(x => ({ ...x, replyTo: e.target.value }))}
        />
      </div>
    </SenderCard>
  );
}

/* Who sends the school's SMS, WhatsApp messages and email. Each card saves on its own. */
export function SenderSection({ settings }: { settings: MessagingSettings }) {
  const { can } = useAuth();
  const editable = can("communication.messaging.manage");
  /* Each card is keyed by its own saved values: a save restarts that card from the server and
     leaves unsaved edits in the others alone */
  return (
    <div className="stack">
      {!editable && <Alert tone="info">You can see these settings; only an administrator can change them.</Alert>}
      <SmsCard key={JSON.stringify(settings.sms)} s={settings.sms} editable={editable} />
      <WhatsAppCard key={JSON.stringify(settings.whatsapp)} w={settings.whatsapp} editable={editable} />
      <EmailCard key={JSON.stringify(settings.email)} m={settings.email} editable={editable} />
    </div>
  );
}
