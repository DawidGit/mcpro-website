/**
 * Google Calendar client for meeting bookings, on the primary calendar of the
 * account that granted the refresh token (the GMAIL_SENDER mailbox).
 *
 * The token is separate from the Gmail one and holds only:
 *   calendar.freebusy      – freebusy.query
 *   calendar.events.owned  – events.insert on calendars the account owns
 * (calendar.events is accepted instead of events.owned, in case Meet creation
 * turns out to need it.)
 * https://developers.google.com/workspace/calendar/api/auth
 */

import { createGoogleAccessToken } from './googleOAuth.js';
import type { Interval } from './slots.js';

const API = 'https://www.googleapis.com/calendar/v3';
export const CALENDAR_FREEBUSY_SCOPE = 'https://www.googleapis.com/auth/calendar.freebusy';
export const CALENDAR_EVENTS_OWNED_SCOPE = 'https://www.googleapis.com/auth/calendar.events.owned';
export const CALENDAR_EVENTS_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

export interface NewCalendarEvent {
  /** Client-chosen id (base32hex: a–v, 0–9; 5–1024 chars) so a retried insert cannot create a duplicate. */
  id: string;
  summary: string;
  description: string;
  location?: string;
  start: number;
  end: number;
  timeZone: string;
  attendee: { email: string; name: string };
  /** Attach a new Google Meet conference. */
  withMeet: boolean;
}

export type CreateEventResult = { status: 'created' } | { status: 'duplicate' };

export interface CalendarClient {
  /** Checks the token and its scopes. Changes nothing. */
  verify(): Promise<void>;
  /** Busy periods on the primary calendar within a range. */
  busy(range: Interval): Promise<Interval[]>;
  /** Creates the event and emails the invitation to the attendee. */
  createEvent(event: NewCalendarEvent): Promise<CreateEventResult>;
}

export interface GoogleCalendarConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  fetch?: typeof fetch;
  now?: () => number;
}

export function createGoogleCalendarClient(config: GoogleCalendarConfig): CalendarClient {
  const doFetch = config.fetch ?? fetch;
  const token = createGoogleAccessToken({
    ...config,
    label: 'Google Calendar',
    requiredScopes: [CALENDAR_FREEBUSY_SCOPE, [CALENDAR_EVENTS_OWNED_SCOPE, CALENDAR_EVENTS_SCOPE]],
  });

  async function call(url: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
    const response = await doFetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await token.get()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 401) token.invalidate();
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: response.status, data };
  }

  function errorMessage(data: Record<string, unknown>): string {
    const error = data.error as { message?: string } | undefined;
    return error?.message ?? 'no details';
  }

  return {
    async verify() {
      await token.get();
    },

    async busy(range) {
      // https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query
      const { status, data } = await call(`${API}/freeBusy`, {
        timeMin: new Date(range.start).toISOString(),
        timeMax: new Date(range.end).toISOString(),
        items: [{ id: 'primary' }],
      });
      const calendar = (data.calendars as Record<string, { busy?: Array<{ start: string; end: string }>; errors?: unknown[] }> | undefined)
        ?.primary;
      if (status !== 200 || !calendar || (calendar.errors?.length ?? 0) > 0) {
        throw new Error(`Calendar free/busy failed (${status}): ${errorMessage(data)}`);
      }
      return (calendar.busy ?? []).map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
    },

    async createEvent(event) {
      // https://developers.google.com/workspace/calendar/api/v3/reference/events/insert
      // sendUpdates=all emails the invitation; conferenceDataVersion=1 is needed for createRequest.
      const url = `${API}/calendars/primary/events?sendUpdates=all&conferenceDataVersion=1`;
      const { status, data } = await call(url, {
        id: event.id,
        summary: event.summary,
        description: event.description,
        ...(event.location ? { location: event.location } : {}),
        start: { dateTime: new Date(event.start).toISOString(), timeZone: event.timeZone },
        end: { dateTime: new Date(event.end).toISOString(), timeZone: event.timeZone },
        attendees: [{ email: event.attendee.email, displayName: event.attendee.name }],
        reminders: { useDefault: true },
        ...(event.withMeet
          ? {
              conferenceData: {
                // The Meet link is created asynchronously; Google adds it to the invitation.
                createRequest: { requestId: event.id, conferenceSolutionKey: { type: 'hangoutsMeet' } },
              },
            }
          : {}),
      });
      if (status === 200) return { status: 'created' };
      // The id already exists: the same booking was already made (double click, retry).
      if (status === 409) return { status: 'duplicate' };
      throw new Error(`Calendar event insert failed (${status}): ${errorMessage(data)}`);
    },
  };
}

/** Local development without a token: everything is free and events are only logged. */
export function createDevCalendarClient(): CalendarClient {
  return {
    async verify() {},
    async busy() {
      return [];
    },
    async createEvent(event) {
      console.log('──────────────────────── DEV CALENDAR EVENT ────────────────────────');
      console.log(`${new Date(event.start).toISOString()} – ${new Date(event.end).toISOString()}`);
      console.log(`${event.summary} · attendee ${event.attendee.email} · Meet: ${event.withMeet}`);
      console.log(event.description);
      return { status: 'created' };
    },
  };
}
