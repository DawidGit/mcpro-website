import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { bookingSchema, contactFormSchema } from './validation.js';
import { verifyTurnstileToken, type TurnstileResult } from './turnstile.js';
import { buildBookingEmail, buildContactEmail, projectTypeLabel } from './emailTemplate.js';
import type { RateLimiter } from './rateLimiter.js';
import { MEETING_TYPE_LABELS, type BookingService } from './booking.js';
import { BOOKING_TIME_ZONE, SLOT_MINUTES } from './slots.js';

export interface SendMailResult {
  ok: boolean;
}

/** Extra SMTP headers for automation/filtering (e.g. Gmail filters, IMAP). */
export interface MailHeaders {
  'X-Contact-Form': string;
  'X-Project-Type': string;
  'Auto-Submitted': string;
}

export interface AppDependencies {
  /** Cloudflare Turnstile secret key (server-side only). */
  turnstileSecret: string;
  verifyTurnstile: (token: string, secret: string, remoteIp?: string) => Promise<TurnstileResult>;
  sendMail: (
    subject: string,
    text: string,
    html: string,
    replyTo: string,
    headers: MailHeaders
  ) => Promise<SendMailResult>;
  rateLimiter: RateLimiter;
  /** Meeting bookings; null when no calendar is configured (booking is then switched off). */
  booking: BookingService | null;
}

function clientIp(req: Request): string {
  // Exactly one trusted proxy hop (nginx) — req.ip resolves the address
  // nginx saw, ignoring client-supplied X-Forwarded-For spoofing.
  return req.ip ?? 'unknown';
}

function jsonError(res: Response, status: number, message: string, extra?: Record<string, unknown>): void {
  res.status(status).json({ ok: false, message, ...extra });
}

/**
 * Checks shared by the form endpoints: JSON only, per-IP rate limit, honeypot.
 * Returns false when it already answered the request.
 */
function acceptFormPost(req: Request, res: Response, deps: AppDependencies, botSuccessMessage: string): boolean {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.includes('application/json')) {
    jsonError(res, 415, 'Unsupported content type. Please submit the form from the website.');
    return false;
  }

  // Rate limit first — cheap, before any parsing work.
  const limit = deps.rateLimiter.check(clientIp(req));
  if (!limit.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((limit.retryAfterMs ?? 60_000) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    jsonError(res, 429, 'Too many requests. Please try again later.');
    return false;
  }

  // Honeypot — bots get a fake success, nothing is sent or booked.
  if (typeof req.body?.botcheck === 'string' && req.body.botcheck !== '') {
    res.status(200).json({ ok: true, message: botSuccessMessage });
    return false;
  }
  return true;
}

const BOOKING_FAILURES = {
  'invalid-slot': [409, 'That time is no longer available. Please pick another time.'],
  taken: [409, 'Someone just booked that time. Please pick another time.'],
  'email-limit': [409, 'You already booked a meeting today. To change it, reply to the calendar invitation or call us.'],
  'daily-limit': [503, 'Online booking is full for today. Please send us a message or call us instead.'],
} as const;

