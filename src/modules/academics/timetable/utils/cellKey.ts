/* A timetable cell's key: weekday and period (TimetableGrid errors, the lesson dialog) */
export const cellKey = (weekday: number, periodId: string) => `${weekday}|${periodId}`;
