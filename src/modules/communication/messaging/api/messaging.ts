import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { OutboundChannel } from "../../shared/utils/channels";

/* Communication › Messaging (AUD-033): the school's senders, template registrations, fallback
   order and monthly usage. communication.messaging.read (ADMIN, PRINCIPAL), .manage (ADMIN). */
export const MESSAGING_PATH = "/communication/messaging";
export const SETTINGS_PATH = `${MESSAGING_PATH}/settings`;
export const TEMPLATES_PATH = `${MESSAGING_PATH}/templates`;
export const USAGE_PATH = `${MESSAGING_PATH}/usage`;

/* The alerts and messages a fallback order can be set for */
export const ROUTABLE_TYPES = ["ATTENDANCE_ABSENT", "ATTENDANCE_LOW", "FEE_REMINDER", "PAYMENT_RECEIVED", "ANNOUNCEMENT", "MESSAGE"] as const;
export type RoutableType = (typeof ROUTABLE_TYPES)[number];

export const ROUTABLE_META: Record<RoutableType, { label: string; hint: string }> = {
  ATTENDANCE_ABSENT: { label: "Absence alerts", hint: "To parents when a child is marked absent" },
  ATTENDANCE_LOW: { label: "Low-attendance warnings", hint: "When a child's attendance falls below the threshold" },
  FEE_REMINDER: { label: "Fee reminders", hint: "Due soon and overdue invoices" },
  PAYMENT_RECEIVED: { label: "Payment receipts", hint: "When a fee payment is recorded" },
  ANNOUNCEMENT: { label: "Announcements", hint: "Orders the channels the author picked" },
  MESSAGE: { label: "Messages from staff", hint: "Orders the channels the sender picked" }
};

export type MessagingSettings = {
  sms: {
    driver: string;
    ownSender: boolean;
    senderId: string | null;
    entityId: string | null;
    schoolName: string | null;
    /* What templates say when no short name is set */
    effectiveSchoolName: string;
    platform: { senderId: string | null; entityId: string | null };
  };
  whatsapp: {
    driver: string;
    ownNumber: boolean;
    phoneNumberId: string | null;
    /* The token is write-only */
    accessTokenSet: boolean;
    platform: { phoneNumberId: string | null };
  };
  email: { driver: string; fromName: string | null; replyTo: string | null; platformFrom: string };
  routes: Partial<Record<RoutableType, OutboundChannel[]>>;
  routableTypes: RoutableType[];
  channels: OutboundChannel[];
  updatedAt: string | null;
  updatedBy: string | null;
};

/* "" or null clears a value; routes: [] removes a type's order */
export type MessagingSettingsChanges = {
  sms?: { ownSender?: boolean; senderId?: string | null; entityId?: string | null; schoolName?: string | null };
  whatsapp?: { ownNumber?: boolean; phoneNumberId?: string | null; accessToken?: string | null };
  email?: { fromName?: string | null; replyTo?: string | null };
  routes?: Partial<Record<RoutableType, OutboundChannel[]>>;
};

export type TemplateChannel = "SMS" | "WHATSAPP";
export type Registration = {
  dltTemplateId: string | null;
  providerTemplateId: string | null;
  whatsappName: string | null;
  whatsappLanguage: string | null;
};

export type MessageTemplate = {
  key: string;
  channel: TemplateChannel;
  label: string;
  usedFor: string;
  /* Register exactly this text: {#var#} for DLT, {{1}} for WhatsApp */
  body: string;
  variables: string[];
  /* SCHOOL: the school's own sender is in use, so its own registration counts */
  source: "SCHOOL" | "PLATFORM";
  registered: boolean;
  school: Registration | null;
  platform: Partial<Registration> | null;
};

export type TemplateRegistration =
  | { dltTemplateId: string; providerTemplateId?: string | null }
  | { whatsappName: string; whatsappLanguage?: string | null };

export type MessagingUsage = {
  currentMonth: string;
  limits: Record<OutboundChannel, number | null>;
  months: { month: string; channels: Record<OutboundChannel, number> }[];
};

export const useMessagingSettings = () => useApiGet<MessagingSettings>(SETTINGS_PATH);
export const useMessageTemplates = () => useApiGet<MessageTemplate[]>(TEMPLATES_PATH);
export const useMessagingUsage = (months = 6) => useApiGet<MessagingUsage>(USAGE_PATH, { months });

export const updateMessagingSettings = (changes: MessagingSettingsChanges) => api.patch<MessagingSettings>(SETTINGS_PATH, changes);

export const saveTemplate = ({ channel, key, ...body }: TemplateRegistration & { channel: TemplateChannel; key: string }) =>
  api.put<MessageTemplate>(`${TEMPLATES_PATH}/${channel}/${key}`, body);

export const removeTemplate = ({ channel, key }: { channel: TemplateChannel; key: string }) => api.delete<null>(`${TEMPLATES_PATH}/${channel}/${key}`);

/* A driver that sends nothing on this server: "off" (channel not offered), "console"/"memory" (logged only) */
export const driverNote = (driver: string, channel: string) =>
  driver === "off"
    ? `${channel} is not set up on this server: nothing is sent by ${channel}.`
    : driver === "console" || driver === "memory"
      ? `${channel} is only logged on this server (test mode): nothing reaches a phone or inbox.`
      : null;
