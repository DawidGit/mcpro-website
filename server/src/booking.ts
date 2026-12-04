/**
 * Meeting bookings: free slots from the calendar, and booking one slot so that
 * two visitors can never get the same time.
 *
 * The API runs as a single instance, so an in-process queue serialises the
 * "is it still free? → create the event" step. Limits live in memory and reset
 * on restart, which is fine for their purpose (stopping invitation spam).
 */

import { createHash } from 'node:crypto';
import type { CalendarClient } from './googleCalendar.js';
import {
  BOOKING_TIME_ZONE,
  SLOT_MINUTES,
  availabilityWindow,
  chicagoDateKey,
  formatSlot,
  freeSlots,
  isAllowedSlot,
  overlapsBusy,
  slotWithBuffer,
  type BookingDay,
} from './slots.js';

const AVAILABILITY_CACHE_MS = 60_000;

export type MeetingType = 'call' | 'online' | 'office';

/** The office address; keep in sync with contactConfig.address in src/config.ts. */
export const OFFICE_ADDRESS = '724 Bonded Parkway, Streamwood, IL 60107';

export const MEETING_TYPE_LABELS: Record<MeetingType, string> = {
  call: 'Phone call',
  online: 'Online meeting (Google Meet)',
  office: 'In person at our office',
};

/** Event title prefix, the "how we meet" line, and the event location for each type. */
const MEETING_DETAILS: Record<MeetingType, (phone: string) => { title: string; how: string; location?: string }> = {
  call: (phone) => ({ title: 'Call', how: `MC PRO will call ${phone}.`, location: `Phone: ${phone}` }),
  online: () => ({ title: 'Online meeting', how: 'Join with the Google Meet link in this invitation.' }),
  office: () => ({ title: 'Office meeting', how: `Meet us at our office: ${OFFICE_ADDRESS}.`, location: OFFICE_ADDRESS }),
};

export interface BookingRequest {
  name: string;
  email: string;
  phone: string;
  company: string;
  projectTypeLabel: string;
  meetingType: MeetingType;
  /** Slot start, epoch ms. */
  start: number;
  note: string;
}

export type BookingResult =
  | { ok: true; start: number; when: string }
  | { ok: false; reason: 'invalid-slot' | 'taken' | 'email-limit' | 'daily-limit' };

export interface BookingService {
  availability(): Promise<BookingDay[]>;
  book(request: BookingRequest): Promise<BookingResult>;
}

export interface BookingServiceOptions {
  calendar: CalendarClient;
  /** Most bookings accepted per Chicago day, across all visitors. */
  maxPerDay: number;
  now?: () => number;
}

export function createBookingService(options: BookingServiceOptions): BookingService {
  const { calendar, maxPerDay } = options;
  const now = options.now ?? Date.now;

  let cache: { days: BookingDay[]; expiresAt: number } | null = null;
  /** Bookings made today: Chicago date → emails. */
  let today = { date: '', emails: new Set<string>() };
  let queue: Promise<unknown> = Promise.resolve();

  function serialised<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => undefined);
    return run;
  }

  function bookedToday(): Set<string> {
    const date = chicagoDateKey(now());
    if (today.date !== date) today = { date, emails: new Set() };
    return today.emails;
  }

  return {
    async availability() {
      const time = now();
      if (cache && time < cache.expiresAt) return cache.days;
      const busy = await calendar.busy(availabilityWindow(time));
      const days = freeSlots(time, busy);
      cache = { days, expiresAt: time + AVAILABILITY_CACHE_MS };
      return days;
    },

    book(request) {
      return serialised(async (): Promise<BookingResult> => {
        if (!isAllowedSlot(request.start, now())) return { ok: false, reason: 'invalid-slot' };

        const email = request.email.toLowerCase();
        const emails = bookedToday();
        if (emails.has(email)) return { ok: false, reason: 'email-limit' };
        if (emails.size >= maxPerDay) return { ok: false, reason: 'daily-limit' };

        // Check again right before booking: the cached list may be up to a minute old.
        const busy = await calendar.busy(slotWithBuffer(request.start));
        if (overlapsBusy(request.start, busy)) {
          cache = null;
          return { ok: false, reason: 'taken' };
        }

        const when = formatSlot(request.start);
        const details = MEETING_DETAILS[request.meetingType](request.phone);
        const created = await calendar.createEvent({
          // Same visitor + same slot → same id, so a retry cannot double-book.
          id: createHash('sha256').update(`${email}|${request.start}`).digest('hex').slice(0, 40),
          summary: `${details.title}: ${request.name}${request.company ? ` (${request.company})` : ''} / MC PRO, Inc.`,
          description: [
            `${MEETING_TYPE_LABELS[request.meetingType]} booked on mcprogc.com.`,
            details.how,
            '',
            `Name: ${request.name}`,
            `Email: ${request.email}`,
            `Phone: ${request.phone}`,
            `Company: ${request.company || '—'}`,
            `Project type: ${request.projectTypeLabel}`,
            ...(request.note ? ['', 'Note:', request.note] : []),
            '',
            'Need to reschedule? Reply to this invitation or call (773) 550-0250.',
          ].join('\n'),
          ...(details.location ? { location: details.location } : {}),
          start: request.start,
          end: request.start + SLOT_MINUTES * 60_000,
          timeZone: BOOKING_TIME_ZONE,
          attendee: { email: request.email, name: request.name },
          withMeet: request.meetingType === 'online',
        });

        emails.add(email);
        cache = null;
        if (created.status === 'duplicate') return { ok: false, reason: 'email-limit' };
        return { ok: true, start: request.start, when };
      });
    },
  };
}
