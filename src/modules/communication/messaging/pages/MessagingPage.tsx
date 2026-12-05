import { ErrorState, SkeletonBlock } from "@/common/ui";
import { PageIntro } from "../../shared/components/PageIntro";
import { useMessageTemplates, useMessagingSettings } from "../api/messaging";
import { FallbackSection } from "../components/FallbackSection";
import { SenderSection } from "../components/SenderSection";
import { TemplatesSection } from "../components/TemplatesSection";
import { UsageSection } from "../components/UsageSection";

export type MessagingSection = "sender" | "templates" | "fallback" | "usage";

const INTROS: Record<MessagingSection, string> = {
  sender: "Who sends the school's SMS, WhatsApp messages and email.",
  templates: "The fixed texts sent by SMS and WhatsApp, and their DLT and WhatsApp registrations.",
  fallback: "Which channel each alert tries first, and which next when one fails.",
  usage: "Messages sent each month, against the platform's monthly limits."
};

/* One page per side-list item (AUD-033); the settings read is shared between them */
export default function MessagingPage({ section }: { section: MessagingSection }) {
  const settings = useMessagingSettings();
  const templates = useMessageTemplates();
  const needsSettings = section !== "usage";
  const needsTemplates = section === "templates";

  let body;
  if (section === "usage") body = <UsageSection />;
  else if (settings.error || (needsTemplates && templates.error))
    body = (
      <ErrorState
        error={settings.error ?? templates.error}
        onRetry={() => {
          void settings.refetch();
          if (needsTemplates) void templates.refetch();
        }}
      />
    );
  else if ((needsSettings && !settings.data) || (needsTemplates && !templates.data)) body = <SkeletonBlock lines={10} />;
  else if (section === "sender") body = <SenderSection settings={settings.data!} />;
  else if (section === "templates") body = <TemplatesSection templates={templates.data!} settings={settings.data!} />;
  else body = <FallbackSection key={JSON.stringify(settings.data!.routes)} settings={settings.data!} />;

  return (
    <div className="stack">
      <PageIntro>{INTROS[section]}</PageIntro>
      {body}
    </div>
  );
}
