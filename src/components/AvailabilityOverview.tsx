import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Ban, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { AvailabilitySlot, Venue } from '../types';
import { SHIFT_LABEL } from '../data/showcase';
import {
  formatMonthLabel,
  formatShortDate,
  getAllDatesInMonth,
  getMonthlyChartSeries,
  getVenueDaySlots,
  SCHEDULE_MONTHS,
  stepScheduleMonth,
} from '../lib/dateUtils';
import { VenueImage } from './VenueImage';

interface AvailabilityOverviewProps {
  venues: Venue[];
  slots: AvailabilitySlot[];
  onSelectVenueDate: (venue: Venue, date: string) => void;
}

export function AvailabilityOverview({
  venues,
  slots,
  onSelectVenueDate,
}: AvailabilityOverviewProps) {
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('all');
  const [cardTab, setCardTab] = useState<Record<string, 'available' | 'booked' | 'blocked'>>({});

  const scopedVenues = useMemo(
    () =>
      selectedVenueId === 'all'
        ? venues
        : venues.filter((v) => v.id === selectedVenueId),
    [venues, selectedVenueId],
  );

  // Keep 6-month chart anchored within Dec 2026 – Dec 2027
  const chartStartMonth = useMemo(() => {
    const idx = SCHEDULE_MONTHS.findIndex((m) => m.key === selectedMonth);
    if (idx === -1) return '2026-12';
    const clampedIdx = Math.min(idx, SCHEDULE_MONTHS.length - 6);
    return SCHEDULE_MONTHS[Math.max(0, clampedIdx)].key;
  }, [selectedMonth]);

  const chartData = useMemo(
    () => getMonthlyChartSeries(scopedVenues, slots, chartStartMonth, 6),
    [scopedVenues, slots, chartStartMonth],
  );

  const selectedMonthStats = useMemo(() => {
    const series = getMonthlyChartSeries(scopedVenues, slots, selectedMonth, 1);
    return (
      series[0] ?? {
        bookedSlots: 0,
        blockedSlots: 0,
        availableSlots: 0,
        dayBookings: 0,
        nightBookings: 0,
        occupancyPct: 0,
      }
    );
  }, [scopedVenues, slots, selectedMonth]);

  const allDatesInMonth = useMemo(
    () => getAllDatesInMonth(selectedMonth),
    [selectedMonth],
  );

  const venueSchedules = useMemo(() => {
    return scopedVenues.map((venue) => {
      const bookedEntries: { date: string; shift: 'day' | 'night'; eventType: string }[] = [];
      const blockedEntries: { date: string; shift: 'day' | 'night'; eventType: string }[] = [];
      const availableDates: string[] = [];

      for (const date of allDatesInMonth) {
        const info = getVenueDaySlots(venue, date, slots);
        if (info.daySlot) {
          const entry = {
            date,
            shift: 'day' as const,
            eventType: info.daySlot.eventType || (info.daySlot.status === 'blocked' ? 'Owner Blocked' : 'Booked Event'),
          };
          if (info.daySlot.status === 'blocked') blockedEntries.push(entry);
          else bookedEntries.push(entry);
        }
        if (info.nightSlot) {
          const entry = {
            date,
            shift: 'night' as const,
            eventType: info.nightSlot.eventType || (info.nightSlot.status === 'blocked' ? 'Owner Blocked' : 'Booked Event'),
          };
          if (info.nightSlot.status === 'blocked') blockedEntries.push(entry);
          else bookedEntries.push(entry);
        }
        if (info.state === 'available' || info.state === 'partial') {
          availableDates.push(date);
        }
      }

      return {
        venue,
        bookedEntries,
        blockedEntries,
        availableDates,
      };
    });
  }, [scopedVenues, allDatesInMonth, slots]);

  const monthIdx = SCHEDULE_MONTHS.findIndex((m) => m.key === selectedMonth);

  return (
    <div className="py-4 space-y-5 overflow-x-hidden">
      {/* Header & Venue Picker */}
      <div className="px-4 space-y-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 leading-tight">
            Availability Schedule
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Dec 2026 through Dec 2027 · Available, Booked &amp; Blocked dates.
          </p>
        </div>

        <select
          value={selectedVenueId}
          onChange={(e) => setSelectedVenueId(e.target.value)}
          aria-label="Filter schedule by venue"
          className="w-full h-11 px-3.5 rounded-xl border border-[#E7DFD1] bg-white text-sm text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
        >
          <option value="all">All Banquets ({venues.length})</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} · {v.area}
            </option>
          ))}
        </select>

        {/* Month Stepper (Dec 2026 – Dec 2027) */}
        <div className="flex items-center justify-between border border-[#E7DFD1] rounded-xl bg-white overflow-hidden">
          <button
            type="button"
            disabled={monthIdx <= 0}
            onClick={() => setSelectedMonth((m) => stepScheduleMonth(m, -1))}
            aria-label="Previous month"
            className="h-11 w-12 flex items-center justify-center text-[#14243A] active:bg-[#F8F5EF] disabled:opacity-30"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-[#14243A] whitespace-nowrap tabular-nums">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            disabled={monthIdx >= SCHEDULE_MONTHS.length - 1}
            onClick={() => setSelectedMonth((m) => stepScheduleMonth(m, 1))}
            aria-label="Next month"
            className="h-11 w-12 flex items-center justify-center text-[#14243A] active:bg-[#F8F5EF] disabled:opacity-30"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Smooth Horizontal 13-Month Selector (Dec 2026 + All 12 Months of 2027) */}
      <div
        aria-label="Select schedule month"
        className="w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x scroll-px-4 px-4 pb-1 flex flex-nowrap items-center gap-2 no-scrollbar"
      >
        {SCHEDULE_MONTHS.map((m) => {
          const active = selectedMonth === m.key;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setSelectedMonth(m.key)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap border shrink-0 transition-colors tabular-nums ${
                active
                  ? 'border-[#14243A] bg-[#14243A] text-[#D5B477]'
                  : 'border-[#E7DFD1] bg-white text-[#14243A]'
              }`}
            >
              {m.shortLabel}
            </button>
          );
        })}
      </div>

      {/* 2x2 Mobile KPI Grid: Available, Booked, Blocked, Occupancy */}
      <div className="px-4">
        <div className="grid grid-cols-2 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-3.5 border-r border-b border-slate-200">
            <p className="text-[11px] text-slate-500">Available Slots</p>
            <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-900">
              {selectedMonthStats.availableSlots}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Open to book</p>
          </div>
          <div className="p-3.5 border-b border-slate-200">
            <p className="text-[11px] text-slate-500">Booked Slots</p>
            <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700">
              {selectedMonthStats.bookedSlots}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
              {selectedMonthStats.dayBookings} day · {selectedMonthStats.nightBookings} night
            </p>
          </div>
          <div className="p-3.5 border-r border-slate-200">
            <p className="text-[11px] text-slate-500">Blocked Dates</p>
            <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-slate-700">
              {selectedMonthStats.blockedSlots}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Owner hold / service</p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-slate-500">Occupancy</p>
            <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-slate-900">
              {selectedMonthStats.occupancyPct}%
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">{scopedVenues.length} venues</p>
          </div>
        </div>
      </div>

      {/* 6-Month Booked vs Blocked Chart */}
      <div className="px-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Monthly Booking Trend
              </h2>
              <p className="text-[11px] text-slate-500">
                Booked vs. Blocked slots starting {formatMonthLabel(chartStartMonth)}
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-[10px] text-slate-600 shrink-0 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#14243A]" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D5B477]" />
                Blocked
              </span>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7dfd1" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#475569', fontSize: 10 }}
                  axisLine={{ stroke: '#d6ccbc' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e7dfd1',
                    borderRadius: '10px',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="bookedSlots" name="Booked" fill="#14243A" radius={[3, 3, 0, 0]} />
                <Bar dataKey="blockedSlots" name="Blocked" fill="#D5B477" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Per-Venue Schedule Cards with Available / Booked / Blocked Tabs */}
      <section className="px-4 space-y-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {formatMonthLabel(selectedMonth)}
          </h2>
          <span className="text-[11px] text-slate-500">Tap an open date to inquire</span>
        </div>

        <div className="space-y-3.5">
          {venueSchedules.map(({ venue, bookedEntries, blockedEntries, availableDates }) => {
            const activeTab = cardTab[venue.id] ?? 'available';
            return (
              <div
                key={venue.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="p-3.5 flex items-center gap-3 border-b border-slate-100">
                  <VenueImage
                    src={venue.gallery[0]}
                    alt={venue.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{venue.name}</h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      {venue.area} · {venue.minCapacity}–{venue.maxCapacity} guests ·{' '}
                      {SHIFT_LABEL[venue.shiftAvailability]}
                    </p>
                  </div>
                </div>

                {/* 3-Tab Segmented Switcher: Available | Booked | Blocked */}
                <div className="px-3.5 pt-3">
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        setCardTab((prev) => ({ ...prev, [venue.id]: 'available' }))
                      }
                      className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        activeTab === 'available'
                          ? 'bg-white text-emerald-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Open ({availableDates.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCardTab((prev) => ({ ...prev, [venue.id]: 'booked' }))
                      }
                      className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        activeTab === 'booked'
                          ? 'bg-white text-rose-800 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Booked ({bookedEntries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCardTab((prev) => ({ ...prev, [venue.id]: 'blocked' }))
                      }
                      className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        activeTab === 'blocked'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Blocked ({blockedEntries.length})
                    </button>
                  </div>
                </div>

                <div className="p-3.5">
                  {activeTab === 'available' ? (
                    <div className="grid grid-cols-7 gap-1.5">
                      {availableDates.map((date) => {
                        const dayNum = Number(date.slice(8, 10));
                        const info = getVenueDaySlots(venue, date, slots);
                        const sub =
                          info.state === 'partial'
                            ? info.daySlot
                              ? 'Ngt'
                              : 'Day'
                            : venue.shiftAvailability === 'night_only'
                              ? 'Ngt'
                              : 'Open';

                        return (
                          <button
                            key={date}
                            type="button"
                            onClick={() => onSelectVenueDate(venue, date)}
                            className={`min-h-[44px] px-0.5 py-1 rounded-lg border text-center active:scale-95 transition-transform ${
                              info.state === 'partial'
                                ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                                : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                            }`}
                          >
                            <div className="text-xs font-semibold font-mono tabular-nums leading-tight">
                              {dayNum}
                            </div>
                            <div className="text-[9px] leading-tight text-slate-600 mt-0.5">
                              {sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : activeTab === 'booked' ? (
                    bookedEntries.length === 0 ? (
                      <p className="text-xs text-slate-500 py-3 text-center flex items-center justify-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5" />
                        No confirmed bookings in {formatMonthLabel(selectedMonth)}.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {bookedEntries.map((entry) => (
                          <li
                            key={`${entry.date}_${entry.shift}`}
                            className="py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-slate-900 tabular-nums">
                                {formatShortDate(entry.date)}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {entry.shift === 'day' ? 'Daytime' : 'Night'} · {entry.eventType}
                              </p>
                            </div>
                            <span className="text-[11px] font-semibold text-rose-700 shrink-0">
                              Booked
                            </span>
                          </li>
                        ))}
                      </ul>
                    )
                  ) : blockedEntries.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 text-center flex items-center justify-center gap-1.5">
                      <Ban className="w-3.5 h-3.5" />
                      No blocked dates in {formatMonthLabel(selectedMonth)}.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-xs">
                      {blockedEntries.map((entry) => (
                        <li
                          key={`blk_${entry.date}_${entry.shift}`}
                          className="py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatShortDate(entry.date)}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {entry.shift === 'day' ? 'Daytime' : 'Night'} · {entry.eventType}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                            Blocked
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
