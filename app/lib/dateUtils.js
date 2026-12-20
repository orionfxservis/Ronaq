const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function pad2(n) {
  return String(n).padStart(2, "0");
}
function getMonthKey(year, monthIndex0) {
  return `${year}-${pad2(monthIndex0 + 1)}`;
}
function parseMonthKey(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return { year: y || 2026, monthIndex0: (m || 12) - 1 };
}
function shiftMonthKey(monthKey, delta) {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const d = new Date(year, monthIndex0 + delta, 1);
  return getMonthKey(d.getFullYear(), d.getMonth());
}
function formatMonthLabel(monthKey) {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  return `${MONTH_NAMES[monthIndex0]} ${year}`;
}
function formatShortDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${SHORT_MONTHS[m - 1]} ${d}, ${y}`;
}
function getDaysInMonth(year, monthIndex0) {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}
function getFirstWeekdayOfMonth(year, monthIndex0) {
  return new Date(year, monthIndex0, 1).getDay();
}
function getAllDatesInMonth(monthKey) {
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const total = getDaysInMonth(year, monthIndex0);
  const dates = [];
  for (let day = 1; day <= total; day += 1) {
    dates.push(`${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`);
  }
  return dates;
}
function venueSupportsShift(venue, shift) {
  if (venue.shiftAvailability === "day_and_night") return true;
  if (venue.shiftAvailability === "night_only") return shift === "night";
  return shift === "day";
}
const SCHEDULE_MONTHS = [
  { key: "2026-12", shortLabel: "Dec 26", label: "December 2026" },
  { key: "2027-01", shortLabel: "Jan 27", label: "January 2027" },
  { key: "2027-02", shortLabel: "Feb 27", label: "February 2027" },
  { key: "2027-03", shortLabel: "Mar 27", label: "March 2027" },
  { key: "2027-04", shortLabel: "Apr 27", label: "April 2027" },
  { key: "2027-05", shortLabel: "May 27", label: "May 2027" },
  { key: "2027-06", shortLabel: "Jun 27", label: "June 2027" },
  { key: "2027-07", shortLabel: "Jul 27", label: "July 2027" },
  { key: "2027-08", shortLabel: "Aug 27", label: "August 2027" },
  { key: "2027-09", shortLabel: "Sep 27", label: "September 2027" },
  { key: "2027-10", shortLabel: "Oct 27", label: "October 2027" },
  { key: "2027-11", shortLabel: "Nov 27", label: "November 2027" },
  { key: "2027-12", shortLabel: "Dec 27", label: "December 2027" }
];
function stepScheduleMonth(currentKey, delta) {
  const idx = SCHEDULE_MONTHS.findIndex((m) => m.key === currentKey);
  if (idx === -1) return SCHEDULE_MONTHS[0].key;
  const nextIdx = Math.max(0, Math.min(SCHEDULE_MONTHS.length - 1, idx + delta));
  return SCHEDULE_MONTHS[nextIdx].key;
}
function getVenueDaySlots(venue, date, slots) {
  const daySupported = venueSupportsShift(venue, "day");
  const nightSupported = venueSupportsShift(venue, "night");
  const matching = slots.filter((s) => s.venueId === venue.id && s.date === date);
  const daySlot = matching.find((s) => s.shift === "day");
  const nightSlot = matching.find((s) => s.shift === "night");
  const dayOpen = daySupported && !daySlot;
  const nightOpen = nightSupported && !nightSlot;
  const hasBlocked = daySlot?.status === "blocked" || nightSlot?.status === "blocked";
  const hasBooked = daySlot?.status === "booked" || nightSlot?.status === "booked";
  if (!dayOpen && !nightOpen) {
    if (hasBlocked && !hasBooked) {
      return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: "blocked" };
    }
    return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: "booked" };
  }
  if (daySupported && !dayOpen || nightSupported && !nightOpen) {
    return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: "partial" };
  }
  return { daySupported, nightSupported, daySlot, nightSlot, hasBlocked, state: "available" };
}
function getNextAvailableDate(venue, slots, fromDate = "2026-12-19") {
  for (const m of SCHEDULE_MONTHS) {
    const dates = getAllDatesInMonth(m.key);
    for (const date of dates) {
      if (date < fromDate) continue;
      const info = getVenueDaySlots(venue, date, slots);
      if (info.state === "available" || info.state === "partial") {
        return date;
      }
    }
  }
  return null;
}
function isVenueAvailableForSearch(venue, date, shift, slots) {
  if (shift === "day" && !venueSupportsShift(venue, "day")) return false;
  if (shift === "night" && !venueSupportsShift(venue, "night")) return false;
  if (!date) return true;
  const info = getVenueDaySlots(venue, date, slots);
  if (shift === "day") return info.daySupported && !info.daySlot;
  if (shift === "night") return info.nightSupported && !info.nightSlot;
  return info.state === "available" || info.state === "partial";
}
function getMonthlyChartSeries(venues, slots, startMonthKey, monthCount = 6) {
  const result = [];
  for (let i = 0; i < monthCount; i += 1) {
    const mk = shiftMonthKey(startMonthKey, i);
    const { year, monthIndex0 } = parseMonthKey(mk);
    const daysCount = getDaysInMonth(year, monthIndex0);
    const monthSlots = slots.filter(
      (s) => s.month === mk && venues.some((v) => v.id === s.venueId)
    );
    const totalCapacitySlots = venues.reduce((sum, v) => {
      const shiftsPerDay = v.shiftAvailability === "day_and_night" ? 2 : 1;
      return sum + daysCount * shiftsPerDay;
    }, 0);
    const bookedOnly = monthSlots.filter((s) => s.status === "booked");
    const blockedOnly = monthSlots.filter((s) => s.status === "blocked");
    const bookedSlots = bookedOnly.length;
    const blockedSlots = blockedOnly.length;
    const availableSlots = Math.max(0, totalCapacitySlots - monthSlots.length);
    const dayBookings = bookedOnly.filter((s) => s.shift === "day").length;
    const nightBookings = bookedOnly.filter((s) => s.shift === "night").length;
    const occupancyPct = totalCapacitySlots > 0 ? Math.round(monthSlots.length / totalCapacitySlots * 100) : 0;
    result.push({
      monthKey: mk,
      label: `${SHORT_MONTHS[monthIndex0]} ${String(year).slice(2)}`,
      bookedSlots,
      blockedSlots,
      availableSlots,
      dayBookings,
      nightBookings,
      occupancyPct
    });
  }
  return result;
}
function formatCurrency(amount) {
  return `Rs. ${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0
  }).format(amount)}`;
}
export {
  MONTH_NAMES,
  SCHEDULE_MONTHS,
  SHORT_MONTHS,
  WEEKDAYS,
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getAllDatesInMonth,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getMonthKey,
  getMonthlyChartSeries,
  getNextAvailableDate,
  getVenueDaySlots,
  isVenueAvailableForSearch,
  pad2,
  parseMonthKey,
  shiftMonthKey,
  stepScheduleMonth,
  venueSupportsShift
};
