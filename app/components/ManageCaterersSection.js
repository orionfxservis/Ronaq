import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
  XCircle
} from "lucide-react";
import {
  CATERING_CATEGORY_LABEL,
  SERVICE_MODE_LABEL,
  STAFF_AVAILABILITY_LABEL
} from "../data/caterers.js";
import {
  createCatererRegistration,
  deleteCatererPost,
  deleteCatererRecord,
  moderateCaterer,
  moderateCatererPost
} from "../lib/catererService.js";
import { formatCurrency } from "../lib/dateUtils.js";
import { CatererForm } from "./CatererForm.js";
import { VenueImage } from "./VenueImage.js";

function VerificationPill({ status }) {
  if (status === "approved") {
    return /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap", children: [
      /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3 h-3" }),
      "Approved"
    ] });
  }
  if (status === "rejected") {
    return /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap", children: [
      /* @__PURE__ */ jsx(XCircle, { className: "w-3 h-3" }),
      "Rejected"
    ] });
  }
  return /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 whitespace-nowrap", children: [
    /* @__PURE__ */ jsx(Clock, { className: "w-3 h-3" }),
    "Pending"
  ] });
}

function ManageCaterersSection({
  user,
  caterers,
  posts,
  loading,
  onRefresh,
  onToast
}) {
  const [tab, setTab] = useState("registrations");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [inspectCaterer, setInspectCaterer] = useState(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState("");

  const pendingCaterers = useMemo(() => caterers.filter((c) => c.approvalStatus === "pending"), [caterers]);
  const approvedCaterers = useMemo(() => caterers.filter((c) => c.approvalStatus === "approved"), [caterers]);
  const pendingPosts = useMemo(() => posts.filter((p) => p.approvalStatus === "pending"), [posts]);
  const approvedPosts = useMemo(() => posts.filter((p) => p.approvalStatus === "approved"), [posts]);

  const catererMap = useMemo(() => new Map(caterers.map((c) => [c.id, c])), [caterers]);

  const filteredCaterers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return caterers.filter((c) => {
      if (statusFilter !== "all" && c.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        c.businessName.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q) ||
        c.serviceAreas.toLowerCase().includes(q) ||
        c.businessAddress.toLowerCase().includes(q) ||
        c.businessPhone.toLowerCase().includes(q) ||
        c.ownerMobile.toLowerCase().includes(q)
      );
    });
  }, [caterers, statusFilter, search]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== "all" && p.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.catererName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [posts, statusFilter, search]);

  const handleModerateCaterer = async (caterer, nextStatus) => {
    let reason = "";
    if (nextStatus === "rejected") {
      const prompted = window.prompt("Optional rejection reason for caterer:", caterer.rejectionReason || "");
      if (prompted === null) return;
      reason = prompted;
    }
    setBusyId(caterer.id);
    try {
      await moderateCaterer(caterer.id, nextStatus, reason);
      if (inspectCaterer?.id === caterer.id) {
        setInspectCaterer({ ...caterer, approvalStatus: nextStatus, rejectionReason: reason });
      }
      await onRefresh();
      onToast?.(
        nextStatus === "approved"
          ? `${caterer.businessName} approved — now visible on Mobile Caterers.`
          : `${caterer.businessName} marked as ${nextStatus}.`
      );
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteCaterer = async (caterer) => {
    if (!window.confirm(`Delete caterer "${caterer.businessName}" and its posts?`)) return;
    setBusyId(caterer.id);
    try {
      await deleteCatererRecord(caterer.id);
      if (inspectCaterer?.id === caterer.id) setInspectCaterer(null);
      await onRefresh();
      onToast?.(`Deleted ${caterer.businessName}.`);
    } finally {
      setBusyId("");
    }
  };

  const handleModeratePost = async (post, nextStatus) => {
    let reason = "";
    if (nextStatus === "rejected") {
      const prompted = window.prompt("Optional rejection reason for post:", post.rejectionReason || "");
      if (prompted === null) return;
      reason = prompted;
    }
    setBusyId(post.id);
    try {
      await moderateCatererPost(post.id, nextStatus, reason);
      await onRefresh();
      onToast?.(
        nextStatus === "approved"
          ? `Post "${post.title}" approved for Mobile display.`
          : `Post "${post.title}" marked as ${nextStatus}.`
      );
    } finally {
      setBusyId("");
    }
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm(`Delete post "${post.title}"?`)) return;
    setBusyId(post.id);
    try {
      await deleteCatererPost(post.id);
      await onRefresh();
      onToast?.(`Deleted post "${post.title}".`);
    } finally {
      setBusyId("");
    }
  };

  if (creating) {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-4 max-w-3xl", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Add Verified Caterer" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600", children: "Same registration fields as Mobile Caterer registration." })
        ] }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setCreating(false), className: "h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-xs font-semibold text-[#14243A]", children: "Back to Manage Caterers" })
      ] }),
      /* @__PURE__ */ jsx(
        CatererForm,
        {
          isAdmin: true,
          defaultOwnerName: user?.displayName || "Ronaq Admin",
          onCancel: () => setCreating(false),
          onSubmit: async (data) => {
            if (!user?.uid) {
              throw new Error("Please sign in to the Admin Panel before adding a caterer.");
            }
            await createCatererRegistration(user.uid, data, true);
            setCreating(false);
            await onRefresh();
            onToast?.(`${data.businessName} added and approved live on Mobile.`);
          }
        }
      )
    ] });
  }

  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("h1", { className: "font-display text-2xl font-semibold text-[#14243A] flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-6 h-6 text-[#8C6A2B]" }),
          "Manage Caterers"
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-0.5", children: "Review and approve caterer registrations and caterer menu posts. Only approved caterers & approved posts display on Mobile." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => void onRefresh(),
            className: "h-10 px-3.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-semibold text-[#14243A] hover:bg-[#FAF7F2] inline-flex items-center gap-1.5",
            children: [
              /* @__PURE__ */ jsx(RefreshCw, { className: `w-3.5 h-3.5 ${loading ? "animate-spin" : ""}` }),
              "Refresh"
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setCreating(true),
            className: "h-10 px-4 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4" }),
              "Add Caterer"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Pending Caterers" }),
        /* @__PURE__ */ jsx("p", { className: "text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1", children: pendingCaterers.length })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Approved Caterers" }),
        /* @__PURE__ */ jsx("p", { className: "text-2xl font-bold font-mono tabular-nums text-emerald-800 mt-1", children: approvedCaterers.length })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Pending Caterer Posts" }),
        /* @__PURE__ */ jsx("p", { className: "text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1", children: pendingPosts.length })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Approved Live Posts" }),
        /* @__PURE__ */ jsx("p", { className: "text-2xl font-bold font-mono tabular-nums text-[#14243A] mt-1", children: approvedPosts.length })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "inline-flex rounded-xl bg-white border border-[#E7DFD1] p-1 gap-1", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setTab("registrations"),
            className: `px-4 py-2 rounded-lg text-xs font-bold transition-colors ${tab === "registrations" ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
            children: [
              "Caterer Registrations (",
              caterers.length,
              ")",
              pendingCaterers.length > 0 && /* @__PURE__ */ jsxs("span", { className: "ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-[#14243A] text-[10px]", children: [
                pendingCaterers.length,
                " new"
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setTab("posts"),
            className: `px-4 py-2 rounded-lg text-xs font-bold transition-colors ${tab === "posts" ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
            children: [
              "Caterer Posts (",
              posts.length,
              ")",
              pendingPosts.length > 0 && /* @__PURE__ */ jsxs("span", { className: "ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-[#14243A] text-[10px]", children: [
                pendingPosts.length,
                " new"
              ] })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }),
          /* @__PURE__ */ jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Search caterer, city, phone...", className: "h-9 pl-8 pr-3 rounded-xl border border-[#E7DFD1] bg-white text-xs w-56" })
        ] }),
        /* @__PURE__ */ jsxs("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), className: "h-9 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs font-semibold text-[#14243A]", children: [
          /* @__PURE__ */ jsx("option", { value: "all", children: "All Status" }),
          /* @__PURE__ */ jsx("option", { value: "pending", children: "Pending" }),
          /* @__PURE__ */ jsx("option", { value: "approved", children: "Approved" }),
          /* @__PURE__ */ jsx("option", { value: "rejected", children: "Rejected" })
        ] })
      ] })
    ] }),
    tab === "registrations" ? /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: filteredCaterers.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-8 text-center text-sm text-slate-500", children: "No caterer registrations match this filter." }) : /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs min-w-[1180px]", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[10px] font-bold uppercase tracking-wider text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Catering Business & Type" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Owner & Mobile" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Business & Manager Contact" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Address & Service Areas" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Cuisines & Min Guests" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Price / Packages & PDF" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Staff & Delivery / On-Site" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3", children: "Verification" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-3 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: filteredCaterers.map((c) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-[#FAF7F2]/60 align-top", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-3", children: /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2.5", children: [
          /* @__PURE__ */ jsx(VenueImage, { src: c.gallery?.[0] || "", alt: c.businessName, className: "w-11 h-11 rounded-lg object-cover border border-[#E7DFD1] shrink-0" }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A]", children: c.businessName }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#8C6A2B] font-semibold", children: CATERING_CATEGORY_LABEL[c.cateringType] || c.cateringType }),
            /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-400", children: [
              (c.gallery || []).length,
              " food photos"
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3", children: [
          /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: c.ownerName }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-mono text-slate-600", children: c.ownerMobile })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3", children: [
          /* @__PURE__ */ jsx("p", { className: "font-mono text-slate-800", children: c.businessPhone }),
          c.managerName || c.managerMobile ? /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mt-0.5", children: [
            "Mgr: ",
            c.managerName || "—",
            c.managerMobile ? ` (${c.managerMobile})` : ""
          ] }) : /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-400", children: "No manager listed" })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3 max-w-[200px]", children: [
          /* @__PURE__ */ jsx("p", { className: "text-slate-800 font-medium", children: c.serviceAreas }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 line-clamp-2 mt-0.5", children: c.businessAddress })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3 max-w-[170px]", children: [
          /* @__PURE__ */ jsx("p", { className: "text-slate-800 line-clamp-2", children: (c.cuisineTypes || []).join(", ") }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-semibold text-[#14243A] mt-0.5 tabular-nums", children: [
            "Min: ",
            c.minGuests,
            " guests"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3", children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A] font-mono tabular-nums", children: c.perPersonPrice ? `${formatCurrency(c.perPersonPrice)}/head` : "Custom Quote" }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
            (c.menuPackages || []).length,
            " package(s)"
          ] }),
          c.menuPdfDataUrl && /* @__PURE__ */ jsxs("a", { href: c.menuPdfDataUrl, download: c.menuPdfName || "Menu.pdf", className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#8C6A2B] underline mt-0.5", children: [
            /* @__PURE__ */ jsx(FileText, { className: "w-3 h-3" }),
            "PDF Menu"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-slate-800", children: STAFF_AVAILABILITY_LABEL[c.staffAvailable] || c.staffAvailable }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: SERVICE_MODE_LABEL[c.serviceMode] || c.serviceMode })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-3", children: [
          /* @__PURE__ */ jsx(VerificationPill, { status: c.approvalStatus }),
          c.rejectionReason && /* @__PURE__ */ jsx("p", { className: "text-[10px] text-rose-700 mt-1 max-w-[130px]", children: c.rejectionReason })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-3 text-right whitespace-nowrap", children: /* @__PURE__ */ jsxs("div", { className: "inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setInspectCaterer(c), title: "View all fields", className: "p-1.5 rounded-lg border border-[#E7DFD1] text-[#14243A] hover:bg-[#F8F5EF]", children: /* @__PURE__ */ jsx(Eye, { className: "w-3.5 h-3.5" }) }),
          c.approvalStatus !== "approved" && /* @__PURE__ */ jsx("button", { type: "button", disabled: busyId === c.id, onClick: () => void handleModerateCaterer(c, "approved"), className: "px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold", children: "Approve" }),
          c.approvalStatus !== "rejected" && /* @__PURE__ */ jsx("button", { type: "button", disabled: busyId === c.id, onClick: () => void handleModerateCaterer(c, "rejected"), className: "px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold", children: "Reject" }),
          /* @__PURE__ */ jsx("button", { type: "button", disabled: busyId === c.id, onClick: () => void handleDeleteCaterer(c), title: "Delete caterer", className: "p-1.5 rounded-lg text-slate-400 hover:text-rose-700", children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }) })
        ] }) })
      ] }, c.id)) })
    ] }) }) }) : /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: filteredPosts.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-8 text-center text-sm text-slate-500", children: "No caterer posts match this filter." }) : /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs min-w-[900px]", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[10px] font-bold uppercase tracking-wider text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Post & Photo" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Caterer Account" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Category & Price" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Description & PDF" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: filteredPosts.map((post) => {
        const parent = catererMap.get(post.catererId);
        return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-[#FAF7F2]/60 align-top", children: [
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2.5", children: [
            /* @__PURE__ */ jsx(VenueImage, { src: post.imageUrl, alt: post.title, className: "w-12 h-12 rounded-lg object-cover border border-[#E7DFD1] shrink-0" }),
            /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A] max-w-[200px]", children: post.title })
          ] }) }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: post.catererName }),
            parent && parent.approvalStatus !== "approved" && /* @__PURE__ */ jsx("p", { className: "text-[10px] text-amber-800 font-semibold mt-0.5", children: "Account not yet approved" })
          ] }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx("p", { className: "font-medium text-[#8C6A2B]", children: CATERING_CATEGORY_LABEL[post.category] || post.category }),
            post.priceLabel && /* @__PURE__ */ jsx("p", { className: "text-[11px] font-mono font-bold text-[#14243A] mt-0.5", children: post.priceLabel })
          ] }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 max-w-[260px]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-600 line-clamp-3", children: post.description }),
            post.menuPdfDataUrl && /* @__PURE__ */ jsxs("a", { href: post.menuPdfDataUrl, download: post.menuPdfName || "Offer_Menu.pdf", className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#14243A] underline mt-1", children: [
              /* @__PURE__ */ jsx(Download, { className: "w-3 h-3 text-[#8C6A2B]" }),
              post.menuPdfName || "Download PDF Menu"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx(VerificationPill, { status: post.approvalStatus }),
            post.rejectionReason && /* @__PURE__ */ jsx("p", { className: "text-[10px] text-rose-700 mt-1", children: post.rejectionReason })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right whitespace-nowrap", children: /* @__PURE__ */ jsxs("div", { className: "inline-flex items-center gap-1", children: [
            post.approvalStatus !== "approved" && /* @__PURE__ */ jsx("button", { type: "button", disabled: busyId === post.id, onClick: () => void handleModeratePost(post, "approved"), className: "px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold", children: "Approve" }),
            post.approvalStatus !== "rejected" && /* @__PURE__ */ jsx("button", { type: "button", disabled: busyId === post.id, onClick: () => void handleModeratePost(post, "rejected"), className: "px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold", children: "Reject" }),
            /* @__PURE__ */ jsx("button", { type: "button", disabled: busyId === post.id, onClick: () => void handleDeletePost(post), title: "Delete post", className: "p-1.5 rounded-lg text-slate-400 hover:text-rose-700", children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }) })
          ] }) })
        ] }, post.id);
      }) })
    ] }) }) }),
    inspectCaterer && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-[#0D192B]/70 flex items-center justify-center p-4", role: "dialog", "aria-modal": "true", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl border border-[#E7DFD1] flex flex-col overflow-hidden shadow-2xl", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 bg-[#14243A] text-white flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold", children: inspectCaterer.businessName }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-[#D5B477]", children: CATERING_CATEGORY_LABEL[inspectCaterer.cateringType] || inspectCaterer.cateringType })
        ] }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setInspectCaterer(null), className: "w-9 h-9 rounded-full bg-white/10 flex items-center justify-center", children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-5 space-y-4 text-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Owner Name & Mobile" }),
            /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A] mt-0.5", children: inspectCaterer.ownerName }),
            /* @__PURE__ */ jsx("p", { className: "font-mono text-slate-700", children: inspectCaterer.ownerMobile })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Business & Manager Contact" }),
            /* @__PURE__ */ jsx("p", { className: "font-mono font-bold text-[#14243A] mt-0.5", children: inspectCaterer.businessPhone }),
            /* @__PURE__ */ jsx("p", { className: "text-slate-600", children: inspectCaterer.managerName ? `${inspectCaterer.managerName} (${inspectCaterer.managerMobile || "—"})` : "No manager provided" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Business Address" }),
            /* @__PURE__ */ jsx("p", { className: "font-medium text-[#14243A] mt-0.5", children: inspectCaterer.businessAddress })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Service Areas / Cities" }),
            /* @__PURE__ */ jsx("p", { className: "font-medium text-[#14243A] mt-0.5", children: inspectCaterer.serviceAreas })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Minimum Guests & Per Person Price" }),
            /* @__PURE__ */ jsxs("p", { className: "font-bold text-[#14243A] mt-0.5", children: [
              inspectCaterer.minGuests,
              " guests · ",
              inspectCaterer.perPersonPrice ? `${formatCurrency(inspectCaterer.perPersonPrice)}/head` : "Custom Quote"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Staff & Service Mode" }),
            /* @__PURE__ */ jsx("p", { className: "font-medium text-[#14243A] mt-0.5", children: STAFF_AVAILABILITY_LABEL[inspectCaterer.staffAvailable] || inspectCaterer.staffAvailable }),
            /* @__PURE__ */ jsx("p", { className: "text-slate-600", children: SERVICE_MODE_LABEL[inspectCaterer.serviceMode] || inspectCaterer.serviceMode })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A] mb-1.5", children: "Cuisine Types" }),
          /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: (inspectCaterer.cuisineTypes || []).map((c) => /* @__PURE__ */ jsx("span", { className: "px-2.5 py-1 rounded-full bg-[#F6EFE1] text-[#14243A] font-semibold", children: c }, c)) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A]", children: "Menu & Food Packages" }),
          (inspectCaterer.menuPackages || []).map((pkg, i) => /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl border border-[#E7DFD1] bg-[#FAF7F2]", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between font-bold text-[#14243A]", children: [
              /* @__PURE__ */ jsx("span", { children: pkg.name }),
              pkg.pricePerPerson && /* @__PURE__ */ jsxs("span", { className: "text-[#8C6A2B]", children: [
                formatCurrency(Number(pkg.pricePerPerson)),
                "/head"
              ] })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-slate-600 mt-1", children: pkg.items })
          ] }, i))
        ] }),
        inspectCaterer.menuPdfDataUrl && /* @__PURE__ */ jsxs("a", { href: inspectCaterer.menuPdfDataUrl, download: inspectCaterer.menuPdfName || "Caterer_Menu.pdf", className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14243A] text-[#D5B477] font-bold", children: [
          /* @__PURE__ */ jsx(Download, { className: "w-4 h-4" }),
          "Download Uploaded PDF Menu (",
          inspectCaterer.menuPdfName || "PDF",
          ")"
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A] mb-1.5", children: "Food Gallery" }),
          /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 gap-2", children: (inspectCaterer.gallery || []).map((img, i) => /* @__PURE__ */ jsx(VenueImage, { src: img, alt: `Food ${i + 1}`, className: "aspect-[4/3] w-full rounded-xl object-cover border border-[#E7DFD1]" }, i)) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-3.5 border-t border-[#E7DFD1] bg-[#FAF7F2] flex items-center justify-between", children: [
        /* @__PURE__ */ jsx(VerificationPill, { status: inspectCaterer.approvalStatus }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          inspectCaterer.approvalStatus !== "approved" && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void handleModerateCaterer(inspectCaterer, "approved"), className: "h-9 px-4 rounded-xl bg-emerald-700 text-white text-xs font-bold", children: "Approve Caterer" }),
          inspectCaterer.approvalStatus !== "rejected" && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void handleModerateCaterer(inspectCaterer, "rejected"), className: "h-9 px-4 rounded-xl bg-rose-600 text-white text-xs font-bold", children: "Reject" }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setInspectCaterer(null), className: "h-9 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold", children: "Close" })
        ] })
      ] })
    ] }) })
  ] });
}

export {
  ManageCaterersSection
};
