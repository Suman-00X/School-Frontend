/* BUG-1 (browser test 2026-12-05): Users › Students crashed after Academics › Classes because
   two hooks cached different shapes under one query key. Lists now have their own keys. */
import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useApiGet, useApiList } from "@/common/hooks";
import { listKeyOf } from "@/common/hooks/useApi";
import { SectionPickers } from "@/modules/users/students/components/SectionRoster";
import { http, list, ok, server, url } from "../setup/server";
import { renderScreen } from "../setup/render";
import { optionsOf, selectTrigger } from "../setup/ui";

const CLASSES = [
  { id: "c7", className: "Class 7", classOrder: 7 },
  { id: "c6", className: "Class 6", classOrder: 6 }
];

describe("query keys", () => {
  it("keeps a list's key apart from a single read of the same path and query", () => {
    expect(listKeyOf("/academics/classes", { limit: 100 })).toEqual(["/academics/classes", { limit: 100 }, "list"]);
    expect(listKeyOf("/academics/classes", { limit: 100 }, { academicYearId: "y1" })).toEqual([
      "/academics/classes",
      { limit: 100 },
      { academicYearId: "y1" },
      "list"
    ]);
    /* An explicit key is the caller's */
    expect(listKeyOf("/x", {}, { key: ["mine"] })).toEqual(["mine"]);
  });
});

/* The Classes page's read, then the Students page's class picker, in one session */
function ClassesThenStudents() {
  const [page, setPage] = useState<"classes" | "students">("classes");
  return page === "classes" ? (
    <ClassesList onDone={() => setPage("students")} />
  ) : (
    <SectionPickers visible classId="" sectionId="" onChange={() => undefined} />
  );
}

function ClassesList({ onDone }: { onDone: () => void }) {
  const classes = useApiList<{ id: string; className: string }>("/academics/classes", { limit: 100 });
  /* A single read on the same path and query, as hand-written hooks do */
  const raw = useApiGet<{ id: string }[]>("/academics/classes", { limit: 100 });
  return (
    <div>
      <h1>Classes</h1>
      {classes.rows && raw.data && (
        <>
          <p>
            {classes.rows.length} classes, meta total {classes.meta?.total}; raw is an array:{" "}
            {String(Array.isArray(raw.data))}
          </p>
          <button onClick={onDone}>Go to students</button>
        </>
      )}
    </div>
  );
}

describe("Users › Students after Academics › Classes (BUG-1)", () => {
  it("shows the class picker with the classes in order instead of crashing", async () => {
    server.use(
      http.get(url("/academics/classes"), () => list(CLASSES)),
      http.get(url("/academics/sections"), () => list([]))
    );
    const { user } = renderScreen(<ClassesThenStudents />, {
      permissions: ["academics.classes.read", "academics.academicYears.read"]
    });

    expect(await screen.findByText("2 classes, meta total 2; raw is an array: true")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Go to students" }));

    await waitFor(() => expect(selectTrigger("Class")).toHaveTextContent("Choose a class"));
    expect(await optionsOf(user, "Class")).toEqual(["Choose a class", "Class 6", "Class 7"]);
  });

  it("keeps a single read's data as the API sent it when a list of the same path loaded first", async () => {
    server.use(http.get(url("/administration/settings"), () => ok({ name: "Test School" })));
    function Both() {
      const listed = useApiList("/administration/settings");
      const one = useApiGet<{ name: string }>("/administration/settings", {});
      return <p>{listed.rows !== undefined && one.data ? `one: ${one.data.name}` : "loading"}</p>;
    }
    renderScreen(<Both />);
    expect(await screen.findByText("one: Test School")).toBeInTheDocument();
  });
});
