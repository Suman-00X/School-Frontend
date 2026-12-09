/* AC-13 "Plan several": a row's problem shows under the field it is about (B10) */
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BulkExamsDialog } from "@/modules/academics/exams/components/BulkExamsDialog";
import { person, renderScreen } from "../setup/render";

describe("plan several exams", () => {
  it("puts 'Ends before it starts' on the end date, not the name", async () => {
    const { user } = renderScreen(<BulkExamsDialog open onClose={() => {}} yearName="2026-27" existing={[]} />, {
      as: person("ADMIN"),
      permissions: ["academics.exams.create"]
    });
    const start = await screen.findByLabelText("Start of exam 1");
    await user.type(start, "2026-11-20");
    await user.type(screen.getByLabelText("End of exam 1"), "2026-11-10");
    expect(screen.getByLabelText("End of exam 1")).toHaveAccessibleDescription(/Ends before it starts/);
    expect(screen.getByLabelText("Name of exam 1")).not.toHaveAccessibleDescription(/Ends before it starts/);
    expect(screen.getByRole("button", { name: /Create 3 exams/ })).toBeDisabled();
  });
});
