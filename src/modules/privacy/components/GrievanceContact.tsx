import { Card, DescriptionList } from "@/common/ui";
import type { GrievanceContact as Contact } from "../api/privacy";

/* AUD-122: who answers privacy questions and complaints at the school, and how fast */
export function GrievanceContact({ contact }: { contact: Contact | null | undefined }) {
  return (
    <Card title="Questions and complaints" subtitle="The school's grievance officer for personal data">
      {contact?.name || contact?.email ? (
        <DescriptionList
          items={[
            { label: "Name", value: [contact.name, contact.designation].filter(Boolean).join(", ") || "—" },
            { label: "Email", value: contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : "—" },
            { label: "Phone", value: contact.phone || "—" },
            { label: "Answers within", value: `${contact.responseDays} days` }
          ]}
        />
      ) : (
        <p className="muted">
          The school has not named its grievance officer yet. Contact the school office, or send a privacy request
          below.
        </p>
      )}
      <p className="muted small">
        If you are not satisfied with the school's answer, you may complain to the Data Protection Board of India.
      </p>
    </Card>
  );
}
