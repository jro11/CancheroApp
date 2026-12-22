import { inject, Pipe, PipeTransform } from '@angular/core';
import { AppLang, LocaleService } from '../i18n/locale.service';

export type ClubTimeFormat = 'time' | 'date' | 'shortDate' | 'datetime' | 'weekday';

function extractParts(
  date: Date,
  localeTag: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Record<string, string> {
  const formatter = new Intl.DateTimeFormat(localeTag, {
    ...options,
    timeZone,
    hourCycle: 'h23',
  });
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }
  return parts;
}

function toDate(value: string | Date | number): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats an instant strictly in the club's IANA time zone (never the browser's),
 * using a 24-hour clock in both Spanish (`sábado 10 de enero, 19:30`) and English (`Saturday, January 10, 19:30`).
 */
export function formatClubTime(
  value: string | Date | number | null | undefined,
  timeZone: string,
  format: ClubTimeFormat = 'datetime',
  lang: AppLang = 'es',
): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const date = toDate(value);
  if (!date) {
    return '';
  }

  const localeTag = lang === 'en' ? 'en-US' : 'es-AR';

  if (format === 'time') {
    const p = extractParts(date, localeTag, timeZone, {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${p['hour']}:${p['minute']}`;
  }

  if (format === 'weekday') {
    const p = extractParts(date, localeTag, timeZone, { weekday: 'long' });
    return p['weekday'] ?? '';
  }

  if (format === 'shortDate') {
    const p = extractParts(date, localeTag, timeZone, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const wd = (p['weekday'] ?? '').replace(/\.$/, '');
    const mon = (p['month'] ?? '').replace(/\.$/, '');
    return lang === 'en' ? `${wd}, ${mon} ${p['day']}` : `${wd} ${p['day']} ${mon}`;
  }

  const p = extractParts(date, localeTag, timeZone, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  const datePart =
    lang === 'en'
      ? `${p['weekday']}, ${p['month']} ${p['day']}`
      : `${p['weekday']} ${p['day']} de ${p['month']}`;

  if (format === 'date') {
    return datePart;
  }

  return `${datePart}, ${p['hour']}:${p['minute']}`;
}

@Pipe({
  name: 'clubTime',
  pure: false,
})
export class ClubTimePipe implements PipeTransform {
  private readonly locale = inject(LocaleService);

  transform(
    value: string | Date | number | null | undefined,
    timeZone: string,
    format: ClubTimeFormat = 'datetime',
    langOverride?: AppLang,
  ): string {
    const lang = langOverride ?? this.locale.lang();
    return formatClubTime(value, timeZone, format, lang);
  }
}
