import { DayAvailability } from '../../api/models/day-availability';
import { OpeningHours } from '../../api/models/opening-hours';
import { SlotStatus } from '../../api/models/slot-status';
import { Sport } from '../../api/models/sport';
import { formatClubTime } from '../../core/pipes/club-time.pipe';
import { addDaysIso, isIsoDate, isoWeekday } from './club-time.utils';

const TIME_PARAM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const SPORT_TO_PARAM: Record<Sport, string> = {
  PADEL: 'padel',
  FOOTBALL_5: 'futbol5',
  TENNIS: 'tenis',
};

const PARAM_TO_SPORT: Record<string, Sport> = {
  padel: 'PADEL',
  futbol5: 'FOOTBALL_5',
  tenis: 'TENNIS',
};

export interface ClubSlotCell {
  readonly key: string;
  readonly courtId: string;
  readonly courtName: string;
  readonly indoor: boolean;
  readonly slotMinutes: number;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly timeLabel: string;
  readonly status: Exclude<SlotStatus, 'PAST'>;
  readonly priceCents: number;
  readonly depositCents: number;
}

export interface ClubHourRow {
  readonly startsAt: string;
  readonly startsAtMs: number;
  readonly timeLabel: string;
  readonly slots: readonly ClubSlotCell[];
}

export function sportToQueryParam(sport: Sport): string {
  return SPORT_TO_PARAM[sport];
}

export function sportFromQueryParam(raw: string | null | undefined): Sport | null {
  if (!raw) {
    return null;
  }
  return PARAM_TO_SPORT[raw.trim().toLowerCase()] ?? null;
}

export function isTimeParam(raw: string | null | undefined): raw is string {
  return typeof raw === 'string' && TIME_PARAM_RE.test(raw.trim());
}

/**
 * Groups all non-PAST slots of the selected sport by their chronological start instant,
 * formatting hours strictly in the club's time zone.
 *
 * Sorting by `Date.parse(startsAt)` keeps post-midnight slots (e.g. `00:00`, `00:30`
 * belonging to the same operating day) at the end of the evening rather than jumping
 * to the top of the list. Courts without a slot at a given start instant are omitted
 * from that row.
 */
export function buildHourRows(
  availability: DayAvailability | null,
  sport: Sport,
  timeZone: string,
): readonly ClubHourRow[] {
  if (!availability) {
    return [];
  }

  const buckets = new Map<
    number,
    { startsAt: string; startsAtMs: number; timeLabel: string; slots: ClubSlotCell[] }
  >();

  for (const entry of availability.courts) {
    if (entry.court.sport !== sport) {
      continue;
    }

    for (const slot of entry.slots) {
      if (slot.status === 'PAST') {
        continue;
      }

      const startsAtMs = Date.parse(slot.startsAt);
      if (Number.isNaN(startsAtMs)) {
        continue;
      }

      const timeLabel = formatClubTime(slot.startsAt, timeZone, 'time', 'es');
      let bucket = buckets.get(startsAtMs);
      if (!bucket) {
        bucket = {
          startsAt: slot.startsAt,
          startsAtMs,
          timeLabel,
          slots: [],
        };
        buckets.set(startsAtMs, bucket);
      }

      bucket.slots.push({
        key: `${entry.court.id}|${slot.startsAt}`,
        courtId: entry.court.id,
        courtName: entry.court.name,
        indoor: entry.court.indoor,
        slotMinutes: entry.court.slotMinutes,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        timeLabel,
        status: slot.status,
        priceCents: slot.priceCents,
        depositCents: slot.depositCents,
      });
    }
  }

  return Array.from(buckets.values()).sort((a, b) => a.startsAtMs - b.startsAtMs);
}

export function findMatchingAvailableSlot(
  rows: readonly ClubHourRow[],
  courtId: string | null | undefined,
  timeLabel: string | null | undefined,
): ClubSlotCell | null {
  if (!courtId || !timeLabel) {
    return null;
  }
  const normalizedTime = timeLabel.trim();
  for (const row of rows) {
    if (row.timeLabel !== normalizedTime) {
      continue;
    }
    for (const slot of row.slots) {
      if (slot.courtId === courtId && slot.status === 'AVAILABLE') {
        return slot;
      }
    }
  }
  return null;
}

export function hasAvailableSlots(rows: readonly ClubHourRow[]): boolean {
  for (const row of rows) {
    for (const slot of row.slots) {
      if (slot.status === 'AVAILABLE') {
        return true;
      }
    }
  }
  return false;
}

export function dayHasAvailableSportSlot(availability: DayAvailability, sport: Sport): boolean {
  if (!availability.open) {
    return false;
  }
  for (const entry of availability.courts) {
    if (entry.court.sport !== sport) {
      continue;
    }
    for (const slot of entry.slots) {
      if (slot.status === 'AVAILABLE') {
        return true;
      }
    }
  }
  return false;
}

/**
 * Resolves the effective last bookable date:
 * uses `availability.lastBookableDate` when the server answered for the requested day
 * (authoritative for guest vs member window), and falls back to `today + policyWindowDays`
 * before loading or when the mock API always replies with a fixed sample date.
 */
export function resolveLastBookableDate(
  todayIso: string,
  policyWindowDays: number,
  availability: DayAvailability | null,
  requestedDate: string,
): string {
  const fallback = addDaysIso(todayIso, Math.max(0, policyWindowDays));
  if (
    availability &&
    availability.date === requestedDate &&
    isIsoDate(availability.lastBookableDate) &&
    availability.lastBookableDate >= todayIso
  ) {
    return availability.lastBookableDate;
  }
  return fallback;
}

/**
 * Returns the next open day strictly after `afterIso` and on or before `lastBookableIso`,
 * based on the club's weekly opening hours.
 */
export function findNextOpenDate(
  afterIso: string,
  lastBookableIso: string,
  openingHours: readonly OpeningHours[],
): string | null {
  const candidates = listCandidateOpenDates(afterIso, lastBookableIso, openingHours, 1);
  return candidates[0] ?? null;
}

export function listCandidateOpenDates(
  afterIso: string,
  lastBookableIso: string,
  openingHours: readonly OpeningHours[],
  maxCount = 7,
): readonly string[] {
  if (openingHours.length === 0 || maxCount <= 0) {
    return [];
  }
  const openWeekdays = new Set(openingHours.map((h) => h.weekday));
  const results: string[] = [];
  let cursor = addDaysIso(afterIso, 1);
  let guard = 0;

  while (cursor <= lastBookableIso && results.length < maxCount && guard < 31) {
    if (openWeekdays.has(isoWeekday(cursor))) {
      results.push(cursor);
    }
    cursor = addDaysIso(cursor, 1);
    guard++;
  }

  return results;
}
