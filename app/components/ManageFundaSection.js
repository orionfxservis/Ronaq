import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X
} from "lucide-react";
import { formatCurrency } from "../lib/dateUtils.js";
import {
  deleteFundEntry,
  saveFundEntry,
  updateFundEntryStatus
} from "../lib/firestoreService.js";
const FUNDA_CATEGORY_LABEL = {
  registration_fee: "Registration Fee",
  commission: "Booking Commission",
  subscription: "Featured / Subscription",
  payout: "Owner Payout",
  expense: "Platform Expense",
  other: "Other"
};
const PAYMENT_METHOD_LABEL = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  jazzcash: "JazzCash",
  easypaisa: "EasyPaisa",
  card: "Card",
  other: "Other"
};
const STATUS_STYLE = {
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  refunded: "bg-slate-100 text-slate-600 border-slate-200"
};
function makeEmptyEntry() {
  return {
    title: "",
    category: "registration_fee",
    direction: "inflow",
    amount: 0,
    status: "paid",
    venueName: "",
    ownerName: "",
    paymentMethod: "bank_transfer",
    entryDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    note: ""
  };
}
function ManageFundaSection({
  entries,
  venues,
  loading,
  onRefresh,
  onToast
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(makeEmptyEntry);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [directionFilter, setDirectionFilter] = useState("all");
  const [busyKey, setBusyKey] = useState(null);
  const metrics = useMemo(() => {
    let collected = 0;
    let pending = 0;
    let outflow = 0;
    for (const item of entries) {
      if (item.status === "refunded") continue;
      if (item.direction === "inflow") {
        if (item.status === "paid") collected += item.amount;
        else if (item.status === "pending") pending += item.amount;
      } else {
        if (item.status === "paid") outflow += item.amount;
        else if (item.status === "pending") pending += item.amount;
      }
    }
    return {
      collected,
      pending,
      outflow,
      netBalance: collected - outflow
    };
  }, [entries]);
  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (directionFilter !== "all" && item.direction !== directionFilter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.venueName.toLowerCase().includes(q) || item.ownerName.toLowerCase().includes(q) || FUNDA_CATEGORY_LABEL[item.category].toLowerCase().includes(q);
    });
  }, [entries, search, statusFilter, directionFilter]);
  const openCreate = () => {
    setEditingId(null);
    setForm(makeEmptyEntry());
    setFormOpen(true);
  };
  const openEdit = (entry) => {
    setEditingId(entry.id);
    setForm({
      title: entry.title,
      category: entry.category,
      direction: entry.direction,
      amount: entry.amount,
      status: entry.status,
      venueName: entry.venueName,
      ownerName: entry.ownerName,
      paymentMethod: entry.paymentMethod,
      entryDate: entry.entryDate,
      note: entry.note
    });
    setFormOpen(true);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      onToast("err", "Please enter a title (at least 2 characters).");
      return;
    }
    if (Number(form.amount) < 0 || Number.isNaN(Number(form.amount))) {
      onToast("err", "Please enter a valid non-negative amount.");
      return;
    }
    setBusyKey("save");
    try {
      await saveFundEntry(form, editingId || void 0);
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      onToast("ok", editingId ? "Funda entry updated." : "New fund entry recorded.");
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not save funda entry.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleMarkPaid = async (entry) => {
    setBusyKey(`paid_${entry.id}`);
    try {
      await updateFundEntryStatus(entry.id, "paid");
      await onRefresh();
      onToast("ok", `Marked "${entry.title}" as paid.`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleDelete = async (entry) => {
    setBusyKey(`del_${entry.id}`);
    try {
      await deleteFundEntry(entry.id);
      await onRefresh();
      onToast("ok", `Deleted "${entry.title}".`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not delete entry.");
    } finally {
      setBusyKey(null);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Manage Funda" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Track owner registration fees, booking commissions, featured subscriptions, payouts, and platform expenses." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: openCreate,
          className: "min-h-[40px] px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5 shadow-xs",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4" }),
            "Add Fund Entry"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-4 bg-white border border-[#E7DFD1] rounded-2xl divide-x divide-[#F0EAE0]", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Total Collected" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700", children: formatCurrency(metrics.collected) }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Paid inflows" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Pending Funds" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-[#8C6A2B]", children: formatCurrency(metrics.pending) }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Awaiting settlement" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Payouts & Expenses" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700", children: formatCurrency(metrics.outflow) }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Paid outflows" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Net Balance" }),
        /* @__PURE__ */ jsx(
          "p",
          {
            className: `mt-1 text-2xl font-bold font-mono tabular-nums ${metrics.netBalance >= 0 ? "text-[#14243A]" : "text-rose-700"}`,
            children: formatCurrency(metrics.netBalance)
          }
        ),
        /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [
          entries.length,
          " total records"
        ] })
      ] })
    ] }),
    formOpen && /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "bg-white border border-[#D5B477]/60 rounded-2xl p-6 space-y-4 shadow-xs",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between border-b border-[#F0EAE0] pb-3", children: [
            /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-semibold text-[#14243A]", children: editingId ? "Edit Fund Entry" : "Record New Fund Entry" }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setFormOpen(false);
                  setEditingId(null);
                },
                className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100",
                children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4", children: [
            /* @__PURE__ */ jsxs("label", { className: "space-y-1 md:col-span-2", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Title / Description *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  maxLength: 120,
                  value: form.title,
                  onChange: (e) => setForm((p) => ({ ...p, title: e.target.value })),
                  placeholder: "e.g. Royal Marquee registration fee",
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Date *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "date",
                  required: true,
                  value: form.entryDate,
                  onChange: (e) => setForm((p) => ({ ...p, entryDate: e.target.value })),
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Category" }),
              /* @__PURE__ */ jsx(
                "select",
                {
                  value: form.category,
                  onChange: (e) => {
                    const category = e.target.value;
                    const direction = category === "payout" || category === "expense" ? "outflow" : "inflow";
                    setForm((p) => ({ ...p, category, direction }));
                  },
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                  children: Object.keys(FUNDA_CATEGORY_LABEL).map((cat) => /* @__PURE__ */ jsx("option", { value: cat, children: FUNDA_CATEGORY_LABEL[cat] }, cat))
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Type" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: form.direction,
                  onChange: (e) => setForm((p) => ({ ...p, direction: e.target.value })),
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "inflow", children: "Inflow (Received / Receivable)" }),
                    /* @__PURE__ */ jsx("option", { value: "outflow", children: "Outflow (Payout / Expense)" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Amount (PKR) *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: 0,
                  max: 1e8,
                  step: "any",
                  required: true,
                  value: form.amount,
                  onChange: (e) => setForm((p) => ({ ...p, amount: Number(e.target.value) || 0 })),
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Status" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: form.status,
                  onChange: (e) => setForm((p) => ({ ...p, status: e.target.value })),
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "paid", children: "Paid" }),
                    /* @__PURE__ */ jsx("option", { value: "pending", children: "Pending" }),
                    /* @__PURE__ */ jsx("option", { value: "refunded", children: "Refunded" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Payment Method" }),
              /* @__PURE__ */ jsx(
                "select",
                {
                  value: form.paymentMethod,
                  onChange: (e) => setForm((p) => ({
                    ...p,
                    paymentMethod: e.target.value
                  })),
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                  children: Object.keys(PAYMENT_METHOD_LABEL).map((m) => /* @__PURE__ */ jsx("option", { value: m, children: PAYMENT_METHOD_LABEL[m] }, m))
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Banquet / Venue Name" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  list: "funda-venues-datalist",
                  maxLength: 120,
                  value: form.venueName,
                  onChange: (e) => {
                    const nextName = e.target.value;
                    const match = venues.find((v) => v.name === nextName);
                    setForm((p) => ({
                      ...p,
                      venueName: nextName,
                      ownerName: match && !p.ownerName ? match.ownerName : p.ownerName
                    }));
                  },
                  placeholder: "Optional venue reference",
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              ),
              /* @__PURE__ */ jsx("datalist", { id: "funda-venues-datalist", children: venues.map((v) => /* @__PURE__ */ jsx("option", { value: v.name }, v.id)) })
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Owner / Party Name" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  maxLength: 100,
                  value: form.ownerName,
                  onChange: (e) => setForm((p) => ({ ...p, ownerName: e.target.value })),
                  placeholder: "Optional owner name",
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("label", { className: "space-y-1 md:col-span-2", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Reference Note" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  maxLength: 500,
                  value: form.note,
                  onChange: (e) => setForm((p) => ({ ...p, note: e.target.value })),
                  placeholder: "Receipt #, bank reference, or remarks",
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-2.5 pt-2", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setFormOpen(false);
                  setEditingId(null);
                },
                className: "min-h-[40px] px-4 rounded-xl border border-[#DFD6C5] bg-white text-sm text-slate-700 hover:bg-slate-50",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "submit",
                disabled: busyKey === "save",
                className: "min-h-[40px] px-5 rounded-xl bg-[#14243A] text-[#D5B477] text-sm font-bold hover:bg-[#1E3454] disabled:opacity-50",
                children: busyKey === "save" ? "Saving..." : editingId ? "Save Changes" : "Save Fund Entry"
              }
            )
          ] })
        ]
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative flex-1 min-w-[240px]", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search by title, banquet, owner, or category...",
            className: "w-full h-10 pl-10 pr-3 rounded-xl border border-[#DFD6C5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: directionFilter,
          onChange: (e) => setDirectionFilter(e.target.value),
          className: "h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-sm",
          children: [
            /* @__PURE__ */ jsx("option", { value: "all", children: "All Types" }),
            /* @__PURE__ */ jsx("option", { value: "inflow", children: "Inflows Only" }),
            /* @__PURE__ */ jsx("option", { value: "outflow", children: "Outflows Only" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: statusFilter,
          onChange: (e) => setStatusFilter(e.target.value),
          className: "h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-sm",
          children: [
            /* @__PURE__ */ jsx("option", { value: "all", children: "All Statuses" }),
            /* @__PURE__ */ jsx("option", { value: "paid", children: "Paid" }),
            /* @__PURE__ */ jsx("option", { value: "pending", children: "Pending" }),
            /* @__PURE__ */ jsx("option", { value: "refunded", children: "Refunded" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("section", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: loading ? /* @__PURE__ */ jsx("div", { className: "p-8 text-sm text-slate-500 text-center", children: "Loading funda ledger..." }) : filteredEntries.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "p-10 text-center space-y-2.5", children: [
      /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#F6EFE1] text-[#8C6A2B] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(Wallet, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: "No fund entries found" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Click “Add Fund Entry” to record owner registration fees, booking commissions, or platform expenses." })
    ] }) : /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-sm", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-[#FAF7F1] border-b border-[#E7DFD1] text-xs font-semibold text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Entry" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Category" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Method" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Amount" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-[#F0EAE0]", children: filteredEntries.map((entry) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-[#FAF7F1]/70", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap", children: entry.entryDate }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 min-w-[200px]", children: [
          /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A]", children: entry.title }),
          (entry.venueName || entry.ownerName) && /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: [entry.venueName, entry.ownerName].filter(Boolean).join(" · ") }),
          entry.note && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-400 truncate max-w-xs", children: entry.note })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-xs text-slate-700 whitespace-nowrap", children: FUNDA_CATEGORY_LABEL[entry.category] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-xs text-slate-600 whitespace-nowrap", children: PAYMENT_METHOD_LABEL[entry.paymentMethod] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right font-mono font-semibold whitespace-nowrap", children: /* @__PURE__ */ jsxs(
          "span",
          {
            className: `inline-flex items-center gap-1 ${entry.direction === "inflow" ? "text-emerald-700" : "text-rose-700"}`,
            children: [
              entry.direction === "inflow" ? /* @__PURE__ */ jsx(ArrowDownLeft, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ jsx(ArrowUpRight, { className: "w-3.5 h-3.5" }),
              entry.direction === "inflow" ? "+" : "-",
              formatCurrency(entry.amount)
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 whitespace-nowrap", children: /* @__PURE__ */ jsx(
          "span",
          {
            className: `text-[11px] font-semibold px-2 py-0.5 rounded-md border capitalize ${STATUS_STYLE[entry.status]}`,
            children: entry.status
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 whitespace-nowrap", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [
          entry.status === "pending" && /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              disabled: busyKey === `paid_${entry.id}`,
              onClick: () => void handleMarkPaid(entry),
              className: "h-8 px-2.5 rounded-lg bg-[#14243A] text-[#D5B477] text-[11px] font-semibold hover:bg-[#1E3454] inline-flex items-center gap-1 disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3 h-3" }),
                "Mark Paid"
              ]
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => openEdit(entry),
              className: "h-8 px-2.5 rounded-lg border border-[#DFD6C5] bg-white text-xs text-[#14243A] hover:bg-[#F8F5EF]",
              "aria-label": `Edit ${entry.title}`,
              children: /* @__PURE__ */ jsx(Pencil, { className: "w-3.5 h-3.5" })
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: busyKey === `del_${entry.id}`,
              onClick: () => void handleDelete(entry),
              className: "h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700 hover:bg-rose-100 disabled:opacity-50",
              "aria-label": `Delete ${entry.title}`,
              children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" })
            }
          )
        ] }) })
      ] }, entry.id)) })
    ] }) }) })
  ] });
}
export {
  ManageFundaSection
};
