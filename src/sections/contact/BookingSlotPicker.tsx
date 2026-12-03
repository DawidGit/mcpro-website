import { useEffect, useMemo, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { contactConfig } from '../../config';
import { fetchAvailability, type Availability } from '@/lib/contactFormService';

// Loaded only when the visitor opens "Book a meeting" (React.lazy in ContactForm),
// so the calendar code stays out of the first page load.

interface BookingSlotPickerProps {
  /** Chosen slot start (ISO), '' when none. */
  value: string;
  onChange: (start: string) => void;
  /** Bump to fetch the free slots again (e.g. after a booking). */
  refreshSignal: number;
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** 'YYYY-MM-DD' → a local Date for the calendar grid (the label is what matters, not the instant). */
function keyToDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export default function BookingSlotPicker({ value, onChange, refreshSignal }: BookingSlotPickerProps) {
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('');

  // On a refresh the previous times stay on screen until the new list arrives.
  useEffect(() => {
    let cancelled = false;
    fetchAvailability().then((result) => {
      if (!cancelled) setAvailability(result);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  const days = useMemo(() => (availability?.ok && availability.enabled ? availability.days : []), [availability]);
  const slotsByDay = useMemo(() => new Map(days.map((d) => [d.date, d.slots])), [days]);

  // Drop a chosen time that is no longer free (the list was fetched again after a booking).
  useEffect(() => {
    if (availability && value && !days.some((d) => d.slots.includes(value))) onChange('');
  }, [availability, days, value, onChange]);

  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: availability?.ok && availability.enabled ? availability.timeZone : 'America/Chicago',
        hour: 'numeric',
        minute: '2-digit',
      }),
    [availability]
  );

  if (availability === null) {
    return <p className="text-sm font-body text-white/60">Loading available times…</p>;
  }

  if (!availability.ok || !availability.enabled || days.length === 0) {
    const reason = !availability.ok
      ? availability.message
      : !availability.enabled
        ? 'Online booking is unavailable right now.'
        : 'There are no open times in the next few weeks.';
    return (
      <p className="p-4 text-sm font-body text-white/75 bg-forest-dark/50 rounded-lg border border-white/15">
        {reason} Please send us a message or call{' '}
        <a href={`tel:${contactConfig.phone.replace(/\D/g, '')}`} className="underline hover:text-white">
          {contactConfig.phone}
        </a>
        .
      </p>
    );
  }

  // The first open day until the visitor picks one (or when the picked day filled up).
  const day = slotsByDay.has(selectedDay) ? selectedDay : days[0].date;
  const slots = slotsByDay.get(day) ?? [];

  // Calendar on top, the day's times below it: the form card is too narrow for them side by side.
  return (
    <div className="space-y-5">
      <DayPicker
        mode="single"
        required
        selected={keyToDate(day)}
        onSelect={(date) => {
          if (!date) return;
          setSelectedDay(dateKey(date));
          onChange('');
        }}
        disabled={(date) => !slotsByDay.has(dateKey(date))}
        startMonth={keyToDate(days[0].date)}
        endMonth={keyToDate(days[days.length - 1].date)}
        defaultMonth={keyToDate(days[0].date)}
        showOutsideDays={false}
        weekStartsOn={0}
        components={{
          Chevron: ({ orientation }) =>
            orientation === 'left' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />,
        }}
        classNames={{
          root: 'w-full p-3 rounded-lg bg-forest-dark/60 border border-white/15 text-white',
          months: 'relative',
          month: 'space-y-3',
          month_caption: 'flex h-8 items-center justify-center',
          caption_label: 'text-sm font-sans font-semibold',
          nav: 'absolute inset-x-0 top-0 flex h-8 items-center justify-between',
          button_previous:
            'w-8 h-8 inline-flex items-center justify-center rounded-md text-white/70 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent',
          button_next:
            'w-8 h-8 inline-flex items-center justify-center rounded-md text-white/70 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent',
          month_grid: 'w-full border-collapse',
          weekdays: '',
          weekday: 'pb-1 text-xs font-normal text-white/50',
          week: '',
          day: 'p-0.5 text-center',
          day_button:
            'mx-auto flex w-9 h-9 items-center justify-center rounded-md text-sm font-body hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:hover:bg-transparent disabled:cursor-default',
          selected: '[&>button]:bg-white [&>button]:text-forest-dark [&>button]:font-semibold [&>button]:hover:bg-white',
          today: '[&>button]:underline',
          disabled: 'text-white/25',
          outside: 'invisible',
          hidden: 'invisible',
        }}
      />

      <div className="space-y-3">
        <p className="text-sm font-body text-white/70">
          {keyToDate(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        {/* As many equal columns as fit; each one is wide enough for "12:30 PM" on one line. */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2" role="radiogroup" aria-label="Meeting time">
          {slots.map((slot) => {
            const checked = slot === value;
            return (
              <button
                key={slot}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => onChange(slot)}
                className={`h-10 px-2 rounded-md border text-sm font-body font-medium tabular-nums whitespace-nowrap transition-colors ${
                  checked
                    ? 'bg-white border-white text-forest-dark'
                    : 'bg-forest-dark/60 border-white/15 text-white/85 hover:border-white/35'
                }`}
              >
                {timeFormatter.format(new Date(slot))}
              </button>
            );
          })}
        </div>
        <p className="text-xs font-body text-white/50">
          Times are Central Time (Chicago). Meetings last {availability.slotMinutes} minutes.
        </p>
      </div>
    </div>
  );
}
