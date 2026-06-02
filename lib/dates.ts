const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

export function startOfWeekUTC(input: Date | string = new Date()) {
  const date = typeof input === "string" ? new Date(`${input}T00:00:00.000Z`) : new Date(input);
  date.setUTCHours(0, 0, 0, 0);
  const day = date.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + diffToMonday);
  return date;
}

export function parseWeekParam(value?: string | null) {
  if (!value) return startOfWeekUTC();
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return startOfWeekUTC();
  return startOfWeekUTC(parsed);
}

export function addWeeks(date: Date, weeks: number) {
  return new Date(date.getTime() + weeks * MS_PER_WEEK);
}

export function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function formatWeek(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function listWeeks(start: Date, count: number) {
  return Array.from({ length: count }, (_, index) => addWeeks(start, index));
}

export function weeksBetween(start: Date, end: Date, maxWeeks = 53) {
  const weeks: Date[] = [];
  let cursor = startOfWeekUTC(start);
  const last = startOfWeekUTC(end);
  while (cursor <= last && weeks.length < maxWeeks) {
    weeks.push(cursor);
    cursor = addWeeks(cursor, 1);
  }
  return weeks;
}

export function sameWeek(a: Date, b: Date) {
  return startOfWeekUTC(a).getTime() === startOfWeekUTC(b).getTime();
}
