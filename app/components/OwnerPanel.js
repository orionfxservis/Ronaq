import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  Pencil,
  Phone,
  Plus,
  XCircle
} from "lucide-react";
import { CATEGORY_LABEL, SEATING_LABEL, SHIFT_LABEL } from "../data/showcase.js";
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getVenueDaySlots,
  pad2,
  parseMonthKey,
  SCHEDULE_MONTHS,
  stepScheduleMonth,
  venueSupportsShift,
  WEEKDAYS
} from "../lib/dateUtils.js";
import {
  cancelCustomerInquiry,
  createVenue,
  fetchVenuePrivateContact,
  removeAvailabilitySlot,
  updateInquiryDecision,
  updateVenue,
  upsertAvailabilitySlot
} from "../lib/firestoreService.js";
import { VenueForm } from "./VenueForm.js";
import { VenueImage } from "./VenueImage.js";
function OwnerPanel({
  user,
  isAdmin,
  initialTab = "venues",
  myVenues,
  allSlots,
  ownerInquiries,
  customerInquiries,
  onSignIn,
  onRefreshData,
  onPreviewVenue
}) {
  const [tab, setTab] = useState(initialTab);
  const [editingVenue, setEditingVenue] = useState(null);
  const [editingPrivateContact, setEditingPrivateContact] = useState(null);
  const [calendarVenueId, setCalendarVenueId] = useState(myVenues[0]?.id || "");
  const [calendarMonth, setCalendarMonth] = useState("2026-12");
  const [selectedDay, setSelectedDay] = useState("2026-12-26");
  const [slotEventLabel, setSlotEventLabel] = useState("Private Wedding");
  const [slotBusy, setSlotBusy] = useState(false);
  const [inquiryScope, setInquiryScope] = useState("received");
  const [quoteDrafts, setQuoteDrafts] = useState({});
  const [busyInquiryId, setBusyInquiryId] = useState(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    setTab(initialTab);
    if (initialTab === "register") setEditingVenue(null);
  }, [initialTab]);
  useEffect(() => {
    if (!editingVenue) {
      setEditingPrivateContact(null);
      return;
    }
    let active = true;
    fetchVenuePrivateContact(editingVenue.id).then((contact) => {
      if (active) setEditingPrivateContact(contact);
    });
    return () => {
      active = false;
    };
  }, [editingVenue]);
  const activeCalendarVenue = useMemo(
    () => myVenues.find((v) => v.id === calendarVenueId) || myVenues[0] || null,
    [myVenues, calendarVenueId]
  );
  const calendarCells = useMemo(() => {
    const { year, monthIndex0 } = parseMonthKey(calendarMonth);
    const totalDays = getDaysInMonth(year, monthIndex0);
    const firstDay = getFirstWeekdayOfMonth(year, monthIndex0);
    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({
        date: `${year}-${pad2(monthIndex0 + 1)}-${pad2(d)}`,
        day: d
      });
    }
    return cells;
  }, [calendarMonth]);
  if (!user) {
    return /* @__PURE__ */ jsx("div", { className: "px-4 py-10", children: /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-4", children: [
      /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(Building2, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Banquet Owner Panel" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Sign in with Google to register your shade hall or banquet, pin your Google Maps entrance, manage daytime/night dates, and confirm bookings right from your phone." })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onSignIn,
          className: "w-full h-12 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-sm font-bold active:scale-[0.99] transition-all",
          children: "Continue with Google"
        }
      )
    ] }) });
  }
  const handleSaveVenue = async (input) => {
    if (editingVenue) {
      await updateVenue(editingVenue.id, editingVenue.ownerId, input);
      setNotice(`Updated "${input.name}" details and location.`);
      setEditingVenue(null);
      setTab("venues");
    } else {
      await createVenue(user.uid, input, isAdmin);
      setNotice(
        isAdmin ? `"${input.name}" has been registered and published live.` : `"${input.name}" submitted for Admin approval. Once approved on the Laptop Admin Panel, it will go live in the Customer App.`
      );
      setTab("venues");
    }
    await onRefreshData();
  };
  const handleSetSlotStatus = async (venue, date, shift, target) => {
    setSlotBusy(true);
    setNotice("");
    try {
      if (target === "open") {
        await removeAvailabilitySlot(venue.id, date, shift);
        setNotice(
          `Opened ${formatShortDate(date)} (${shift === "day" ? "Daytime" : "Night"}).`
        );
      } else {
        await upsertAvailabilitySlot({
          venueId: venue.id,
          ownerId: venue.ownerId,
          date,
          shift,
          status: target,
          eventType: slotEventLabel.trim() || (target === "blocked" ? "Owner Blocked" : "Direct Booking")
        });
        setNotice(
          `${target === "blocked" ? "Blocked" : "Booked"} ${formatShortDate(date)} (${shift === "day" ? "Daytime" : "Night"}).`
        );
      }
      await onRefreshData();
    } finally {
      setSlotBusy(false);
    }
  };
  const handleInquiryAction = async (inquiry, status) => {
    setBusyInquiryId(inquiry.id);
    setNotice("");
    try {
      const draft = quoteDrafts[inquiry.id];
      const quotedAmount = draft && draft.amount !== "" ? Number(draft.amount) : inquiry.quotedAmount;
      const ownerNotes = draft ? draft.notes : inquiry.ownerNotes;
      await updateInquiryDecision({ inquiry, status, quotedAmount, ownerNotes });
      await onRefreshData();
      setNotice(
        status === "confirmed" ? `Confirmed ${inquiry.customerName}'s booking & locked ${formatShortDate(inquiry.eventDate)} (${inquiry.shift}).` : `Updated inquiry to ${status}.`
      );
    } finally {
      setBusyInquiryId(null);
    }
  };
  const handleCustomerCancel = async (inquiryId) => {
    setBusyInquiryId(inquiryId);
    try {
      await cancelCustomerInquiry(inquiryId);
      await onRefreshData();
      setNotice("Your pending inquiry was cancelled.");
    } finally {
      setBusyInquiryId(null);
    }
  };
  const visibleInquiries = inquiryScope === "received" ? ownerInquiries : customerInquiries;
  return /* @__PURE__ */ jsxs("div", { className: "px-4 py-4 space-y-4", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-slate-900 leading-tight truncate", children: "Owner Panel" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 truncate", children: user.displayName || user.email })
      ] }),
      tab !== "register" && !editingVenue && /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            setEditingVenue(null);
            setTab("register");
          },
          className: "h-10 px-3.5 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-[0.98] transition-all",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4" }),
            "Register"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 gap-1 p-1 bg-[#EAE3D5] rounded-xl", children: [
      { id: "venues", label: `Halls (${myVenues.length})`, icon: Building2 },
      { id: "register", label: editingVenue ? "Edit" : "Register", icon: Plus },
      { id: "calendar", label: "Dates", icon: Calendar },
      { id: "bookings", label: `Leads (${ownerInquiries.length})`, icon: Inbox }
    ].map((item) => {
      const Icon = item.icon;
      const active = tab === item.id;
      return /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            if (item.id !== "register") setEditingVenue(null);
            setTab(item.id);
          },
          className: `min-h-[44px] px-1.5 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap ${active ? "bg-[#14243A] text-[#D5B477] shadow-xs" : "text-[#14243A]/75"}`,
          children: [
            /* @__PURE__ */ jsx(Icon, { className: "w-3.5 h-3.5 shrink-0" }),
            /* @__PURE__ */ jsx("span", { className: "truncate max-w-full", children: item.label })
          ]
        },
        item.id
      );
    }) }),
    notice && /* @__PURE__ */ jsxs("div", { className: "bg-[#F6EFE1] border border-[#E7D8B9] rounded-xl px-3.5 py-2.5 text-xs text-[#14243A] flex items-start justify-between gap-2", children: [
      /* @__PURE__ */ jsx("span", { children: notice }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => setNotice(""),
          className: "font-semibold text-[#8C6A2B] shrink-0",
          children: "Close"
        }
      )
    ] }),
    tab === "register" && /* @__PURE__ */ jsx("div", { className: "bg-white border border-slate-200 rounded-2xl p-4", children: /* @__PURE__ */ jsx(
      VenueForm,
      {
        initialVenue: editingVenue,
        initialPrivateContact: editingPrivateContact,
        defaultOwnerName: user.displayName || "",
        defaultOwnerEmail: user.email || "",
        onSubmit: handleSaveVenue,
        onCancel: () => {
          setEditingVenue(null);
          setTab("venues");
        },
        submitLabel: editingVenue ? "Save Banquet Changes" : isAdmin ? "Register & Publish" : "Submit for Admin Approval"
      }
    ) }),
    tab === "venues" && /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
      myVenues.length > 0 && /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 bg-white border border-slate-200 rounded-2xl divide-x divide-slate-200 text-center py-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-slate-900", children: myVenues.length }),
          /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "Halls" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-emerald-800", children: myVenues.filter((v) => v.approvalStatus === "approved").length }),
          /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "Live" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-amber-700", children: ownerInquiries.filter((i) => i.status === "pending").length }),
          /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "New Leads" })
        ] })
      ] }),
      myVenues.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3", children: [
        /* @__PURE__ */ jsx("p", { className: "font-display text-lg font-semibold text-slate-900", children: "No banquets registered yet" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Add your hall details, Google Maps entrance pin, guest capacity, seating, and optional price table." }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setTab("register"),
            className: "w-full h-11 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold",
            children: "Register Your First Banquet"
          }
        )
      ] }) : myVenues.map((venue) => /* @__PURE__ */ jsxs(
        "div",
        {
          className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "p-3.5 flex items-start gap-3", children: [
              /* @__PURE__ */ jsx(
                VenueImage,
                {
                  src: venue.gallery[0],
                  alt: venue.name,
                  className: "w-16 h-16 rounded-xl object-cover object-center shrink-0 border border-[#E7DFD1]"
                }
              ),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [
                /* @__PURE__ */ jsx(
                  "p",
                  {
                    className: `text-[11px] font-semibold ${venue.approvalStatus === "approved" ? "text-emerald-800" : venue.approvalStatus === "pending" ? "text-[#8C6A2B]" : "text-rose-700"}`,
                    children: venue.approvalStatus === "approved" ? "Approved & Live" : venue.approvalStatus === "pending" ? "Pending Admin Approval" : "Needs Revision"
                  }
                ),
                /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-[#14243A] truncate", children: venue.name }),
                /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                  CATEGORY_LABEL[venue.category],
                  " · ",
                  venue.area,
                  ", ",
                  venue.city
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 font-mono tabular-nums", children: [
                  venue.minCapacity,
                  "–",
                  venue.maxCapacity,
                  " guests ·",
                  " ",
                  venue.sizeSqFt.toLocaleString(),
                  " sq ft ·",
                  " ",
                  SEATING_LABEL[venue.seatingArrangement]
                ] })
              ] })
            ] }),
            venue.approvalStatus === "rejected" && venue.rejectionReason && /* @__PURE__ */ jsxs("p", { className: "px-3.5 pb-2.5 text-[11px] text-rose-700", children: [
              "Admin Note: ",
              venue.rejectionReason
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 border-t border-[#F0EAE0] divide-x divide-[#F0EAE0]", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => onPreviewVenue(venue),
                  className: "min-h-[44px] text-xs font-semibold text-slate-700 active:bg-[#F8F5EF] inline-flex items-center justify-center gap-1",
                  children: [
                    /* @__PURE__ */ jsx(Eye, { className: "w-3.5 h-3.5" }),
                    "Preview"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setCalendarVenueId(venue.id);
                    setTab("calendar");
                  },
                  className: "min-h-[44px] text-xs font-semibold text-[#8C6A2B] active:bg-[#F6EFE1] inline-flex items-center justify-center gap-1",
                  children: [
                    /* @__PURE__ */ jsx(Calendar, { className: "w-3.5 h-3.5" }),
                    "Dates"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setEditingVenue(venue);
                    setTab("register");
                  },
                  className: "min-h-[44px] text-xs font-semibold text-slate-900 active:bg-slate-50 inline-flex items-center justify-center gap-1",
                  children: [
                    /* @__PURE__ */ jsx(Pencil, { className: "w-3.5 h-3.5" }),
                    "Edit"
                  ]
                }
              )
            ] })
          ]
        },
        venue.id
      ))
    ] }),
    tab === "calendar" && /* @__PURE__ */ jsx("div", { className: "space-y-4", children: !activeCalendarVenue ? /* @__PURE__ */ jsx("div", { className: "bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-600", children: "Register a banquet first to manage its daytime and night calendar." }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5", children: [
        /* @__PURE__ */ jsx(
          "select",
          {
            value: activeCalendarVenue.id,
            onChange: (e) => setCalendarVenueId(e.target.value),
            "aria-label": "Select banquet venue",
            className: "w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900",
            children: myVenues.map((v) => /* @__PURE__ */ jsxs("option", { value: v.id, children: [
              v.name,
              " (",
              SHIFT_LABEL[v.shiftAvailability],
              ")"
            ] }, v.id))
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between border border-slate-300 rounded-xl bg-white overflow-hidden", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: calendarMonth === SCHEDULE_MONTHS[0].key,
              onClick: () => setCalendarMonth((m) => stepScheduleMonth(m, -1)),
              "aria-label": "Previous month",
              className: "h-11 w-11 flex items-center justify-center active:bg-slate-100 disabled:opacity-30",
              children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-5 h-5" })
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-sm font-semibold tabular-nums whitespace-nowrap", children: formatMonthLabel(calendarMonth) }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: calendarMonth === SCHEDULE_MONTHS[SCHEDULE_MONTHS.length - 1].key,
              onClick: () => setCalendarMonth((m) => stepScheduleMonth(m, 1)),
              "aria-label": "Next month",
              className: "h-11 w-11 flex items-center justify-center active:bg-slate-100 disabled:opacity-30",
              children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-5 h-5" })
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation flex flex-nowrap items-center gap-1.5 pt-0.5 no-scrollbar", children: SCHEDULE_MONTHS.map((m) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setCalendarMonth(m.key),
            className: `h-8 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border shrink-0 tabular-nums ${calendarMonth === m.key ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#E7DFD1] bg-[#F8F5EF] text-[#14243A]"}`,
            children: m.shortLabel
          },
          m.key
        )) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-3.5", children: [
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1 mb-1.5 text-center text-[10px] font-semibold text-slate-500", children: WEEKDAYS.map((wd) => /* @__PURE__ */ jsx("div", { className: "py-1", children: wd.slice(0, 2) }, wd)) }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1", children: calendarCells.map((cell, idx) => {
          if (!cell) return /* @__PURE__ */ jsx("div", { className: "h-11" }, `e_${idx}`);
          const info = getVenueDaySlots(activeCalendarVenue, cell.date, allSlots);
          const selected = cell.date === selectedDay;
          const style = info.state === "booked" ? "bg-rose-50 border-rose-200 text-rose-900" : info.state === "blocked" ? "bg-slate-100 border-slate-300 text-slate-700" : info.state === "partial" ? "bg-amber-50 border-amber-200 text-amber-950" : "bg-emerald-50/70 border-emerald-200 text-emerald-950";
          return /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => setSelectedDay(cell.date),
              className: `h-11 rounded-lg border flex flex-col items-center justify-center ${style} ${selected ? "ring-2 ring-[#14243A]" : ""}`,
              children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold font-mono tabular-nums leading-none", children: cell.day }),
                /* @__PURE__ */ jsx("span", { className: "text-[9px] leading-none mt-1", children: info.state === "booked" ? "Booked" : info.state === "blocked" ? "Block" : info.state === "partial" ? "1/2" : "Open" })
              ]
            },
            cell.date
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Manage Selected Date" }),
          /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-slate-900", children: formatShortDate(selectedDay) })
        ] }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: slotEventLabel,
            onChange: (e) => setSlotEventLabel(e.target.value),
            placeholder: "Event name or block reason (e.g., Maintenance)...",
            maxLength: 60,
            className: "w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
          }
        ),
        ["day", "night"].map((shift) => {
          const supported = venueSupportsShift(activeCalendarVenue, shift);
          const info = getVenueDaySlots(activeCalendarVenue, selectedDay, allSlots);
          const existingSlot = shift === "day" ? info.daySlot : info.nightSlot;
          const currentStatus = existingSlot ? existingSlot.status : "open";
          return /* @__PURE__ */ jsxs(
            "div",
            {
              className: "p-3 rounded-xl border border-slate-200 space-y-2.5",
              children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-slate-900", children: shift === "day" ? "Daytime Shift" : "Night Shift" }),
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500 truncate", children: !supported ? "Not offered" : existingSlot ? `${existingSlot.status === "blocked" ? "Blocked" : "Booked"} · ${existingSlot.eventType || "Reserved"}` : "Available" })
                ] }),
                supported && /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-1.5", children: [
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      disabled: slotBusy,
                      onClick: () => handleSetSlotStatus(activeCalendarVenue, selectedDay, shift, "open"),
                      className: `h-10 rounded-xl text-xs font-semibold border transition-colors ${currentStatus === "open" ? "border-emerald-900 bg-emerald-900 text-white" : "border-slate-200 bg-white text-slate-700"}`,
                      children: "Available"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      disabled: slotBusy,
                      onClick: () => handleSetSlotStatus(activeCalendarVenue, selectedDay, shift, "booked"),
                      className: `h-10 rounded-xl text-xs font-semibold border transition-colors ${currentStatus === "booked" ? "border-rose-700 bg-rose-700 text-white" : "border-slate-200 bg-white text-rose-700"}`,
                      children: "Booked"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      disabled: slotBusy,
                      onClick: () => handleSetSlotStatus(
                        activeCalendarVenue,
                        selectedDay,
                        shift,
                        "blocked"
                      ),
                      className: `h-10 rounded-xl text-xs font-semibold border transition-colors ${currentStatus === "blocked" ? "border-slate-800 bg-slate-800 text-white" : "border-slate-200 bg-white text-slate-700"}`,
                      children: "Blocked"
                    }
                  )
                ] })
              ]
            },
            shift
          );
        })
      ] })
    ] }) }),
    tab === "bookings" && /* @__PURE__ */ jsxs("div", { className: "space-y-3.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-1 p-1 bg-slate-200/75 rounded-xl", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setInquiryScope("received"),
            className: `min-h-[40px] text-xs font-semibold rounded-lg ${inquiryScope === "received" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
            children: [
              "Received (",
              ownerInquiries.length,
              ")"
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setInquiryScope("sent"),
            className: `min-h-[40px] text-xs font-semibold rounded-lg ${inquiryScope === "sent" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
            children: [
              "My Sent (",
              customerInquiries.length,
              ")"
            ]
          }
        )
      ] }),
      visibleInquiries.length === 0 ? /* @__PURE__ */ jsx("div", { className: "bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500", children: "No booking inquiries in this list yet." }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: visibleInquiries.map((inq) => {
        const draft = quoteDrafts[inq.id] ?? {
          amount: inq.quotedAmount ? String(inq.quotedAmount) : "",
          notes: inq.ownerNotes || ""
        };
        const isTerminal = inq.status === "declined" || inq.status === "cancelled";
        return /* @__PURE__ */ jsxs(
          "div",
          {
            className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-3",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                    inq.venueName,
                    " · ",
                    inq.eventType
                  ] }),
                  /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-slate-900", children: inq.customerName }),
                  /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 font-mono tabular-nums mt-0.5", children: [
                    formatShortDate(inq.eventDate),
                    " ·",
                    " ",
                    inq.shift === "day" ? "Daytime" : "Night",
                    " · ",
                    inq.guestCount,
                    " guests"
                  ] })
                ] }),
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: `text-[11px] font-semibold uppercase shrink-0 ${inq.status === "confirmed" ? "text-emerald-800" : inq.status === "pending" ? "text-amber-700" : "text-rose-700"}`,
                    children: inq.status
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs(
                "a",
                {
                  href: `tel:${inq.customerPhone}`,
                  className: "inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#14243A]",
                  children: [
                    /* @__PURE__ */ jsx(Phone, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                    inq.customerPhone
                  ]
                }
              ),
              inq.message && /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-700 bg-[#F8F5EF] rounded-xl p-3", children: [
                "“",
                inq.message,
                "”"
              ] }),
              inquiryScope === "received" ? /* @__PURE__ */ jsxs("div", { className: "space-y-2 pt-2 border-t border-[#F0EAE0]", children: [
                /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "number",
                      min: 0,
                      disabled: isTerminal && !isAdmin,
                      value: draft.amount,
                      onChange: (e) => setQuoteDrafts((prev) => ({
                        ...prev,
                        [inq.id]: { ...draft, amount: e.target.value }
                      })),
                      placeholder: "Quote (Rs.)",
                      className: "h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "text",
                      disabled: isTerminal && !isAdmin,
                      value: draft.notes,
                      onChange: (e) => setQuoteDrafts((prev) => ({
                        ...prev,
                        [inq.id]: { ...draft, notes: e.target.value }
                      })),
                      placeholder: "Quote note...",
                      className: "h-10 px-3 rounded-xl border border-slate-300 text-xs"
                    }
                  )
                ] }),
                (!isTerminal || isAdmin) && /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                  /* @__PURE__ */ jsxs(
                    "button",
                    {
                      type: "button",
                      disabled: busyInquiryId === inq.id,
                      onClick: () => handleInquiryAction(inq, "confirmed"),
                      className: "h-11 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold inline-flex items-center justify-center gap-1",
                      children: [
                        /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
                        "Confirm"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxs(
                    "button",
                    {
                      type: "button",
                      disabled: busyInquiryId === inq.id,
                      onClick: () => handleInquiryAction(inq, "declined"),
                      className: "h-11 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1",
                      children: [
                        /* @__PURE__ */ jsx(XCircle, { className: "w-3.5 h-3.5" }),
                        "Decline"
                      ]
                    }
                  )
                ] })
              ] }) : /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 pt-2 border-t border-[#F0EAE0] text-xs", children: [
                /* @__PURE__ */ jsxs("span", { className: "text-slate-600", children: [
                  inq.quotedAmount > 0 && /* @__PURE__ */ jsxs("strong", { className: "font-mono text-[#14243A] mr-2", children: [
                    "Quote: ",
                    formatCurrency(inq.quotedAmount)
                  ] }),
                  inq.ownerNotes
                ] }),
                inq.status === "pending" && /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    disabled: busyInquiryId === inq.id,
                    onClick: () => handleCustomerCancel(inq.id),
                    className: "h-10 px-3 rounded-lg border border-rose-200 text-rose-700 font-semibold shrink-0",
                    children: "Cancel"
                  }
                )
              ] })
            ]
          },
          inq.id
        );
      }) })
    ] })
  ] });
}
export {
  OwnerPanel
};
