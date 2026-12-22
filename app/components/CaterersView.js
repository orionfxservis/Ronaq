import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Download,
  FileText,
  MapPin,
  Phone,
  Search,
  Sparkles,
  Truck,
  Users,
  UtensilsCrossed,
  X
} from "lucide-react";
import {
  CATERING_CATEGORIES,
  CATERING_CATEGORY_LABEL,
  SERVICE_MODE_LABEL,
  STAFF_AVAILABILITY_LABEL
} from "../data/caterers.js";
import { formatCurrency } from "../lib/dateUtils.js";
import { VenueImage } from "./VenueImage.js";

function CatererDetailModal({ caterer, posts, onClose }) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const gallery = caterer.gallery?.length ? caterer.gallery : [];
  const activePhoto = gallery[photoIdx] || gallery[0] || "";
  const catererPosts = useMemo(
    () => posts.filter((p) => p.catererId === caterer.id && p.approvalStatus === "approved"),
    [posts, caterer.id]
  );
  useEffect(() => {
    if (caterer.isShowcase || caterer.approvalStatus !== "approved") return;
    const scriptId = "ronaq-caterer-jsonld";
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    const schema = {
      "@context": "https://schema.org",
      "@type": "FoodEstablishment",
      name: caterer.businessName,
      telephone: caterer.businessPhone || undefined,
      servesCuisine: caterer.cuisineTypes?.length ? caterer.cuisineTypes : undefined,
      areaServed: caterer.serviceAreas || "Pakistan",
      address: {
        "@type": "PostalAddress",
        streetAddress: caterer.businessAddress || undefined,
        addressCountry: "PK"
      }
    };
    const script = document.createElement("script");
    script.id = scriptId;
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [caterer]);

  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-[#0D192B]/75 flex items-end sm:items-center justify-center p-0 sm:p-4", role: "dialog", "aria-modal": "true", "aria-label": caterer.businessName, children: /* @__PURE__ */ jsxs("div", { className: "w-full sm:max-w-lg max-h-[92dvh] bg-[#F8F5EF] rounded-t-3xl sm:rounded-3xl border border-[#E7DFD1] flex flex-col overflow-hidden shadow-2xl", children: [
    /* @__PURE__ */ jsxs("div", { className: "shrink-0 px-4 py-3 bg-[#14243A] text-[#F8F5EF] flex items-center justify-between gap-3 border-b border-[#D5B477]/30", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#D5B477]", children: [
          /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5 shrink-0" }),
          /* @__PURE__ */ jsx("span", { children: "Verified Caterer" })
        ] }),
        /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold truncate mt-0.5", children: caterer.businessName })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onClose,
          "aria-label": "Close caterer details",
          className: "w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#F8F5EF] shrink-0",
          children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto overscroll-contain p-4 space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-[#E7DFD1] bg-[#14243A]/10", children: [
          /* @__PURE__ */ jsx(VenueImage, { src: activePhoto, alt: caterer.businessName, className: "w-full h-full object-cover" }),
          /* @__PURE__ */ jsx("span", { className: "absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#14243A]/95 border border-[#D5B477]/50 text-[10px] font-semibold text-[#D5B477]", children: CATERING_CATEGORY_LABEL[caterer.cateringType] || caterer.cateringType })
        ] }),
        gallery.length > 1 && /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5", children: gallery.map((img, i) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setPhotoIdx(i),
            className: `w-14 h-11 rounded-lg overflow-hidden border-2 shrink-0 ${i === photoIdx ? "border-[#14243A]" : "border-transparent opacity-70"}`,
            children: /* @__PURE__ */ jsx(VenueImage, { src: img, alt: `${caterer.businessName} photo ${i + 1}`, className: "w-full h-full object-cover" })
          },
          `${img}_${i}`
        )) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2.5", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[10px] uppercase tracking-wider text-slate-500 font-semibold", children: "Minimum Order" }),
          /* @__PURE__ */ jsxs("p", { className: "text-sm font-bold text-[#14243A] mt-0.5 tabular-nums", children: [
            caterer.minGuests,
            "+ Guests"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[10px] uppercase tracking-wider text-slate-500 font-semibold", children: "Per Person Package" }),
          /* @__PURE__ */ jsx("p", { className: "text-sm font-bold text-[#8C6A2B] mt-0.5 tabular-nums", children: caterer.perPersonPrice ? `${formatCurrency(caterer.perPersonPrice)} / head` : "Custom Quote" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[10px] uppercase tracking-wider text-slate-500 font-semibold", children: "Catering Staff" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A] mt-0.5", children: STAFF_AVAILABILITY_LABEL[caterer.staffAvailable] || caterer.staffAvailable })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[10px] uppercase tracking-wider text-slate-500 font-semibold", children: "Service Mode" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A] mt-0.5", children: SERVICE_MODE_LABEL[caterer.serviceMode] || caterer.serviceMode })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-3.5 space-y-2.5", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-[#14243A]", children: "Cuisine Specialties" }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: (caterer.cuisineTypes || []).map((c) => /* @__PURE__ */ jsx("span", { className: "px-2.5 py-1 rounded-full bg-[#F6EFE1] border border-[#E7D8B9] text-[11px] font-semibold text-[#14243A]", children: c }, c)) }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-[#F0EAE0] space-y-1.5 text-xs text-slate-600", children: [
          /* @__PURE__ */ jsxs("p", { className: "flex items-start gap-2", children: [
            /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0 mt-0.5" }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Service Areas: " }),
              caterer.serviceAreas
            ] })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 pl-5", children: [
            "Address: ",
            caterer.businessAddress
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "flex items-center gap-2 pt-0.5", children: [
            /* @__PURE__ */ jsx(Phone, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0" }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Contact: " }),
              caterer.businessPhone,
              caterer.managerName ? ` · Manager: ${caterer.managerName} (${caterer.managerMobile || caterer.businessPhone})` : ""
            ] })
          ] })
        ] })
      ] }),
      caterer.menuPdfDataUrl && /* @__PURE__ */ jsxs("div", { className: "bg-[#14243A] text-[#F8F5EF] rounded-2xl p-3.5 flex items-center justify-between gap-3 border border-[#D5B477]/50", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsx("div", { className: "w-9 h-9 rounded-xl bg-[#D5B477]/20 text-[#D5B477] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsx(FileText, { className: "w-5 h-5" }) }),
          /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-bold truncate", children: caterer.menuPdfName || "Full Catering Menu (PDF)" }),
            /* @__PURE__ */ jsx("p", { className: "text-[10px] text-[#D5B477]", children: "Official downloadable PDF menu" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs(
          "a",
          {
            href: caterer.menuPdfDataUrl,
            download: caterer.menuPdfName || `${caterer.businessName.replace(/\s+/g, "_")}_Menu.pdf`,
            className: "h-9 px-3 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold inline-flex items-center gap-1.5 shrink-0",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
              "PDF"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-3.5 space-y-2.5", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "Menu & Food Packages" }),
        (caterer.menuPackages || []).length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Contact the caterer for custom event menus." }) : /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: caterer.menuPackages.map((pkg, idx) => /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-1", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-[#14243A]", children: pkg.name }),
            pkg.pricePerPerson ? /* @__PURE__ */ jsxs("span", { className: "text-xs font-bold text-[#8C6A2B] font-mono tabular-nums shrink-0", children: [
              formatCurrency(Number(pkg.pricePerPerson)),
              "/head"
            ] }) : /* @__PURE__ */ jsx("span", { className: "text-[10px] font-semibold text-slate-500", children: "Custom Quote" })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 leading-relaxed", children: pkg.items })
        ] }, `${pkg.name}_${idx}`)) })
      ] }),
      catererPosts.length > 0 && /* @__PURE__ */ jsxs("div", { className: "space-y-2.5", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "Approved Menu Posts & Offers" }),
        catererPosts.map((post) => /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
          post.imageUrl && /* @__PURE__ */ jsx("div", { className: "h-32 w-full overflow-hidden", children: /* @__PURE__ */ jsx(VenueImage, { src: post.imageUrl, alt: post.title, className: "w-full h-full object-cover" }) }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 space-y-1", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-[#14243A]", children: post.title }),
              post.priceLabel && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-[#8C6A2B] bg-[#F6EFE1] px-2 py-0.5 rounded-full shrink-0", children: post.priceLabel })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 leading-relaxed", children: post.description }),
            post.menuPdfDataUrl && /* @__PURE__ */ jsxs(
              "a",
              {
                href: post.menuPdfDataUrl,
                download: post.menuPdfName || "Menu_Offer.pdf",
                className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#14243A] underline pt-1",
                children: [
                  /* @__PURE__ */ jsx(FileText, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                  "Download Attached PDF Menu"
                ]
              }
            )
          ] })
        ] }, post.id))
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "shrink-0 p-3.5 bg-white border-t border-[#E7DFD1] flex items-center gap-2", children: [
      /* @__PURE__ */ jsxs(
        "a",
        {
          href: `tel:${(caterer.businessPhone || caterer.ownerMobile || "").replace(/[^+\d]/g, "")}`,
          className: "flex-1 h-11 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold inline-flex items-center justify-center gap-1.5",
          children: [
            /* @__PURE__ */ jsx(Phone, { className: "w-4 h-4" }),
            "Call Caterer"
          ]
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onClose,
          className: "h-11 px-4 rounded-xl border border-[#DFD6C5] bg-[#F8F5EF] text-[#14243A] text-xs font-semibold",
          children: "Close"
        }
      )
    ] })
  ] }) });
}

