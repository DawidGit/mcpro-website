// Contact form submission to our own API (server/ — Express + TypeScript).
// The API verifies the Cloudflare Turnstile token server-side and delivers
// the message via SMTP to office@mcprogc.com.

export interface ContactFormState {
  name: string;
  email: string;
  phone: string;
  company: string;
  projectType: string;
  message: string;
}

export interface ContactRequestBody extends ContactFormState {
  'cf-turnstile-response': string;
  /** Hidden honeypot — humans never fill it; bots often do. */
  botcheck: string;
}

export type SubmitResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

/** Same-origin route — nginx proxies /api/* to the contact-api container. */
export const CONTACT_API_ENDPOINT = '/api/contact';

export function buildContactRequestBody(
  form: ContactFormState,
  turnstileToken: string
): ContactRequestBody {
  return {
    name: form.name,
    email: form.email,
    phone: form.phone,
    company: form.company,
    projectType: form.projectType,
    message: form.message,
    'cf-turnstile-response': turnstileToken,
    botcheck: '',
  };
}

export function submitContactForm(form: ContactFormState, turnstileToken: string): Promise<SubmitResult> {
  return postJson(CONTACT_API_ENDPOINT, buildContactRequestBody(form, turnstileToken), 'Message sent successfully.');
}

// ---------------------------------------------------------------------------
// Meeting booking — slots come from MC PRO's Google Calendar (server/src/booking.ts).
// ---------------------------------------------------------------------------

export const AVAILABILITY_API_ENDPOINT = '/api/availability';
export const BOOKING_API_ENDPOINT = '/api/booking';

export type MeetingType = 'call' | 'online' | 'office';

export interface BookingDay {
  /** Chicago calendar date, YYYY-MM-DD. */
  date: string;
  /** Slot start times, ISO-8601 UTC. */
  slots: string[];
}

export type Availability =
  | { ok: true; enabled: true; timeZone: string; slotMinutes: number; days: BookingDay[] }
  | { ok: true; enabled: false }
  | { ok: false; message: string };

export interface BookingFormState {
  name: string;
  email: string;
  phone: string;
  company: string;
  projectType: string;
  meetingType: MeetingType | '';
  /** Chosen slot start (ISO), '' until picked. */
  start: string;
  note: string;
}

export async function fetchAvailability(): Promise<Availability> {
  try {
    const response = await fetch(AVAILABILITY_API_ENDPOINT, { headers: { Accept: 'application/json' } });
    const data = (await response.json().catch(() => null)) as Availability | { message?: string } | null;
    if (response.ok && data && 'ok' in data && data.ok) return data;
    return {
      ok: false,
      message: (data && 'message' in data && data.message) || 'Online booking is unavailable right now.',
    };
  } catch {
    return { ok: false, message: 'Network error. Please check your connection and try again.' };
  }
}

export function submitBooking(form: BookingFormState, turnstileToken: string): Promise<SubmitResult> {
  return postJson(
    BOOKING_API_ENDPOINT,
    { ...form, 'cf-turnstile-response': turnstileToken, botcheck: '' },
    'Your meeting is booked.'
  );
}

async function postJson(url: string, body: unknown, fallbackSuccess: string): Promise<SubmitResult> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; message?: string }
      | null;

    if (response.ok && data?.ok) {
      return { ok: true, message: data.message ?? fallbackSuccess };
    }

    if (response.status === 429) {
      return {
        ok: false,
        message: 'You are sending messages too quickly. Please wait a minute and try again.',
      };
    }

    return {
      ok: false,
      message: data?.message ?? 'Something went wrong. Please try again.',
    };
  } catch {
    return {
      ok: false,
      message: 'Network error. Please check your connection and try again.',
    };
  }
}
