import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { SHIFT_LABEL } from "../data/showcase.js";
import {
  formatMonthLabel,
  getAllDatesInMonth,
  getFirstWeekdayOfMonth,
  getVenueDaySlots,
  parseMonthKey,
  SCHEDULE_MONTHS,
  stepScheduleMonth,
  WEEKDAYS
} from "../lib/dateUtils.js";
import { VenueImage } from "./VenueImage.js";

function AvailabilityOverview({
  venues,
  slots,
  onSelectVenueDate
}) {
  const [selectedMonth, setSelectedMonth] = useState("2026-12");
  const [selectedVenueId, setSelectedVenueId] = useState("");

  const activeVenue = useMemo(() => {
    if (!venues || venues.length === 0) return null;
    if (selectedVenueId) {
      const match = venues.find((v) => v.id === selectedVenueId);
      if (match) return match;
    }
    return venues[0];
  }, [venues, selectedVenueId]);

  const monthIdx = SCHEDULE_MONTHS.findIndex((m) => m.key === selectedMonth);

  const calendarCells = useMemo(() => {
    const { year, monthIndex0 } = parseMonthKey(selectedMonth);
    const leadingBlanks = getFirstWeekdayOfMonth(year, monthIndex0);
    const dates = getAllDatesInMonth(selectedMonth);
    return { leadingBlanks, dates };
  }, [selectedMonth]);

  const dayRows = useMemo(() => {
    if (!activeVenue) return [];
    return calendarCells.dates.map((date) => {
      const dayNum = Number(date.slice(8, 10));
      const info = getVenueDaySlots(activeVenue, date, slots);
      let statusLabel = "Open";
      if (info.state === "booked") {
        statusLabel = "Booked";
      } else if (info.state === "blocked") {
        statusLabel = "Blocked";
      } else if (info.state === "partial") {
        statusLabel = info.daySlot ? "Ngt" : "Day";
      } else if (activeVenue.shiftAvailability === "night_only") {
        statusLabel = "Ngt";
      } else if (activeVenue.shiftAvailability === "day_only") {
        statusLabel = "Day";
      }
      return {
        date,
        dayNum,
        state: info.state,
        statusLabel,
        canBook: info.state === "available" || info.state === "partial"
      };
    });
  }, [activeVenue, calendarCells.dates, slots]);

  return /* @__PURE__ */ jsxs("div", { className: "py-4 space-y-4 overflow-x-clip", children: [
    /* @__PURE__ */ jsxs("div", { className: "px-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-slate-900 leading-tight", children: "Availability Schedule" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-0.5", children: "Select a banquet and month to check available & booked dates." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("label", { htmlFor: "schedule-venue-select", className: "block text-[11px] font-semibold uppercase tracking-wide text-slate-500", children: "Banquet Name" }),
        /* @__PURE__ */ jsx(
          "select",
          {
            id: "schedule-venue-select",
            value: activeVenue?.id || "",
            onChange: (e) => setSelectedVenueId(e.target.value),
            "aria-label": "Select banquet name",
            className: "w-full h-11 px-3.5 rounded-xl border border-[#E7DFD1] bg-white text-sm font-medium text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60",
            children: venues.map((v) => /* @__PURE__ */ jsxs("option", { value: v.id, children: [
              v.name,
              " · ",
              v.area
            ] }, v.id))
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("label", { htmlFor: "schedule-month-select", className: "block text-[11px] font-semibold uppercase tracking-wide text-slate-500", children: "Month & Year" }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between border border-[#E7DFD1] rounded-xl bg-white overflow-hidden", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: monthIdx <= 0,
              onClick: () => setSelectedMonth((m) => stepScheduleMonth(m, -1)),
              "aria-label": "Previous month",
              className: "h-11 w-11 flex items-center justify-center text-[#14243A] active:bg-[#F8F5EF] disabled:opacity-30 shrink-0",
              children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-5 h-5" })
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "relative flex-1 h-11 flex items-center justify-center min-w-0", children: [
            /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#14243A] leading-none tabular-nums pointer-events-none select-none", children: [
              formatMonthLabel(selectedMonth),
              /* @__PURE__ */ jsx(ChevronDown, { className: "w-4 h-4 text-[#8C6A2B] shrink-0" })
            ] }),
            /* @__PURE__ */ jsx(
              "select",
              {
                id: "schedule-month-select",
                value: selectedMonth,
                onChange: (e) => setSelectedMonth(e.target.value),
                "aria-label": "Select month and year",
                className: "absolute inset-0 w-full h-full opacity-0 cursor-pointer",
                children: SCHEDULE_MONTHS.map((m) => /* @__PURE__ */ jsx("option", { value: m.key, children: m.label }, m.key))
              }
            )
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: monthIdx >= SCHEDULE_MONTHS.length - 1,
              onClick: () => setSelectedMonth((m) => stepScheduleMonth(m, 1)),
              "aria-label": "Next month",
              className: "h-11 w-11 flex items-center justify-center text-[#14243A] active:bg-[#F8F5EF] disabled:opacity-30 shrink-0",
              children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-5 h-5" })
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx(
      "div",
      {
        "aria-label": "Quick month switcher",
        className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation scroll-px-4 px-4 pb-1 flex flex-nowrap items-center gap-2 no-scrollbar",
        children: SCHEDULE_MONTHS.map((m) => {
          const active = selectedMonth === m.key;
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedMonth(m.key),
              className: `min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap border shrink-0 transition-colors tabular-nums ${active ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
              children: m.shortLabel
            },
            m.key
          );
        })
      }
    ),
    !activeVenue ? /* @__PURE__ */ jsx("div", { className: "px-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2", children: [
      /* @__PURE__ */ jsx(CalendarDays, { className: "w-5 h-5 text-[#8C6A2B]" }),
      /* @__PURE__ */ jsx("span", { children: "No banquets available to display." })
    ] }) }) : /* @__PURE__ */ jsx("section", { className: "px-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden shadow-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-3.5 flex items-center gap-3 border-b border-[#F0EAE0]", children: [
        /* @__PURE__ */ jsx(
          VenueImage,
          {
            src: activeVenue.gallery[0],
            alt: activeVenue.name,
            className: "w-12 h-12 rounded-xl object-cover shrink-0 border border-[#E7DFD1]"
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-[#14243A] truncate", children: activeVenue.name }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
            activeVenue.area,
            " · ",
            activeVenue.minCapacity,
            "–",
            activeVenue.maxCapacity,
            " guests · ",
            SHIFT_LABEL[activeVenue.shiftAvailability]
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "px-3.5 py-2.5 bg-[#FAF7F2] border-b border-[#F0EAE0] flex flex-wrap items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-[#14243A] tabular-nums", children: formatMonthLabel(selectedMonth) }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2.5 text-[10px] font-medium text-slate-600", children: [
          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-emerald-500" }),
            "Available"
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-amber-400" }),
            "1 Shift"
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-rose-500" }),
            "Booked"
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-slate-400" }),
            "Blocked"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-3 space-y-2", children: [
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1 text-center", children: WEEKDAYS.map((day) => /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 py-1", children: day }, day)) }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-7 gap-1.5", children: [
          Array.from({ length: calendarCells.leadingBlanks }).map((_, idx) => /* @__PURE__ */ jsx("div", { className: "min-h-[48px]", "aria-hidden": "true" }, `blank_${idx}`)),
          dayRows.map((cell) => {
            const tileClass = cell.state === "booked"
              ? "border-rose-200 bg-rose-50 text-rose-800 cursor-default"
              : cell.state === "blocked"
                ? "border-slate-200 bg-slate-100 text-slate-500 cursor-default"
                : cell.state === "partial"
                  ? "border-amber-300 bg-amber-50 text-amber-950 active:scale-95 transition-transform"
                  : "border-emerald-200 bg-emerald-50 text-emerald-950 active:scale-95 transition-transform";
            const labelClass = cell.state === "booked"
              ? "text-rose-700 font-semibold"
              : cell.state === "blocked"
                ? "text-slate-500"
                : cell.state === "partial"
                  ? "text-amber-800 font-semibold"
                  : "text-emerald-700 font-medium";
            return /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                disabled: !cell.canBook,
                onClick: () => {
                  if (cell.canBook) {
                    onSelectVenueDate(activeVenue, cell.date);
                  }
                },
                "aria-label": `${cell.date} ${cell.statusLabel}`,
                className: `min-h-[48px] px-0.5 py-1 rounded-xl border text-center flex flex-col items-center justify-center ${tileClass}`,
                children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-bold font-mono tabular-nums leading-none", children: cell.dayNum }),
                  /* @__PURE__ */ jsx("span", { className: `text-[9px] leading-tight mt-1 ${labelClass}`, children: cell.statusLabel })
                ]
              },
              cell.date
            );
          })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "pt-1.5 text-[11px] text-slate-500 text-center", children: "Tap any available (green or amber) date to inquire & book." })
      ] })
    ] }) })
  ] });
}

export {
  AvailabilityOverview
};
