import type { Announcement } from "../api/announcements";

/* "Class 8" / "Class 6 – A, Class 6 – B" / "Whole school" for students and parents */
export function audienceScope(
  a: Pick<Announcement, "audience">,
  names: { classNames: Map<string, string>; sectionNames: Map<string, string> }
) {
  const family = a.audience.roles.some(r => r === "STUDENT" || r === "PARENT");
  if (!family) return null;
  const parts = [
    ...a.audience.classIds.map(id => names.classNames.get(id) ?? "A class"),
    ...a.audience.sectionIds.map(id => names.sectionNames.get(id) ?? "A section")
  ];
  return parts.length ? parts.join(", ") : "Whole school";
}
