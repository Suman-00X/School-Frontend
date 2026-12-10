/* Shared controls: search boxes and bare controls get their field's label (A1, A4); header tabs
   that don't fit go under More with the active one kept in the row (U2) */
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeaderTabs } from "@/common/layout/HeaderTabs";
import { Explained, Field, Kpi, SearchInput, Select, SELECT_RENDER_STEP, TextInput } from "@/common/ui";
import { onTablistKeyDown } from "@/common/ui/focus";
import { RegisterChip } from "@/modules/academics/attendance/components/register/RegisterChip";
import type { RegisterInfo } from "@/modules/academics/attendance/api/attendance";
import { emptyStudentProfile } from "@/modules/users/students/api/students";
import { StudentProfileFields } from "@/modules/users/students/components/StudentProfileFields";

describe("field labels", () => {
  it("names a search box by the field around it, and describes it by the field's hint", () => {
    render(
      <Field label="Search" hint="Title, author or ISBN">
        <SearchInput />
      </Field>
    );
    const box = screen.getByRole("searchbox", { name: "Search" });
    expect(screen.getByLabelText("Search")).toBe(box);
    expect(box).toHaveAccessibleDescription("Title, author or ISBN");
    /* The label points at the box, so the field is not also a group */
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("names a search box outside a field: its own aria-label, else Search", () => {
    render(
      <>
        <SearchInput aria-label="Find a permission" />
        <SearchInput placeholder="Words in the summary" />
      </>
    );
    expect(screen.getByRole("searchbox", { name: "Find a permission" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveAttribute("placeholder", "Words in the summary");
  });

  it("labels a bare text input and a bare select inside a field", () => {
    render(
      <>
        <Field label="Reference">
          <TextInput />
        </Field>
        <Field label="Status">
          <Select options={[{ value: "A", label: "Active" }]} placeholder="Any" />
        </Field>
      </>
    );
    expect(screen.getByRole("textbox", { name: "Reference" })).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toHaveAttribute("aria-haspopup", "listbox");
  });

  it("leaves a field of several controls a named group", () => {
    render(
      <Field label="Dates">
        <TextInput aria-label="From" />
        <TextInput aria-label="To" />
      </Field>
    );
    expect(screen.getByRole("group", { name: "Dates" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "From" })).toBeInTheDocument();
  });

  it("doesn't take a wrapped input's own label away", () => {
    render(
      <Field label="Outer">
        <TextInput label="Inner" />
      </Field>
    );
    expect(screen.getByRole("textbox", { name: "Inner" })).toBeInTheDocument();
  });
});

describe("select with many options", () => {
  it("draws the first options at once and more as the list scrolls (AUD-155)", async () => {
    const user = userEvent.setup();
    const options = Array.from({ length: 1000 }, (_, i) => ({ value: `s${i}`, label: `Student ${i}` }));
    render(<Select aria-label="Student" options={options} placeholder="Pick a student" required />);
    await user.click(screen.getByRole("button", { name: "Student" }));
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option")).toHaveLength(SELECT_RENDER_STEP);
    fireEvent.scroll(listbox);
    expect(within(listbox).getAllByRole("option")).toHaveLength(2 * SELECT_RENDER_STEP);
    /* The search still looks at every option */
    await user.type(screen.getByRole("textbox", { name: "Search options" }), "Student 999");
    expect(
      within(listbox)
        .getAllByRole("option")
        .map(o => o.textContent)
    ).toEqual(["Student 999"]);
  });
});

describe("header tabs", () => {
  /* jsdom has no layout: a 350 px row of 100 px tabs */
  afterEach(() => vi.restoreAllMocks());
  const layout = () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("header-tabs") ? 350 : 0;
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains("header-tab") ? 100 : 0;
      return { width, height: 40, top: 0, left: 0, right: width, bottom: 40, x: 0, y: 0, toJSON: () => ({}) };
    });
  };
  const names = ["Overview", "Parents", "Documents", "Fees", "Attendance", "Results"];
  const tabsFor = (value: string, onChange: (id: string) => void) =>
    names.map(n => ({
      key: n,
      label: n,
      active: n === value,
      onSelect: () => onChange(n),
      render: (className: string) => (
        <button type="button" role="tab" aria-selected={n === value} className={className} onClick={() => onChange(n)}>
          {n}
        </button>
      )
    }));

  it("puts the tabs that don't fit under More, keeping the active one in the row", async () => {
    layout();
    const onChange = vi.fn();
    render(<HeaderTabs tablist tabs={tabsFor("Attendance", onChange)} />);
    const list = screen.getByRole("tablist");
    expect(
      within(list)
        .getAllByRole("tab")
        .map(t => t.textContent)
    ).toEqual(["Overview", "Attendance"]);
    expect(within(list).getByRole("tab", { name: "Attendance" })).toHaveAttribute("aria-selected", "true");

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /More/ }));
    const menu = screen.getByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map(i => i.textContent)
    ).toEqual(["Parents", "Documents", "Fees", "Results"]);
    await user.click(within(menu).getByRole("menuitem", { name: "Fees" }));
    expect(onChange).toHaveBeenCalledWith("Fees");
  });

  it("shows every tab without More when there is room", () => {
    render(<HeaderTabs tablist tabs={tabsFor("Overview", () => {})} />);
    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(screen.queryByRole("button", { name: /More/ })).not.toBeInTheDocument();
  });
});

