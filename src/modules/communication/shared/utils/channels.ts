import type { LucideIcon } from "lucide-react";
import { Mail, MessageCircle, MessageSquareText, Smartphone } from "lucide-react";

/* Delivery channels. In-app is always on (every message lands in the inbox); email, SMS and
   WhatsApp are delivered by background jobs (AUD-033). */
export const CHANNELS = ["IN_APP", "EMAIL", "SMS", "WHATSAPP"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_META: Record<Channel, { label: string; icon: LucideIcon }> = {
  IN_APP: { label: "In-app", icon: MessageSquareText },
  EMAIL: { label: "Email", icon: Mail },
  SMS: { label: "SMS", icon: Smartphone },
  WHATSAPP: { label: "WhatsApp", icon: MessageCircle }
};

export const SMS_COST_NOTE = "SMS is charged per message by your SMS provider; a long text counts as several messages.";
/* SMS and WhatsApp carry a fixed registered text ("New message: <title>"), pointing to the app */
export const TEMPLATE_NOTE =
  "SMS and WhatsApp send a short registered notice with the title; the message itself is read in the app.";

/* A delivery's state per channel (AUD-033), as the delivery reports count them */
export const DELIVERY_STATUSES = [
  "PENDING",
  "QUEUED",
  "SENT",
  "DELIVERED",
  "FAILED",
  "SKIPPED",
  "STANDBY",
  "NOT_NEEDED"
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const DELIVERY_META: Record<DeliveryStatus, { label: string; color: string; hint: string }> = {
  DELIVERED: { label: "Delivered", color: "var(--success)", hint: "The provider reported it delivered" },
  SENT: { label: "Sent", color: "var(--primary)", hint: "Handed to the mail server or the operator" },
  QUEUED: { label: "Queued", color: "var(--info-text)", hint: "Accepted by the provider, waiting for its report" },
  PENDING: { label: "Pending", color: "var(--warning)", hint: "Waiting to be sent" },
  STANDBY: {
    label: "Waiting (fallback)",
    color: "var(--border-strong)",
    hint: "A later channel of the fallback order, tried if the earlier ones fail"
  },
  NOT_NEEDED: {
    label: "Not needed",
    color: "var(--border)",
    hint: "An earlier channel of the fallback order got through"
  },
  SKIPPED: {
    label: "Skipped",
    color: "var(--text-3)",
    hint: "Not sent: no number, no consent, template not registered, monthly limit or channel off"
  },
  FAILED: { label: "Failed", color: "var(--danger)", hint: "Refused or undeliverable" }
};

/* The outbound channels a school's messages are counted, limited and ordered by */
export const OUTBOUND_CHANNELS = ["EMAIL", "SMS", "WHATSAPP"] as const;
export type OutboundChannel = (typeof OUTBOUND_CHANNELS)[number];

/* Who an announcement can go to (the API's audience roles): the school's roles, and the
   managers of the add-on modules, listed apart */
export const CORE_AUDIENCE_ROLES = [
  "ADMIN",
  "PRINCIPAL",
  "ACCOUNTANT",
  "STAFF",
  "TEACHER",
  "STUDENT",
  "PARENT"
] as const;
export const MANAGER_AUDIENCE_ROLES = [
  "HR_MANAGER",
  "LIBRARIAN",
  "TRANSPORT_MANAGER",
  "HOSTEL_MANAGER",
  "INVENTORY_MANAGER",
  "HELPDESK_MANAGER"
] as const;
export const AUDIENCE_ROLES = [...CORE_AUDIENCE_ROLES, ...MANAGER_AUDIENCE_ROLES] as const;
export type AudienceRole = (typeof AUDIENCE_ROLES)[number];
