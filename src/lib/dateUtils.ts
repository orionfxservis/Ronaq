import { AvailabilitySlot, EventShift, Venue } from '../types';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getMonthKey(year: number, monthIndex0: number): string {
  return `${year}-${pad2(monthIndex0 + 1)}`;
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex0: number } {
  const [y, m] = monthKey.split('-').map(Number);
  return { year: y || 2026, monthIndex0: (m || 12) - 1 };
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const d = new Date(year, monthIndex0 + delta, 1);
  return getMonthKey(d.getFullYear(), d.getMonth());
}

export function formatMonthLabel(monthKey: string): string {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  return `${MONTH_NAMES[monthIndex0]} ${year}`;
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${SHORT_MONTHS[m - 1]} ${d}, ${y}`;
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function getFirstWeekdayOfMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0, 1).getDay();
}

export function getAllDatesInMonth(monthKey: string): string[] {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const total = getDaysInMonth(year, monthIndex0);
  const dates: string[] = [];
  for (let day = 1; day <= total; day += 1) {
    dates.push(`${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`);
  }
  return dates;
}

export function venueSupportsShift(venue: Venue, shift: EventShift): boolean {
  if (venue.shiftAvailability === 'day_and_night') return true;
  if (venue.shiftAvailability === 'night_only') return shift === 'night';
  return shift === 'day';
}

export const SCHEDULE_MONTHS: { key: string; shortLabel: string; label: string }[] = [
  { key: '2026-12', shortLabel: 'Dec 26', label: 'December 2026' },
  { key: '2027-01', shortLabel: 'Jan 27', label: 'January 2027' },
  { key: '2027-02', shortLabel: 'Feb 27', label: 'February 2027' },
  { key: '2027-03', shortLabel: 'Mar 27', label: 'March 2027' },
  { key: '2027-04', shortLabel: 'Apr 27', label: 'April 2027' },
  { key: '2027-05', shortLabel: 'May 27', label: 'May 2027' },
  { key: '2027-06', shortLabel: 'Jun 27', label: 'June 2027' },
  { key: '2027-07', shortLabel: 'Jul 27', label: 'July 2027' },
  { key: '2027-08', shortLabel: 'Aug 27', label: 'August 2027' },
  { key: '2027-09', shortLabel: 'Sep 27', label: 'September 2027' },
  { key: '2027-10', shortLabel: 'Oct 27', label: 'October 2027' },
  { key: '2027-11', shortLabel: 'Nov 27', label: 'November 2027' },
  { key: '2027-12', shortLabel: 'Dec 27', label: 'December 2027' },
];

export function stepScheduleMonth(currentKey: string, delta: number): string {
  const idx = SCHEDULE_MONTHS.findIndex((m) => m.key === currentKey);
  if (idx === -1) return SCHEDULE_MONTHS[0].key;
  const nextIdx = Math.max(0, Math.min(SCHEDULE_MONTHS.length - 1, idx + delta));
  return SCHEDULE_MONTHS[nextIdx].key;
}

export function getVenueDaySlots(
  venue: Venue,
  date: string,
  slots: AvailabilitySlot[],
): {
  daySupported: boolean;
  nightSupported: boolean;
  daySlot?: AvailabilitySlot;
  nightSlot?: AvailabilitySlot;
  hasBlocked: boolean;
  state: 'available' | 'partial' | 'booked' | 'blocked';
} {
  const daySupported = venueSupportsShift(venue, 'day');
  const nightSupported = venueSupportsShift(venue, 'night');
  const matching = slots.filter((s) => s.venueId === venue.id && s.date === date);
  const daySlot = matching.find((s) => s.shift === 'day');
  const nightSlot = matching.find((s) => s.shift === 'night');

  const dayOpen = daySupported && !daySlot;
  const nightOpen = nightSupported && !nightSlot;
  const hasBlocked = daySlot?.status === 'blocked' || nightSlot?.status === 'blocked';
  const hasBooked = daySlot?.status === 'booked' || nightSlot?.status === 'booked';

  if (!dayOpen && !nightOpen) {
    if (hasBlocked && !hasBooked) {
      return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: 'blocked' };
    }
    return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: 'booked' };
  }
  if ((daySupported && !dayOpen) || (nightSupported && !nightOpen)) {
    return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: 'partial' };
  }
  return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: 'available' };
}

export function getNextAvailableDate(
  venue: Venue,
  slots: AvailabilitySlot[],
  fromDate = '2026-12-19',
): string | null {
  for (const m of SCHEDULE_MONTHS) {
    const dates = getAllDatesInMonth(m.key);
    for (const date of dates) {
      if (date < fromDate) continue;
      const info = getVenueDaySlots(venue, date, slots);
      if (info.state === 'available' || info.state === 'partial') {
        return date;
      }
    }
  }
  return null;
}

export function isVenueAvailableForSearch(
  venue: Venue,
  date: string,
  shift: 'any' | 'day' | 'night',
  slots: AvailabilitySlot[],
): boolean {
  if (shift === 'day' && !venueSupportsShift(venue, 'day')) return false;
  if (shift === 'night' && !venueSupportsShift(venue, 'night')) return false;
  if (!date) return true;

  const info = getVenueDaySlots(venue, date, slots);
  if (shift === 'day') return info.daySupported && !info.daySlot;
  if (shift === 'night') return info.nightSupported && !info.nightSlot;
  return info.state === 'available' || info.state === 'partial';
}

export function getMonthlyChartSeries(
  venues: Venue[],
  slots: AvailabilitySlot[],
  startMonthKey: string,
  monthCount = 6,
) {
  const result: {
    monthKey: string;
    label: string;
    bookedSlots: number;
    blockedSlots: number;
    availableSlots: number;
    dayBookings: number;
    nightBookings: number;
    occupancyPct: number;
  }[] = [];

  for (let i = 0; i < monthCount; i += 1) {
    const mk = shiftMonthKey(startMonthKey, i);
    const { year, monthIndex0 } = parseMonthKey(mk);
    const daysCount = getDaysInMonth(year, monthIndex0);
    const monthSlots = slots.filter(
      (s) => s.month === mk && venues.some((v) => v.id === s.venueId),
    );
    const totalCapacitySlots = venues.reduce((sum, v) => {
      const shiftsPerDay = v.shiftAvailability === 'day_and_night' ? 2 : 1;
      return sum + daysCount * shiftsPerDay;
    }, 0);
    const bookedOnly = monthSlots.filter((s) => s.status === 'booked');
    const blockedOnly = monthSlots.filter((s) => s.status === 'blocked');
    const bookedSlots = bookedOnly.length;
    const blockedSlots = blockedOnly.length;
    const availableSlots = Math.max(0, totalCapacitySlots - monthSlots.length);
    const dayBookings = bookedOnly.filter((s) => s.shift === 'day').length;
    const nightBookings = bookedOnly.filter((s) => s.shift === 'night').length;
    const occupancyPct =
      totalCapacitySlots > 0
        ? Math.round((monthSlots.length / totalCapacitySlots) * 100)
        : 0;

    result.push({
      monthKey: mk,
      label: `${SHORT_MONTHS[monthIndex0]} ${String(year).slice(2)}`,
      bookedSlots,
      blockedSlots,
      availableSlots,
      dayBookings,
      nightBookings,
      occupancyPct,
    });
  }
  return result;
}

export function formatCurrency(amount: number): string {
  return `Rs. ${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}
