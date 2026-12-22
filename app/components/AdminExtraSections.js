import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { SimpleBarChart } from "./SimpleBarChart.js";
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Headphones,
  Inbox,
  MapPin,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Star,
  Tag
} from "lucide-react";
import { CATEGORY_LABEL, VENUE_CATEGORIES } from "../data/showcase.js";
import { formatCurrency, formatShortDate } from "../lib/dateUtils.js";
import {
  fetchVenueReviews,
  updateFundEntryStatus,
  updateSupportMessageAdmin
} from "../lib/firestoreService.js";
import { VenueImage } from "./VenueImage.js";
import { SUPPORT_CATEGORY_LABELS } from "./SupportModal.js";
import {
  DEFAULT_GENERAL_SETTINGS,
  loadGeneralSettings,
  normalizeWhatsAppNumber,
  readLocalGeneralSettings,
  saveGeneralSettings
} from "../lib/settingsService.js";
const PAYMENT_METHOD_LABEL = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  jazzcash: "JazzCash",
  easypaisa: "EasyPaisa",
  card: "Card",
  other: "Other"
};
const FUNDA_CATEGORY_LABEL = {
  registration_fee: "Registration Fee",
  commission: "Booking Commission",
  subscription: "Subscription",
  payout: "Owner Payout",
  expense: "Operating Expense",
  other: "Other"
};
function formatDateTime(ms) {
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString(void 0, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "—";
  }
}
function PaymentsSection({
  entries,
  loading,
  onRefresh,
  onOpenFunda,
  onToast
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const stats = useMemo(() => {
    let paidIn = 0;
    let pendingAmt = 0;
    let refundedAmt = 0;
    for (const e of entries) {
      if (e.status === "paid" && e.direction === "inflow") paidIn += e.amount;
      if (e.status === "pending") pendingAmt += e.amount;
      if (e.status === "refunded") refundedAmt += e.amount;
    }
    return { count: entries.length, paidIn, pendingAmt, refundedAmt };
  }, [entries]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...entries].sort((a, b) => (b.entryDate || "").localeCompare(a.entryDate || "")).filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (methodFilter !== "all" && e.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return e.title.toLowerCase().includes(q) || e.venueName.toLowerCase().includes(q) || e.ownerName.toLowerCase().includes(q) || e.note.toLowerCase().includes(q);
    });
  }, [entries, search, statusFilter, methodFilter]);
  const markPaid = async (entry) => {
    setBusyId(entry.id);
    try {
      await updateFundEntryStatus(entry.id, "paid");
      await onRefresh();
      onToast("ok", `Marked "${entry.title}" as paid.`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusyId(null);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Payments & Transactions" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Track every incoming payment, owner payout, and pending transaction across the platform." })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onOpenFunda,
          className: "h-10 px-4 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454]",
          children: "Add Entry in Manage Funds"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Total Transactions" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#14243A]", children: stats.count })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Paid Inflows" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-700 truncate", children: formatCurrency(stats.paidIn) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Pending Amount" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-amber-700 truncate", children: formatCurrency(stats.pendingAmt) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Refunded Total" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700 truncate", children: formatCurrency(stats.refundedAmt) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative flex-1 min-w-[220px] max-w-md", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search transaction, banquet, or owner...",
            className: "w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#DFD6C5] bg-white text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: statusFilter,
          onChange: (e) => setStatusFilter(e.target.value),
          className: "h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A]",
          children: [
            /* @__PURE__ */ jsx("option", { value: "all", children: "All Statuses" }),
            /* @__PURE__ */ jsx("option", { value: "paid", children: "Paid" }),
            /* @__PURE__ */ jsx("option", { value: "pending", children: "Pending" }),
            /* @__PURE__ */ jsx("option", { value: "refunded", children: "Refunded" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: methodFilter,
          onChange: (e) => setMethodFilter(e.target.value),
          className: "h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A]",
          children: [
            /* @__PURE__ */ jsx("option", { value: "all", children: "All Methods" }),
            Object.entries(PAYMENT_METHOD_LABEL).map(([k, v]) => /* @__PURE__ */ jsx("option", { value: k, children: v }, k))
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: loading ? /* @__PURE__ */ jsx("p", { className: "p-10 text-center text-sm text-slate-500", children: "Loading transactions..." }) : filtered.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-10 text-center text-sm text-slate-500", children: "No transactions match the current filter." }) : /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Title & Category" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Banquet / Owner" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Method" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Amount" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: filtered.map((item) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/70", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600 whitespace-nowrap", children: item.entryDate || "—" }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A]", children: item.title }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: FUNDA_CATEGORY_LABEL[item.category] || item.category })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx("p", { className: "text-slate-900", children: item.venueName || "—" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: item.ownerName || "—" })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600 whitespace-nowrap", children: PAYMENT_METHOD_LABEL[item.paymentMethod] || item.paymentMethod }),
        /* @__PURE__ */ jsxs(
          "td",
          {
            className: `py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${item.direction === "inflow" ? "text-emerald-700" : "text-rose-700"}`,
            children: [
              item.direction === "inflow" ? "+" : "-",
              formatCurrency(item.amount)
            ]
          }
        ),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 whitespace-nowrap", children: /* @__PURE__ */ jsx(
          "span",
          {
            className: `inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${item.status === "paid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : item.status === "pending" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-rose-50 text-rose-700 border-rose-200"}`,
            children: item.status
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right whitespace-nowrap", children: item.status === "pending" ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            disabled: busyId === item.id,
            onClick: () => void markPaid(item),
            className: "px-3 py-1 rounded-lg bg-[#D5B477] text-[#14243A] text-[11px] font-bold hover:bg-[#C4A05D] disabled:opacity-50",
            children: "Mark Paid"
          }
        ) : /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-400", children: "Settled" }) })
      ] }, item.id)) })
    ] }) }) })
  ] });
}
function RefundsSection({
  inquiries,
  entries
}) {
  const cancelledBookings = useMemo(
    () => inquiries.filter((i) => i.status === "cancelled" || i.status === "declined").sort((a, b) => b.updatedAtMs - a.updatedAtMs),
    [inquiries]
  );
  const refundedEntries = useMemo(
    () => entries.filter((e) => e.status === "refunded"),
    [entries]
  );
  const refundedTotal = useMemo(
    () => refundedEntries.reduce((sum, e) => sum + e.amount, 0),
    [refundedEntries]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Refunds & Cancellations" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Monitor refunded ledger entries alongside cancelled and declined booking requests." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Refunded Ledger Entries" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-rose-700", children: refundedEntries.length })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Total Refunded Amount" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700", children: formatCurrency(refundedTotal) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Cancelled / Declined Bookings" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#14243A]", children: cancelledBookings.length })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-3.5 border-b border-[#F0EAE0] flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(RotateCcw, { className: "w-4 h-4 text-[#8C6A2B]" }),
        /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Refunded Entries" })
      ] }),
      refundedEntries.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-6 text-sm text-slate-500", children: "No refunded transactions recorded yet." }) : /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 text-xs", children: refundedEntries.map((r) => /* @__PURE__ */ jsxs("div", { className: "px-5 py-3.5 flex items-center justify-between gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A]", children: r.title }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
            r.venueName || "Platform",
            " · ",
            r.entryDate,
            " ·",
            " ",
            PAYMENT_METHOD_LABEL[r.paymentMethod] || r.paymentMethod
          ] })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "font-mono font-bold text-rose-700", children: formatCurrency(r.amount) })
      ] }, r.id)) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
      /* @__PURE__ */ jsx("div", { className: "px-5 py-3.5 border-b border-[#F0EAE0]", children: /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Cancelled & Declined Booking Requests" }) }),
      cancelledBookings.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-6 text-sm text-slate-500", children: "No cancelled or declined bookings yet." }) : /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600", children: [
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Customer" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Banquet" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Event Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Notes" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: cancelledBookings.map((inq) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: inq.customerName }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: inq.customerPhone })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-medium text-[#14243A]", children: inq.venueName }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: formatShortDate(inq.eventDate) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: "inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-slate-100 text-slate-700 border border-slate-200", children: inq.status }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: inq.ownerNotes || inq.message || "—" })
        ] }, inq.id)) })
      ] }) })
    ] })
  ] });
}
function RevenueReportsSection({
  entries,
  venues,
  inquiries
}) {
  const summary = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    let pending = 0;
    const byCategory = {};
    for (const e of entries) {
      const cat = e.category;
      if (!byCategory[cat]) {
        byCategory[cat] = { label: FUNDA_CATEGORY_LABEL[cat] || cat, inflow: 0, outflow: 0 };
      }
      if (e.status === "paid") {
        if (e.direction === "inflow") {
          inflow += e.amount;
          byCategory[cat].inflow += e.amount;
        } else {
          outflow += e.amount;
          byCategory[cat].outflow += e.amount;
        }
      } else if (e.status === "pending") {
        pending += e.amount;
      }
    }
    const confirmedQuoted = inquiries.filter((i) => i.status === "confirmed").reduce((sum, i) => sum + (i.quotedAmount || 0), 0);
    return {
      inflow,
      outflow,
      net: inflow - outflow,
      pending,
      confirmedQuoted,
      chartRows: Object.values(byCategory)
    };
  }, [entries, inquiries]);
  const exportCsv = () => {
    const header = ["Date", "Title", "Category", "Direction", "Status", "Amount", "Venue", "Owner", "Method"];
    const rows = entries.map((e) => [
      e.entryDate,
      `"${e.title.replace(/"/g, '""')}"`,
      e.category,
      e.direction,
      e.status,
      String(e.amount),
      `"${(e.venueName || "").replace(/"/g, '""')}"`,
      `"${(e.ownerName || "").replace(/"/g, '""')}"`,
      e.paymentMethod
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ronaq-revenue-report-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Revenue & Reports" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Platform cashflow breakdown, confirmed booking quote volume, and CSV report export." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: exportCsv,
          disabled: entries.length === 0,
          className: "h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5 disabled:opacity-50",
          children: [
            /* @__PURE__ */ jsx(Download, { className: "w-4 h-4" }),
            "Export CSV Report"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Collected Revenue" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-700 truncate", children: formatCurrency(summary.inflow) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Expenses & Payouts" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700 truncate", children: formatCurrency(summary.outflow) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Net Profit / Balance" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-[#14243A] truncate", children: formatCurrency(summary.net) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Confirmed Quote Volume" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl font-bold font-mono tabular-nums text-[#8C6A2B] truncate", children: formatCurrency(summary.confirmedQuoted) }),
        /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
          venues.length,
          " total venues"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 space-y-4", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Revenue vs. Outflow by Category" }),
      summary.chartRows.length === 0 ? /* @__PURE__ */ jsx("p", { className: "py-10 text-center text-sm text-slate-500", children: "Add entries in Manage Funds to populate revenue charts." }) : /* @__PURE__ */ jsx("div", { className: "h-64 w-full", children: /* @__PURE__ */ jsx(
        SimpleBarChart,
        {
          data: summary.chartRows,
          xKey: "label",
          valueFormatter: (val) => formatCurrency(val),
          series: [
            { dataKey: "inflow", name: "Inflow", fill: "#14243A" },
            { dataKey: "outflow", name: "Outflow", fill: "#D5B477" }
          ]
        }
      ) })
    ] })
  ] });
}
function CategoriesSection({
  venues,
  onViewListings
}) {
  const rows = useMemo(
    () => VENUE_CATEGORIES.map((cat) => {
      const list = venues.filter((v) => v.category === cat.value);
      const approved = list.filter((v) => v.approvalStatus === "approved").length;
      const pending = list.filter((v) => v.approvalStatus === "pending").length;
      const featured = list.filter((v) => v.featured).length;
      const avgCap = list.length > 0 ? Math.round(list.reduce((s, v) => s + v.maxCapacity, 0) / list.length) : 0;
      return { ...cat, total: list.length, approved, pending, featured, avgCap };
    }),
    [venues]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Banquet Categories" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Overview of active venue categories across the mobile app and landing page filters." })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onViewListings,
          className: "h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF]",
          children: "View All Banquets"
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-4", children: rows.map((cat) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: "bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-3",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "font-display text-lg font-semibold text-[#14243A]", children: cat.label }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] font-mono text-slate-400 mt-0.5", children: cat.value })
            ] }),
            /* @__PURE__ */ jsx("span", { className: "w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] flex items-center justify-center text-[#8C6A2B]", children: /* @__PURE__ */ jsx(Tag, { className: "w-4 h-4" }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-2 pt-2 border-t border-[#F0EAE0] text-center", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "text-lg font-bold font-mono text-[#14243A]", children: cat.total }),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "Total" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "text-lg font-bold font-mono text-emerald-700", children: cat.approved }),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "Approved" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "text-lg font-bold font-mono text-amber-700", children: cat.pending }),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500", children: "Pending" })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
            cat.featured,
            " featured · Avg max capacity:",
            " ",
            /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-800", children: cat.avgCap || "—" })
          ] })
        ]
      },
      cat.value
    )) })
  ] });
}
function ReviewsSection({ venues }) {
  const [selectedVenueId, setSelectedVenueId] = useState(venues[0]?.id || "");
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const sortedVenues = useMemo(
    () => [...venues].sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount),
    [venues]
  );
  useEffect(() => {
    const targetId = selectedVenueId || sortedVenues[0]?.id || "";
    if (!targetId) {
      setReviews([]);
      return;
    }
    if (!selectedVenueId && targetId) setSelectedVenueId(targetId);
    let active = true;
    setLoading(true);
    fetchVenueReviews(targetId).then((list) => {
      if (active) setReviews(list);
    }).catch(() => {
      if (active) setReviews([]);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selectedVenueId, sortedVenues]);
  const activeVenue = sortedVenues.find((v) => v.id === selectedVenueId) || null;
  const avgPlatformRating = useMemo(() => {
    const rated = venues.filter((v) => v.reviewCount > 0);
    if (rated.length === 0) return 0;
    return rated.reduce((s, v) => s + v.ratingAvg, 0) / rated.length;
  }, [venues]);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Reviews & Ratings" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Inspect customer ratings across every registered banquet and read submitted event reviews." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Average Platform Rating" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono text-[#8C6A2B]", children: avgPlatformRating > 0 ? avgPlatformRating.toFixed(1) : "—" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Total Reviews Count" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono text-[#14243A]", children: venues.reduce((s, v) => s + v.reviewCount, 0) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Rated Venues" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono text-emerald-700", children: venues.filter((v) => v.reviewCount > 0).length })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-12 gap-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "col-span-5 bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
        /* @__PURE__ */ jsx("div", { className: "px-4 py-3 border-b border-[#F0EAE0] bg-[#FAF7F2]", children: /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold uppercase tracking-wider text-slate-600", children: "Select Banquet" }) }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 max-h-[420px] overflow-y-auto", children: sortedVenues.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-6 text-sm text-slate-500", children: "No banquets registered yet." }) : sortedVenues.map((v) => /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setSelectedVenueId(v.id),
            className: `w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${v.id === selectedVenueId ? "bg-[#FAF7F2]" : "hover:bg-slate-50"}`,
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A] truncate", children: v.name }),
                /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                  CATEGORY_LABEL[v.category],
                  " · ",
                  v.city
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "text-right shrink-0", children: [
                /* @__PURE__ */ jsxs("p", { className: "text-xs font-mono font-bold text-[#8C6A2B] inline-flex items-center gap-1", children: [
                  /* @__PURE__ */ jsx(Star, { className: "w-3.5 h-3.5 fill-[#D5B477] text-[#D5B477]" }),
                  v.reviewCount > 0 ? v.ratingAvg.toFixed(1) : "—"
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-500", children: [
                  v.reviewCount,
                  " reviews"
                ] })
              ] })
            ]
          },
          v.id
        )) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "col-span-7 bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-4", children: [
        /* @__PURE__ */ jsx("div", { className: "flex items-center justify-between", children: /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: activeVenue ? `Reviews for ${activeVenue.name}` : "Customer Reviews" }) }),
        loading ? /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-500 py-8 text-center", children: "Loading reviews..." }) : reviews.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-500 py-8 text-center", children: "No customer reviews submitted for this banquet yet." }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: reviews.map((rev) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: "p-4 rounded-xl border border-[#E7DFD1] bg-[#FAF7F2]/60 space-y-1.5",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: rev.authorName }),
                  /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
                    rev.eventType,
                    " · ",
                    formatDateTime(rev.createdAtMs)
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "text-xs font-mono font-bold text-[#8C6A2B] inline-flex items-center gap-1", children: [
                  /* @__PURE__ */ jsx(Star, { className: "w-3.5 h-3.5 fill-[#D5B477] text-[#D5B477]" }),
                  rev.rating,
                  "/5"
                ] })
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-700 leading-relaxed", children: rev.comment })
            ]
          },
          rev.id
        )) })
      ] })
    ] })
  ] });
}
function VerificationSection({
  venues,
  onOpenRegistration
}) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Verification Management" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Audit completeness of submitted Banquet & Shade Hall details before publishing." })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onOpenRegistration,
          className: "h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D]",
          children: "Open Banquet Registration"
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Banquet" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Contacts" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Map Pin" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Photos" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Approval Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Review" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: venues.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "py-10 text-center text-slate-500", children: "No venues submitted for verification yet." }) }) : venues.map((v) => {
        const hasContacts = Boolean(v.ownerName && v.managerName && v.banquetPhone);
        const hasMap = Number.isFinite(v.mapLat) && Number.isFinite(v.mapLng) && (v.mapLat !== 0 || v.mapLng !== 0);
        const hasPhotos = v.gallery.length >= 1;
        return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/70", children: [
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsx(
              VenueImage,
              {
                src: v.gallery[0],
                alt: v.name,
                className: "w-12 h-9 rounded-lg object-cover border border-[#E7DFD1]"
              }
            ),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A]", children: v.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
                v.area,
                ", ",
                v.city
              ] })
            ] })
          ] }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsxs(
            "span",
            {
              className: `inline-flex items-center gap-1 text-[11px] font-medium ${hasContacts ? "text-emerald-700" : "text-amber-700"}`,
              children: [
                /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
                hasContacts ? "Complete" : "Missing fields"
              ]
            }
          ) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 text-[11px] font-mono text-slate-700", children: [
            /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
            hasMap ? `${v.mapLat.toFixed(3)}, ${v.mapLng.toFixed(3)}` : "Missing"
          ] }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-700", children: hasPhotos ? `${v.gallery.length} uploaded` : "0 photos" }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(
            "span",
            {
              className: `inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${v.approvalStatus === "approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : v.approvalStatus === "pending" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-rose-50 text-rose-700 border-rose-200"}`,
              children: v.approvalStatus
            }
          ) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right", children: /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: onOpenRegistration,
              className: "px-3 py-1.5 rounded-lg border border-[#DFD6C5] bg-white text-[#14243A] text-[11px] font-semibold hover:bg-[#F8F5EF]",
              children: "Inspect"
            }
          ) })
        ] }, v.id);
      }) })
    ] }) }) })
  ] });
}
function NotificationsCenterSection({
  pendingVenues,
  pendingInquiries,
  supportMessages,
  onNavigate,
  onRefresh
}) {
  const [filter, setFilter] = useState("all");
  const openSupport = useMemo(
    () => supportMessages.filter((m) => m.status !== "resolved"),
    [supportMessages]
  );
  const items = useMemo(() => {
    const all = [
      ...pendingVenues.map((v) => ({
        id: `n_reg_${v.id}`,
        kind: "registration",
        section: "approvals",
        title: `Registration Request: ${v.name}`,
        subtitle: `${v.area}, ${v.city} · Owner: ${v.ownerName || "New submission"}`,
        time: v.createdAtMs
      })),
      ...pendingInquiries.map((i) => ({
        id: `n_bkg_${i.id}`,
        kind: "booking",
        section: "bookings",
        title: `Booking Request: ${i.venueName}`,
        subtitle: `${i.customerName} · ${formatShortDate(i.eventDate)} (${i.shift})`,
        time: i.createdAtMs
      })),
      ...openSupport.map((m) => ({
        id: `n_sup_${m.id}`,
        kind: "support",
        section: "support",
        title: `Support Message: ${m.subject}`,
        subtitle: `${m.userName} · ${SUPPORT_CATEGORY_LABELS[m.category]}`,
        time: m.createdAtMs
      }))
    ].sort((a, b) => b.time - a.time);
    return filter === "all" ? all : all.filter((i) => i.kind === filter);
  }, [pendingVenues, pendingInquiries, openSupport, filter]);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Notifications" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Central feed of pending Banquet Registrations, Booking Requests, and Support Messages." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => void onRefresh(),
          className: "h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] inline-flex items-center gap-1.5",
          children: [
            /* @__PURE__ */ jsx(RefreshCw, { className: "w-3.5 h-3.5" }),
            "Refresh Alerts"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1", children: [
      { id: "all", label: `All (${pendingVenues.length + pendingInquiries.length + openSupport.length})` },
      { id: "registration", label: `Registration (${pendingVenues.length})` },
      { id: "booking", label: `Bookings (${pendingInquiries.length})` },
      { id: "support", label: `Support (${openSupport.length})` }
    ].map((tab) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        onClick: () => setFilter(tab.id),
        className: `px-3.5 py-1.5 rounded-lg text-xs font-semibold ${filter === tab.id ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
        children: tab.label
      },
      tab.id
    )) }),
    /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl divide-y divide-slate-100 overflow-hidden", children: items.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "p-12 text-center space-y-2", children: [
      /* @__PURE__ */ jsx(Bell, { className: "w-7 h-7 text-slate-300 mx-auto" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-slate-800", children: "All caught up" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "No pending alerts in this category." })
    ] }) : items.map((item) => {
      const IconComp = item.kind === "registration" ? Clock : item.kind === "booking" ? Inbox : Headphones;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/60",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3 min-w-0", children: [
              /* @__PURE__ */ jsx("span", { className: "w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] flex items-center justify-center text-[#8C6A2B] shrink-0", children: /* @__PURE__ */ jsx(IconComp, { className: "w-4 h-4" }) }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A] truncate", children: item.title }),
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 truncate mt-0.5", children: [
                  item.subtitle,
                  " · ",
                  formatDateTime(item.time)
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onNavigate(item.section),
                className: "px-3.5 py-1.5 rounded-lg bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454] shrink-0",
                children: "Open"
              }
            )
          ]
        },
        item.id
      );
    }) })
  ] });
}
function ComplaintsSection({
  messages,
  onRefresh,
  onToast
}) {
  const [drafts, setDrafts] = useState(
    {}
  );
  const [busyId, setBusyId] = useState(null);
  const disputes = useMemo(
    () => messages.filter(
      (m) => m.category === "booking_issue" || m.category === "pricing_payment" || m.category === "other"
    ),
    [messages]
  );
  const handleSave = async (msg) => {
    const draft = drafts[msg.id] ?? { status: msg.status, reply: msg.adminReply };
    setBusyId(msg.id);
    try {
      await updateSupportMessageAdmin(msg.id, draft.status, draft.reply);
      await onRefresh();
      onToast("ok", `Updated dispute "${msg.subject}".`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not update dispute.");
    } finally {
      setBusyId(null);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Complaints & Disputes" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Escalated booking issues, payment disputes, and general complaints submitted by users." })
    ] }),
    disputes.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2", children: [
      /* @__PURE__ */ jsx(AlertTriangle, { className: "w-7 h-7 text-slate-300 mx-auto" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No complaints or disputes" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Booking, pricing/payment, and general dispute reports will appear here automatically." })
    ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-4", children: disputes.map((msg) => {
      const draft = drafts[msg.id] ?? { status: msg.status, reply: msg.adminReply };
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-3",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-4", children: [
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: msg.subject }),
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
                  msg.userName,
                  " (",
                  msg.userEmail || msg.userPhone,
                  ") ·",
                  " ",
                  SUPPORT_CATEGORY_LABELS[msg.category],
                  " · ",
                  formatDateTime(msg.createdAtMs)
                ] })
              ] }),
              /* @__PURE__ */ jsx("span", { className: "inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-amber-50 text-amber-800 border border-amber-200", children: msg.status.replace("_", " ") })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-700 bg-[#FAF7F2] rounded-xl p-3 border border-[#E7DFD1]", children: msg.message }),
            /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 pt-1", children: [
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: draft.status,
                  onChange: (e) => setDrafts((prev) => ({
                    ...prev,
                    [msg.id]: { ...draft, status: e.target.value }
                  })),
                  className: "h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "open", children: "Open" }),
                    /* @__PURE__ */ jsx("option", { value: "in_review", children: "In Review" }),
                    /* @__PURE__ */ jsx("option", { value: "resolved", children: "Resolved" })
                  ]
                }
              ),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: draft.reply,
                  onChange: (e) => setDrafts((prev) => ({
                    ...prev,
                    [msg.id]: { ...draft, reply: e.target.value }
                  })),
                  placeholder: "Write resolution note...",
                  className: "flex-1 min-w-[220px] h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs"
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  disabled: busyId === msg.id,
                  onClick: () => void handleSave(msg),
                  className: "h-9 px-4 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50",
                  children: [
                    /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                    "Update"
                  ]
                }
              )
            ] })
          ]
        },
        msg.id
      );
    }) })
  ] });
}
function RolesPermissionsSection({
  adminEmail,
  users
}) {
  const ownersCount = users.filter((u) => u.role === "owner").length;
  const customersCount = users.filter((u) => u.role === "customer").length;
  const matrix = [
    { feature: "Dashboard & Reports", admin: true, owner: false, customer: false },
    { feature: "Approve / Reject Banquet Registration", admin: true, owner: false, customer: false },
    { feature: "Register New Banquet (Mobile)", admin: false, owner: true, customer: false },
    { feature: "Manage Availability Calendar", admin: true, owner: true, customer: false },
    { feature: "Send Booking Request", admin: false, owner: false, customer: true },
    { feature: "Confirm / Decline Booking Requests", admin: false, owner: true, customer: false },
    { feature: "Manage Funds & Banners", admin: true, owner: false, customer: false },
    { feature: "Reply to Support & Disputes", admin: true, owner: false, customer: false }
  ];
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Admin Roles & Permissions" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Role access matrix for Administrator, Banquet Owner, and Customer accounts." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3.5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Primary Administrator" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm font-semibold text-[#14243A] truncate", children: adminEmail }),
        /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1 mt-0.5", children: [
          /* @__PURE__ */ jsx(ShieldCheck, { className: "w-3.5 h-3.5" }),
          " Full Laptop Console Access"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3.5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Banquet Owners" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono text-[#8C6A2B]", children: ownersCount }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Mobile Owner Panel access" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3.5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Customers" }),
        /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl font-bold font-mono text-[#14243A]", children: customersCount }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Mobile Customer App access" })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-5", children: "Capability" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-center", children: "Administrator" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-center", children: "Banquet Owner" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-center", children: "Customer" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: matrix.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-5 font-medium text-[#14243A]", children: row.feature }),
        [row.admin, row.owner, row.customer].map((allowed, idx) => /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-center", children: /* @__PURE__ */ jsx(
          "span",
          {
            className: `inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${allowed ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-50 text-slate-400 border border-slate-200"}`,
            children: allowed ? "Allowed" : "No"
          }
        ) }, idx))
      ] }, row.feature)) })
    ] }) })
  ] });
}
const POLICIES_STORAGE_KEY = "ronaq_admin_policies_v1";
const DEFAULT_POLICIES = {
  terms: "Ronaq connects families and event organizers with verified Shade Halls, Marriage Halls, Marquees, and Banquets. Final booking agreements and deposits are handled directly between customers and venue owners.",
  registration: "All new Banquets and Shade Halls must be submitted via the mobile app with accurate owner/manager contact numbers, exact map pin coordinates, capacity limits, and genuine venue photos. Listings go live only after Admin approval.",
  cancellation: "Cancellation and refund terms depend on each venue’s advance deposit policy. Customers should request cancellations directly through their sent inquiries.",
  privacy: "Private owner and manager mobile numbers are restricted to verified administrators and are never displayed publicly on the customer app or landing page."
};
function TermsPoliciesSection({ onToast }) {
  const [policies, setPolicies] = useState(() => {
    try {
      const raw = window.localStorage.getItem(POLICIES_STORAGE_KEY);
      return raw ? { ...DEFAULT_POLICIES, ...JSON.parse(raw) } : DEFAULT_POLICIES;
    } catch {
      return DEFAULT_POLICIES;
    }
  });
  const handleSave = () => {
    try {
      window.localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(policies));
      onToast("ok", "Terms & Policies saved in browser.");
    } catch {
      onToast("err", "Could not save policies.");
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-4xl", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Terms & Policies" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Maintain platform terms, registration rules, cancellation policy, and privacy notices." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: handleSave,
          className: "h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5",
          children: [
            /* @__PURE__ */ jsx(Save, { className: "w-4 h-4" }),
            "Save Policies"
          ]
        }
      )
    ] }),
    [
      { key: "terms", label: "Terms of Service" },
      { key: "registration", label: "Banquet Registration Policy" },
      { key: "cancellation", label: "Booking & Cancellation Policy" },
      { key: "privacy", label: "Privacy & Contact Protection Policy" }
    ].map((item) => /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-2", children: [
      /* @__PURE__ */ jsxs("label", { className: "text-sm font-semibold text-[#14243A] inline-flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(FileText, { className: "w-4 h-4 text-[#8C6A2B]" }),
        item.label
      ] }),
      /* @__PURE__ */ jsx(
        "textarea",
        {
          rows: 4,
          value: policies[item.key],
          onChange: (e) => setPolicies((prev) => ({ ...prev, [item.key]: e.target.value })),
          className: "w-full p-3 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2]/40 text-xs text-slate-800 leading-relaxed"
        }
      )
    ] }, item.key))
  ] });
}
function GeneralSettingsSection({
  onToast
}) {
  const [settings, setSettings] = useState(() => readLocalGeneralSettings() || DEFAULT_GENERAL_SETTINGS);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    loadGeneralSettings()
      .then((loaded) => {
        if (active && loaded) setSettings(loaded);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await saveGeneralSettings(settings);
      setSettings(result.settings);
      if (result.syncedToCloud) {
        onToast("ok", "General settings & WhatsApp number saved and synced across mobile & web.");
      } else {
        onToast("ok", "Settings saved in this browser. Deploy updated firestore.rules to sync across all devices.");
      }
    } catch {
      onToast("err", "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };
  const waDigits = normalizeWhatsAppNumber(settings.whatsappNumber);
  return /* @__PURE__ */ jsxs("form", { onSubmit: (e) => void handleSave(e), className: "space-y-5 max-w-3xl", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "General Settings" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Platform identity, Admin WhatsApp number for support alerts, contact details, and registration workflow." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "submit",
          disabled: saving,
          className: "h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5 disabled:opacity-60",
          children: [
            /* @__PURE__ */ jsx(Settings, { className: "w-4 h-4" }),
            saving ? "Saving..." : "Save Settings"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "md:col-span-2 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2", children: [
        /* @__PURE__ */ jsxs("label", { className: "space-y-1.5 block text-xs", children: [
          /* @__PURE__ */ jsxs("span", { className: "font-bold text-emerald-950 inline-flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(MessageCircle, { className: "w-4 h-4 text-emerald-700" }),
            "Admin WhatsApp Number (for Support Notifications)"
          ] }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "tel",
              value: settings.whatsappNumber || "",
              onChange: (e) => setSettings((s) => ({ ...s, whatsappNumber: e.target.value })),
              placeholder: "+92 300 1234567",
              className: "w-full h-10 px-3 rounded-xl border border-emerald-300 bg-white text-sm font-mono text-[#14243A] focus:outline-none focus:ring-2 focus:ring-emerald-400"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-emerald-900/80", children: waDigits ? `All mobile support alerts will route to https://wa.me/${waDigits}` : "Enter a valid number with country code (e.g. +92 300 1234567 or 03001234567)." })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "space-y-1 text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Platform Name" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: settings.platformName,
            onChange: (e) => setSettings((s) => ({ ...s, platformName: e.target.value })),
            className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "space-y-1 text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Currency Code" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: settings.currencyCode,
            onChange: (e) => setSettings((s) => ({ ...s, currencyCode: e.target.value })),
            className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "space-y-1 text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Support Email" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "email",
            value: settings.supportEmail,
            onChange: (e) => setSettings((s) => ({ ...s, supportEmail: e.target.value })),
            className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "space-y-1 text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Support Phone" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: settings.supportPhone,
            onChange: (e) => setSettings((s) => ({ ...s, supportPhone: e.target.value })),
            className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "space-y-1 text-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Default City" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: settings.defaultCity,
            onChange: (e) => setSettings((s) => ({ ...s, defaultCity: e.target.value })),
            className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 pt-5", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            id: "req-approval",
            type: "checkbox",
            checked: Boolean(settings.requireApproval),
            onChange: (e) => setSettings((s) => ({ ...s, requireApproval: e.target.checked })),
            className: "w-4 h-4 accent-[#14243A]"
          }
        ),
        /* @__PURE__ */ jsx("label", { htmlFor: "req-approval", className: "text-xs font-medium text-slate-700", children: "Require Admin approval before publishing mobile registrations" })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "space-y-1 text-xs md:col-span-2", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Optional Platform Notice Banner" }),
        /* @__PURE__ */ jsx(
          "textarea",
          {
            rows: 2,
            value: settings.maintenanceNotice,
            onChange: (e) => setSettings((s) => ({ ...s, maintenanceNotice: e.target.value })),
            placeholder: "Optional notice for admins...",
            className: "w-full p-3 rounded-xl border border-[#DFD6C5] text-xs"
          }
        )
      ] })
    ] })
  ] });
}
function ActivityLogsSection({
  venues,
  inquiries,
  supportMessages,
  fundEntries,
  banners,
  activityLogs = [],
  loadingLogs = false,
  onRefreshLogs
}) {
  const [moduleFilter, setModuleFilter] = useState("all");
  const logs = useMemo(() => {
    const persisted = activityLogs.map((a) => {
      const shiftLabel = a.shift === "day" ? "Day" : a.shift === "night" ? "Night" : "";
      const dateLabel = a.targetDate ? formatShortDate(a.targetDate) : "";
      const targetMeta = [a.venueName, dateLabel, shiftLabel].filter(Boolean).join(" · ");
      const transition = a.previousStatus || a.newStatus ? `${a.previousStatus || "—"} → ${a.newStatus || "—"}` : "";
      return {
        id: `audit_${a.id}`,
        module: a.module === "system" ? "venue" : a.module,
        label: a.module === "availability" ? "Availability" : a.module,
        description: [targetMeta, transition].filter(Boolean).join(": ") || a.action,
        meta: [a.note, a.actorEmail ? `By ${a.actorEmail}` : ""].filter(Boolean).join(" · "),
        timestamp: a.createdAtMs,
        isAudit: true,
        previousStatus: a.previousStatus,
        newStatus: a.newStatus
      };
    });
    const entries = [
      ...persisted,
      ...venues.map((v) => ({
        id: `log_v_${v.id}`,
        module: "venue",
        label: "Banquet",
        description: `${v.name} — status: ${v.approvalStatus} (${v.status})`,
        meta: "",
        timestamp: v.updatedAtMs || v.createdAtMs,
        isAudit: false,
        previousStatus: "",
        newStatus: ""
      })),
      ...inquiries.map((i) => ({
        id: `log_i_${i.id}`,
        module: "booking",
        label: "Booking",
        description: `${i.customerName} → ${i.venueName} (${i.status})`,
        meta: "",
        timestamp: i.updatedAtMs || i.createdAtMs,
        isAudit: false,
        previousStatus: "",
        newStatus: ""
      })),
      ...supportMessages.map((m) => ({
        id: `log_s_${m.id}`,
        module: "support",
        label: "Support",
        description: `${m.userName}: "${m.subject}" (${m.status})`,
        meta: "",
        timestamp: m.updatedAtMs || m.createdAtMs,
        isAudit: false,
        previousStatus: "",
        newStatus: ""
      })),
      ...fundEntries.map((f) => ({
        id: `log_f_${f.id}`,
        module: "funds",
        label: "Funds",
        description: `${f.title} (${formatCurrency(f.amount)} · ${f.status})`,
        meta: "",
        timestamp: f.updatedAtMs || f.createdAtMs,
        isAudit: false,
        previousStatus: "",
        newStatus: ""
      })),
      ...banners.map((b) => ({
        id: `log_b_${b.id}`,
        module: "banner",
        label: "Banner",
        description: `${b.title} (${b.active ? "active" : "hidden"})`,
        meta: "",
        timestamp: b.updatedAtMs || b.createdAtMs,
        isAudit: false,
        previousStatus: "",
        newStatus: ""
      }))
    ].sort((a, b) => b.timestamp - a.timestamp);
    return moduleFilter === "all" ? entries : entries.filter((e) => e.module === moduleFilter);
  }, [activityLogs, venues, inquiries, supportMessages, fundEntries, banners, moduleFilter]);
  const auditCount = useMemo(
    () => activityLogs.filter((l) => l.module === "availability").length,
    [activityLogs]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Activity Logs" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Audit trail of admin availability corrections plus live platform activity across registrations, bookings, funds, banners, and support." })
      ] }),
      onRefreshLogs && /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => void onRefreshLogs(),
          className: "h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] inline-flex items-center gap-1.5",
          children: [
            /* @__PURE__ */ jsx(RefreshCw, { className: `w-3.5 h-3.5 ${loadingLogs ? "animate-spin" : ""}` }),
            "Refresh Logs"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "inline-flex flex-wrap rounded-xl border border-[#DFD6C5] bg-white p-1 gap-0.5", children: [
      { id: "all", label: "All" },
      { id: "availability", label: `Availability (${auditCount})` },
      { id: "venue", label: "Banquets" },
      { id: "booking", label: "Bookings" },
      { id: "funds", label: "Funds" },
      { id: "banner", label: "Banners" },
      { id: "support", label: "Support" }
    ].map((tab) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        onClick: () => setModuleFilter(tab.id),
        className: `px-3 py-1.5 rounded-lg text-xs font-semibold ${moduleFilter === tab.id ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
        children: tab.label
      },
      tab.id
    )) }),
    /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl divide-y divide-slate-100 overflow-hidden", children: loadingLogs && moduleFilter === "availability" ? /* @__PURE__ */ jsx("p", { className: "p-10 text-center text-sm text-slate-500", children: "Loading audit logs..." }) : logs.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-10 text-center text-sm text-slate-500", children: "No activity recorded yet." }) : logs.slice(0, 80).map((log) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: "px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3 min-w-0 flex-1", children: [
            /* @__PURE__ */ jsx(
              "span",
              {
                className: `w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${log.isAudit ? "bg-[#F6EFE1] border-[#E7D8B9] text-[#8C6A2B]" : "bg-[#FAF7F2] border-[#E7DFD1] text-[#8C6A2B]"}`,
                children: /* @__PURE__ */ jsx(Activity, { className: "w-3.5 h-3.5" })
              }
            ),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 space-y-0.5", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: `px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase shrink-0 ${log.isAudit ? "bg-[#14243A] text-[#D5B477]" : "bg-slate-100 text-slate-700"}`,
                    children: log.label
                  }
                ),
                /* @__PURE__ */ jsx("p", { className: "text-slate-900 font-medium truncate", children: log.description })
              ] }),
              log.meta && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 truncate", children: log.meta })
            ] })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-mono text-slate-400 whitespace-nowrap", children: formatDateTime(log.timestamp) })
        ]
      },
      log.id
    )) })
  ] });
}
export {
  ActivityLogsSection,
  CategoriesSection,
  ComplaintsSection,
  GeneralSettingsSection,
  NotificationsCenterSection,
  PaymentsSection,
  RefundsSection,
  RevenueReportsSection,
  ReviewsSection,
  RolesPermissionsSection,
  TermsPoliciesSection,
  VerificationSection
};
