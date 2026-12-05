/* Driving the design system's controls the way a person does */
import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

/* The custom Select is a button named "<label> <current value>" that opens a listbox */
export const selectTrigger = (label: string) => screen.getByRole("button", { name: new RegExp(`^${label}\\b`) });

export async function choose(user: UserEvent, label: string, option: string | RegExp) {
  await user.click(selectTrigger(label));
  const listbox = await screen.findByRole("listbox");
  await user.click(within(listbox).getByRole("option", { name: option }));
}

export async function optionsOf(user: UserEvent, label: string) {
  await user.click(selectTrigger(label));
  const listbox = await screen.findByRole("listbox");
  const names = within(listbox)
    .getAllByRole("option")
    .map(o => o.textContent ?? "");
  await user.keyboard("{Escape}");
  return names;
}
