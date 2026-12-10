/* PO-07: a family's library: reserving a book, and why it can't be done while borrowing is paused */
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MyHoldsTab } from "@/modules/portal/library/components/MyHoldsTab";
import { http, list, server, url } from "../setup/server";
import { person, renderScreen } from "../setup/render";

const OVERDUE = "Tara has 1 overdue item (Wings of Fire, due 1 Dec 2026, 9 days late); return them first";

const holds = (kids: { id: string; name: string; paused?: string | null }[], selfPaused: string | null = null) => (
  <MyHoldsTab
    view="open"
    who=""
    forFamily={kids.length > 0}
    kids={kids}
    selfPaused={selfPaused}
    page={1}
    onPage={() => undefined}
    canReserve
  />
);

describe("Library reservations (PO-07)", () => {
  it("says why a parent can't reserve when their only child's borrowing is paused", async () => {
    server.use(http.get(url("/library/my-holds"), () => list([])));
    renderScreen(holds([{ id: "u-s1", name: "Tara", paused: OVERDUE }]), { as: person("PARENT") });
    expect(await screen.findByText("No open reservations")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reserve a book" })).toBeDisabled();
    expect(screen.getByText(/Borrowing is paused for Tara/)).toHaveTextContent(OVERDUE);
  });

  it("keeps reserving open while one child can still borrow", async () => {
    server.use(http.get(url("/library/my-holds"), () => list([])));
    renderScreen(
      holds([
        { id: "u-s1", name: "Tara", paused: OVERDUE },
        { id: "u-s2", name: "Aditya", paused: null }
      ]),
      { as: person("PARENT") }
    );
    expect(await screen.findByText("No open reservations")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reserve a book" })).toBeEnabled();
    expect(screen.queryByText(/Borrowing is paused/)).not.toBeInTheDocument();
  });
});
