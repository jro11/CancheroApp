import { InjectionToken } from '@angular/core';
import { OpeningHours } from '../../api/models/opening-hours';
import { AppLang } from '../../core/i18n/locale.service';
import { DateStripDay } from '../../shared/ui/date-strip/date-strip.component';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_STRIP_DAYS = 30;
const EXTRA_OUTSIDE_WINDOW_DAYS = 3;
const MIN_STRIP_DAYS = 10;

/**
 * Clock source used by the club pages so tests can control "now" without touching
 * global Date or relying on the browser time zone.
 */
export const CLUB_CLOCK = new InjectionToken<() => Date>('CLUB_CLOCK', {
  providedIn: 'root',
  factory: () => () => new Date(),
});

function parseIsoParts(isoDate: string): [number, number, number] | null {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return [year, month, day];
}

export function isIsoDate(value: string | null | undefined): value is string {
  return typeof value === 'string' && parseIsoParts(value) !== null;
}

/**
 * Returns today's calendar date (`YYYY-MM-DD`) in the given IANA time zone,
 * independent of the browser's local time zone.
 */
export function todayInTimeZone(timeZone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  let year = '';
  let month = '';
  let day = '';
  for (const part of parts) {
    if (part.type === 'year') {
      year = part.value;
    } else if (part.type === 'month') {
      month = part.value;
    } else if (part.type === 'day') {
      day = part.value;
    }
  }
  return `${year}-${month}-${day}`;
}

/**
 * Adds a signed number of calendar days to an ISO `YYYY-MM-DD` date using pure UTC math.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const parsed = parseIsoParts(isoDate);
  if (!parsed) {
    return isoDate;
  }
  const [year, month, day] = parsed;
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  const y = String(shifted.getUTCFullYear()).padStart(4, '0');
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const from = parseIsoParts(fromIso);
  const to = parseIsoParts(toIso);
  if (!from || !to) {
    return 0;
  }
  const msPerDay = 86_400_000;
  const fromMs = Date.UTC(from[0], from[1] - 1, from[2]);
  const toMs = Date.UTC(to[0], to[1] - 1, to[2]);
  return Math.round((toMs - fromMs) / msPerDay);
}

/**
 * Returns ISO weekday (1 = Monday .. 7 = Sunday) for an ISO calendar date.
 */
export function isoWeekday(isoDate: string): number {
  const parsed = parseIsoParts(isoDate);
  if (!parsed) {
    return 1;
  }
  const utcDay = new Date(Date.UTC(parsed[0], parsed[1] - 1, parsed[2])).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

function isoDateNoonUtc(isoDate: string): Date | null {
  const parsed = parseIsoParts(isoDate);
  if (!parsed) {
    return null;
  }
  return new Date(Date.UTC(parsed[0], parsed[1] - 1, parsed[2], 12, 0, 0));
}

function capitalize(value: string): string {
  if (!value) {
    return '';
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function extractUtcParts(
  date: Date,
  lang: AppLang,
  options: Intl.DateTimeFormatOptions,
): Record<string, string> {
  const localeTag = lang === 'en' ? 'en-US' : 'es-AR';
  const formatter = new Intl.DateTimeFormat(localeTag, {
    ...options,
    timeZone: 'UTC',
  });
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }
  return parts;
}

/**
 * Formats an ISO local date (`YYYY-MM-DD`) as a full day label without timezone drift.
 * Examples: `sábado 10 de enero` (es), `Saturday, January 10` (en).
 */
export function formatIsoDateLong(isoDate: string, lang: AppLang): string {
  const noon = isoDateNoonUtc(isoDate);
  if (!noon) {
    return isoDate;
  }
  const p = extractUtcParts(noon, lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return lang === 'en'
    ? `${p['weekday']}, ${p['month']} ${p['day']}`
    : `${p['weekday']} ${p['day']} de ${p['month']}`;
}

/**
 * Formats an ISO local date (`YYYY-MM-DD`) as a compact day label for buttons.
 * Examples: `lunes 11` (es), `Monday, Jan 11` (en).
 */
export function formatIsoDateButton(isoDate: string, lang: AppLang): string {
  const noon = isoDateNoonUtc(isoDate);
  if (!noon) {
    return isoDate;
  }
  const p = extractUtcParts(noon, lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const month = (p['month'] ?? '').replace(/\.$/, '');
  return lang === 'en' ? `${p['weekday']}, ${month} ${p['day']}` : `${p['weekday']} ${p['day']}`;
}

/**
 * Builds the scrollable day strip starting at the club's local today, marking days
 * beyond `lastBookableIso` as outside the booking window.
 */
export function buildDateStripDays(
  todayIso: string,
  lastBookableIso: string,
  selectedIso: string,
  lang: AppLang,
  openingHours: readonly OpeningHours[] = [],
): readonly DateStripDay[] {
  const windowSpan = Math.max(0, diffDaysIso(todayIso, lastBookableIso));
  const selectedSpan = Math.max(0, diffDaysIso(todayIso, selectedIso));
  const totalDays = Math.min(
    MAX_STRIP_DAYS,
    Math.max(MIN_STRIP_DAYS, windowSpan + 1 + EXTRA_OUTSIDE_WINDOW_DAYS, selectedSpan + 1),
  );

  const openWeekdays = new Set(openingHours.map((h) => h.weekday));
  const tomorrowIso = addDaysIso(todayIso, 1);

  const days: DateStripDay[] = [];
  for (let offset = 0; offset < totalDays; offset++) {
    const iso = addDaysIso(todayIso, offset);
    const noon = isoDateNoonUtc(iso);
    const parts = noon
      ? extractUtcParts(noon, lang, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        })
      : { weekday: '', day: iso.slice(8), month: '' };

    const weekdayLabel = capitalize((parts['weekday'] ?? '').replace(/\.$/, ''));
    const monthLabel = (parts['month'] ?? '').replace(/\.$/, '');

    days.push({
      date: iso,
      weekdayLabel,
      dayNumber: parts['day'] ?? iso.slice(8),
      monthLabel,
      isToday: iso === todayIso,
      isTomorrow: iso === tomorrowIso,
      outsideWindow: iso > lastBookableIso,
      closed: openWeekdays.size > 0 && !openWeekdays.has(isoWeekday(iso)),
    });
  }

  return days;
}
