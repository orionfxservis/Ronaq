import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import {
  ChevronRight,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X
} from "lucide-react";
import { CATEGORY_LABEL, VENUE_CATEGORIES } from "../data/showcase.js";
import {
  deleteBanner,
  saveBanner,
  seedDefaultBanners,
  toggleBannerActive
} from "../lib/firestoreService.js";
import { VenueImage } from "./VenueImage.js";
const PRESET_BANNER_IMAGES = [
  {
    label: "Shade Pavilion Hero",
    url: "./assets/images/hero_shade_pavilion_1797700079671.jpg"
  },
  {
    label: "Ivory Canopy",
    url: "./assets/images/venue_ivory_canopy_1797700079614.jpg"
  },
  {
    label: "Emerald Courtyard",
    url: "./assets/images/venue_emerald_courtyard_1797700080907.jpg"
  },
  {
    label: "Crystal Grand Ballroom",
    url: "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg"
  },
  {
    label: "Royal Marquee",
    url: "./assets/images/venue_royal_marquee_1797700083910.jpg"
  },
  {
    label: "Terrace Veranda",
    url: "./assets/images/venue_terrace_veranda_1797700084984.jpg"
  },
  {
    label: "Grand Glass Pavilion",
    url: "./assets/images/landing_hero_banquet_1_1797755534418.jpg"
  },
  {
    label: "Garden Canopy Marquee",
    url: "./assets/images/landing_hero_marquee_2_1797755534608.jpg"
  },
  {
    label: "Crystal Gala Ballroom",
    url: "./assets/images/landing_hero_ballroom_3_1797755535703.jpg"
  },
  {
    label: "Sandstone Courtyard",
    url: "./assets/images/landing_hero_courtyard_4_1797755534717.jpg"
  }
];
const DEFAULT_BANNER_SEED = [
  {
    kicker: "Signature Collection",
    title: "Grand Wedding Banquets",
    subtitle: "Day & Night Halls · Up to 1,200 Guests",
    ctaLabel: "Explore Halls",
    imageUrl: "./assets/images/hero_shade_pavilion_1797700079671.jpg",
    targetType: "category",
    targetValue: "wedding_banquet",
    sortOrder: 0,
    active: true
  },
  {
    kicker: "2026 – 2027 Calendar",
    title: "Book Peak Season Dates Early",
    subtitle: "Live availability across Dec 2026 & all 2027",
    ctaLabel: "View Schedule",
    imageUrl: "./assets/images/venue_ivory_canopy_1797700079614.jpg",
    targetType: "screen",
    targetValue: "calendar",
    sortOrder: 1,
    active: true
  },
  {
    kicker: "Outdoor Shade Venues",
    title: "Garden Marquees & Lawns",
    subtitle: "Architectural canopies & bespoke catering",
    ctaLabel: "Browse Marquees",
    imageUrl: "./assets/images/venue_emerald_courtyard_1797700080907.jpg",
    targetType: "category",
    targetValue: "marquee",
    sortOrder: 2,
    active: true
  },
  {
    kicker: "Luxury Receptions",
    title: "Crystal Marriage Halls",
    subtitle: "Central AC · Valet Parking · Bridal Suites",
    ctaLabel: "View Venues",
    imageUrl: "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg",
    targetType: "category",
    targetValue: "marriage_hall",
    sortOrder: 3,
    active: true
  },
  {
    kicker: "For Venue Owners",
    title: "List Your Banquet on Ronaq (رونق)",
    subtitle: "Receive verified inquiries & manage shifts",
    ctaLabel: "Register Free",
    imageUrl: "./assets/images/venue_royal_marquee_1797700083910.jpg",
    targetType: "screen",
    targetValue: "register",
    sortOrder: 4,
    active: true
  }
];
const EMPTY_FORM = {
  kicker: "Featured",
  title: "",
  subtitle: "",
  ctaLabel: "Explore",
  imageUrl: PRESET_BANNER_IMAGES[0].url,
  targetType: "category",
  targetValue: "wedding_banquet",
  sortOrder: 0,
  active: true
};
function ManageBannersSection({
  banners,
  loading,
  onRefresh,
  onToast
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busyKey, setBusyKey] = useState(null);
  const activeCount = useMemo(() => banners.filter((b) => b.active).length, [banners]);
  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sortOrder: banners.length
    });
    setFormOpen(true);
  };
  const openEdit = (banner) => {
    setEditingId(banner.id);
    setForm({
      kicker: banner.kicker,
      title: banner.title,
      subtitle: banner.subtitle,
      ctaLabel: banner.ctaLabel,
      imageUrl: banner.imageUrl,
      targetType: banner.targetType,
      targetValue: banner.targetValue,
      sortOrder: banner.sortOrder,
      active: banner.active
    });
    setFormOpen(true);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      onToast("err", "Banner title must be at least 2 characters.");
      return;
    }
    if (form.ctaLabel.trim().length < 2) {
      onToast("err", "Button label must be at least 2 characters.");
      return;
    }
    if (form.imageUrl.trim().length < 5) {
      onToast("err", "Please select a banner image or provide a valid image URL.");
      return;
    }
    setBusyKey("save");
    try {
      await saveBanner(form, editingId || void 0);
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      onToast("ok", editingId ? "Banner updated." : "New mobile banner published.");
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not save banner.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleToggle = async (banner) => {
    setBusyKey(`tog_${banner.id}`);
    try {
      await toggleBannerActive(banner.id, !banner.active);
      await onRefresh();
      onToast("ok", !banner.active ? `"${banner.title}" is now live.` : `"${banner.title}" hidden.`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not update banner visibility.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleDelete = async (banner) => {
    setBusyKey(`del_${banner.id}`);
    try {
      await deleteBanner(banner.id);
      await onRefresh();
      onToast("ok", `Deleted banner "${banner.title}".`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not delete banner.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleSeedDefaults = async () => {
    setBusyKey("seed");
    try {
      await seedDefaultBanners(DEFAULT_BANNER_SEED);
      await onRefresh();
      onToast("ok", "Loaded 5 default promotional banners.");
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Could not load default banners.");
    } finally {
      setBusyKey(null);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Manage Banners" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Control the promotional banners displayed in the Ronaq mobile app carousel." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5", children: [
        banners.length === 0 && /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            disabled: busyKey === "seed",
            onClick: () => void handleSeedDefaults(),
            className: "min-h-[40px] px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-sm font-medium hover:bg-[#F8F5EF] inline-flex items-center gap-1.5 disabled:opacity-50",
            children: [
              /* @__PURE__ */ jsx(Sparkles, { className: "w-4 h-4 text-[#8C6A2B]" }),
              busyKey === "seed" ? "Loading..." : "Load 5 Default Banners"
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: openCreate,
            className: "min-h-[40px] px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5 shadow-xs",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4" }),
              "Add Banner"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 bg-white border border-[#E7DFD1] rounded-2xl divide-x divide-[#F0EAE0]", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Total Banners" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-3xl font-bold font-mono tabular-nums text-[#14243A]", children: banners.length })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Active on Mobile App" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-3xl font-bold font-mono tabular-nums text-emerald-700", children: activeCount })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Hidden / Draft" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-3xl font-bold font-mono tabular-nums text-slate-500", children: banners.length - activeCount })
      ] })
    ] }),
    formOpen && /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "bg-white border border-[#D5B477]/60 rounded-2xl p-6 space-y-5 shadow-xs",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between border-b border-[#F0EAE0] pb-3", children: [
            /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-semibold text-[#14243A]", children: editingId ? "Edit Banner" : "Create Mobile App Banner" }),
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
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 xl:grid-cols-12 gap-6", children: [
            /* @__PURE__ */ jsxs("div", { className: "xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4", children: [
              /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Small Tag / Kicker" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    maxLength: 50,
                    value: form.kicker,
                    onChange: (e) => setForm((p) => ({ ...p, kicker: e.target.value })),
                    placeholder: "e.g. Signature Collection",
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Button Label (CTA) *" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    required: true,
                    maxLength: 40,
                    value: form.ctaLabel,
                    onChange: (e) => setForm((p) => ({ ...p, ctaLabel: e.target.value })),
                    placeholder: "e.g. Explore Halls",
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1 sm:col-span-2", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Headline Title *" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    required: true,
                    maxLength: 90,
                    value: form.title,
                    onChange: (e) => setForm((p) => ({ ...p, title: e.target.value })),
                    placeholder: "e.g. Grand Wedding Banquets",
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1 sm:col-span-2", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Subtitle" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    maxLength: 120,
                    value: form.subtitle,
                    onChange: (e) => setForm((p) => ({ ...p, subtitle: e.target.value })),
                    placeholder: "e.g. Day & Night Halls · Up to 1,200 Guests",
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Tap Action Type" }),
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    value: form.targetType,
                    onChange: (e) => {
                      const nextType = e.target.value;
                      setForm((p) => ({
                        ...p,
                        targetType: nextType,
                        targetValue: nextType === "screen" ? "calendar" : "wedding_banquet"
                      }));
                    },
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                    children: [
                      /* @__PURE__ */ jsx("option", { value: "category", children: "Filter by Venue Category" }),
                      /* @__PURE__ */ jsx("option", { value: "screen", children: "Open Mobile Screen" })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Tap Destination" }),
                /* @__PURE__ */ jsx(
                  "select",
                  {
                    value: form.targetValue,
                    onChange: (e) => setForm((p) => ({ ...p, targetValue: e.target.value })),
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                    children: form.targetType === "category" ? VENUE_CATEGORIES.map((cat) => /* @__PURE__ */ jsx("option", { value: cat.value, children: cat.label }, cat.value)) : /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx("option", { value: "calendar", children: "Schedule / Availability Calendar" }),
                      /* @__PURE__ */ jsx("option", { value: "register", children: "Owner Banquet Registration" })
                    ] })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Display Order" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "number",
                    min: 0,
                    max: 999,
                    value: form.sortOrder,
                    onChange: (e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 })),
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2.5 pt-6 cursor-pointer", children: [
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "checkbox",
                    checked: form.active,
                    onChange: (e) => setForm((p) => ({ ...p, active: e.target.checked })),
                    className: "w-4 h-4 accent-[#14243A]"
                  }
                ),
                /* @__PURE__ */ jsx("span", { className: "text-sm font-medium text-[#14243A]", children: "Visible on Mobile App" })
              ] }),
              /* @__PURE__ */ jsxs("label", { className: "space-y-1 sm:col-span-2", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-700", children: "Banner Image URL *" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    required: true,
                    maxLength: 500,
                    value: form.imageUrl,
                    onChange: (e) => setForm((p) => ({ ...p, imageUrl: e.target.value })),
                    placeholder: "./assets/images/... or https://...",
                    className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                ),
                /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5 pt-1.5", children: PRESET_BANNER_IMAGES.map((img) => /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setForm((p) => ({ ...p, imageUrl: img.url })),
                    className: `px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${form.imageUrl === img.url ? "bg-[#14243A] text-[#D5B477] border-[#14243A]" : "bg-[#F8F5EF] text-slate-700 border-[#E7DFD1] hover:bg-[#EFE8DA]"}`,
                    children: img.label
                  },
                  img.url
                )) })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "xl:col-span-4 flex flex-col justify-between bg-[#F8F5EF] border border-[#E7DFD1] rounded-2xl p-4 space-y-3", children: [
              /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
                /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#8C6A2B]", children: "Live Mobile App Preview" }),
                /* @__PURE__ */ jsxs("div", { className: "relative w-full h-[126px] rounded-2xl overflow-hidden border border-[#D5B477]/50 bg-[#14243A] shadow-md", children: [
                  /* @__PURE__ */ jsx(
                    VenueImage,
                    {
                      src: form.imageUrl,
                      alt: form.title || "Banner preview",
                      className: "absolute inset-0 w-full h-full object-cover object-center"
                    }
                  ),
                  /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-[#14243A]/95 via-[#14243A]/75 to-[#14243A]/20" }),
                  /* @__PURE__ */ jsxs("div", { className: "relative h-full p-3.5 flex flex-col justify-between", children: [
                    /* @__PURE__ */ jsxs("div", { className: "space-y-0.5 max-w-[85%]", children: [
                      /* @__PURE__ */ jsx("p", { className: "text-[9px] font-bold uppercase tracking-wider text-[#D5B477] truncate", children: form.kicker || "Featured" }),
                      /* @__PURE__ */ jsx("h3", { className: "font-display text-sm font-semibold text-[#F8F5EF] leading-tight truncate", children: form.title || "Banner headline" }),
                      /* @__PURE__ */ jsx("p", { className: "text-[10px] text-[#F8F5EF]/85 truncate", children: form.subtitle || "Short promo subtitle" })
                    ] }),
                    /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-[#D5B477] text-[#14243A] text-[10px] font-bold", children: [
                      form.ctaLabel || "Explore",
                      /* @__PURE__ */ jsx(ChevronRight, { className: "w-3 h-3" })
                    ] })
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 pt-2", children: [
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "submit",
                    disabled: busyKey === "save",
                    className: "flex-1 min-h-[42px] rounded-xl bg-[#14243A] text-[#D5B477] text-sm font-bold hover:bg-[#1E3454] disabled:opacity-50",
                    children: busyKey === "save" ? "Saving..." : editingId ? "Save Banner" : "Publish Banner"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setFormOpen(false);
                      setEditingId(null);
                    },
                    className: "min-h-[42px] px-4 rounded-xl border border-[#DFD6C5] bg-white text-sm text-slate-700 hover:bg-slate-50",
                    children: "Cancel"
                  }
                )
              ] })
            ] })
          ] })
        ]
      }
    ),
    /* @__PURE__ */ jsxs("section", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-6 py-4 border-b border-[#F0EAE0] flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: [
          "Promotional Banners (",
          banners.length,
          ")"
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Active banners appear automatically in the mobile app carousel." })
      ] }),
      loading ? /* @__PURE__ */ jsx("div", { className: "p-8 text-sm text-slate-500 text-center", children: "Loading banners..." }) : banners.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "p-10 text-center space-y-3", children: [
        /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#F6EFE1] text-[#8C6A2B] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(ImageIcon, { className: "w-6 h-6" }) }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: "No custom banners created yet" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 max-w-md mx-auto", children: "The mobile app currently shows the default 5 Ronaq banners. Load them here to edit, reorder, hide, or add your own campaigns." })
        ] })
      ] }) : /* @__PURE__ */ jsx("div", { className: "divide-y divide-[#F0EAE0]", children: banners.map((banner) => /* @__PURE__ */ jsxs(
        "div",
        {
          className: "px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FAF7F1] transition-colors",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 min-w-0 flex-1", children: [
              /* @__PURE__ */ jsx("div", { className: "relative w-32 h-16 rounded-xl overflow-hidden border border-[#DFD6C5] bg-[#14243A] shrink-0", children: /* @__PURE__ */ jsx(
                VenueImage,
                {
                  src: banner.imageUrl,
                  alt: banner.title,
                  className: "w-full h-full object-cover"
                }
              ) }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0 space-y-0.5", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
                  /* @__PURE__ */ jsxs("span", { className: "text-xs font-mono font-semibold text-slate-500", children: [
                    "#",
                    banner.sortOrder
                  ] }),
                  /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A] truncate", children: banner.title }),
                  /* @__PURE__ */ jsx(
                    "span",
                    {
                      className: `text-[11px] font-semibold px-2 py-0.5 rounded-md ${banner.active ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-slate-100 text-slate-600 border border-slate-200"}`,
                      children: banner.active ? "Live" : "Hidden"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-600 truncate", children: [
                  banner.kicker,
                  " · ",
                  banner.subtitle || "—"
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-[#8C6A2B] font-medium", children: [
                  "Button: “",
                  banner.ctaLabel,
                  "” →",
                  " ",
                  banner.targetType === "screen" ? banner.targetValue === "register" ? "Owner Registration" : "Availability Calendar" : CATEGORY_LABEL[banner.targetValue] || banner.targetValue
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  disabled: busyKey === `tog_${banner.id}`,
                  onClick: () => void handleToggle(banner),
                  className: "h-9 px-3 rounded-lg border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A] hover:bg-[#F8F5EF] inline-flex items-center gap-1.5 disabled:opacity-50",
                  children: banner.active ? /* @__PURE__ */ jsxs(Fragment, { children: [
                    /* @__PURE__ */ jsx(EyeOff, { className: "w-3.5 h-3.5" }),
                    "Hide"
                  ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                    /* @__PURE__ */ jsx(Eye, { className: "w-3.5 h-3.5" }),
                    "Publish"
                  ] })
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => openEdit(banner),
                  className: "h-9 px-3 rounded-lg border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A] hover:bg-[#F8F5EF] inline-flex items-center gap-1.5",
                  children: [
                    /* @__PURE__ */ jsx(Pencil, { className: "w-3.5 h-3.5" }),
                    "Edit"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  disabled: busyKey === `del_${banner.id}`,
                  onClick: () => void handleDelete(banner),
                  className: "h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1.5 disabled:opacity-50",
                  children: [
                    /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }),
                    "Delete"
                  ]
                }
              )
            ] })
          ]
        },
        banner.id
      )) })
    ] })
  ] });
}
export {
  DEFAULT_BANNER_SEED,
  ManageBannersSection,
  PRESET_BANNER_IMAGES
};
