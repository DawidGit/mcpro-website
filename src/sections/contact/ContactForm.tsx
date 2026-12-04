import { lazy, Suspense, useRef, useState } from 'react';
import { CalendarDays, Send, ShieldCheck } from 'lucide-react';
import { contactConfig } from '../../config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Turnstile } from '@/components/Turnstile';
import {
  submitBooking,
  submitContactForm,
  type ContactFormState,
  type MeetingType,
} from '@/lib/contactFormService';
import { formatPhoneNumber } from '@/lib/phoneFormat';
import { pushLeadEvent } from '@/lib/leadTracking';

const BookingSlotPicker = lazy(() => import('./BookingSlotPicker'));

type Mode = 'message' | 'booking';

const EMPTY_FORM: ContactFormState = {
  name: '',
  email: '',
  phone: '',
  company: '',
  projectType: '',
  message: '',
};

interface BookingState {
  meetingType: MeetingType | '';
  start: string;
  note: string;
}

const EMPTY_BOOKING: BookingState = { meetingType: '', start: '', note: '' };

const SUCCESS_MESSAGE = 'Thank you! Your message has been sent successfully.';

// 10-digit US phone with optional +1 country code; separators: spaces,
// dashes, dots, parentheses. Mirrors the server-side Zod validation.
// NOTE: the dash inside character classes is escaped — Chrome validates
// `pattern` with the strict v-flag, where a bare `-` fails to compile
// (and a non-compiling pattern is silently ignored).
const PHONE_PATTERN = '\\+?1?[\\s.\\-]?\\(?\\d{3}\\)?[\\s.\\-]?\\d{3}[\\s.\\-]?\\d{4}';

const INPUT_CLASS =
  'bg-forest-dark/60 border-white/15 text-white placeholder:text-white/40 focus:border-white/35 focus:ring-white/20';
const SELECT_CLASS =
  'w-full h-10 px-3 rounded-md bg-forest-dark/60 border border-white/15 text-white text-sm focus:border-white/35 focus:ring-1 focus:ring-white/20 focus:outline-none';

/** Show a native validation bubble on a field and clear it on the next edit. */
function reportInvalid(el: HTMLElement | null, message: string) {
  if (!el || !('setCustomValidity' in el)) return;
  const field = el as HTMLInputElement;
  field.setCustomValidity(message);
  field.reportValidity();
  field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
}