describe("explanations beside things (AUD-161)", () => {
  it("keeps the tooltip and puts the explanation in the page for screen readers", () => {
    render(
      <Explained text={"Fees due\nAttendance below 75%"}>
        <span>Not eligible</span>
      </Explained>
    );
    const holder = screen.getByText("Not eligible").parentElement!;
    expect(holder).toHaveAttribute("title", "Fees due\nAttendance below 75%");
    expect(holder).toHaveTextContent("Not eligible (Fees due; Attendance below 75%)");
  });

  it("renders the children alone without a text", () => {
    const { container } = render(
      <Explained text={null}>
        <span>Withdrawn</span>
      </Explained>
    );
    expect(container.innerHTML).toBe("<span>Withdrawn</span>");
  });
});

describe("register chips (AUD-161)", () => {
  /* jsdom has no layout: every element counts as shown */
  afterEach(() => vi.restoreAllMocks());
  const slot = (key: string, label: string): RegisterInfo => ({
    key,
    kind: "PERIOD",
    periodNumber: Number(key.slice(1)),
    label,
    subject: null,
    teacher: null,
    taken: false,
    takenAt: null,
    version: null,
    takenBy: null,
    takenByName: null,
    substitute: false,
    free: null,
    lockOverride: null
  });

  it("moves between the registers with the arrow keys, Home and End; Tab reaches only one", async () => {
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(() => [{}] as unknown as DOMRectList);
    const slots = [slot("P1", "Period 1"), slot("P2", "Period 2"), slot("P3", "Period 3")];
    const onPick = vi.fn();
    render(
      <div role="tablist" aria-label="Registers" onKeyDown={onTablistKeyDown}>
        {slots.map(r => (
          <RegisterChip key={r.key} register={r} active={r.key === "P1"} onClick={() => onPick(r.key)} />
        ))}
      </div>
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map(t => t.tabIndex)).toEqual([0, -1, -1]);
    const user = userEvent.setup();
    await user.tab();
    expect(tabs[0]).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(tabs[1]).toHaveFocus();
    expect(onPick).toHaveBeenLastCalledWith("P2");
    await user.keyboard("{End}");
    expect(onPick).toHaveBeenLastCalledWith("P3");
    await user.keyboard("{ArrowRight}");
    expect(tabs[0]).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(onPick).toHaveBeenLastCalledWith("P3");
  });
});

describe("student category and religion (AUD-143)", () => {
  it("picks them from lists, and offers a value saved before the lists until one is picked", async () => {
    const set = vi.fn();
    const values = { ...emptyStudentProfile(), category: "BC-A", religion: "JAIN" };
    render(<StudentProfileFields form={{ values, errors: {}, set }} />);
    const category = screen.getByRole("button", { name: /Category/ });
    expect(category).toHaveTextContent("BC-A");
    expect(screen.getByRole("button", { name: /Religion/ })).toHaveTextContent("Jain");
    const user = userEvent.setup();
    await user.click(category);
    const listbox = screen.getByRole("listbox");
    expect(
      within(listbox)
        .getAllByRole("option")
        .map(o => o.textContent)
    ).toEqual(["Not given", "General", "SC", "ST", "OBC", "BC-AOld entry: pick one from the list"]);
    await user.click(within(listbox).getByRole("option", { name: "OBC" }));
    expect(set).toHaveBeenCalledWith("category", "OBC");
  });
});

describe("cut-off captions", () => {
  it("gives a figure tile's plain-text hint its full text on hover", () => {
    render(<Kpi label="Students" value={1301} hint="32 admitted in the last 30 days" />);
    expect(screen.getByText("32 admitted in the last 30 days")).toHaveAttribute(
      "title",
      "32 admitted in the last 30 days"
    );
  });
});
