import type { CalendarEvent, Recurrence } from "../types";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const RECURRENCE_OPTIONS: { value: Recurrence; label: string }[] = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
  { value: "yearly", label: "Every year" },
];

export function recurrenceLabel(recurrence: Recurrence | undefined): string {
  return (
    RECURRENCE_OPTIONS.find((option) => option.value === recurrence)?.label ??
    "Does not repeat"
  );
}

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Local calendar day as YYYY-MM-DD. Never uses UTC, so late evenings behave. */
export function toKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function fromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function todayKey(now: Date = new Date()): string {
  return toKey(now);
}

export function addDays(key: string, amount: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + amount);
  return toKey(date);
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number,
): { year: number; monthIndex: number } {
  const date = new Date(year, monthIndex + delta, 1);
  return { year: date.getFullYear(), monthIndex: date.getMonth() };
}

/** Six full weeks, starting on Sunday, covering the given month. */
export function monthMatrix(year: number, monthIndex: number): Date[] {
  const first = new Date(year, monthIndex, 1);
  const start = new Date(year, monthIndex, 1 - first.getDay());
  return Array.from(
    { length: 42 },
    (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index),
  );
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${MONTHS[monthIndex]} ${year}`;
}

const longDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const mediumDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const mediumDateWithYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatDateLong(key: string): string {
  return longDate.format(fromKey(key));
}

export function formatDateMedium(key: string, includeYear = false): string {
  const date = fromKey(key);
  if (includeYear || date.getFullYear() !== new Date().getFullYear()) {
    return mediumDateWithYear.format(date);
  }
  return mediumDate.format(date);
}

export function dayNumber(key: string): number {
  return fromKey(key).getDate();
}

export function monthName(key: string): string {
  return MONTHS[fromKey(key).getMonth()];
}

export function weekdayName(key: string): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(fromKey(key));
}

/** "Today", "Tomorrow", "Yesterday", or a friendly short date. */
export function relativeDay(key: string, today: string = todayKey()): string {
  if (key === today) return "Today";
  const diff = Math.round(
    (fromKey(key).getTime() - fromKey(today).getTime()) / 86_400_000,
  );
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return formatDateMedium(key);
}

/** Human-friendly 12-hour time from a 24-hour HH:MM string. */
export function formatTime(hhmm?: string | null): string {
  if (!hhmm) return "";
  const [hourText, minuteText] = hhmm.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return hhmm;
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${pad2(minute)} ${suffix}`;
}

export function formatTimeRange(start: string, end?: string | null): string {
  if (!end) return formatTime(start);
  return `${formatTime(start)} – ${formatTime(end)}`;
}

export function toMinutes(hhmm: string): number {
  const [hour, minute] = hhmm.split(":").map(Number);
  return (hour || 0) * 60 + (minute || 0);
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

/** Sensible default start/end for a new event on the chosen day. */
export function defaultEventSlot(dateKey: string): TimeSlot {
  if (dateKey === todayKey()) {
    const now = new Date();
    const hour = Math.min(now.getHours() + 1, 22);
    return {
      startTime: `${pad2(hour)}:00`,
      endTime: `${pad2(Math.min(hour + 1, 23))}:${hour + 1 > 23 ? "59" : "00"}`,
    };
  }
  return { startTime: "09:00", endTime: "10:00" };
}

export function humanReminder(minutes: number): string {
  if (minutes === 0) return "At start time";
  if (minutes === 60) return "1 hour before";
  if (minutes === 1440) return "1 day before";
  if (minutes > 60 && minutes % 60 === 0) return `${minutes / 60} hours before`;
  return `${minutes} min before`;
}

const MS_PER_DAY = 86_400_000;

function daySerial(key: string): number {
  const parts = key.split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
    return NaN;
  }
  const [year, month, day] = parts;
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

function keyFromSerial(serial: number): string {
  const date = new Date(serial * MS_PER_DAY);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function clampedDateKey(year: number, monthIndex: number, day: number): string {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return toKey(new Date(year, monthIndex, Math.min(day, lastDay)));
}

/** Every date on which an event occurs inside the inclusive range. */
export function occurrencesInRange(
  event: CalendarEvent,
  startKey: string,
  endKey: string,
): string[] {
  const start = daySerial(startKey);
  const end = daySerial(endKey);
  const base = daySerial(event.date);
  if (![start, end, base].every(Number.isFinite) || end < start) return [];

  const recurrence = event.recurrence ?? "none";
  if (recurrence === "none") {
    return base >= start && base <= end ? [event.date] : [];
  }

  const results: string[] = [];
  if (recurrence === "daily" || recurrence === "weekly") {
    const step = recurrence === "daily" ? 1 : 7;
    const first =
      base >= start ? base : base + Math.ceil((start - base) / step) * step;
    for (let serial = first; serial <= end; serial += step) {
      results.push(keyFromSerial(serial));
    }
    return results;
  }

  const baseDate = fromKey(event.date);
  const startParts = startKey.split("-").map(Number);
  const endParts = endKey.split("-").map(Number);

  if (recurrence === "monthly") {
    const baseMonthIndex = baseDate.getFullYear() * 12 + baseDate.getMonth();
    const startMonthIndex = startParts[0] * 12 + (startParts[1] - 1);
    const endMonthIndex = endParts[0] * 12 + (endParts[1] - 1);
    for (
      let index = Math.max(baseMonthIndex, startMonthIndex);
      index <= endMonthIndex;
      index += 1
    ) {
      const year = Math.floor(index / 12);
      const monthIndex = index % 12;
      const key = clampedDateKey(year, monthIndex, baseDate.getDate());
      const serial = daySerial(key);
      if (serial >= base && serial >= start && serial <= end) {
        results.push(key);
      }
    }
    return results;
  }

  const baseYear = baseDate.getFullYear();
  const endYear = endParts[0];
  for (let year = Math.max(baseYear, startParts[0]); year <= endYear; year += 1) {
    const key = clampedDateKey(year, baseDate.getMonth(), baseDate.getDate());
    const serial = daySerial(key);
    if (serial >= base && serial >= start && serial <= end) {
      results.push(key);
    }
  }
  return results;
}

/** Next date an event happens on or after the supplied day. */
export function nextOccurrence(
  event: CalendarEvent,
  fromDateKey: string = todayKey(),
): string | null {
  const recurrence = event.recurrence ?? "none";
  if (recurrence === "none") return event.date;
  const start = event.date > fromDateKey ? event.date : fromDateKey;
  return occurrencesInRange(event, start, addDays(start, 800))[0] ?? null;
}
