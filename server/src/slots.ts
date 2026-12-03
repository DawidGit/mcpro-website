/**
 * Bookable meeting slots: Mon–Fri 9:00 AM–3:00 PM Chicago time except office
 * holidays (holidayKeys below), from the next business day up to BOOKING_DAYS_AHEAD days out, minus anything within
 * BUFFER_MINUTES of a busy period in the calendar.
 *
 * The booking window is narrower than the office hours (contactConfig.hours in
 * src/config.ts, 8 AM–4 PM) on purpose: meetings only between 9 AM and 3 PM.
 */

export const BOOKING_TIME_ZONE = 'America/Chicago';
export const SLOT_MINUTES = 30;
export const BUFFER_MINUTES = 15;
export const BOOKING_DAYS_AHEAD = 60;
/** First and last slot start, in minutes after local midnight: 9:00 AM … 2:30 PM (last meeting ends at 3:00 PM). */
const FIRST_SLOT_MINUTE = 9 * 60;
const LAST_SLOT_MINUTE = 15 * 60 - SLOT_MINUTES;

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export interface Interval {
  /** Epoch ms, inclusive. */
  start: number;
  /** Epoch ms, exclusive. */
  end: number;
}

export interface BookingDay {
  /** Chicago calendar date, YYYY-MM-DD. */
  date: string;
  /** Slot start times as ISO-8601 UTC strings. */
  slots: string[];
}

interface LocalDate {
  year: number;
  month: number; // 1–12
  day: number;
}

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: BOOKING_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Chicago wall-clock fields for an instant. */
function localParts(epochMs: number) {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(new Date(epochMs))) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return parts as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Chicago UTC offset in ms at an instant (negative: Chicago is behind UTC). */
function offsetMs(epochMs: number): number {
  const p = localParts(epochMs);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(epochMs / 1000) * 1000;
}

/** The instant a Chicago wall-clock time happens. Business hours never fall in a DST gap or overlap. */
function chicagoToEpoch(date: LocalDate, minuteOfDay: number): number {
  const wall = Date.UTC(date.year, date.month - 1, date.day, 0, minuteOfDay);
  const guess = wall - offsetMs(wall);
  return wall - offsetMs(guess);
}

function addDays(date: LocalDate, days: number): LocalDate {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day) + days * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function isWeekday(date: LocalDate): boolean {
  const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
  return weekday >= 1 && weekday <= 5;
}

/**
 * Holidays the office is closed, as observed dates (a Saturday holiday is taken
 * on Friday, a Sunday one on Monday): New Year's Day, Memorial Day,
 * Independence Day, Labor Day, Thanksgiving and the Friday after, Christmas Day.
 */
function holidayKeys(year: number): string[] {
  const key = (month: number, day: number) => isoDate({ year, month, day });
  const weekdayOf = (month: number, day: number) => new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  /** The nth (1-based) given weekday of a month; n = -1 means the last one. */
  const nthWeekday = (month: number, weekday: number, n: number) => {
    if (n > 0) return 1 + ((weekday - weekdayOf(month, 1) + 7) % 7) + (n - 1) * 7;
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return last - ((weekdayOf(month, last) - weekday + 7) % 7);
  };
  const observed = (month: number, day: number) => {
    const weekday = weekdayOf(month, day);
    const shift = weekday === 6 ? -1 : weekday === 0 ? 1 : 0;
    return isoDate(addDays({ year, month, day }, shift));
  };
  const thanksgiving = nthWeekday(11, 4, 4);
  return [
    observed(1, 1),
    key(5, nthWeekday(5, 1, -1)),
    observed(7, 4),
    key(9, nthWeekday(9, 1, 1)),
    key(11, thanksgiving),
    key(11, thanksgiving + 1),
    observed(12, 25),
  ];
}

const holidayCache = new Map<number, Set<string>>();

function isHoliday(date: LocalDate): boolean {
  // Next year's New Year's Day is observed on Dec 31 when Jan 1 is a Saturday.
  for (const year of [date.year, date.year + 1]) {
    if (!holidayCache.has(year)) holidayCache.set(year, new Set(holidayKeys(year)));
    if (holidayCache.get(year)!.has(isoDate(date))) return true;
  }
  return false;
}

function isBusinessDay(date: LocalDate): boolean {
  return isWeekday(date) && !isHoliday(date);
}

function isoDate(date: LocalDate): string {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

/** Chicago calendar date of an instant, YYYY-MM-DD. */
export function chicagoDateKey(epochMs: number): string {
  return isoDate(localParts(epochMs));
}

/** Every slot start the rules allow (ignoring the calendar), from the next business day on. */
function candidateSlots(now: number): Array<{ date: LocalDate; start: number }> {
  const today = localParts(now);
  let date = addDays(today, 1);
  while (!isBusinessDay(date)) date = addDays(date, 1);
  const lastDate = addDays(today, BOOKING_DAYS_AHEAD);
  const lastKey = isoDate(lastDate);

  const slots: Array<{ date: LocalDate; start: number }> = [];
  for (; isoDate(date) <= lastKey; date = addDays(date, 1)) {
    if (!isBusinessDay(date)) continue;
    for (let minute = FIRST_SLOT_MINUTE; minute <= LAST_SLOT_MINUTE; minute += SLOT_MINUTES) {
      slots.push({ date, start: chicagoToEpoch(date, minute) });
    }
  }
  return slots;
}

/** The time range a calendar free/busy query must cover to price every candidate slot, buffers included. */
export function availabilityWindow(now: number): Interval {
  const slots = candidateSlots(now);
  const first = slots[0]?.start ?? now;
  const last = slots.at(-1)?.start ?? now;
  return {
    start: first - BUFFER_MINUTES * MINUTE_MS,
    end: last + (SLOT_MINUTES + BUFFER_MINUTES) * MINUTE_MS,
  };
}

/** The slot plus its buffer on both sides: nothing busy may touch this range. */
export function slotWithBuffer(start: number): Interval {
  return {
    start: start - BUFFER_MINUTES * MINUTE_MS,
    end: start + (SLOT_MINUTES + BUFFER_MINUTES) * MINUTE_MS,
  };
}

export function overlapsBusy(start: number, busy: Interval[]): boolean {
  const range = slotWithBuffer(start);
  return busy.some((b) => b.start < range.end && b.end > range.start);
}

/** Free slots grouped by Chicago date; days with no free slot are left out. */
export function freeSlots(now: number, busy: Interval[]): BookingDay[] {
  const days: BookingDay[] = [];
  for (const { date, start } of candidateSlots(now)) {
    if (overlapsBusy(start, busy)) continue;
    const key = isoDate(date);
    let day = days.at(-1);
    if (day?.date !== key) {
      day = { date: key, slots: [] };
      days.push(day);
    }
    day.slots.push(new Date(start).toISOString());
  }
  return days;
}

/** Whether a requested start time is one of the slots the rules allow right now (calendar not checked). */
export function isAllowedSlot(start: number, now: number): boolean {
  return candidateSlots(now).some((slot) => slot.start === start);
}

/** "Thursday, December 4, 2026 at 9:30 AM CST" — for emails and the event. */
export function formatSlot(start: number): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: BOOKING_TIME_ZONE,
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(start)) + ` ${timeZoneAbbreviation(start)}`;
}

function timeZoneAbbreviation(epochMs: number): string {
  const part = new Intl.DateTimeFormat('en-US', { timeZone: BOOKING_TIME_ZONE, timeZoneName: 'short' })
    .formatToParts(new Date(epochMs))
    .find((p) => p.type === 'timeZoneName');
  return part?.value ?? 'CT';
}
