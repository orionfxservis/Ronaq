import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { SimpleBarChart } from "./SimpleBarChart.js";
import { Ban, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { SHIFT_LABEL } from "../data/showcase.js";
import {
  formatMonthLabel,
  formatShortDate,
  getAllDatesInMonth,
  getMonthlyChartSeries,
  getVenueDaySlots,
  SCHEDULE_MONTHS,
  stepScheduleMonth
} from "../lib/dateUtils.js";
import { VenueImage } from "./VenueImage.js";
function AvailabilityOverview({
  venues,
  slots,
  onSelectVenueDate
}) {
  const [selectedMonth, setSelectedMonth] = useState("2026-12");
  const [selectedVenueId, setSelectedVenueId] = useState("all");
  const [cardTab, setCardTab] = useState({});
  const scopedVenues = useMemo(
    () => selectedVenueId === "all" ? venues : venues.filter((v) => v.id === selectedVenueId),
    [venues, selectedVenueId]
  );
  const chartStartMonth = useMemo(() => {
    const idx = SCHEDULE_MONTHS.findIndex((m) => m.key === selectedMonth);
    if (idx === -1) return "2026-12";
    const clampedIdx = Math.min(idx, SCHEDULE_MONTHS.length - 6);
    return SCHEDULE_MONTHS[Math.max(0, clampedIdx)].key;
  }, [selectedMonth]);
  const chartData = useMemo(
    () => getMonthlyChartSeries(scopedVenues, slots, chartStartMonth, 6),
    [scopedVenues, slots, chartStartMonth]
  );
  const selectedMonthStats = useMemo(() => {
    const series = getMonthlyChartSeries(scopedVenues, slots, selectedMonth, 1);
    return series[0] ?? {
      bookedSlots: 0,
      blockedSlots: 0,
      availableSlots: 0,
      dayBookings: 0,
      nightBookings: 0,
      occupancyPct: 0
    };
  }, [scopedVenues, slots, selectedMonth]);
  const allDatesInMonth = useMemo(
    () => getAllDatesInMonth(selectedMonth),
    [selectedMonth]
  );
  const venueSchedules = useMemo(() => {
    return scopedVenues.map((venue) => {
      const bookedEntries = [];
      const blockedEntries = [];
      const availableDates = [];
      for (const date of allDatesInMonth) {
        const info = getVenueDaySlots(venue, date, slots);
        if (info.daySlot) {
          const entry = {
            date,
            shift: "day",
            eventType: info.daySlot.eventType || (info.daySlot.status === "blocked" ? "Owner Blocked" : "Booked Event")
          };
          if (info.daySlot.status === "blocked") blockedEntries.push(entry);
          else bookedEntries.push(entry);
        }
        if (info.nightSlot) {
          const entry = {
            date,
            shift: "night",
            eventType: info.nightSlot.eventType || (info.nightSlot.status === "blocked" ? "Owner Blocked" : "Booked Event")
          };
          if (info.nightSlot.status === "blocked") blockedEntries.push(entry);
          else bookedEntries.push(entry);
        }
        if (info.state === "available" || info.state === "partial") {
          availableDates.push(date);
        }
      }
      return {
        venue,
        bookedEntries,
        blockedEntries,
        availableDates
      };
    });
  }, [scopedVenues, allDatesInMonth, slots]);
  const monthIdx = SCHEDULE_MONTHS.findIndex((m) => m.key === selectedMonth);
  return /* @__PURE__ */ jsxs("div", { className: "py-4 space-y-5 overflow-x-hidden", children: [
    /* @__PURE__ */ jsxs("div", { className: "px-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-slate-900 leading-tight", children: "Availability Schedule" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-0.5", children: "Dec 2026 through Dec 2027 · Available, Booked & Blocked dates." })
      ] }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: selectedVenueId,
          onChange: (e) => setSelectedVenueId(e.target.value),
          "aria-label": "Filter schedule by venue",
          className: "w-full h-11 px-3.5 rounded-xl border border-[#E7DFD1] bg-white text-sm text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60",
          children: [
            /* @__PURE__ */ jsxs("option", { value: "all", children: [
              "All Banquets (",
              venues.length,
              ")"
            ] }),
            venues.map((v) => /* @__PURE__ */ jsxs("option", { value: v.id, children: [
              v.name,
              " · ",
              v.area
            ] }, v.id))
          ]
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between border border-[#E7DFD1] rounded-xl bg-white overflow-hidden", children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            disabled: monthIdx <= 0,
            onClick: () => setSelectedMonth((m) => stepScheduleMonth(m, -1)),
            "aria-label": "Previous month",
            className: "h-11 w-12 flex items-center justify-center text-[#14243A] active:bg-[#F8F5EF] disabled:opacity-30",
            children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-5 h-5" })
          }
        ),
        /* @__PURE__ */ jsx("span", { className: "text-sm font-semibold text-[#14243A] whitespace-nowrap tabular-nums", children: formatMonthLabel(selectedMonth) }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            disabled: monthIdx >= SCHEDULE_MONTHS.length - 1,
            onClick: () => setSelectedMonth((m) => stepScheduleMonth(m, 1)),
            "aria-label": "Next month",
            className: "h-11 w-12 flex items-center justify-center text-[#14243A] active:bg-[#F8F5EF] disabled:opacity-30",
            children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-5 h-5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx(
      "div",
      {
        "aria-label": "Select schedule month",
        className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation scroll-px-4 px-4 pb-1 flex flex-nowrap items-center gap-2 no-scrollbar",
        children: SCHEDULE_MONTHS.map((m) => {
          const active = selectedMonth === m.key;
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedMonth(m.key),
              className: `min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap border shrink-0 transition-colors tabular-nums ${active ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
              children: m.shortLabel
            },
            m.key
          );
        })
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "px-4", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 bg-white border border-slate-200 rounded-2xl overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-3.5 border-r border-b border-slate-200", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Available Slots" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-900", children: selectedMonthStats.availableSlots }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: "Open to book" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-3.5 border-b border-slate-200", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Booked Slots" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700", children: selectedMonthStats.bookedSlots }),
        /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 tabular-nums mt-0.5", children: [
          selectedMonthStats.dayBookings,
          " day · ",
          selectedMonthStats.nightBookings,
          " night"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-3.5 border-r border-slate-200", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Blocked Dates" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-slate-700", children: selectedMonthStats.blockedSlots }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: "Owner hold / service" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-3.5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Occupancy" }),
        /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-slate-900", children: [
          selectedMonthStats.occupancyPct,
          "%"
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mt-0.5", children: [
          scopedVenues.length,
          " venues"
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ jsx("div", { className: "px-4", children: /* @__PURE__ */ jsxs("section", { className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-slate-900", children: "Monthly Booking Trend" }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
            "Booked vs. Blocked slots starting ",
            formatMonthLabel(chartStartMonth)
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 text-[10px] text-slate-600 shrink-0 pt-0.5", children: [
          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-[#14243A]" }),
            "Booked"
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-[#D5B477]" }),
            "Blocked"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "h-44 w-full", children: /* @__PURE__ */ jsx(
        SimpleBarChart,
        {
          data: chartData,
          xKey: "label",
          compact: true,
          series: [
            { dataKey: "bookedSlots", name: "Booked", fill: "#14243A" },
            { dataKey: "blockedSlots", name: "Blocked", fill: "#D5B477" }
          ]
        }
      ) })
    ] }) }),
    /* @__PURE__ */ jsxs("section", { className: "px-4 space-y-3.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-slate-900", children: formatMonthLabel(selectedMonth) }),
        /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500", children: "Tap an open date to inquire" })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "space-y-3.5", children: venueSchedules.map(({ venue, bookedEntries, blockedEntries, availableDates }) => {
        const activeTab = cardTab[venue.id] ?? "available";
        return /* @__PURE__ */ jsxs(
          "div",
          {
            className: "bg-white border border-slate-200 rounded-2xl overflow-hidden",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "p-3.5 flex items-center gap-3 border-b border-slate-100", children: [
                /* @__PURE__ */ jsx(
                  VenueImage,
                  {
                    src: venue.gallery[0],
                    alt: venue.name,
                    className: "w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                  }
                ),
                /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-slate-900 truncate", children: venue.name }),
                  /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                    venue.area,
                    " · ",
                    venue.minCapacity,
                    "–",
                    venue.maxCapacity,
                    " guests ·",
                    " ",
                    SHIFT_LABEL[venue.shiftAvailability]
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "px-3.5 pt-3", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl", children: [
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => setCardTab((prev) => ({ ...prev, [venue.id]: "available" })),
                    className: `min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${activeTab === "available" ? "bg-white text-emerald-900 shadow-xs" : "text-slate-600"}`,
                    children: [
                      "Open (",
                      availableDates.length,
                      ")"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => setCardTab((prev) => ({ ...prev, [venue.id]: "booked" })),
                    className: `min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${activeTab === "booked" ? "bg-white text-rose-800 shadow-xs" : "text-slate-600"}`,
                    children: [
                      "Booked (",
                      bookedEntries.length,
                      ")"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => setCardTab((prev) => ({ ...prev, [venue.id]: "blocked" })),
                    className: `min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${activeTab === "blocked" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
                    children: [
                      "Blocked (",
                      blockedEntries.length,
                      ")"
                    ]
                  }
                )
              ] }) }),
              /* @__PURE__ */ jsx("div", { className: "p-3.5", children: activeTab === "available" ? /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1.5", children: availableDates.map((date) => {
                const dayNum = Number(date.slice(8, 10));
                const info = getVenueDaySlots(venue, date, slots);
                const sub = info.state === "partial" ? info.daySlot ? "Ngt" : "Day" : venue.shiftAvailability === "night_only" ? "Ngt" : "Open";
                return /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => onSelectVenueDate(venue, date),
                    className: `min-h-[44px] px-0.5 py-1 rounded-lg border text-center active:scale-95 transition-transform ${info.state === "partial" ? "border-amber-200 bg-amber-50/80 text-amber-950" : "border-emerald-200 bg-emerald-50/70 text-emerald-950"}`,
                    children: [
                      /* @__PURE__ */ jsx("div", { className: "text-xs font-semibold font-mono tabular-nums leading-tight", children: dayNum }),
                      /* @__PURE__ */ jsx("div", { className: "text-[9px] leading-tight text-slate-600 mt-0.5", children: sub })
                    ]
                  },
                  date
                );
              }) }) : activeTab === "booked" ? bookedEntries.length === 0 ? /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 py-3 text-center flex items-center justify-center gap-1.5", children: [
                /* @__PURE__ */ jsx(CalendarDays, { className: "w-3.5 h-3.5" }),
                "No confirmed bookings in ",
                formatMonthLabel(selectedMonth),
                "."
              ] }) : /* @__PURE__ */ jsx("ul", { className: "divide-y divide-slate-100 text-xs", children: bookedEntries.map((entry) => /* @__PURE__ */ jsxs(
                "li",
                {
                  className: "py-2.5 flex items-center justify-between gap-2",
                  children: [
                    /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsx("p", { className: "font-mono font-semibold text-slate-900 tabular-nums", children: formatShortDate(entry.date) }),
                      /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                        entry.shift === "day" ? "Daytime" : "Night",
                        " · ",
                        entry.eventType
                      ] })
                    ] }),
                    /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold text-rose-700 shrink-0", children: "Booked" })
                  ]
                },
                `${entry.date}_${entry.shift}`
              )) }) : blockedEntries.length === 0 ? /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 py-3 text-center flex items-center justify-center gap-1.5", children: [
                /* @__PURE__ */ jsx(Ban, { className: "w-3.5 h-3.5" }),
                "No blocked dates in ",
                formatMonthLabel(selectedMonth),
                "."
              ] }) : /* @__PURE__ */ jsx("ul", { className: "divide-y divide-slate-100 text-xs", children: blockedEntries.map((entry) => /* @__PURE__ */ jsxs(
                "li",
                {
                  className: "py-2.5 flex items-center justify-between gap-2",
                  children: [
                    /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsx("p", { className: "font-mono font-semibold text-slate-900 tabular-nums", children: formatShortDate(entry.date) }),
                      /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                        entry.shift === "day" ? "Daytime" : "Night",
                        " · ",
                        entry.eventType
                      ] })
                    ] }),
                    /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold text-slate-600 shrink-0", children: "Blocked" })
                  ]
                },
                `blk_${entry.date}_${entry.shift}`
              )) }) })
            ]
          },
          venue.id
        );
      }) })
    ] })
  ] });
}
export {
  AvailabilityOverview
};
