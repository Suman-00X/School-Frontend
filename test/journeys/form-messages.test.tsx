/* AR-INT2-2: forms show their own messages, not the browser's required-field bubble */
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReasonDialog } from "@/modules/finance/shared/components/ReasonDialog";
import { renderScreen } from "../setup/render";

const tomorrow = () => new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);

function openDialog() {
  const onSubmit = vi.fn(() => Promise.resolve());
  const view = renderScreen(
    <ReasonDialog
      open
      onClose={() => {}}
      title="Cancel invoice"
      confirmLabel="Cancel invoice"
      withDate
      onSubmit={onSubmit}
    />
  );
  return { ...view, onSubmit };
}

describe("reason dialog", () => {
  it("says a reason is needed when submitted empty (the textarea is required)", async () => {
    const { onSubmit } = openDialog();
    const reason = await screen.findByLabelText(/^Reason/);
    reason.closest("form")!.requestSubmit();
    expect(await screen.findByText("Write a reason")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("refuses a date after today with its own message", async () => {
    const { onSubmit, user } = openDialog();
    await user.type(await screen.findByLabelText(/^Reason/), "Raised twice");
    const date = screen.getByLabelText(/^Date/) as HTMLInputElement;
    await user.type(date, tomorrow());
    date.closest("form")!.requestSubmit();
    expect(await screen.findByText("Not after today")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
