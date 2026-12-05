/* Where the full pages open on this section */
export const sectionLinks = (sectionId: string) => ({
  subjects: `/academics/curriculum?section=${sectionId}`,
  teachers: `/academics/curriculum?section=${sectionId}`,
  roster: `/academics/enrollments?section=${sectionId}`,
  timetable: `/academics/timetable?tab=section&sectionId=${sectionId}`
});
