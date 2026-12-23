import { DayAvailability } from '../../api/models/day-availability';
import { OpeningHours } from '../../api/models/opening-hours';
import {
  buildHourRows,
  findMatchingAvailableSlot,
  findNextOpenDate,
  listCandidateOpenDates,
  resolveLastBookableDate,
  sportFromQueryParam,
  sportToQueryParam,
} from './club-availability.utils';
import {
  addDaysIso,
  buildDateStripDays,
  formatIsoDateButton,
  formatIsoDateLong,
  isIsoDate,
  todayInTimeZone,
} from './club-time.utils';

const CORDOBA_TZ = 'America/Argentina/Cordoba';

describe('club-time and club-availability utils', () => {
  it('AC-07-03: computes today and slot hours strictly in the club time zone even when browser timezone differs', () => {
    // 2027-01-11T00:30:00Z is 2027-01-10 21:30 in Cordoba (UTC-3),
    // but 2027-01-11 01:30 in Europe/Madrid (UTC+1).
    const instant = new Date('2027-01-11T00:30:00Z');

    // Poison local Date getters to emulate a Madrid browser; helpers must ignore them.
    const origGetDate = Date.prototype.getDate;
    const origGetHours = Date.prototype.getHours;
    Date.prototype.getDate = () => 11;
    Date.prototype.getHours = () => 1;

    try {
      expect(todayInTimeZone(CORDOBA_TZ, instant)).toBe('2027-01-10');
      expect(todayInTimeZone('Europe/Madrid', instant)).toBe('2027-01-11');

      const availability: DayAvailability = {
        date: '2027-01-10',
        open: true,
        lastBookableDate: '2027-01-17',
        courts: [
          {
            court: { id: 'c1', name: 'Cancha 1', sport: 'PADEL', indoor: true, slotMinutes: 90 },
            slots: [
              {
                startsAt: '2027-01-10T22:30:00Z', // 19:30 Cordoba, 23:30 Madrid
                endsAt: '2027-01-11T00:00:00Z',
                status: 'AVAILABLE',
                priceCents: 3_200_000,
                depositCents: 960_000,
              },
              {
                startsAt: '2027-01-11T01:30:00Z', // 22:30 Cordoba, 02:30 Madrid
                endsAt: '2027-01-11T03:00:00Z',
                status: 'AVAILABLE',
                priceCents: 3_200_000,
                depositCents: 960_000,
              },
            ],
          },
        ],
      };

      const rows = buildHourRows(availability, 'PADEL', CORDOBA_TZ);
      expect(rows.map((r) => r.timeLabel)).toEqual(['19:30', '22:30']);
    } finally {
      Date.prototype.getDate = origGetDate;
      Date.prototype.getHours = origGetHours;
    }
  });

  it('keeps 00:00+ post-midnight slots after late evening slots, omits PAST slots and missing courts', () => {
    const availability: DayAvailability = {
      date: '2027-01-10',
      open: true,
      lastBookableDate: '2027-01-17',
      courts: [
        {
          court: { id: 'c1', name: 'Cancha 1', sport: 'PADEL', indoor: true, slotMinutes: 90 },
          slots: [
            {
              startsAt: '2027-01-10T12:00:00Z', // 09:00 Cordoba - PAST
              endsAt: '2027-01-10T13:30:00Z',
              status: 'PAST',
              priceCents: 2_400_000,
              depositCents: 720_000,
            },
            {
              startsAt: '2027-01-11T01:30:00Z', // 22:30 Cordoba
              endsAt: '2027-01-11T03:00:00Z',
              status: 'AVAILABLE',
              priceCents: 3_200_000,
              depositCents: 960_000,
            },
            {
              startsAt: '2027-01-11T03:00:00Z', // 00:00 Cordoba (next calendar day)
              endsAt: '2027-01-11T04:30:00Z',
              status: 'AVAILABLE',
              priceCents: 3_200_000,
              depositCents: 960_000,
            },
          ],
        },
        {
          court: { id: 'c2', name: 'Cancha 2', sport: 'PADEL', indoor: false, slotMinutes: 90 },
          slots: [
            // Only has 22:30; has NO 00:00 slot -> must be left out of the 00:00 row
            {
              startsAt: '2027-01-11T01:30:00Z',
              endsAt: '2027-01-11T03:00:00Z',
              status: 'HELD',
              priceCents: 3_200_000,
              depositCents: 960_000,
            },
          ],
        },
      ],
    };

    const rows = buildHourRows(availability, 'PADEL', CORDOBA_TZ);
    expect(rows.map((r) => r.timeLabel)).toEqual(['22:30', '00:00']);
    expect(rows[0].slots.map((s) => s.courtId)).toEqual(['c1', 'c2']);
    expect(rows[1].slots.map((s) => s.courtId)).toEqual(['c1']);

    expect(findMatchingAvailableSlot(rows, 'c1', '00:00')?.courtId).toBe('c1');
    expect(findMatchingAvailableSlot(rows, 'c2', '22:30')).toBeNull();
  });

  it('validates ISO dates, sport URL params, date strip window markers, and next open days', () => {
    expect(isIsoDate('2027-01-10')).toBe(true);
    expect(isIsoDate('2027-02-30')).toBe(false);
    expect(isIsoDate('not-a-date')).toBe(false);

    expect(addDaysIso('2027-01-31', 1)).toBe('2027-02-01');
    expect(sportToQueryParam('PADEL')).toBe('padel');
    expect(sportToQueryParam('FOOTBALL_5')).toBe('futbol5');
    expect(sportToQueryParam('TENNIS')).toBe('tenis');
    expect(sportFromQueryParam('padel')).toBe('PADEL');
    expect(sportFromQueryParam('futbol5')).toBe('FOOTBALL_5');
    expect(sportFromQueryParam('tenis')).toBe('TENNIS');
    expect(sportFromQueryParam('rugby')).toBeNull();

    const strip = buildDateStripDays('2027-01-10', '2027-01-17', '2027-01-10', 'es');
    expect(strip[0].isToday).toBe(true);
    expect(strip[1].isTomorrow).toBe(true);
    expect(strip.find((d) => d.date === '2027-01-17')?.outsideWindow).toBe(false);
    expect(strip.find((d) => d.date === '2027-01-18')?.outsideWindow).toBe(true);

    expect(formatIsoDateLong('2027-01-10', 'es')).toBe('domingo 10 de enero');
    expect(formatIsoDateLong('2027-01-10', 'en')).toBe('Sunday, January 10');
    expect(formatIsoDateButton('2027-01-11', 'es')).toBe('lunes 11');
    expect(formatIsoDateButton('2027-01-11', 'en')).toBe('Monday, Jan 11');

    // Open Tue..Sun (closed Monday = 1)
    const openingHours: OpeningHours[] = [2, 3, 4, 5, 6, 7].map((weekday) => ({
      weekday,
      opensMinute: 540,
      closesMinute: 1440,
    }));
    // 2027-01-10 is Sunday, 2027-01-11 is Monday (closed), 2027-01-12 is Tuesday (open)
    expect(findNextOpenDate('2027-01-10', '2027-01-17', openingHours)).toBe('2027-01-12');
    expect(listCandidateOpenDates('2027-01-10', '2027-01-14', openingHours)).toEqual([
      '2027-01-12',
      '2027-01-13',
      '2027-01-14',
    ]);

    // Real backend response matching requestedDate overrides policy window
    const backendAvail: DayAvailability = {
      date: '2027-01-10',
      open: true,
      lastBookableDate: '2027-01-24',
      courts: [],
    };
    expect(resolveLastBookableDate('2027-01-10', 7, backendAvail, '2027-01-10')).toBe('2027-01-24');
    // Mock fixed-date response not matching requestedDate falls back to policy window
    expect(resolveLastBookableDate('2027-01-10', 7, backendAvail, '2027-01-12')).toBe('2027-01-17');
  });
});