export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Only accept JSON bodies of a sane size.
  app.use(express.json({ limit: '64kb' }));

  app.get('/healthz', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Route is '/contact' — nginx strips the public '/api/' prefix
  // (/api/contact → /contact) before proxying here.
  app.post('/contact', (req: Request, res: Response) => {
    if (!acceptFormPost(req, res, deps, 'Thank you! Your message has been sent successfully.')) return;
    const ip = clientIp(req);

    // Validate input.
    const parsed = contactFormSchema.safeParse(req.body);
    if (!parsed.success) {
      jsonError(res, 400, 'Invalid form data. Please check your input and try again.');
      return;
    }

    // Verify the Turnstile token server-side (fail closed).
    void (async () => {
      const turnstile = await deps.verifyTurnstile(
        parsed.data['cf-turnstile-response'],
        deps.turnstileSecret,
        ip
      );
      if (!turnstile.ok) {
        jsonError(res, 403, 'Captcha verification failed. Please refresh the page and try again.');
        return;
      }

      // Build and send the email.
      const email = buildContactEmail(parsed.data);
      const headers: MailHeaders = {
        'X-Contact-Form': 'mcprogc.com',
        'X-Project-Type': parsed.data.projectType || 'unspecified',
        'Auto-Submitted': 'auto-generated',
      };
      const sent = await deps.sendMail(
        email.subject,
        email.text,
        email.html,
        parsed.data.email,
        headers
      );
      if (!sent.ok) {
        jsonError(res, 503, 'Message delivery failed. Please try again or call us directly.');
        return;
      }

      res.status(200).json({ ok: true, message: 'Thank you! Your message has been sent successfully.' });
    })().catch(() => {
      jsonError(res, 500, 'Unexpected server error. Please try again later.');
    });
  });

  // Free meeting slots for the booking form. Not rate limited per IP: it is a
  // cached read, and visitors may open it several times while choosing.
  app.get('/availability', (_req: Request, res: Response) => {
    if (!deps.booking) {
      res.json({ ok: true, enabled: false, days: [] });
      return;
    }
    deps.booking.availability().then(
      (days) => {
        res.setHeader('Cache-Control', 'no-store');
        res.json({ ok: true, enabled: true, timeZone: BOOKING_TIME_ZONE, slotMinutes: SLOT_MINUTES, days });
      },
      (error: unknown) => {
        console.error('Availability lookup failed:', error);
        jsonError(res, 503, 'Online booking is unavailable right now. Please send us a message or call us.');
      }
    );
  });

  app.post('/booking', (req: Request, res: Response) => {
    const booking = deps.booking;
    if (!booking) {
      jsonError(res, 503, 'Online booking is unavailable right now. Please send us a message or call us.');
      return;
    }
    if (!acceptFormPost(req, res, deps, 'Your meeting is booked. Check your email for the calendar invitation.')) return;

    const parsed = bookingSchema.safeParse(req.body);
    if (!parsed.success) {
      jsonError(res, 400, 'Invalid booking data. Please check your input and try again.');
      return;
    }
    const input = parsed.data;

    void (async () => {
      const turnstile = await deps.verifyTurnstile(input['cf-turnstile-response'], deps.turnstileSecret, clientIp(req));
      if (!turnstile.ok) {
        jsonError(res, 403, 'Captcha verification failed. Please refresh the page and try again.');
        return;
      }

      let result;
      try {
        result = await booking.book({
          name: input.name,
          email: input.email,
          phone: input.phone,
          company: input.company,
          projectTypeLabel: projectTypeLabel(input.projectType),
          meetingType: input.meetingType,
          start: Date.parse(input.start),
          note: input.note,
        });
      } catch (error) {
        console.error('Booking failed:', error);
        jsonError(res, 503, 'We could not book the meeting. Please try again, send us a message or call us.');
        return;
      }
      if (!result.ok) {
        const [status, message] = BOOKING_FAILURES[result.reason];
        jsonError(res, status, message, { reason: result.reason });
        return;
      }

      // The event and the client's invitation exist now, so a failed notification
      // email is only logged: the booking itself succeeded.
      const email = buildBookingEmail({
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        projectType: input.projectType,
        meetingTypeLabel: MEETING_TYPE_LABELS[input.meetingType],
        when: result.when,
        note: input.note,
      });
      const sent = await deps.sendMail(email.subject, email.text, email.html, input.email, {
        'X-Contact-Form': 'mcprogc.com',
        'X-Project-Type': input.projectType || 'unspecified',
        'Auto-Submitted': 'auto-generated',
      });
      if (!sent.ok) console.error(`Booking notification email failed for the meeting on ${result.when}.`);

      res.status(200).json({
        ok: true,
        message: `Your meeting is booked for ${result.when}. Check your email for the calendar invitation.`,
        start: new Date(result.start).toISOString(),
      });
    })().catch(() => {
      jsonError(res, 500, 'Unexpected server error. Please try again later.');
    });
  });

  // JSON 404 for unknown API paths.
  app.use((_req: Request, res: Response) => {
    jsonError(res, 404, 'Not found.');
  });

  // JSON error handler (bad JSON body → 415/400, not an HTML stack trace).
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    const isBodyParserError =
      'type' in err && (err as NodeJS.ErrnoException & { type?: string }).type !== undefined;
    if (isBodyParserError) {
      jsonError(res, 415, 'Unsupported content type. Please submit the form from the website.');
      return;
    }
    jsonError(res, 500, 'Unexpected server error. Please try again later.');
  });

  return app;
}

export { verifyTurnstileToken };