export function ContactForm() {
  const [mode, setMode] = useState<Mode>('message');
  const [formState, setFormState] = useState<ContactFormState>(EMPTY_FORM);
  const [booking, setBooking] = useState<BookingState>(EMPTY_BOOKING);
  const [slotsRefresh, setSlotsRefresh] = useState(0);
  const [slotError, setSlotError] = useState('');
  const [botCheck, setBotCheck] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const isBooking = mode === 'booking';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // Phone auto-formats to (xxx) xxx-xxxx as the user types.
    if (name === 'phone') {
      setFormState(prev => ({ ...prev, phone: formatPhoneNumber(value) }));
      return;
    }
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setSubmitStatus('idle');
  };

  const selectSlot = (start: string) => {
    setBooking(prev => ({ ...prev, start }));
    if (start) setSlotError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot filled → almost certainly a bot; pretend success and bail.
    if (botCheck) {
      setSubmitStatus('success');
      setStatusMessage(SUCCESS_MESSAGE);
      return;
    }

    if (isBooking) {
      if (!booking.start) {
        setSlotError('Please pick a date and time.');
        slotsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    } else if (formState.message.trim().length < 10) {
      // Project Details must be at least 10 chars — same rule the server
      // enforces. React controlled inputs reset the native dirty flag, so
      // minLength alone never triggers; we surface it as the same native
      // popup via setCustomValidity before anything is sent.
      reportInvalid(messageRef.current, 'Please describe your project in at least 10 characters.');
      return;
    }

    // Pressed with valid fields. generate_lead below fires only once it actually went through.
    pushLeadEvent('contact_form_submit', {
      form_id: isBooking ? 'booking' : 'contact',
      project_type: formState.projectType || 'not_set',
      ...(isBooking ? { meeting_type: booking.meetingType } : {}),
    });

    // Turnstile may solve itself invisibly — require a token before sending.
    if (!captchaToken) {
      setSubmitStatus('error');
      setStatusMessage('Please complete the captcha verification above.');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    const result = isBooking
      ? await submitBooking(
          {
            name: formState.name,
            email: formState.email,
            phone: formState.phone,
            company: formState.company,
            projectType: formState.projectType,
            meetingType: booking.meetingType,
            start: booking.start,
            note: booking.note,
          },
          captchaToken
        )
      : await submitContactForm(formState, captchaToken);

    setIsSubmitting(false);
    // A consumed token can't be reused — get a fresh challenge either way.
    setCaptchaToken('');
    setCaptchaResetSignal(s => s + 1);

    if (result.ok) {
      pushLeadEvent('generate_lead', { lead_source: isBooking ? 'booking' : 'contact_form' });
      setSubmitStatus('success');
      setStatusMessage(isBooking ? result.message : SUCCESS_MESSAGE);
      setFormState(EMPTY_FORM);
      setBooking(EMPTY_BOOKING);
    } else {
      setSubmitStatus('error');
      setStatusMessage(
        `${result.message} You can also reach us at ${contactConfig.phone} or ${contactConfig.email}.`
      );
    }
    // Free times changed (booked, or someone else took the slot): load them again.
    if (isBooking) setSlotsRefresh(n => n + 1);

    // Reset status message after a while (bookings keep theirs longer: it holds the time).
    setTimeout(() => setSubmitStatus('idle'), isBooking && result.ok ? 20000 : 8000);
  };

  return (
    <>
      <h3 className="text-2xl font-sans font-bold text-white mb-2">
        {contactConfig.formTitle}
      </h3>
      <p className="text-white/70 font-body mb-6">
        {isBooking
          ? 'Pick a time for a 30-minute phone call, Google Meet or visit to our Streamwood office. You will get a calendar invitation right away.'
          : contactConfig.formDescription}
      </p>

      {/* Two ways to reach us: a message, or a meeting booked straight into our calendar. */}
      <div role="radiogroup" aria-label="How would you like to contact us?" className="grid grid-cols-2 gap-1 p-1 mb-8 rounded-lg bg-forest-dark/60 border border-white/15">
        {([
          ['message', 'Send a message', Send],
          ['booking', 'Book a meeting', CalendarDays],
        ] as const).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={mode === value}
            onClick={() => switchMode(value)}
            className={`flex items-center justify-center gap-2 h-10 rounded-md text-sm font-sans font-semibold transition-colors ${
              mode === value ? 'bg-white text-forest-dark' : 'text-white/75 hover:text-white hover:bg-white/10'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-body text-white/70">
              Full Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              type="text"
              required
              maxLength={100}
              value={formState.name}
              onChange={handleInputChange}
              placeholder="John Smith"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-body text-white/70">
              Email Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              maxLength={200}
              value={formState.email}
              onChange={handleInputChange}
              placeholder="john@company.com"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm font-body text-white/70">
              Phone Number {isBooking && <span className="text-red-500">*</span>}
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              required={isBooking}
              value={formState.phone}
              onChange={handleInputChange}
              placeholder="(773) 550-0250"
              pattern={PHONE_PATTERN}
              title="Please enter a valid phone number, e.g. (773) 550-0250."
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company" className="text-sm font-body text-white/70">
              Company Name
            </Label>
            <Input
              id="company"
              name="company"
              type="text"
              maxLength={120}
              value={formState.company}
              onChange={handleInputChange}
              placeholder="Your Company LLC"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className={isBooking ? 'grid sm:grid-cols-2 gap-6' : ''}>
          {isBooking && (
            <div className="space-y-2">
              <Label htmlFor="meetingType" className="text-sm font-body text-white/70">
                Meeting Type <span className="text-red-500">*</span>
              </Label>
              <select
                id="meetingType"
                name="meetingType"
                required
                value={booking.meetingType}
                onChange={e => setBooking(prev => ({ ...prev, meetingType: e.target.value as MeetingType | '' }))}
                className={SELECT_CLASS}
              >
                <option value="">Select a meeting type</option>
                <option value="call">Phone call</option>
                <option value="online">Online meeting (Google Meet)</option>
                <option value="office">In person at our office</option>
              </select>
              {booking.meetingType === 'office' && (
                <p className="text-xs font-body text-white/55">
                  {contactConfig.address.replace('\n', ', ')}
                </p>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="projectType" className="text-sm font-body text-white/70">
              Project Type
            </Label>
            <select
              id="projectType"
              name="projectType"
              value={formState.projectType}
              onChange={handleInputChange}
              className={SELECT_CLASS}
            >
              <option value="">Select a project type</option>
              <option value="retail">Retail Buildout</option>
              <option value="office">Office Renovation</option>
              <option value="industrial">Industrial/Warehouse</option>
              <option value="medical">Medical Facility</option>
              <option value="restaurant">Restaurant/Food Service</option>
              <option value="other">Other Commercial Project</option>
            </select>
          </div>
        </div>

        {isBooking ? (
          <>
            <div ref={slotsRef} className="space-y-2">
              <p className="text-sm font-body text-white/70">
                Date &amp; Time <span className="text-red-500">*</span>
              </p>
              <Suspense fallback={<p className="text-sm font-body text-white/60">Loading available times…</p>}>
                <BookingSlotPicker value={booking.start} onChange={selectSlot} refreshSignal={slotsRefresh} />
              </Suspense>
              {slotError && <p className="text-sm font-body text-red-200" role="alert">{slotError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="note" className="text-sm font-body text-white/70">
                Anything we should know? (optional)
              </Label>
              <Textarea
                id="note"
                name="note"
                maxLength={2000}
                value={booking.note}
                onChange={e => setBooking(prev => ({ ...prev, note: e.target.value }))}
                placeholder="Project address, timeline, what you would like to discuss..."
                rows={3}
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="message" className="text-sm font-body text-white/70">
              Project Details <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="message"
              name="message"
              required
              minLength={10}
              maxLength={5000}
              ref={messageRef}
              value={formState.message}
              onChange={handleInputChange}
              placeholder="Tell us about your project timeline, budget range, and any specific requirements..."
              rows={5}
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>
        )}

        {/* Honeypot spam trap — hidden from humans, bots tend to fill it */}
        <input
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          checked={botCheck}
          onChange={e => setBotCheck(e.target.checked)}
          className="hidden"
          style={{ display: 'none' }}
        />

        {/* Spam protection info */}
        <div className="p-4 bg-forest-dark/50 rounded-lg border border-dashed border-white/20">
          <div className="flex items-center gap-3 text-white/55 mb-4">
            <ShieldCheck className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-sm font-body">
              This form is protected by Cloudflare Turnstile to prevent spam.
            </span>
          </div>
          <Turnstile
            siteKey={contactConfig.turnstileSiteKey}
            theme="dark"
            onVerify={setCaptchaToken}
            onExpire={() => setCaptchaToken('')}
            resetSignal={captchaResetSignal}
          />
        </div>

        {/* Status Messages */}
        {submitStatus === 'success' && (
          <div className="p-4 bg-green-500/10 border border-green-300/25 rounded-lg" role="status">
            <p className="text-green-100/90 font-body text-sm">
              {statusMessage || "Thank you! Your message has been sent successfully. We'll respond within 24 business hours."}
            </p>
          </div>
        )}

        {submitStatus === 'error' && (
          <div className="p-4 bg-red-500/10 border border-red-300/25 rounded-lg" role="alert">
            <p className="text-red-100/90 font-body text-sm">
              {statusMessage || 'Something went wrong. Please try again or call us directly.'}
            </p>
          </div>
        )}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-white/10 border border-white/20 hover:bg-white/15 text-white font-sans font-semibold py-6 transition-all duration-300"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {isBooking ? 'Booking...' : 'Sending...'}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              {isBooking ? <CalendarDays className="w-4 h-4" strokeWidth={1.5} /> : <Send className="w-4 h-4" strokeWidth={1.5} />}
              {isBooking ? 'Book Meeting' : 'Send Message'}
            </span>
          )}
        </Button>
      </form>
    </>
  );
}
