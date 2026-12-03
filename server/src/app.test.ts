import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Server } from 'node:http';
import { createApp, type AppDependencies } from './app';
import { createRateLimiter } from './rateLimiter';
import { createBookingService } from './booking';
import { createGoogleCalendarClient, CALENDAR_EVENTS_OWNED_SCOPE, CALENDAR_FREEBUSY_SCOPE } from './googleCalendar';
import { freeSlots, type Interval } from './slots';

const validBody = {
  name: 'Dawid Widulinski',
  email: 'dawid@example.com',
  phone: '(630) 313-0694',
  company: 'Numeritum',
  projectType: 'retail',
  message: 'Test message about a retail buildout.',
  'cf-turnstile-response': 'tok_abc123',
};

function makeDeps(overrides: Partial<AppDependencies> = {}): AppDependencies {
  return {
    turnstileSecret: 'test-secret',
    verifyTurnstile: vi.fn().mockResolvedValue({ ok: true }),
    sendMail: vi.fn().mockResolvedValue({ ok: true }),
    rateLimiter: createRateLimiter({ windowMs: 60_000, max: 100 }),
    booking: null,
    ...overrides,
  };
}

let server: Server;
let baseUrl: string;

async function startApp(deps: AppDependencies) {
  const app = createApp(deps);
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (typeof addr === 'object' && addr) {
    baseUrl = `http://127.0.0.1:${addr.port}`;
  }
}

afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  vi.restoreAllMocks();
});

describe('POST /api/contact', () => {
  it('returns 200 and sends the email for a valid submission', async () => {
    const deps = makeDeps();
    await startApp(deps);

    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(deps.sendMail).toHaveBeenCalledOnce();

    // Automation-friendly subject, sender name, and headers.
    const [subject, _text, _html, _replyTo, headers] = vi.mocked(deps.sendMail).mock.calls[0];
    expect(subject).toBe('[MC Pro Website] Consultation request — Dawid Widulinski');
    expect(headers).toEqual({
      'X-Contact-Form': 'mcprogc.com',
      'X-Project-Type': 'retail',
      'Auto-Submitted': 'auto-generated',
    });
  });

  it('returns 400 for invalid input (missing turnstile token)', async () => {
    const deps = makeDeps();
    await startApp(deps);

    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validBody, 'cf-turnstile-response': '' }),
    });

    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.ok).toBe(false);
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('returns 403 when Turnstile verification fails', async () => {
    const deps = makeDeps({
      verifyTurnstile: vi.fn().mockResolvedValue({ ok: false }),
    });
    await startApp(deps);

    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });

    expect(res.status).toBe(403);
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('returns 503 when email delivery fails', async () => {
    const deps = makeDeps({
      sendMail: vi.fn().mockResolvedValue({ ok: false }),
    });
    await startApp(deps);

    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });

    expect(res.status).toBe(503);
  });

  it('returns 429 when the rate limit is exceeded', async () => {
    const deps = makeDeps({
      rateLimiter: createRateLimiter({ windowMs: 60_000, max: 1 }),
    });
    await startApp(deps);

    const first = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });
    expect(first.status).toBe(200);

    const second = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });
    expect(second.status).toBe(429);
    expect(second.headers.get('retry-after')).toBeTruthy();
  });

  it('silently accepts honeypot submissions (bots get fake success)', async () => {
    const deps = makeDeps();
    await startApp(deps);

    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validBody, botcheck: 'on' }),
    });

    expect(res.status).toBe(200);
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('returns 415 for non-JSON content type', async () => {
    const deps = makeDeps();
    await startApp(deps);

    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    });

    expect(res.status).toBe(415);
  });

  it('returns 404 for unknown paths', async () => {
    const deps = makeDeps();
    await startApp(deps);

    const res = await fetch(`${baseUrl}/unknown`);
    expect(res.status).toBe(404);
  });

  it('returns health status on /healthz', async () => {
    const deps = makeDeps();
    await startApp(deps);

    const res = await fetch(`${baseUrl}/healthz`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });
});

describe('POST /api/booking', () => {
  it('books a slot only once when two visitors ask for it at the same moment', async () => {
    // Google at the process edge: a calendar that remembers the events it was given.
    const events: Interval[] = [];
    const calls = { token: 0, freeBusy: 0, insert: 0 };
    const googleFetch = (async (url: string | URL, init?: RequestInit) => {
      const href = String(url);
      const body = JSON.parse(String(init?.body ?? '{}').startsWith('{') ? String(init?.body) : '{}');
      // Let the other request run in between, as real network latency would.
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (href === 'https://oauth2.googleapis.com/token') {
        calls.token += 1;
        const scope = `${CALENDAR_FREEBUSY_SCOPE} ${CALENDAR_EVENTS_OWNED_SCOPE}`;
        return Response.json({ access_token: 'tok', expires_in: 3600, scope });
      }
      if (href === 'https://www.googleapis.com/calendar/v3/freeBusy') {
        calls.freeBusy += 1;
        const busy = events.map((e) => ({ start: new Date(e.start).toISOString(), end: new Date(e.end).toISOString() }));
        return Response.json({ calendars: { primary: { busy } } });
      }
      if (href.startsWith('https://www.googleapis.com/calendar/v3/calendars/primary/events?')) {
        calls.insert += 1;
        events.push({ start: Date.parse(body.start.dateTime), end: Date.parse(body.end.dateTime) });
        return Response.json({ id: body.id });
      }
      throw new Error(`unexpected fetch: ${href}`);
    }) as typeof fetch;

    const now = () => Date.parse('2026-12-03T18:00:00Z');
    const calendar = createGoogleCalendarClient({ clientId: 'cid', clientSecret: 'secret', refreshToken: 'refresh', fetch: googleFetch });
    const deps = makeDeps({ booking: createBookingService({ calendar, maxPerDay: 8, now }) });
    await startApp(deps);

    const start = freeSlots(now(), [])[0].slots[0];
    const book = (email: string) =>
      fetch(`${baseUrl}/booking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Visitor',
          email,
          phone: '(630) 555-0100',
          company: '',
          projectType: 'retail',
          meetingType: 'online',
          start,
          note: '',
          'cf-turnstile-response': 'tok_abc123',
        }),
      });

    const responses = await Promise.all([book('first@example.com'), book('second@example.com')]);

    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(events).toHaveLength(1);
    // The script was used up: one token, a re-check per request, one event.
    expect(calls).toEqual({ token: 1, freeBusy: 2, insert: 1 });
  });
});
