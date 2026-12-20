import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import {
  Activity,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Search,
  X
} from "lucide-react";
import {
  formatMonthLabel,
  formatShortDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getMonthKey,
  getVenueDaySlots,
  MONTH_NAMES,
  pad2,
  parseMonthKey,
  shiftMonthKey,
  SHORT_MONTHS,
  venueSupportsShift,
  WEEKDAYS
} from "../lib/dateUtils.js";
import {
  recordActivityLog,
  removeAvailabilitySlot,
  upsertAvailabilitySlot
} from "../lib/firestoreService.js";
const YEAR_OPTIONS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035];
function AdminAvailabilityCalendar({
  venues,
  slots,
  adminUser,
  activityLogs,
  loadingLogs = false,
  onRefreshData,
  onActivityLogged,
  onToast
}) {
  const [selectedVenueId, setSelectedVenueId] = useState("all");
  const [monthKey, setMonthKey] = useState("2026-12");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [eventLabel, setEventLabel] = useState("Confirmed Event");
  const [correctionReason, setCorrectionReason] = useState("");
  const [busyKey, setBusyKey] = useState(null);
  const [activeCell, setActiveCell] = useState(null);
  const { year, monthIndex0 } = parseMonthKey(monthKey);
  const daysInMonth = getDaysInMonth(year, monthIndex0);
  const firstWeekday = getFirstWeekdayOfMonth(year, monthIndex0);
  const yearChoices = useMemo(() => {
    const set = new Set(YEAR_OPTIONS);
    set.add(year);
    return Array.from(set).sort((a, b) => a - b);
  }, [year]);
  const monthOptions = useMemo(() => {
    if (year === 2026) {
      return [11];
    }
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }, [year]);
  const filteredVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = selectedVenueId === "all" ? venues : venues.filter((v) => v.id === selectedVenueId);
    if (!q) return base;
    return base.filter(
      (v) => v.name.toLowerCase().includes(q) || v.area.toLowerCase().includes(q) || v.city.toLowerCase().includes(q)
    );
  }, [venues, selectedVenueId, search]);
  const monthStats = useMemo(() => {
    let available = 0;
    let booked = 0;
    let blocked = 0;
    for (const v of filteredVenues) {
      const canDay = venueSupportsShift(v, "day");
      const canNight = venueSupportsShift(v, "night");
      for (let d = 1; d <= daysInMonth; d += 1) {
        const dateStr = `${year}-${pad2(monthIndex0 + 1)}-${pad2(d)}`;
        const info = getVenueDaySlots(v, dateStr, slots);
        if (canDay) {
          if (!info.daySlot) available += 1;
          else if (info.daySlot.status === "blocked") blocked += 1;
          else booked += 1;
        }
        if (canNight) {
          if (!info.nightSlot) available += 1;
          else if (info.nightSlot.status === "blocked") blocked += 1;
          else booked += 1;
        }
      }
    }
    return { available, booked, blocked };
  }, [filteredVenues, daysInMonth, year, monthIndex0, slots]);
  const handleSetShiftStatus = async (venue, date, shift, next, reasonOverride) => {
    const info = getVenueDaySlots(venue, date, slots);
    const existingSlot = shift === "day" ? info.daySlot : info.nightSlot;
    const previousStatus = existingSlot ? existingSlot.status === "blocked" ? "blocked" : "booked" : "available";
    if (next === previousStatus) return;
    const key = `${venue.id}_${date}_${shift}`;
    setBusyKey(key);
    try {
      const labelText = eventLabel.trim() || (next === "blocked" ? "Blocked by Admin" : "Confirmed Event");
      const reasonText = (reasonOverride ?? correctionReason).trim();
      if (next === "available") {
        await removeAvailabilitySlot(venue.id, date, shift);
      } else {
        await upsertAvailabilitySlot({
          venueId: venue.id,
          ownerId: venue.ownerId,
          date,
          shift,
          status: next,
          eventType: labelText
        });
      }
      const noteParts = [];
      if (next !== "available" && labelText) noteParts.push(`Label: ${labelText}`);
      if (existingSlot?.eventType && next === "available") {
        noteParts.push(`Cleared "${existingSlot.eventType}"`);
      }
      if (reasonText) noteParts.push(`Reason: ${reasonText}`);
      await recordActivityLog({
        module: "availability",
        action: "availability_corrected",
        actorId: adminUser.uid,
        actorEmail: adminUser.email,
        actorName: adminUser.displayName || "Administrator",
        venueId: venue.id,
        venueName: venue.name,
        targetDate: date,
        shift,
        previousStatus,
        newStatus: next,
        note: noteParts.join(" · ") || "Updated from Admin Availability Calendar"
      });
      onToast(
        "ok",
        `${venue.name} · ${formatShortDate(date)} (${shift === "day" ? "Day" : "Night"}): ${previousStatus} → ${next}. Logged to Activity Logs.`
      );
      setCorrectionReason("");
      await onRefreshData();
      if (onActivityLogged) {
        await onActivityLogged();
      }
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not update availability.");
    } finally {
      setBusyKey(null);
    }
  };
  const recentAvailabilityLogs = useMemo(
    () => activityLogs.filter((l) => l.module === "availability").slice(0, 8),
    [activityLogs]
  );
  const singleVenue = selectedVenueId !== "all" ? venues.find((v) => v.id === selectedVenueId) || null : null;
  const shiftStatusForCell = (slot) => {
    if (!slot) return "available";
    return slot.status === "blocked" ? "blocked" : "booked";
  };
  const dateMatchesFilter = (canDay, canNight, daySlot, nightSlot) => {
    if (statusFilter === "all") return true;
    const states = [];
    if (canDay) states.push(shiftStatusForCell(daySlot));
    if (canNight) states.push(shiftStatusForCell(nightSlot));
    return states.includes(statusFilter);
  };
  const handleYearChange = (nextYear) => {
    const nextMonthIdx = nextYear === 2026 ? 11 : monthIndex0;
    setMonthKey(getMonthKey(nextYear, nextMonthIdx));
  };
  const handlePrevMonth = () => {
    const prev = shiftMonthKey(monthKey, -1);
    if (prev < "2026-12") return;
    setMonthKey(prev);
  };
  const handleNextMonth = () => {
    setMonthKey((m) => shiftMonthKey(m, 1));
  };
  const dayNumberArray = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );
  const cellStateBadge = (state) => {
    if (state === "booked") return "bg-rose-500 text-white border-rose-600";
    if (state === "blocked") return "bg-amber-400 text-[#14243A] border-amber-500";
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Registered Banquets" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#14243A]", children: filteredVenues.length }),
        /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-[11px] text-slate-500 truncate", children: [
          "Showing ",
          formatMonthLabel(monthKey)
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-emerald-700 font-medium", children: "Available Slots" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-emerald-700", children: monthStats.available }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] text-slate-500", children: "Open Day & Night shifts" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-rose-700 font-medium", children: "Booked Slots" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-rose-700", children: monthStats.booked }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] text-slate-500", children: "Confirmed event bookings" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-amber-800 font-medium", children: "Blocked Slots" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-amber-700", children: monthStats.blocked }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] text-slate-500", children: "Maintenance / held dates" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2.5", children: [
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: selectedVenueId,
              onChange: (e) => {
                setSelectedVenueId(e.target.value);
                setActiveCell(null);
              },
              "aria-label": "Filter by registered banquet",
              className: "h-10 px-3.5 rounded-xl border border-[#DFD6C5] bg-white text-sm font-medium text-[#14243A]",
              children: [
                /* @__PURE__ */ jsxs("option", { value: "all", children: [
                  "All Registered Banquets (",
                  venues.length,
                  ")"
                ] }),
                venues.map((v) => /* @__PURE__ */ jsxs("option", { value: v.id, children: [
                  v.name,
                  " — ",
                  v.area,
                  ", ",
                  v.city
                ] }, v.id))
              ]
            }
          ),
          selectedVenueId === "all" && /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: search,
                onChange: (e) => setSearch(e.target.value),
                placeholder: "Filter banquet or city...",
                className: "h-10 pl-8 pr-3 rounded-xl border border-[#DFD6C5] bg-white text-xs w-48"
              }
            )
          ] }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: eventLabel,
              onChange: (e) => setEventLabel(e.target.value),
              placeholder: "Label when booking / blocking",
              "aria-label": "Event or block label",
              className: "h-10 px-3 rounded-xl border border-[#DFD6C5] text-xs w-52"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "select",
            {
              value: year,
              onChange: (e) => handleYearChange(Number(e.target.value)),
              "aria-label": "Select year",
              className: "h-10 px-3 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2] text-sm font-mono font-bold text-[#14243A]",
              children: yearChoices.map((y) => /* @__PURE__ */ jsx("option", { value: y, children: y === 2026 ? "2026 (Dec)" : String(y) }, y))
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "inline-flex items-center border border-[#DFD6C5] rounded-xl bg-white overflow-hidden", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: handlePrevMonth,
                disabled: monthKey <= "2026-12",
                "aria-label": "Previous month",
                className: "h-10 w-9 flex items-center justify-center hover:bg-[#FAF7F2] disabled:opacity-40",
                children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "px-3 text-sm font-semibold text-[#14243A] tabular-nums min-w-[138px] text-center", children: formatMonthLabel(monthKey) }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: handleNextMonth,
                "aria-label": "Next month",
                className: "h-10 w-9 flex items-center justify-center hover:bg-[#FAF7F2]",
                children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" })
              }
            )
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0EAE0]", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setMonthKey("2026-12"),
              className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${monthKey === "2026-12" ? "bg-[#14243A] text-[#D5B477]" : "bg-[#FAF7F2] text-[#14243A] border border-[#E7DFD1] hover:bg-[#EFE9DC]"}`,
              children: "Dec 2026"
            }
          ),
          year === 2026 ? /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setMonthKey("2027-01"),
              className: "px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#FAF7F2] text-[#14243A] border border-[#E7DFD1] hover:bg-[#EFE9DC]",
              children: "Jan–Dec 2027 →"
            }
          ) : monthOptions.map((mIdx) => {
            const key = getMonthKey(year, mIdx);
            const active = key === monthKey;
            return /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setMonthKey(key),
                className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${active ? "bg-[#14243A] text-[#D5B477]" : "bg-[#FAF7F2] text-slate-700 hover:bg-[#EFE9DC]"}`,
                children: SHORT_MONTHS[mIdx]
              },
              key
            );
          }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setMonthKey("2028-01"),
              className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${year >= 2028 ? "bg-[#D5B477] text-[#14243A]" : "bg-[#FAF7F2] text-[#8C6A2B] border border-[#E7D8B9] hover:bg-[#F6EFE1]"}`,
              children: "Future Years (2028+)"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3 text-[11px]", children: [
          /* @__PURE__ */ jsx("div", { className: "inline-flex rounded-lg border border-[#E7DFD1] bg-[#FAF7F2] p-0.5", children: [
            { id: "all", label: "All" },
            { id: "available", label: "Available" },
            { id: "booked", label: "Booked" },
            { id: "blocked", label: "Blocked" }
          ].map((f) => /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setStatusFilter(f.id),
              className: `px-2.5 py-1 rounded-md font-semibold transition-colors ${statusFilter === f.id ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
              children: f.label
            },
            f.id
          )) }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 text-slate-600", children: [
            /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
              /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-emerald-400" }),
              "Available"
            ] }),
            /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
              /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-rose-500" }),
              "Booked"
            ] }),
            /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
              /* @__PURE__ */ jsx("span", { className: "w-2.5 h-2.5 rounded-xs bg-amber-400" }),
              "Blocked"
            ] })
          ] })
        ] })
      ] })
    ] }),
    filteredVenues.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-1.5", children: [
      /* @__PURE__ */ jsx(Calendar, { className: "w-7 h-7 text-slate-300 mx-auto" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No registered banquets match" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Adjust your search filter or register banquets through the mobile app." })
    ] }) : singleVenue ? (
      /* SINGLE BANQUET FULL MONTHLY CALENDAR */
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-semibold text-[#14243A]", children: singleVenue.name }),
            /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
              singleVenue.area,
              ", ",
              singleVenue.city,
              " · ",
              MONTH_NAMES[monthIndex0],
              " ",
              year,
              " · Click any shift button to cycle between Available, Booked, and Blocked."
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedVenueId("all"),
              className: "text-xs font-semibold text-[#8C6A2B] hover:underline",
              children: "← Show All Registered Banquets"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500", children: WEEKDAYS.map((d) => /* @__PURE__ */ jsx("div", { className: "py-1", children: d }, d)) }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-7 gap-2", children: [
          Array.from({ length: firstWeekday }).map((_, i) => /* @__PURE__ */ jsx("div", {}, `pad_${i}`)),
          dayNumberArray.map((day) => {
            const dateStr = `${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`;
            const info = getVenueDaySlots(singleVenue, dateStr, slots);
            const canDay = venueSupportsShift(singleVenue, "day");
            const canNight = venueSupportsShift(singleVenue, "night");
            const visible = dateMatchesFilter(canDay, canNight, info.daySlot, info.nightSlot);
            const dayState = shiftStatusForCell(info.daySlot);
            const nightState = shiftStatusForCell(info.nightSlot);
            return /* @__PURE__ */ jsxs(
              "div",
              {
                className: `border rounded-xl p-2 space-y-1.5 transition-opacity ${visible ? "border-[#E7DFD1] bg-[#FAF7F2]/40" : "border-slate-100 bg-slate-50/40 opacity-35"}`,
                children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
                    /* @__PURE__ */ jsx("span", { className: "text-xs font-mono font-semibold text-[#14243A] tabular-nums", children: day }),
                    /* @__PURE__ */ jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setActiveCell({ venue: singleVenue, date: dateStr }),
                        className: "text-[10px] text-[#8C6A2B] hover:underline",
                        children: "Edit"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1", children: [
                    canDay && /* @__PURE__ */ jsxs(
                      "button",
                      {
                        type: "button",
                        disabled: busyKey === `${singleVenue.id}_${dateStr}_day`,
                        onClick: () => {
                          const next = dayState === "available" ? "booked" : dayState === "booked" ? "blocked" : "available";
                          void handleSetShiftStatus(singleVenue, dateStr, "day", next);
                        },
                        className: `w-full py-1 px-1.5 rounded-md border text-[10px] font-semibold transition-colors ${cellStateBadge(
                          dayState
                        )}`,
                        children: [
                          "Day:",
                          " ",
                          dayState === "available" ? "Open" : dayState === "booked" ? "Booked" : "Blocked"
                        ]
                      }
                    ),
                    canNight && /* @__PURE__ */ jsxs(
                      "button",
                      {
                        type: "button",
                        disabled: busyKey === `${singleVenue.id}_${dateStr}_night`,
                        onClick: () => {
                          const next = nightState === "available" ? "booked" : nightState === "booked" ? "blocked" : "available";
                          void handleSetShiftStatus(singleVenue, dateStr, "night", next);
                        },
                        className: `w-full py-1 px-1.5 rounded-md border text-[10px] font-semibold transition-colors ${cellStateBadge(
                          nightState
                        )}`,
                        children: [
                          "Night:",
                          " ",
                          nightState === "available" ? "Open" : nightState === "booked" ? "Booked" : "Blocked"
                        ]
                      }
                    )
                  ] })
                ]
              },
              dateStr
            );
          })
        ] })
      ] })
    ) : (
      /* ALL REGISTERED BANQUETS MATRIX VIEW */
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
        /* @__PURE__ */ jsx("div", { className: "px-5 py-3.5 border-b border-[#F0EAE0] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-2", children: /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: [
            "All Registered Banquets — ",
            formatMonthLabel(monthKey)
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Top bar = Day shift · Bottom bar = Night shift. Click any date cell to view or set Available, Booked, or Blocked status." })
        ] }) }),
        /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full border-collapse text-xs", children: [
          /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-white", children: [
            /* @__PURE__ */ jsx("th", { className: "sticky left-0 z-10 bg-white py-2.5 px-4 text-left font-semibold text-[#14243A] border-r border-[#E7DFD1] min-w-[210px]", children: "Banquet / Shade Hall" }),
            dayNumberArray.map((d) => {
              const weekday = new Date(year, monthIndex0, d).getDay();
              const isWeekend = weekday === 0 || weekday === 6;
              return /* @__PURE__ */ jsxs(
                "th",
                {
                  className: `py-2 px-1 text-center font-mono text-[10px] min-w-[30px] border-r border-slate-100 ${isWeekend ? "bg-[#FAF7F2] text-[#8C6A2B]" : "text-slate-500"}`,
                  children: [
                    /* @__PURE__ */ jsx("div", { children: d }),
                    /* @__PURE__ */ jsx("div", { className: "font-sans text-[9px] font-normal", children: WEEKDAYS[weekday].slice(0, 1) })
                  ]
                },
                d
              );
            })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: filteredVenues.map((venue) => {
            const canDay = venueSupportsShift(venue, "day");
            const canNight = venueSupportsShift(venue, "night");
            return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-[#FAF7F2]/50", children: [
              /* @__PURE__ */ jsx("td", { className: "sticky left-0 z-10 bg-white py-2.5 px-4 border-r border-[#E7DFD1]", children: /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setSelectedVenueId(venue.id),
                  className: "text-left group",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A] group-hover:text-[#8C6A2B] truncate max-w-[180px]", children: venue.name }),
                    /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-500 truncate max-w-[180px]", children: [
                      venue.area,
                      ", ",
                      venue.city
                    ] })
                  ]
                }
              ) }),
              dayNumberArray.map((d) => {
                const dateStr = `${year}-${pad2(monthIndex0 + 1)}-${pad2(d)}`;
                const info = getVenueDaySlots(venue, dateStr, slots);
                const dayState = canDay ? shiftStatusForCell(info.daySlot) : null;
                const nightState = canNight ? shiftStatusForCell(info.nightSlot) : null;
                const visible = dateMatchesFilter(
                  canDay,
                  canNight,
                  info.daySlot,
                  info.nightSlot
                );
                const barColor = (st) => {
                  if (!st) return "bg-slate-100";
                  if (st === "booked") return "bg-rose-500";
                  if (st === "blocked") return "bg-amber-400";
                  return "bg-emerald-300/80";
                };
                return /* @__PURE__ */ jsx(
                  "td",
                  {
                    className: "p-0.5 border-r border-slate-100 align-middle",
                    children: /* @__PURE__ */ jsxs(
                      "button",
                      {
                        type: "button",
                        onClick: () => setActiveCell({ venue, date: dateStr }),
                        title: `${venue.name} · ${formatShortDate(dateStr)} — Day: ${dayState ?? "N/A"}, Night: ${nightState ?? "N/A"}`,
                        className: `w-full h-7 rounded-sm flex flex-col gap-0.5 p-0.5 hover:ring-1 hover:ring-[#14243A] transition-opacity ${visible ? "opacity-100" : "opacity-20"}`,
                        children: [
                          /* @__PURE__ */ jsx("span", { className: `flex-1 w-full rounded-[2px] ${barColor(dayState)}` }),
                          /* @__PURE__ */ jsx(
                            "span",
                            {
                              className: `flex-1 w-full rounded-[2px] ${barColor(nightState)}`
                            }
                          )
                        ]
                      }
                    )
                  },
                  dateStr
                );
              })
            ] }, venue.id);
          }) })
        ] }) })
      ] })
    ),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-3.5 border-b border-[#F0EAE0] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(Activity, { className: "w-4 h-4 text-[#8C6A2B]" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-[#14243A]", children: "Recent Availability Corrections" })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500", children: "Every admin change is saved to the Activity Logs audit trail" })
      ] }),
      loadingLogs ? /* @__PURE__ */ jsx("p", { className: "p-6 text-center text-xs text-slate-500", children: "Loading correction history..." }) : recentAvailabilityLogs.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-6 text-center text-xs text-slate-500", children: "No admin availability corrections recorded yet. Changes made above will appear here." }) : /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 text-xs", children: recentAvailabilityLogs.map((log) => /* @__PURE__ */ jsxs(
        "div",
        {
          className: "px-5 py-3 flex flex-wrap items-center justify-between gap-3",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 space-y-0.5", children: [
              /* @__PURE__ */ jsxs("p", { className: "text-slate-900 font-medium truncate", children: [
                /* @__PURE__ */ jsx("span", { className: "font-semibold text-[#14243A]", children: log.venueName || "Banquet" }),
                " ",
                "· ",
                log.targetDate ? formatShortDate(log.targetDate) : "—",
                " (",
                log.shift === "day" ? "Day" : log.shift === "night" ? "Night" : "Shift",
                ")"
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                log.note || "Availability updated by administrator",
                " · By",
                " ",
                log.actorEmail || log.actorName || "Admin"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
              /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-[10px] font-semibold capitalize text-slate-600", children: log.previousStatus || "—" }),
              /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "→" }),
              /* @__PURE__ */ jsx(
                "span",
                {
                  className: `px-2 py-0.5 rounded-md border text-[10px] font-semibold capitalize ${cellStateBadge(
                    log.newStatus === "booked" ? "booked" : log.newStatus === "blocked" ? "blocked" : "available"
                  )}`,
                  children: log.newStatus || "—"
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "text-[11px] font-mono text-slate-400 ml-1 whitespace-nowrap", children: new Date(log.createdAtMs).toLocaleString(void 0, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              }) })
            ] })
          ]
        },
        log.id
      )) })
    ] }),
    activeCell && /* @__PURE__ */ jsx(
      "div",
      {
        role: "dialog",
        "aria-modal": "true",
        className: "fixed inset-0 z-50 bg-[#0D192B]/50 backdrop-blur-[2px] flex items-center justify-center p-4",
        children: /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden", children: [
          /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 border-b border-[#F0EAE0] bg-[#FAF7F2] flex items-start justify-between gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "Correct Date Availability" }),
              /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-[#14243A] mt-0.5", children: activeCell.venue.name }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600", children: formatShortDate(activeCell.date) })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setActiveCell(null);
                  setCorrectionReason("");
                },
                "aria-label": "Close",
                className: "w-8 h-8 rounded-lg border border-[#DFD6C5] bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50",
                children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-5 space-y-4", children: [
            /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-700", children: "Correction Reason / Audit Note (optional)" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  maxLength: 240,
                  value: correctionReason,
                  onChange: (e) => setCorrectionReason(e.target.value),
                  placeholder: "e.g. Owner confirmed offline booking cancellation",
                  className: "w-full h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                }
              ),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "Any status change is recorded in Activity Logs with your account and timestamp." })
            ] }),
            ["day", "night"].map((shift) => {
              if (!venueSupportsShift(activeCell.venue, shift)) return null;
              const info = getVenueDaySlots(activeCell.venue, activeCell.date, slots);
              const slot = shift === "day" ? info.daySlot : info.nightSlot;
              const current = shiftStatusForCell(slot);
              const busy = busyKey === `${activeCell.venue.id}_${activeCell.date}_${shift}`;
              return /* @__PURE__ */ jsxs(
                "div",
                {
                  className: "p-3.5 rounded-xl border border-[#E7DFD1] bg-[#FAF7F2]/50 space-y-2.5",
                  children: [
                    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
                      /* @__PURE__ */ jsxs("div", { children: [
                        /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: shift === "day" ? "Daytime Shift" : "Night Shift" }),
                        slot?.eventType && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
                          "Note: ",
                          slot.eventType
                        ] })
                      ] }),
                      /* @__PURE__ */ jsx(
                        "span",
                        {
                          className: `px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${cellStateBadge(
                            current
                          )}`,
                          children: current
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-2", children: [
                      /* @__PURE__ */ jsxs(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => void handleSetShiftStatus(
                            activeCell.venue,
                            activeCell.date,
                            shift,
                            "available"
                          ),
                          className: `h-9 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 ${current === "available" ? "bg-emerald-600 text-white border-emerald-700" : "bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50"}`,
                          children: [
                            /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
                            "Available"
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxs(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => void handleSetShiftStatus(
                            activeCell.venue,
                            activeCell.date,
                            shift,
                            "booked"
                          ),
                          className: `h-9 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 ${current === "booked" ? "bg-rose-600 text-white border-rose-700" : "bg-white text-rose-700 border-rose-200 hover:bg-rose-50"}`,
                          children: [
                            /* @__PURE__ */ jsx(Lock, { className: "w-3.5 h-3.5" }),
                            "Booked"
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxs(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => void handleSetShiftStatus(
                            activeCell.venue,
                            activeCell.date,
                            shift,
                            "blocked"
                          ),
                          className: `h-9 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 ${current === "blocked" ? "bg-amber-500 text-[#14243A] border-amber-600" : "bg-white text-amber-800 border-amber-200 hover:bg-amber-50"}`,
                          children: [
                            /* @__PURE__ */ jsx(Ban, { className: "w-3.5 h-3.5" }),
                            "Blocked"
                          ]
                        }
                      )
                    ] })
                  ]
                },
                shift
              );
            }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setActiveCell(null);
                  setCorrectionReason("");
                },
                className: "w-full h-10 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold hover:bg-[#1E3454]",
                children: "Done"
              }
            )
          ] })
        ] })
      }
    )
  ] });
}
export {
  AdminAvailabilityCalendar
};
