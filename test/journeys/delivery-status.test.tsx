/* B2: an invitation the platform's email set-up refused says so, not "check the address".
   B5: an announcement published now reads "Sending…" until its fan-out finishes, and its
   channels always show in-app. */
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnnouncementStatusBadge } from "@/modules/communication/announcements/components/audience";
import { isSending } from "@/modules/communication/announcements/utils/sending";
import { ChannelIcons } from "@/modules/communication/shared/components/ChannelPicker";
import { InvitationPanel } from "@/modules/platform/components/InvitationPanel";
import type { Invitation } from "@/modules/platform/api/schools";
import { renderScreen } from "../setup/render";

const invitation = (over: Partial<Invitation>): Invitation => ({
  userId: "u1",
  expiresAt: "2026-12-12T10:00:00.000Z",
  sentTo: { email: false, sms: false },
  sent: false,
  emailProblem: null,
  ...over
});

describe("invitation panel", () => {
  it("says email is not set up when the provider refused the platform's sender", async () => {
    renderScreen(<InvitationPanel invitation={invitation({ emailProblem: "NOT_SET_UP" })} email="a@school.test" />);
    expect(await screen.findByText(/Email is not set up on the platform yet/)).toBeInTheDocument();
    expect(screen.queryByText(/Check the administrator's email address/)).not.toBeInTheDocument();
  });

  it("asks to check the address when that address was refused", async () => {
    renderScreen(<InvitationPanel invitation={invitation({ emailProblem: "NOT_DELIVERED" })} email="a@school.test" />);
    expect(await screen.findByText(/Check the administrator's email address/)).toBeInTheDocument();
  });
});

describe("announcement status", () => {
  const past = new Date(Date.now() - 5_000).toISOString();
  const later = new Date(Date.now() + 3_600_000).toISOString();

  it("is sending once its time has come, scheduled before", async () => {
    expect(isSending({ status: "SCHEDULED", publishAt: past })).toBe(true);
    expect(isSending({ status: "SCHEDULED", publishAt: later })).toBe(false);
    expect(isSending({ status: "PUBLISHED", publishAt: past })).toBe(false);
    renderScreen(<AnnouncementStatusBadge status="SCHEDULED" publishAt={past} />);
    expect(await screen.findByText("Sending…")).toBeInTheDocument();
  });

  it("always shows in-app among the channels", async () => {
    renderScreen(<ChannelIcons channels={["EMAIL"]} />);
    expect(await screen.findByLabelText("In-app")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });
});
