import { z } from 'zod';

/**
 * Contact form input accepted by POST /api/contact.
 * Mirrors the client-side form 1:1.
 */
export const contactFormSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(200),
    phone: z
      .string()
      .trim()
      .max(30)
      // Optional, but if given must be a plausible phone number
      // (7–15 digits, optional leading +, separators allowed).
      .refine(
        (value) =>
          value === '' ||
          (/^\+?[\d\s().-]{7,20}$/.test(value) && value.replace(/\D/g, '').length >= 7),
        { message: 'Invalid phone number.' }
      )
      .default(''),
    company: z.string().trim().max(120).default(''),
    projectType: z
      // 'office' and 'medical' are legacy values kept so cached old pages can still submit.
      .enum([
        'restaurant', 'retail', 'hospitality', 'bank-office', 'industrial', 'residential',
        'trade-package', 'other', 'office', 'medical', '',
      ])
      .default(''),
    message: z.string().trim().min(10).max(5000),
    'cf-turnstile-response': z.string().min(1),
    // Honeypot: humans never send this; if present → bot.
    botcheck: z.literal('').optional(),
  })
  .strip();

export type ContactFormInput = z.infer<typeof contactFormSchema>;

const { name, email, company, projectType } = contactFormSchema.shape;

/**
 * Meeting booking accepted by POST /api/booking.
 * Phone is required: MC PRO calls it for a phone meeting and uses it to reach the visitor otherwise.
 */
export const bookingSchema = z
  .object({
    name,
    email,
    phone: z
      .string()
      .trim()
      .max(30)
      .refine((value) => /^\+?[\d\s().-]{7,20}$/.test(value) && value.replace(/\D/g, '').length >= 7, {
        message: 'Invalid phone number.',
      }),
    company,
    projectType,
    meetingType: z.enum(['call', 'online', 'office']),
    /** Slot start as returned by GET /api/availability (ISO-8601 UTC). */
    start: z.iso.datetime(),
    note: z.string().trim().max(2000).default(''),
    'cf-turnstile-response': z.string().min(1),
    botcheck: z.literal('').optional(),
  })
  .strip();

export type BookingInput = z.infer<typeof bookingSchema>;
