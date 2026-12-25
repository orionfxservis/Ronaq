import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  ImagePlus,
  Plus,
  Send,
  Trash2,
  Upload,
  UtensilsCrossed,
  XCircle
} from "lucide-react";
import { CATERER_GALLERY_PRESETS, CATERING_CATEGORIES, CATERING_CATEGORY_LABEL } from "../data/caterers.js";
import { createCatererPost, deleteCatererPost } from "../lib/catererService.js";
import { compressImageFile, readPdfAsDataUrl } from "./CatererForm.js";
import { VenueImage } from "./VenueImage.js";

function StatusBadge({ status }) {
  if (status === "approved") {
    return /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200", children: [
      /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3 h-3" }),
      "Approved & Live"
    ] });
  }
  if (status === "rejected") {
    return /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200", children: [
      /* @__PURE__ */ jsx(XCircle, { className: "w-3 h-3" }),
      "Rejected"
    ] });
  }
  return /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200", children: [
    /* @__PURE__ */ jsx(Clock, { className: "w-3 h-3" }),
    "Pending Admin Approval"
  ] });
}

function CatererDashboard({
  user,
  myCaterers,
  myPosts,
  onSignIn,
  onRegisterCaterer,
  onRefreshCaterers
}) {
  const [selectedCatererId, setSelectedCatererId] = useState("");
  const [showPostForm, setShowPostForm] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("wedding_catering");
  const [priceLabel, setPriceLabel] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState(CATERER_GALLERY_PRESETS[0].url);
  const [menuPdfName, setMenuPdfName] = useState("");
  const [menuPdfDataUrl, setMenuPdfDataUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const activeCaterer =
    myCaterers.find((c) => c.id === selectedCatererId) || myCaterers[0] || null;

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch {
      setNotice("Could not process that image.");
    } finally {
      e.target.value = "";
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readPdfAsDataUrl(file);
      setMenuPdfName(file.name);
      setMenuPdfDataUrl(dataUrl);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not attach PDF.");
    } finally {
      e.target.value = "";
    }
  };

  if (!user) {
    return /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-4", children: [
      /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Caterer Dashboard" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Sign in with Google to view your catering business profile, publish menu posts, track Admin approval status, and manage listings from your phone." })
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
    ] });
  }

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!activeCaterer || !user?.uid) {
      setNotice("Please sign in with Google before publishing a post.");
      return;
    }
    if (!title.trim() || !description.trim()) {
      setNotice("Please fill in post title and description.");
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      await createCatererPost(user.uid, activeCaterer, {
        title: title.trim(),
        category,
        priceLabel: priceLabel.trim(),
        description: description.trim(),
        imageUrl,
        menuPdfName,
        menuPdfDataUrl
      });
      setTitle("");
      setPriceLabel("");
      setDescription("");
      setMenuPdfName("");
      setMenuPdfDataUrl("");
      setShowPostForm(false);
      setNotice("Post submitted! It will appear on Mobile Caterers after Admin approval.");
      await onRefreshCaterers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not submit post right now.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await deleteCatererPost(postId);
      await onRefreshCaterers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not delete post right now.");
    }
  };

  if (myCaterers.length === 0) {
    return /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-3", children: [
      /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-[#14243A]", children: "No Catering Account Registered Yet" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Register your catering company with packages and PDF menus. After Admin approval, your account and menu posts will display live to mobile customers." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: onRegisterCaterer,
          className: "h-11 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold inline-flex items-center gap-1.5",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4" }),
            "Register as Caterer"
          ]
        }
      )
    ] });
  }

  return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    notice && /* @__PURE__ */ jsx("div", { className: "rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-900", children: notice }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "My Catering Business" }),
        /* @__PURE__ */ jsxs("button", { type: "button", onClick: onRegisterCaterer, className: "text-xs font-bold text-[#8C6A2B] inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
          "Add Another"
        ] })
      ] }),
      myCaterers.length > 1 && /* @__PURE__ */ jsx("select", { value: activeCaterer?.id || "", onChange: (e) => setSelectedCatererId(e.target.value), className: "w-full h-10 px-3 rounded-xl border border-[#E7DFD1] text-xs font-semibold text-[#14243A]", children: myCaterers.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.businessName }, c.id)) }),
      activeCaterer && /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-2", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
          /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm font-bold text-[#14243A] truncate", children: activeCaterer.businessName }),
            /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500", children: [
              CATERING_CATEGORY_LABEL[activeCaterer.cateringType] || activeCaterer.cateringType,
              " · ",
              activeCaterer.serviceAreas
            ] })
          ] }),
          /* @__PURE__ */ jsx(StatusBadge, { status: activeCaterer.approvalStatus })
        ] }),
        activeCaterer.approvalStatus === "pending" && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2", children: "Awaiting Ronaq Admin verification. You can already draft posts — both your account and posts go live once approved." }),
        activeCaterer.approvalStatus === "rejected" && activeCaterer.rejectionReason && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2", children: [
          "Admin note: ",
          activeCaterer.rejectionReason
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "My Catering Posts & Offers" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Every post displays on Mobile after Admin approval." })
        ] }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setShowPostForm((v) => !v),
            className: "h-9 px-3 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold inline-flex items-center gap-1 shrink-0",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
              showPostForm ? "Close" : "New Post"
            ]
          }
        )
      ] }),
      showPostForm && /* @__PURE__ */ jsxs("form", { onSubmit: handleCreatePost, className: "p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-3", children: [
        /* @__PURE__ */ jsx("input", { type: "text", required: true, value: title, onChange: (e) => setTitle(e.target.value), placeholder: "Post Title (e.g. Winter Walima Special Menu)", className: "w-full h-10 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs" }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("select", { value: category, onChange: (e) => setCategory(e.target.value), className: "h-10 px-2.5 rounded-xl border border-[#E7DFD1] bg-white text-xs", children: CATERING_CATEGORIES.map((c) => /* @__PURE__ */ jsx("option", { value: c.value, children: c.label }, c.value)) }),
          /* @__PURE__ */ jsx("input", { type: "text", value: priceLabel, onChange: (e) => setPriceLabel(e.target.value), placeholder: "Price tag (e.g. PKR 2,400/head)", className: "h-10 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs" })
        ] }),
        /* @__PURE__ */ jsx("textarea", { rows: 3, required: true, value: description, onChange: (e) => setDescription(e.target.value), placeholder: "Describe your catering offer, live stations, or seasonal menu...", className: "w-full p-3 rounded-xl border border-[#E7DFD1] bg-white text-xs" }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs("label", { className: "h-9 px-3 rounded-xl bg-white border border-[#E7DFD1] text-[11px] font-semibold text-[#14243A] inline-flex items-center gap-1.5 cursor-pointer", children: [
            /* @__PURE__ */ jsx(ImagePlus, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
            "Photo",
            /* @__PURE__ */ jsx("input", { type: "file", accept: "image/*", onChange: handlePhotoUpload, className: "sr-only" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "h-9 px-3 rounded-xl bg-white border border-[#E7DFD1] text-[11px] font-semibold text-[#14243A] inline-flex items-center gap-1.5 cursor-pointer", children: [
            /* @__PURE__ */ jsx(Upload, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
            menuPdfName ? menuPdfName : "Attach PDF Menu",
            /* @__PURE__ */ jsx("input", { type: "file", accept: "application/pdf,.pdf", onChange: handlePdfUpload, className: "sr-only" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("button", { type: "submit", disabled: saving, className: "w-full h-10 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold inline-flex items-center justify-center gap-1.5", children: [
          /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
          saving ? "Submitting..." : "Submit Post for Admin Approval"
        ] })
      ] }),
      myPosts.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 text-center py-4", children: "No posts submitted yet. Tap “New Post” to publish a catering package or seasonal offer." }) : /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: myPosts.map((post) => /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl border border-[#E7DFD1] bg-[#FAF7F2] flex items-start gap-3", children: [
        /* @__PURE__ */ jsx(VenueImage, { src: post.imageUrl, alt: post.title, className: "w-14 h-14 rounded-lg object-cover shrink-0 border border-[#E7DFD1]" }),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-[#14243A] leading-snug", children: post.title }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void handleDeletePost(post.id), "aria-label": "Delete post", className: "text-slate-400 hover:text-rose-600 p-0.5 shrink-0", children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(StatusBadge, { status: post.approvalStatus }),
            post.menuPdfName && /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#14243A]", children: [
              /* @__PURE__ */ jsx(FileText, { className: "w-3 h-3 text-[#8C6A2B]" }),
              "PDF"
            ] })
          ] }),
          post.approvalStatus === "rejected" && post.rejectionReason && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-rose-700", children: [
            "Reason: ",
            post.rejectionReason
          ] })
        ] })
      ] }, post.id)) })
    ] })
  ] });
}

export {
  CatererDashboard
};