function CaterersView({
  caterers,
  posts
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCaterer, setSelectedCaterer] = useState(null);

  const approvedCaterers = useMemo(
    () => (caterers || []).filter((c) => c.approvalStatus === "approved"),
    [caterers]
  );

  const approvedIds = useMemo(() => new Set(approvedCaterers.map((c) => c.id)), [approvedCaterers]);

  const approvedPosts = useMemo(
    () => (posts || []).filter((p) => p.approvalStatus === "approved" && approvedIds.has(p.catererId)),
    [posts, approvedIds]
  );

  const filteredCaterers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvedCaterers.filter((c) => {
      if (selectedCategory !== "all" && c.cateringType !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.businessName.toLowerCase().includes(q) ||
        c.serviceAreas.toLowerCase().includes(q) ||
        c.businessAddress.toLowerCase().includes(q) ||
        (c.cuisineTypes || []).some((cu) => cu.toLowerCase().includes(q)) ||
        (CATERING_CATEGORY_LABEL[c.cateringType] || "").toLowerCase().includes(q)
      );
    });
  }, [approvedCaterers, search, selectedCategory]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvedPosts.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.catererName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [approvedPosts, search, selectedCategory]);

  return /* @__PURE__ */ jsxs("div", { className: "py-4 space-y-4 overflow-x-clip", children: [
    /* @__PURE__ */ jsxs("div", { className: "px-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A] leading-tight", children: "Verified Caterers" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-0.5", children: "Explore approved catering companies, menus, PDF rate cards & live counters." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-[#8C6A2B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search caterer, city, BBQ, Pakistani, Hi-Tea...",
            className: "w-full h-11 pl-9 pr-9 rounded-xl border border-[#E7DFD1] bg-white text-xs text-[#14243A] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          }
        ),
        search && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setSearch(""),
            "aria-label": "Clear caterer search",
            className: "absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-slate-400",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { "aria-label": "Catering categories", className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-4 flex items-center justify-between", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-sm font-bold text-[#14243A]", children: "Catering Categories" }),
        /* @__PURE__ */ jsxs("span", { className: "text-[11px] font-semibold text-[#8C6A2B]", children: [
          CATERING_CATEGORIES.length,
          " types"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation scroll-px-4 px-4 pb-2.5 flex flex-nowrap items-center gap-1.5 pavilion-scrollbar-x", children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setSelectedCategory("all"),
            className: `min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap border shrink-0 transition-colors ${selectedCategory === "all" ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
            children: "All Caterers"
          }
        ),
        CATERING_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.value;
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedCategory(active ? "all" : cat.value),
              className: `min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap border shrink-0 transition-colors ${active ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
              children: cat.label
            },
            cat.value
          );
        })
      ] })
    ] }),
    filteredPosts.length > 0 && /* @__PURE__ */ jsxs("section", { "aria-label": "Approved caterer posts", className: "space-y-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-4 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("h2", { className: "font-display text-sm font-bold text-[#14243A] inline-flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx(Sparkles, { className: "w-4 h-4 text-[#8C6A2B]" }),
          "Featured Menu Posts & Offers"
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500", children: [
          filteredPosts.length,
          " live"
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation scroll-px-4 px-4 pb-2 flex flex-nowrap gap-2.5 pavilion-scrollbar-x", children: filteredPosts.map((post) => {
        const ownerCaterer = approvedCaterers.find((c) => c.id === post.catererId);
        return /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => ownerCaterer && setSelectedCaterer(ownerCaterer),
            className: "w-[252px] shrink-0 bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden text-left shadow-xs active:scale-[0.99] transition-transform flex flex-col",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "relative h-28 w-full bg-[#F8F5EF]", children: [
                /* @__PURE__ */ jsx(VenueImage, { src: post.imageUrl || ownerCaterer?.gallery?.[0] || "", alt: post.title, className: "w-full h-full object-cover" }),
                post.priceLabel && /* @__PURE__ */ jsx("span", { className: "absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[#14243A]/95 text-[#D5B477] text-[10px] font-bold", children: post.priceLabel })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "p-3 space-y-1 flex-1 flex flex-col justify-between", children: [
                /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-[10px] font-semibold text-[#8C6A2B] truncate", children: post.catererName }),
                  /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-[#14243A] line-clamp-2 leading-snug", children: post.title }),
                  /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 line-clamp-2 leading-snug", children: post.description })
                ] }),
                post.menuPdfDataUrl && /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#14243A] pt-1", children: [
                  /* @__PURE__ */ jsx(FileText, { className: "w-3 h-3 text-[#8C6A2B]" }),
                  "PDF Menu Attached"
                ] })
              ] })
            ]
          },
          post.id
        );
      }) })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "px-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("h2", { className: "font-display text-base font-semibold text-[#14243A]", children: [
          "Approved Catering Companies (",
          filteredCaterers.length,
          ")"
        ] }),
        selectedCategory !== "all" && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setSelectedCategory("all"),
            className: "text-[11px] font-semibold text-[#8C6A2B] underline",
            children: "Show all"
          }
        )
      ] }),
      filteredCaterers.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-2", children: [
        /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-7 h-7 text-[#8C6A2B] mx-auto" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: "No matching caterers found" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Try clearing your category filter or search query." })
      ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: filteredCaterers.map((caterer) => /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setSelectedCaterer(caterer),
          role: "button",
          tabIndex: 0,
          onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSelectedCaterer(caterer);
            }
          },
          className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden shadow-xs active:scale-[0.99] transition-transform cursor-pointer",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "relative aspect-[16/9] w-full bg-[#F8F5EF]", children: [
              /* @__PURE__ */ jsx(VenueImage, { src: caterer.gallery?.[0] || "", alt: caterer.businessName, className: "w-full h-full object-cover" }),
              /* @__PURE__ */ jsx("span", { className: "absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-[#14243A]/95 border border-[#D5B477]/50 text-[10px] font-semibold text-[#D5B477]", children: CATERING_CATEGORY_LABEL[caterer.cateringType] || caterer.cateringType }),
              caterer.menuPdfDataUrl && /* @__PURE__ */ jsxs("span", { className: "absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-white/95 text-[#14243A] text-[10px] font-bold inline-flex items-center gap-1 shadow-xs", children: [
                /* @__PURE__ */ jsx(FileText, { className: "w-3 h-3 text-[#8C6A2B]" }),
                "PDF Menu"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "p-3.5 space-y-2", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A] truncate", children: caterer.businessName }),
                  /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5", children: [
                    /* @__PURE__ */ jsx(MapPin, { className: "w-3 h-3 text-[#8C6A2B] shrink-0" }),
                    /* @__PURE__ */ jsx("span", { className: "truncate", children: caterer.serviceAreas })
                  ] })
                ] }),
                /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800 shrink-0", children: "Verified" })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1", children: (caterer.cuisineTypes || []).slice(0, 4).map((cu) => /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[10px] font-medium text-[#14243A]", children: cu }, cu)) }),
              /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-[#F0EAE0] flex items-center justify-between gap-2 text-[11px]", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 text-slate-600", children: [
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 tabular-nums", children: [
                    /* @__PURE__ */ jsx(Users, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                    "Min ",
                    caterer.minGuests
                  ] }),
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
                    /* @__PURE__ */ jsx(ChefHat, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                    caterer.staffAvailable === "yes" ? "Staff Included" : caterer.staffAvailable === "on_request" ? "Staff Optional" : "Food Only"
                  ] }),
                  /* @__PURE__ */ jsxs("span", { className: "hidden sm:inline-flex items-center gap-1", children: [
                    /* @__PURE__ */ jsx(Truck, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                    caterer.serviceMode === "both" ? "Delivery & On-site" : caterer.serviceMode === "on_site_setup" ? "On-site" : "Delivery"
                  ] })
                ] }),
                /* @__PURE__ */ jsx("span", { className: "font-bold text-[#14243A] font-mono tabular-nums", children: caterer.perPersonPrice ? `${formatCurrency(caterer.perPersonPrice)}/head` : "Custom Quote" })
              ] })
            ] })
          ]
        },
        caterer.id
      )) })
    ] }),
    selectedCaterer && /* @__PURE__ */ jsx(
      CatererDetailModal,
      {
        caterer: selectedCaterer,
        posts: approvedPosts,
        onClose: () => setSelectedCaterer(null)
      }
    )
  ] });
}

export {
  CatererDetailModal,
  CaterersView
};
