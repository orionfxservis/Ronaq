import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Compass,
  Copy,
  Crosshair,
  ExternalLink,
  Filter,
  Headphones,
  Heart,
  Inbox,
  Laptop,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Star,
  UserCircle2,
  Users,
  UtensilsCrossed,
  X
} from "lucide-react";
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  FIREBASE_PROJECT_ID,
  googleProvider
} from "./lib/firebase.js";
import {
  ensureUserProfile,
  fetchActiveBanners,
  fetchActiveVenues,
  fetchAllAvailabilitySlots,
  fetchAllSupportMessages,
  fetchCustomerInquiries,
  fetchOwnerInquiries,
  fetchOwnerVenues
} from "./lib/firestoreService.js";
import {
  ALL_AMENITIES,
  CATEGORY_LABEL,
  SHIFT_LABEL,
  SHOWCASE_SLOTS,
  SHOWCASE_VENUES,
  VENUE_CATEGORIES
} from "./data/showcase.js";
import {
  formatCurrency,
  formatShortDate,
  getAllDatesInMonth,
  getNextAvailableDate,
  getVenueDaySlots,
  isVenueAvailableForSearch,
  venueSupportsShift
} from "./lib/dateUtils.js";
import { AvailabilityOverview } from "./components/AvailabilityOverview.js";
import { CaterersView } from "./components/CaterersView.js";
import { CatererForm } from "./components/CatererForm.js";
import { CatererDashboard } from "./components/CatererDashboard.js";
const OwnerPanel = lazy(() => import("./components/OwnerPanel.js").then((m) => ({ default: m.OwnerPanel })));
const AdminPanel = lazy(() => import("./components/AdminPanel.js").then((m) => ({ default: m.AdminPanel })));
const LandingPage = lazy(() => import("./components/LandingPage.js").then((m) => ({ default: m.LandingPage })));
import { VenueDetailModal } from "./components/VenueDetailModal.js";
import { SupportModal } from "./components/SupportModal.js";
import { FloatingActions } from "./components/FloatingActions.js";
import { VenueImage } from "./components/VenueImage.js";
import {
  createCatererRegistration,
  fetchAllCatererPosts,
  fetchAllCaterers
} from "./lib/catererService.js";
import { detectUserCity } from "./lib/locationService.js";
import { subscribeLiveSync } from "./lib/liveSyncService.js";
const DEFAULT_FILTERS = {
  query: "",
  location: "",
  city: "",
  area: "",
  guestCapacity: "",
  date: "",
  shift: "any",
  pricingFilter: "all",
  category: "all",
  amenities: []
};
const PROMO_BANNERS = [
  {
    id: "banner_wedding",
    kicker: "Signature Collection",
    title: "Grand Wedding Banquets",
    subtitle: "Day & Night Halls · Up to 1,200 Guests",
    cta: "Explore Halls",
    image: "./assets/images/hero_shade_pavilion_1797700079671.jpg",
    action: { type: "category", category: "wedding_banquet" }
  },
  {
    id: "banner_schedule",
    kicker: "2026 – 2027 Calendar",
    title: "Book Peak Season Dates Early",
    subtitle: "Live availability across Dec 2026 & all 2027",
    cta: "View Schedule",
    image: "./assets/images/venue_ivory_canopy_1797700079614.jpg",
    action: { type: "screen", screen: "calendar" }
  },
  {
    id: "banner_marquee",
    kicker: "Outdoor Shade Venues",
    title: "Garden Marquees & Lawns",
    subtitle: "Architectural canopies & bespoke catering",
    cta: "Browse Marquees",
    image: "./assets/images/venue_emerald_courtyard_1797700080907.jpg",
    action: { type: "category", category: "marquee" }
  },
  {
    id: "banner_ballroom",
    kicker: "Luxury Receptions",
    title: "Crystal Marriage Halls",
    subtitle: "Central AC · Valet Parking · Bridal Suites",
    cta: "View Venues",
    image: "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg",
    action: { type: "category", category: "marriage_hall" }
  },
  {
    id: "banner_register",
    kicker: "For Venue Owners",
    title: "List Your Banquet on Ronaq (رونق)",
    subtitle: "Receive verified inquiries & manage shifts",
    cta: "Register Free",
    image: "./assets/images/venue_royal_marquee_1797700083910.jpg",
    action: { type: "screen", screen: "register" }
  }
];
function PromoBannerStrip({
  banners,
  onSelectBanner,
  compact = false
}) {
  if (banners.length === 0) return null;
  return /* @__PURE__ */ jsx("section", { "aria-label": "Featured promotions", className: "w-full overflow-hidden shrink-0", children: /* @__PURE__ */ jsx("div", { className: "pavilion-banner-track", children: [0, 1].map((copyIdx) => /* @__PURE__ */ jsx(
    "div",
    {
      "aria-hidden": copyIdx === 1,
      className: "flex shrink-0 gap-2.5 pr-2.5",
      children: banners.map((banner) => /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          tabIndex: copyIdx === 1 ? -1 : 0,
          onClick: () => onSelectBanner(banner),
          className: `relative ${compact ? "w-[264px] h-[106px]" : "w-[276px] h-[116px]"} rounded-2xl overflow-hidden border border-[#D5B477]/50 bg-[#14243A] text-left shrink-0 shadow-[0_4px_14px_rgba(20,36,58,0.16)] active:scale-[0.98] transition-transform`,
          children: [
            /* @__PURE__ */ jsx(
              VenueImage,
              {
                src: banner.image,
                alt: banner.title,
                className: "absolute inset-0 w-full h-full object-cover object-center"
              }
            ),
            /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-[#14243A]/95 via-[#14243A]/75 to-[#14243A]/20" }),
            /* @__PURE__ */ jsxs(
              "div",
              {
                className: `relative h-full ${compact ? "p-3" : "p-3.5"} flex flex-col justify-between`,
                children: [
                  /* @__PURE__ */ jsxs("div", { className: "space-y-0.5 max-w-[84%]", children: [
                    /* @__PURE__ */ jsx("p", { className: "text-[9px] font-bold uppercase tracking-wider text-[#D5B477]", children: banner.kicker }),
                    /* @__PURE__ */ jsx("h3", { className: "font-display text-sm font-semibold text-[#F8F5EF] leading-tight truncate", children: banner.title }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] text-[#F8F5EF]/85 truncate", children: banner.subtitle })
                  ] }),
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-[#D5B477] text-[#14243A] text-[10px] font-bold shadow-xs", children: [
                    banner.cta,
                    /* @__PURE__ */ jsx(ChevronRight, { className: "w-3 h-3" })
                  ] })
                ]
              }
            )
          ]
        },
        `${banner.id}_${copyIdx}`
      ))
    },
    copyIdx
  )) }) });
}
const CURRENT_MONTH = "2026-12";
function PavilionLogoMark({
  size = "md"
}) {
  const box = size === "sm" ? "w-9 h-9 rounded-xl" : "w-11 h-11 rounded-xl";
  return /* @__PURE__ */ jsx(
    "span",
    {
      className: `${box} overflow-hidden bg-[#07152B] border border-[#D5B477]/70 shadow-xs flex items-center justify-center shrink-0`,
      children: /* @__PURE__ */ jsx(
        "img",
        {
          src: "./assets/images/ronaq-logo.jpg",
          alt: "Ronaq (رونق) Logo",
          className: "w-full h-full object-cover"
        }
      )
    }
  );
}
function formatCompactNextDate(dateStr) {
  if (!dateStr) return "Check schedule";
  const formatted = formatShortDate(dateStr);
  if (dateStr.startsWith("2026-")) {
    return `Next: ${formatted.replace(", 2026", "")}`;
  }
  return `Next: ${formatted.replace(", 2027", " ’27")}`;
}
function MobileVenueCard({
  venue,
  nextAvailableDate,
  saved,
  compact = false,
  onToggleSave,
  onSelect
}) {
  return /* @__PURE__ */ jsxs(
    "article",
    {
      onClick: () => onSelect(venue),
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(venue);
        }
      },
      role: "button",
      tabIndex: 0,
      className: `${compact ? "w-[216px] shrink-0 snap-start" : "w-full mx-auto"} bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden text-left shadow-[0_2px_10px_rgba(20,36,58,0.05)] active:scale-[0.99] transition-transform focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60 cursor-pointer flex flex-col`,
      children: [
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: `relative w-full overflow-hidden bg-[#F8F5EF] flex items-center justify-center ${compact ? "h-[112px]" : "aspect-[16/9]"}`,
            children: [
              /* @__PURE__ */ jsx(
                VenueImage,
                {
                  src: venue.gallery[0],
                  alt: venue.name,
                  className: "w-full h-full object-cover object-center"
                }
              ),
              venue.featured && /* @__PURE__ */ jsx("span", { className: "absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#14243A]/95 border border-[#D5B477]/50 text-[9px] font-semibold text-[#D5B477] shadow-xs", children: "Featured" }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: (e) => {
                    e.stopPropagation();
                    onToggleSave(venue.id);
                  },
                  "aria-label": saved ? `Remove ${venue.name} from saved` : `Save ${venue.name}`,
                  className: `absolute top-1.5 right-1.5 rounded-full bg-white/95 flex items-center justify-center shadow-xs active:scale-90 transition-transform ${compact ? "w-7 h-7" : "w-8 h-8"}`,
                  children: /* @__PURE__ */ jsx(
                    Heart,
                    {
                      className: `${compact ? "w-3.5 h-3.5" : "w-4 h-4"} ${saved ? "fill-rose-600 text-rose-600" : "text-[#14243A]"}`
                    }
                  )
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "div",
          {
            className: `flex-1 flex flex-col justify-between ${compact ? "p-2.5 gap-1.5" : "p-3 gap-2"}`,
            children: [
              /* @__PURE__ */ jsxs("div", { className: compact ? "space-y-1" : "space-y-1.5", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-1.5 text-[10px] text-slate-500", children: [
                  /* @__PURE__ */ jsx("span", { className: "truncate font-semibold text-[#8C6A2B]", children: CATEGORY_LABEL[venue.category] }),
                  venue.reviewCount > 0 && /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-0.5 font-mono font-semibold text-[#14243A] tabular-nums shrink-0", children: [
                    /* @__PURE__ */ jsx(Star, { className: "w-2.5 h-2.5 text-[#C4A05D] fill-[#D5B477]" }),
                    venue.ratingAvg.toFixed(1)
                  ] })
                ] }),
                /* @__PURE__ */ jsx(
                  "h3",
                  {
                    className: `font-display font-semibold text-[#14243A] leading-snug truncate ${compact ? "text-[13px]" : "text-[15px]"}`,
                    children: venue.name
                  }
                ),
                /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 flex items-center gap-1 min-w-0", children: [
                  /* @__PURE__ */ jsx(MapPin, { className: "w-3 h-3 text-[#8C6A2B] shrink-0" }),
                  /* @__PURE__ */ jsxs("span", { className: "truncate", children: [
                    venue.area,
                    ", ",
                    venue.city
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-600 flex items-center gap-1 tabular-nums min-w-0", children: [
                  /* @__PURE__ */ jsx(Users, { className: "w-3 h-3 text-slate-400 shrink-0" }),
                  /* @__PURE__ */ jsxs("span", { className: "truncate", children: [
                    venue.minCapacity,
                    "–",
                    venue.maxCapacity,
                    " guests",
                    !compact ? ` · ${SHIFT_LABEL[venue.shiftAvailability]}` : ""
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsxs(
                "div",
                {
                  className: `border-t border-[#F0EAE0] flex items-center justify-between gap-1.5 ${compact ? "pt-1.5 text-[10px]" : "pt-2 text-[11px]"}`,
                  children: [
                    venue.pricingEnabled && venue.startingPrice > 0 ? /* @__PURE__ */ jsxs("span", { className: "font-mono font-semibold text-[#14243A] tabular-nums truncate", children: [
                      "From ",
                      formatCurrency(venue.startingPrice)
                    ] }) : /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-600 truncate", children: "Custom quote" }),
                    /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-0.5 font-mono text-[#14243A] font-semibold tabular-nums shrink-0", children: [
                      /* @__PURE__ */ jsx(CalendarDays, { className: "w-2.5 h-2.5 text-[#8C6A2B] shrink-0" }),
                      formatCompactNextDate(nextAvailableDate)
                    ] })
                  ]
                }
              )
            ]
          }
        )
      ]
    }
  );
}
function HorizontalCarouselSection({
  title,
  subtitle,
  actionLabel,
  onAction,
  venues,
  keyPrefix,
  savedIds,
  nextAvailableMap,
  onToggleSave,
  onSelectVenue
}) {
  const trackRef = useRef(null);
  const scrollTrack = (direction) => {
    trackRef.current?.scrollBy({ left: direction * 230, behavior: "smooth" });
  };
  return /* @__PURE__ */ jsxs("section", { className: "space-y-2 min-w-0", children: [
    /* @__PURE__ */ jsxs("div", { className: "px-4 flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex items-baseline gap-2", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-[#14243A] truncate", children: title }),
        subtitle && /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-[#8C6A2B] shrink-0", children: subtitle })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
        actionLabel && onAction && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: onAction,
            className: "text-[11px] font-semibold text-[#8C6A2B] hover:text-[#14243A] mr-0.5",
            children: actionLabel
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => scrollTrack(-1),
            "aria-label": `Scroll ${title} left`,
            className: "w-6 h-6 rounded-full border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F6EFE1] flex items-center justify-center active:scale-90 transition-transform",
            children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-3.5 h-3.5" })
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => scrollTrack(1),
            "aria-label": `Scroll ${title} right`,
            className: "w-6 h-6 rounded-full border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F6EFE1] flex items-center justify-center active:scale-90 transition-transform",
            children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs(
      "div",
      {
        ref: trackRef,
        className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation snap-x snap-proximity scroll-px-4 px-4 pb-2.5 flex flex-nowrap items-stretch gap-2.5 pavilion-scrollbar-x",
        children: [
          venues.map((venue) => /* @__PURE__ */ jsx(
            MobileVenueCard,
            {
              venue,
              compact: true,
              saved: savedIds.includes(venue.id),
              onToggleSave,
              nextAvailableDate: nextAvailableMap[venue.id] ?? null,
              onSelect: onSelectVenue
            },
            `${keyPrefix}_${venue.id}`
          )),
          /* @__PURE__ */ jsx("span", { className: "w-1.5 shrink-0", "aria-hidden": "true" })
        ]
      }
    )
  ] });
}
function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);
  const [desktopView, setDesktopView] = useState(() => {
    if (typeof window === "undefined") return "landing";
    const hash = window.location.hash.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    return hash === "#admin" || params.get("page") === "admin" ? "admin" : "landing";
  });
  const [adminInitialSection, setAdminInitialSection] = useState("overview");
  const openAdminConsole = (targetSection = "overview") => {
    setAdminInitialSection(targetSection);
    setDesktopView("admin");
    try {
      window.history.pushState(null, "", "#admin");
    } catch {
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openLandingPage = () => {
    setDesktopView("landing");
    try {
      window.history.pushState(null, "", window.location.pathname + window.location.search);
    } catch {
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  useEffect(() => {
    const onHashOrPop = () => {
      const hash = window.location.hash.toLowerCase();
      setDesktopView(hash === "#admin" ? "admin" : "landing");
    };
    window.addEventListener("hashchange", onHashOrPop);
    window.addEventListener("popstate", onHashOrPop);
    return () => {
      window.removeEventListener("hashchange", onHashOrPop);
      window.removeEventListener("popstate", onHashOrPop);
    };
  }, []);
  const [panel, setPanel] = useState("customer");
  const [ownerInitialTab, setOwnerInitialTab] = useState("venues");
  const [registerMode, setRegisterMode] = useState("choose");
  const [bookingHubTab, setBookingHubTab] = useState("customer");
  const [allCaterers, setAllCaterers] = useState([]);
  const [allCatererPosts, setAllCatererPosts] = useState([]);
  const [catererSubmitNotice, setCatererSubmitNotice] = useState("");
  const [detectedCity, setDetectedCity] = useState("");
  const [detectingLocation, setDetectingLocation] = useState(false);
  const userChangedLocationRef = useRef(false);
  const [bookingFilters, setBookingFilters] = useState({
    location: "",
    query: "",
    date: "",
    shift: "any",
    guestCapacity: "",
    category: "all"
  });
  const [liveVenues, setLiveVenues] = useState([]);
  const [liveBanners, setLiveBanners] = useState([]);
  const [managedVenues, setManagedVenues] = useState([]);
  const [liveSlots, setLiveSlots] = useState([]);
  const [ownerInquiries, setOwnerInquiries] = useState([]);
  const [customerInquiries, setCustomerInquiries] = useState([]);
  const [adminSupportMessages, setAdminSupportMessages] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const [loadingData, setLoadingData] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = window.localStorage.getItem("pavilion_saved_venues");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const toggleSaveVenue = (venueId) => {
    setSavedIds((prev) => {
      const next = prev.includes(venueId) ? prev.filter((id) => id !== venueId) : [...prev, venueId];
      try {
        window.localStorage.setItem("pavilion_saved_venues", JSON.stringify(next));
      } catch {
      }
      return next;
    });
  };
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [selectedInitialDate, setSelectedInitialDate] = useState(void 0);
  const [authError, setAuthError] = useState(null);
  const [signingIn, setSigningIn] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(() => window.__ronaqDeferredInstallPrompt || null);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [isInstalledApp, setIsInstalledApp] = useState(() => {
    const standalone = Boolean(
      window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator?.standalone
    );
    if (standalone) return true;
    try {
      return window.localStorage.getItem("ronaq_pwa_installed") === "1" && !window.__ronaqDeferredInstallPrompt;
    } catch {
      return false;
    }
  });
  const mobileScrollRef = useRef(null);
  useEffect(() => {
    const syncPrompt = () => {
      if (window.__ronaqDeferredInstallPrompt) {
        setInstallPrompt(window.__ronaqDeferredInstallPrompt);
        setIsInstalledApp(false);
        try {
          window.localStorage.removeItem("ronaq_pwa_installed");
        } catch {
        }
      }
    };
    const onInstalled = () => {
      setIsInstalledApp(true);
      setInstallPrompt(null);
      window.__ronaqDeferredInstallPrompt = null;
      try {
        window.localStorage.setItem("ronaq_pwa_installed", "1");
      } catch {
      }
    };
    const mq = window.matchMedia?.("(display-mode: standalone)");
    const onDisplayChange = (ev) => {
      if (ev.matches) setIsInstalledApp(true);
    };
    window.addEventListener("ronaq-install-available", syncPrompt);
    window.addEventListener("appinstalled", onInstalled);
    mq?.addEventListener?.("change", onDisplayChange);
    syncPrompt();
    return () => {
      window.removeEventListener("ronaq-install-available", syncPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      mq?.removeEventListener?.("change", onDisplayChange);
    };
  }, []);
  const handleInstallAndroidApp = async () => {
    if (!installPrompt) return false;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        setIsInstalledApp(true);
        try {
          window.localStorage.setItem("ronaq_pwa_installed", "1");
        } catch {
        }
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setInstallPrompt(null);
      window.__ronaqDeferredInstallPrompt = null;
    }
  };
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuota);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuota);
  }, []);
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      let adminFlag = Boolean(nextUser.emailVerified) && nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      if (!adminFlag && nextUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, "admins", nextUser.uid));
          if (adminSnap.exists() && adminSnap.data()?.active === true) {
            adminFlag = true;
          }
        } catch {
        }
      }
      setIsAdmin(adminFlag);
      setAuthReady(true);
      try {
        await ensureUserProfile(nextUser.uid, nextUser.displayName || "Ronaq User");
      } catch {
      }
    });
    return () => unsub();
  }, []);
  const refreshPublicCatalog = useCallback(async () => {
    try {
      const [activeVenues, slots, activeBanners2, caterersAll, catererPostsAll] = await Promise.all([
        fetchActiveVenues(),
        fetchAllAvailabilitySlots(),
        fetchActiveBanners().catch(() => []),
        fetchAllCaterers().catch(() => []),
        fetchAllCatererPosts().catch(() => [])
      ]);
      setLiveVenues(activeVenues);
      setLiveSlots(slots);
      setLiveBanners(activeBanners2);
      setAllCaterers(caterersAll);
      setAllCatererPosts(catererPostsAll);
    } catch (err) {
      console.error("Public catalog sync error:", err);
    }
  }, []);
  const refreshData = useCallback(async () => {
    setLoadingData(true);
    try {
      await refreshPublicCatalog();
      if (user) {
        const [ownedOrAll, ownInq, custInq, supMsgs] = await Promise.all([
          fetchOwnerVenues(user.uid, isAdmin),
          fetchOwnerInquiries(user.uid, isAdmin),
          fetchCustomerInquiries(user.uid),
          isAdmin ? fetchAllSupportMessages().catch(() => []) : Promise.resolve([])
        ]);
        setManagedVenues(ownedOrAll);
        setOwnerInquiries(ownInq);
        setCustomerInquiries(custInq);
        setAdminSupportMessages(supMsgs);
      } else {
        setManagedVenues([]);
        setOwnerInquiries([]);
        setCustomerInquiries([]);
        setAdminSupportMessages([]);
      }
    } catch (err) {
      console.error("Data sync error:", err);
    } finally {
      setLoadingData(false);
    }
  }, [user, isAdmin, refreshPublicCatalog]);
  useEffect(() => {
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);
  useEffect(() => {
    if (authReady && user) {
      void refreshData();
    } else if (authReady && !user) {
      setManagedVenues([]);
      setOwnerInquiries([]);
      setCustomerInquiries([]);
      setAdminSupportMessages([]);
    }
  }, [authReady, user, refreshData]);
  useEffect(() => {
    return subscribeLiveSync(refreshData);
  }, [refreshData]);
  const scrollMobileTop = () => {
    if (mobileScrollRef.current) {
      mobileScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    setCopiedDomain(false);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? String(err.code || "") : "";
      if (code === "auth/unauthorized-domain") {
        const hostname = window.location.hostname;
        setAuthError({
          code,
          unauthorizedDomain: hostname,
          message: `This domain (${hostname}) is not authorized in Firebase Authentication for project "${FIREBASE_PROJECT_ID}".`
        });
      } else if (code === "auth/popup-blocked") {
        setAuthError({
          code,
          message: "Sign-in popup was blocked by your browser. Please allow popups for this site and try again."
        });
      } else if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setAuthError({
          code,
          message: "Sign-in was cancelled before finishing. Please try again."
        });
      } else if (code === "auth/network-request-failed") {
        setAuthError({
          code,
          message: "Network error during sign-in. Please check your connection and try again."
        });
      } else {
        setAuthError({
          code,
          message: err instanceof Error ? err.message : "Sign-in could not be completed."
        });
      }
    } finally {
      setSigningIn(false);
    }
  };
  const handleCopyDomain = async (domain) => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2e3);
    } catch {
    }
  };
  const handleSignOut = async () => {
    await signOut(auth);
    if (panel === "admin") {
      setPanel("customer");
    }
  };
  const openMobileScreen = (target) => {
    setCatererSubmitNotice("");
    if (target === "register") {
      setRegisterMode("choose");
      setPanel("register");
    } else if (target === "register_banquet") {
      setRegisterMode("banquet");
      setOwnerInitialTab("register");
      setPanel("register");
    } else if (target === "register_caterer") {
      setRegisterMode("caterer");
      setPanel("register");
    } else if (target === "owner") {
      setRegisterMode("owner_manage");
      setOwnerInitialTab("venues");
      setPanel("register");
    } else if (target === "booking") {
      setBookingFilters({
        location: detectedCity || filters.location || "",
        query: "",
        date: "",
        shift: "any",
        guestCapacity: "",
        category: "all"
      });
      setPanel("booking");
    } else {
      setPanel(target);
    }
    scrollMobileTop();
  };
  const myCaterers = useMemo(() => {
    if (!user?.uid) return [];
    return allCaterers.filter((c) => !c.isShowcase && (c.ownerId === user.uid || isAdmin));
  }, [allCaterers, user, isAdmin]);
  const myCatererPosts = useMemo(() => {
    if (!user?.uid) return [];
    const myIds = new Set(myCaterers.map((c) => c.id));
    return allCatererPosts.filter((p) => !p.isShowcase && (p.ownerId === user.uid || myIds.has(p.catererId)));
  }, [allCatererPosts, myCaterers, user]);
  const usingShowcase = liveVenues.length === 0;
  const catalogVenues = useMemo(
    () => usingShowcase ? SHOWCASE_VENUES : liveVenues,
    [usingShowcase, liveVenues]
  );
  const catalogSlots = useMemo(
    () => usingShowcase ? SHOWCASE_SLOTS : liveSlots,
    [usingShowcase, liveSlots]
  );
  const myOwnedVenues = useMemo(
    () => user ? managedVenues.filter((v) => v.ownerId === user.uid) : [],
    [managedVenues, user]
  );
  const myOwnedInquiries = useMemo(
    () => user ? ownerInquiries.filter((i) => i.ownerId === user.uid) : [],
    [ownerInquiries, user]
  );
  const locationOptions = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const v of catalogVenues) {
      if (v.city) set.add(v.city);
      if (v.area && v.city) set.add(`${v.area}, ${v.city}`);
    }
    return Array.from(set).sort();
  }, [catalogVenues]);
  const cityOptions = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const v of catalogVenues) {
      if (v.city) set.add(v.city);
    }
    return Array.from(set).sort();
  }, [catalogVenues]);
  const runAutoDetectCity = useCallback(async (force = false) => {
    if (cityOptions.length === 0) return;
    setDetectingLocation(true);
    try {
      const { rawCity, matchedCity } = await detectUserCity(cityOptions, force);
      const bestCity = matchedCity || rawCity;
      if (bestCity) {
        setDetectedCity(bestCity);
        if (matchedCity && (!userChangedLocationRef.current || force)) {
          setFilters((prev) => ({ ...prev, location: matchedCity }));
          setBookingFilters((prev) => ({ ...prev, location: matchedCity }));
        } else if (force && bestCity) {
          setBookingFilters((prev) => ({ ...prev, location: bestCity }));
        }
      }
    } finally {
      setDetectingLocation(false);
    }
  }, [cityOptions]);
  useEffect(() => {
    if (cityOptions.length > 0 && !detectedCity) {
      void runAutoDetectCity(false);
    }
  }, [cityOptions, detectedCity, runAutoDetectCity]);
  const bookingFilteredVenues = useMemo(() => {
    const q = bookingFilters.query.trim().toLowerCase();
    const minGuests = Number(bookingFilters.guestCapacity) || 0;
    const loc = bookingFilters.location.trim().toLowerCase();
    return catalogVenues.filter((v) => {
      if (loc) {
        const combined = `${v.area}, ${v.city} ${v.address} ${v.landmark}`.toLowerCase();
        if (v.city.toLowerCase() !== loc && !combined.includes(loc)) return false;
      }
      if (q) {
        const hay = `${v.name} ${v.area} ${v.city} ${v.country} ${v.address} ${CATEGORY_LABEL[v.category]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (minGuests > 0 && v.maxCapacity < minGuests) return false;
      if (bookingFilters.category !== "all" && v.category !== bookingFilters.category) return false;
      if (bookingFilters.shift !== "any" && !venueSupportsShift(v, bookingFilters.shift)) return false;
      if (bookingFilters.date && !isVenueAvailableForSearch(v, bookingFilters.date, bookingFilters.shift, catalogSlots)) {
        return false;
      }
      return true;
    });
  }, [catalogVenues, catalogSlots, bookingFilters]);
  const areaOptions = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    const targetCity = filters.city.trim().toLowerCase();
    for (const v of catalogVenues) {
      if (targetCity && v.city.toLowerCase() !== targetCity) continue;
      if (v.area) set.add(v.area);
    }
    return Array.from(set).sort();
  }, [catalogVenues, filters.city]);
  const openDaysMap = useMemo(() => {
    const dates = getAllDatesInMonth(CURRENT_MONTH);
    const map = {};
    for (const v of catalogVenues) {
      let count = 0;
      for (const d of dates) {
        const info = getVenueDaySlots(v, d, catalogSlots);
        if (info.state === "available" || info.state === "partial") count += 1;
      }
      map[v.id] = count;
    }
    return map;
  }, [catalogVenues, catalogSlots]);
  const nextAvailableMap = useMemo(() => {
    const map = {};
    for (const v of catalogVenues) {
      map[v.id] = getNextAvailableDate(v, catalogSlots, "2026-12-19");
    }
    return map;
  }, [catalogVenues, catalogSlots]);
  const totalOpenDays = useMemo(
    () => Object.values(openDaysMap).reduce((sum, c) => sum + c, 0),
    [openDaysMap]
  );
  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.location.trim()) n += 1;
    if (filters.city) n += 1;
    if (filters.area) n += 1;
    if (filters.guestCapacity) n += 1;
    if (filters.date) n += 1;
    if (filters.shift !== "any") n += 1;
    if (filters.pricingFilter !== "all") n += 1;
    if (filters.amenities.length > 0) n += filters.amenities.length;
    return n;
  }, [filters]);
  const hasActiveFilters = useMemo(() => {
    return savedOnly || filters.query.trim() !== "" || filters.category !== "all" || activeFilterCount > 0;
  }, [savedOnly, filters, activeFilterCount]);
  const filteredVenues = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minGuests = Number(filters.guestCapacity) || 0;
    return catalogVenues.filter((v) => {
      if (savedOnly && !savedIds.includes(v.id)) return false;
      if (q) {
        const hay = `${v.name} ${v.area} ${v.city} ${v.country} ${v.address} ${CATEGORY_LABEL[v.category]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.location.trim()) {
        const loc = filters.location.trim().toLowerCase();
        const combined = `${v.area}, ${v.city} ${v.address} ${v.landmark}`.toLowerCase();
        if (v.city.toLowerCase() !== loc && !combined.includes(loc)) return false;
      }
      if (filters.city && v.city.toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      if (filters.area && v.area.toLowerCase() !== filters.area.toLowerCase()) {
        return false;
      }
      if (minGuests > 0 && v.maxCapacity < minGuests) return false;
      if (filters.category !== "all" && v.category !== filters.category) return false;
      if (filters.shift !== "any" && !venueSupportsShift(v, filters.shift)) return false;
      if (filters.date && !isVenueAvailableForSearch(v, filters.date, filters.shift, catalogSlots)) {
        return false;
      }
      if (filters.pricingFilter === "listed" && !v.pricingEnabled) return false;
      if (filters.pricingFilter === "custom" && v.pricingEnabled) return false;
      if (filters.pricingFilter === "under_300k" && (!v.pricingEnabled || v.startingPrice <= 0 || v.startingPrice > 3e5)) {
        return false;
      }
      if (filters.pricingFilter === "under_600k" && (!v.pricingEnabled || v.startingPrice <= 0 || v.startingPrice > 6e5)) {
        return false;
      }
      if (filters.amenities.length > 0) {
        for (const am of filters.amenities) {
          if (!v.amenities.includes(am)) return false;
        }
      }
      return true;
    });
  }, [catalogVenues, catalogSlots, filters, savedOnly, savedIds]);
  const featuredVenues = useMemo(
    () => catalogVenues.filter((v) => v.featured),
    [catalogVenues]
  );
  const availableThisMonthVenues = useMemo(
    () => [...catalogVenues].filter((v) => (openDaysMap[v.id] || 0) > 0).sort((a, b) => (openDaysMap[b.id] || 0) - (openDaysMap[a.id] || 0)),
    [catalogVenues, openDaysMap]
  );
  const popularVenues = useMemo(
    () => [...catalogVenues].sort(
      (a, b) => b.ratingAvg * 10 + b.reviewCount - (a.ratingAvg * 10 + a.reviewCount)
    ),
    [catalogVenues]
  );
  const recentlyAddedVenues = useMemo(
    () => [...catalogVenues].sort((a, b) => b.createdAtMs - a.createdAtMs),
    [catalogVenues]
  );
  const toggleAmenityFilter = (amenity) => {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity) ? prev.amenities.filter((a) => a !== amenity) : [...prev.amenities, amenity]
    }));
  };
  const pendingRegistrations = useMemo(
    () => managedVenues.filter((v) => v.approvalStatus === "pending"),
    [managedVenues]
  );
  const pendingApprovalsCount = pendingRegistrations.length;
  const pendingBookingRequests = useMemo(
    () => ownerInquiries.filter((i) => i.status === "pending"),
    [ownerInquiries]
  );
  const openSupportAlerts = useMemo(
    () => adminSupportMessages.filter((m) => m.status !== "resolved"),
    [adminSupportMessages]
  );
  const totalAdminAlerts = pendingRegistrations.length + pendingBookingRequests.length + openSupportAlerts.length;
  const recentAdminAlerts = useMemo(() => {
    const items = [
      ...pendingRegistrations.map((v) => ({
        id: `reg_${v.id}`,
        kind: "registration",
        section: "approvals",
        title: `Registration: ${v.name}`,
        subtitle: `${v.city} · Owner: ${v.ownerName || "New submission"}`,
        createdAtMs: v.createdAtMs
      })),
      ...pendingBookingRequests.map((i) => ({
        id: `bkg_${i.id}`,
        kind: "booking",
        section: "bookings",
        title: `Booking Request: ${i.venueName}`,
        subtitle: `${i.customerName} · ${formatShortDate(i.eventDate)} (${i.shift})`,
        createdAtMs: i.createdAtMs
      })),
      ...openSupportAlerts.map((m) => ({
        id: `sup_${m.id}`,
        kind: "support",
        section: "support",
        title: `Support: ${m.subject}`,
        subtitle: [m.userName, m.userPhone].filter(Boolean).join(" · ") || m.category.replace("_", " "),
        createdAtMs: m.createdAtMs
      }))
    ];
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 6);
  }, [pendingRegistrations, pendingBookingRequests, openSupportAlerts]);
  useEffect(() => {
    if (!notifOpen) return;
    const onMouseDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen]);
  const activeBanners = useMemo(() => {
    if (liveBanners.length === 0) return PROMO_BANNERS;
    return liveBanners.map((b) => ({
      id: b.id,
      kicker: b.kicker,
      title: b.title,
      subtitle: b.subtitle,
      cta: b.ctaLabel,
      image: b.imageUrl,
      action: b.targetType === "screen" ? {
        type: "screen",
        screen: b.targetValue === "register" ? "register" : "calendar"
      } : {
        type: "category",
        category: VENUE_CATEGORIES.some((c) => c.value === b.targetValue) ? b.targetValue : "wedding_banquet"
      }
    }));
  }, [liveBanners]);
  const isMobileAppActive = !isDesktop;
  const mobileAppView = /* @__PURE__ */ jsx("div", { className: "flex flex-col items-center w-full", children: /* @__PURE__ */ jsxs("div", { className: "relative flex flex-col w-full min-h-[100dvh] bg-[#F8F5EF] overflow-x-clip", children: [
    panel !== "customer" && /* @__PURE__ */ jsxs("header", { className: "shrink-0 mx-2 mt-2 bg-gradient-to-b from-[#14243A] to-[#1B2F4B] text-white rounded-[20px] border-2 border-[#A67C37] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs", children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => openMobileScreen("customer"),
          className: "flex items-center gap-2.5 text-left min-w-0",
          children: [
            /* @__PURE__ */ jsx(PavilionLogoMark, { size: "sm", inverted: true }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxs("p", { className: "font-display text-base font-bold tracking-tight text-[#F8F5EF] leading-tight truncate", children: [
                "Ronaq",
                " ",
                /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.9em] font-semibold text-[#D5B477]", children: [
                  "(",
                  /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                  ")"
                ] })
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#D5B477] leading-tight truncate", children: panel === "calendar" ? "Monthly Schedule" : panel === "caterers" ? "Verified Caterers & Menus" : panel === "register" ? (registerMode === "caterer" ? "Register as Caterer" : registerMode === "banquet" ? "Register Your Banquet" : registerMode === "owner_manage" ? "Banquet Owner Console" : registerMode === "caterer_manage" ? "Caterer Dashboard" : "Register Business") : "Book a Banquet" })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-1.5 shrink-0", children: /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => setSupportModalOpen(true),
          "aria-label": "Support",
          className: "h-9 px-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-[#D5B477]/40 inline-flex items-center gap-1 text-[11px] font-semibold text-[#F8F5EF] transition-colors shrink-0",
          children: [
            /* @__PURE__ */ jsx(Headphones, { className: "w-3.5 h-3.5 text-[#D5B477]" }),
            /* @__PURE__ */ jsx("span", { children: "Support" })
          ]
        }
      ) })
    ] }),
    /* @__PURE__ */ jsx(
      "div",
      {
        ref: mobileScrollRef,
        className: "flex-1 pb-[72px] lg:pb-4 min-w-0",
        children: panel === "customer" ? /* @__PURE__ */ jsxs("main", { className: "space-y-3 pb-1 min-w-0", children: [
          /* @__PURE__ */ jsxs("header", { className: "mx-2 mt-2 bg-gradient-to-b from-[#14243A] to-[#1B2F4B] text-white rounded-[22px] border-2 border-[#A67C37] px-3.5 pt-3 pb-3.5 space-y-2 shadow-[0_6px_18px_rgba(20,36,58,0.16)]", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => openMobileScreen("customer"),
                  className: "flex items-center gap-2 text-left min-w-0",
                  children: [
                    /* @__PURE__ */ jsx(PavilionLogoMark, { size: "sm", inverted: true }),
                    /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxs("h1", { className: "font-display text-[15px] font-bold tracking-tight text-[#F8F5EF] leading-tight whitespace-nowrap", children: [
                        "Ronaq",
                        " ",
                        /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.92em] font-semibold text-[#D5B477]", children: [
                          "(",
                          /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                          ")"
                        ] })
                      ] }),
                      /* @__PURE__ */ jsx("p", { className: "text-[10px] text-[#D5B477] font-medium leading-tight truncate", children: "Elegant Venues · Grand Events" })
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsx("div", { className: "flex items-center gap-1.5 shrink-0", children: /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setSupportModalOpen(false);
                    openMobileScreen("register");
                  },
                  className: "h-8 px-3 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-[11px] font-bold shadow-xs whitespace-nowrap active:scale-95 transition-transform",
                  children: "Register Now"
                }
              ) })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0 h-9 rounded-xl bg-white text-[#14243A] px-2.5 flex items-center gap-1.5 border border-[#E7DFD1] shadow-xs", children: [
                /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0" }),
                /* @__PURE__ */ jsx("label", { htmlFor: "mobile-location-select", className: "sr-only", children: "Select location" }),
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    id: "mobile-location-select",
                    value: filters.location,
                    onChange: (e) => {
                      userChangedLocationRef.current = true;
                      setFilters((prev) => ({ ...prev, location: e.target.value }));
                    },
                    className: "w-full bg-transparent text-xs font-semibold text-[#14243A] focus:outline-none truncate cursor-pointer",
                    children: [
                      /* @__PURE__ */ jsx("option", { value: "", children: detectingLocation ? "Detecting city..." : "All Locations" }),
                      locationOptions.map((loc) => /* @__PURE__ */ jsx("option", { value: loc, children: loc }, loc))
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setFilterSheetOpen(true),
                  "aria-label": "Open advanced search options",
                  title: "Advanced Search",
                  className: "relative w-9 h-9 rounded-xl bg-white text-[#14243A] border border-[#D5B477]/70 flex items-center justify-center shadow-xs shrink-0 active:scale-95 transition-transform",
                  children: [
                    /* @__PURE__ */ jsx(SlidersHorizontal, { className: "w-3.5 h-3.5" }),
                    activeFilterCount > 0 && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D5B477] text-[#14243A] text-[9px] font-mono font-bold tabular-nums flex items-center justify-center shadow-xs", children: activeFilterCount })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsx("label", { htmlFor: "mobile-banquet-search", className: "sr-only", children: "Search banquet or location" }),
              /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  id: "mobile-banquet-search",
                  type: "text",
                  value: filters.query,
                  onChange: (e) => setFilters((prev) => ({ ...prev, query: e.target.value })),
                  placeholder: "Search banquet or location",
                  className: "w-full h-9 pl-8 pr-8 rounded-xl bg-white text-xs text-[#14243A] placeholder:text-slate-500 border border-[#E7DFD1] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              ),
              filters.query && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setFilters((prev) => ({ ...prev, query: "" })),
                  "aria-label": "Clear search",
                  className: "absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#14243A]",
                  children: /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" })
                }
              )
            ] })
          ] }),
          !isInstalledApp && !installDismissed && installPrompt && /* @__PURE__ */ jsxs("section", { "aria-label": "Install mobile app", className: "mx-3 rounded-2xl bg-white border border-[#D5B477]/70 px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-xs", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
              /* @__PURE__ */ jsx(PavilionLogoMark, { size: "sm" }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-[#14243A] leading-tight truncate", children: "Install Ronaq App" }),
                /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 leading-tight truncate", children: "Full-screen mobile experience" })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => void handleInstallAndroidApp(),
                  className: "h-8 px-3 rounded-xl bg-[#14243A] hover:bg-[#1E3454] text-[#D5B477] text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform",
                  children: [
                    /* @__PURE__ */ jsx(Smartphone, { className: "w-3.5 h-3.5" }),
                    "Install"
                  ]
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setInstallDismissed(true),
                  "aria-label": "Dismiss install prompt",
                  className: "h-8 w-8 rounded-xl text-slate-400 hover:text-[#14243A] flex items-center justify-center",
                  children: /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsx("section", { "aria-label": "Quick filters", className: "px-4 min-w-0", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-1.5 w-full", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => setFilterSheetOpen(true),
                className: `flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors ${filters.date ? "border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                children: [
                  /* @__PURE__ */ jsx(CalendarDays, { className: "w-3 h-3 text-[#8C6A2B] shrink-0" }),
                  /* @__PURE__ */ jsx("span", { className: "truncate", children: filters.date || "Event Date" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => setFilterSheetOpen(true),
                className: `flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors ${filters.guestCapacity ? "border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                children: [
                  /* @__PURE__ */ jsx(Users, { className: "w-3 h-3 text-[#8C6A2B] shrink-0" }),
                  /* @__PURE__ */ jsx("span", { className: "truncate", children: filters.guestCapacity ? `${filters.guestCapacity}+` : "Guests" })
                ]
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setFilterSheetOpen(true),
                className: `flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center transition-colors ${filters.shift !== "any" ? "border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                children: /* @__PURE__ */ jsx("span", { className: "truncate", children: filters.shift === "any" ? "Day / Night" : filters.shift === "day" ? "Daytime" : "Night" })
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => setSavedOnly((s) => !s),
                className: `flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors ${savedOnly ? "border-rose-700 bg-rose-50 text-rose-800 font-semibold" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                children: [
                  /* @__PURE__ */ jsx(
                    Heart,
                    {
                      className: `w-3 h-3 shrink-0 ${savedOnly ? "fill-rose-600 text-rose-600" : "text-slate-500"}`
                    }
                  ),
                  /* @__PURE__ */ jsxs("span", { className: "truncate", children: [
                    "Saved",
                    savedIds.length > 0 ? ` (${savedIds.length})` : ""
                  ] })
                ]
              }
            )
          ] }) }),
          /* @__PURE__ */ jsxs("section", { "aria-label": "Banquet categories", className: "space-y-2 min-w-0", children: [
            /* @__PURE__ */ jsxs("div", { className: "px-4 flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsx("h2", { className: "font-display text-sm font-bold text-[#14243A]", children: "Banquet categories" }),
              /* @__PURE__ */ jsxs("span", { className: "text-[11px] font-semibold text-[#8C6A2B] tabular-nums", children: [
                VENUE_CATEGORIES.length,
                " groups"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation scroll-px-4 px-4 pb-2 flex flex-nowrap items-center gap-1.5 pavilion-scrollbar-x", children: [
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setFilters((prev) => ({ ...prev, category: "all" })),
                  className: `min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap border shrink-0 transition-colors ${filters.category === "all" ? "border-[#14243A] bg-[#14243A] text-[#F8F5EF] shadow-xs" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                  children: "All Banquets"
                }
              ),
              VENUE_CATEGORIES.map((cat, idx) => {
                const active = filters.category === cat.value;
                return /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => setFilters((prev) => ({
                      ...prev,
                      category: prev.category === cat.value ? "all" : cat.value
                    })),
                    className: `min-h-[36px] pl-1.5 pr-2.5 rounded-xl text-[11px] font-semibold whitespace-nowrap border shrink-0 inline-flex items-center gap-1.5 transition-colors ${active ? "border-[#14243A] bg-[#14243A] text-[#F8F5EF] shadow-xs" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                    children: [
                      /* @__PURE__ */ jsx(
                        "span",
                        {
                          className: `w-6 h-6 rounded-md text-[10px] font-mono font-bold tabular-nums flex items-center justify-center shrink-0 ${active ? "bg-[#D5B477] text-[#14243A]" : "bg-[#F6EFE1] text-[#8C6A2B]"}`,
                          children: String(idx + 1).padStart(2, "0")
                        }
                      ),
                      /* @__PURE__ */ jsx("span", { children: cat.label })
                    ]
                  },
                  cat.value
                );
              }),
              /* @__PURE__ */ jsx("span", { className: "w-1.5 shrink-0", "aria-hidden": "true" })
            ] })
          ] }),
          loadingData ? /* @__PURE__ */ jsx("div", { className: "px-4 space-y-4", children: [1, 2].map((n) => /* @__PURE__ */ jsxs(
            "div",
            {
              className: "bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse",
              children: [
                /* @__PURE__ */ jsx("div", { className: "aspect-[16/10] bg-slate-200" }),
                /* @__PURE__ */ jsxs("div", { className: "p-3.5 space-y-2", children: [
                  /* @__PURE__ */ jsx("div", { className: "h-3 w-1/2 bg-slate-200 rounded" }),
                  /* @__PURE__ */ jsx("div", { className: "h-4 w-3/4 bg-slate-200 rounded" })
                ] })
              ]
            },
            n
          )) }) : hasActiveFilters ? (
            /* Mobile Filtered Search Results */
            /* @__PURE__ */ jsxs("section", { className: "px-4 space-y-3.5", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxs("h2", { className: "font-display text-lg font-semibold text-slate-900", children: [
                  "Results (",
                  filteredVenues.length,
                  ")"
                ] }),
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setFilters(DEFAULT_FILTERS);
                      setSavedOnly(false);
                    },
                    className: "min-h-[36px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 inline-flex items-center gap-1",
                    children: [
                      /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" }),
                      "Reset"
                    ]
                  }
                )
              ] }),
              filteredVenues.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3", children: [
                /* @__PURE__ */ jsx(Filter, { className: "w-6 h-6 text-slate-400 mx-auto" }),
                /* @__PURE__ */ jsx("p", { className: "font-display text-base font-semibold text-slate-900", children: savedOnly ? "No saved banquets yet" : "No matching banquets found" }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600", children: savedOnly ? "Tap the heart icon on any banquet hall to build your shortlist." : "Try clearing your date, guest count, or amenity filter to see all open halls." }),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setFilters(DEFAULT_FILTERS);
                      setSavedOnly(false);
                    },
                    className: "h-11 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold",
                    children: "Show All Banquets"
                  }
                )
              ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-3.5", children: filteredVenues.map((venue) => /* @__PURE__ */ jsx(
                MobileVenueCard,
                {
                  venue,
                  saved: savedIds.includes(venue.id),
                  onToggleSave: toggleSaveVenue,
                  nextAvailableDate: nextAvailableMap[venue.id] ?? null,
                  onSelect: (v) => {
                    setSelectedInitialDate(filters.date || void 0);
                    setSelectedVenue(v);
                  }
                },
                venue.id
              )) })
            ] })
          ) : (
            /* Mobile Home Discovery Feeds — Compact Horizontal Scrollable Carousels */
            /* @__PURE__ */ jsxs("div", { className: "space-y-4 min-w-0", children: [
              featuredVenues.length > 0 && /* @__PURE__ */ jsx(
                HorizontalCarouselSection,
                {
                  title: "Featured Banquets",
                  subtitle: `${featuredVenues.length} halls`,
                  venues: featuredVenues,
                  keyPrefix: "feat",
                  savedIds,
                  nextAvailableMap,
                  onToggleSave: toggleSaveVenue,
                  onSelectVenue: (v) => {
                    setSelectedInitialDate(void 0);
                    setSelectedVenue(v);
                  }
                }
              ),
              /* @__PURE__ */ jsx(
                HorizontalCarouselSection,
                {
                  title: "Available This Month",
                  actionLabel: "Schedule →",
                  onAction: () => openMobileScreen("calendar"),
                  venues: availableThisMonthVenues,
                  keyPrefix: "avail",
                  savedIds,
                  nextAvailableMap,
                  onToggleSave: toggleSaveVenue,
                  onSelectVenue: (v) => {
                    setSelectedInitialDate(void 0);
                    setSelectedVenue(v);
                  }
                }
              ),
              /* @__PURE__ */ jsx(
                HorizontalCarouselSection,
                {
                  title: "Popular Banquets",
                  subtitle: "Top rated",
                  venues: popularVenues,
                  keyPrefix: "pop",
                  savedIds,
                  nextAvailableMap,
                  onToggleSave: toggleSaveVenue,
                  onSelectVenue: (v) => {
                    setSelectedInitialDate(void 0);
                    setSelectedVenue(v);
                  }
                }
              ),
              /* @__PURE__ */ jsxs("section", { className: "px-4 space-y-2.5", children: [
                /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Recently Added" }),
                /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl divide-y divide-[#F0EAE0] overflow-hidden shadow-[0_2px_10px_rgba(20,36,58,0.04)]", children: recentlyAddedVenues.slice(0, 4).map((venue) => /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setSelectedInitialDate(void 0);
                      setSelectedVenue(venue);
                    },
                    className: "w-full p-3 flex items-center gap-3 text-left active:bg-[#F8F5EF] transition-colors",
                    children: [
                      /* @__PURE__ */ jsx("div", { className: "w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#E7DFD1] bg-[#F8F5EF] flex items-center justify-center", children: /* @__PURE__ */ jsx(
                        VenueImage,
                        {
                          src: venue.gallery[0],
                          alt: venue.name,
                          className: "w-full h-full object-cover object-center"
                        }
                      ) }),
                      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1 space-y-0.5", children: [
                        /* @__PURE__ */ jsx("p", { className: "font-display text-sm font-semibold text-[#14243A] truncate", children: venue.name }),
                        /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 truncate", children: [
                          venue.area,
                          ", ",
                          venue.city,
                          " · ",
                          venue.minCapacity,
                          "–",
                          venue.maxCapacity,
                          " ",
                          "guests"
                        ] }),
                        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 text-[11px] pt-0.5", children: [
                          /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold text-[#14243A] tabular-nums truncate", children: venue.pricingEnabled && venue.startingPrice > 0 ? `From ${formatCurrency(venue.startingPrice)}` : "Custom quote" }),
                          /* @__PURE__ */ jsx("span", { className: "font-mono text-[#8C6A2B] font-semibold tabular-nums shrink-0", children: formatCompactNextDate(nextAvailableMap[venue.id] ?? null) })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4 text-[#8C6A2B]/70 shrink-0" })
                    ]
                  },
                  `rec_${venue.id}`
                )) })
              ] }),
              /* @__PURE__ */ jsx(
                HorizontalCarouselSection,
                {
                  title: `All Banquets (${catalogVenues.length})`,
                  venues: catalogVenues,
                  keyPrefix: "all",
                  savedIds,
                  nextAvailableMap,
                  onToggleSave: toggleSaveVenue,
                  onSelectVenue: (v) => {
                    setSelectedInitialDate(void 0);
                    setSelectedVenue(v);
                  }
                }
              ),
              /* @__PURE__ */ jsx(
                PromoBannerStrip,
                {
                  banners: activeBanners,
                  onSelectBanner: (banner) => {
                    if (banner.action.type === "category") {
                      const targetCat = banner.action.category;
                      setFilters((prev) => ({ ...prev, category: targetCat }));
                    } else {
                      openMobileScreen(banner.action.screen);
                    }
                  }
                }
              )
            ] })
          ),
          /* @__PURE__ */ jsxs("footer", { className: "mx-3 mt-0 rounded-2xl bg-[#14243A] border border-[#A67C37]/80 px-4 py-3 text-white flex items-center justify-between gap-3 shadow-xs", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
              /* @__PURE__ */ jsx(PavilionLogoMark, { size: "sm" }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("p", { className: "font-display text-sm font-bold text-[#F8F5EF] leading-tight", children: [
                  "Ronaq",
                  " ",
                  /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.92em] font-semibold text-[#D5B477]", children: [
                    "(",
                    /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                    ")"
                  ] })
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-300 leading-snug mt-0.5", children: "Facing any issue? Reach our admin team anytime." })
              ] })
            ] }),
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => setSupportModalOpen(true),
                className: "h-9 px-3.5 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 transition-transform",
                children: [
                  /* @__PURE__ */ jsx(Headphones, { className: "w-3.5 h-3.5" }),
                  "Support"
                ]
              }
            )
          ] })
        ] }) : panel === "caterers" ? /* @__PURE__ */ jsx(
          CaterersView,
          {
            caterers: allCaterers,
            posts: allCatererPosts
          }
        ) : panel === "calendar" ? /* @__PURE__ */ jsx(
          AvailabilityOverview,
          {
            venues: catalogVenues,
            slots: catalogSlots,
            onSelectVenueDate: (venue, date) => {
              setSelectedInitialDate(date);
              setSelectedVenue(venue);
            }
          }
        ) : panel === "register" ? /* @__PURE__ */ jsxs("div", { className: "py-4 px-4 space-y-4", children: [
          catererSubmitNotice && /* @__PURE__ */ jsxs("div", { className: "rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-emerald-900", children: catererSubmitNotice }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setRegisterMode("caterer_manage"), className: "h-9 px-3.5 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold", children: "Open Caterer Dashboard" })
          ] }),
          registerMode === "choose" ? /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Register on Ronaq" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-1", children: "Choose whether you are listing a banquet hall or a catering service." })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 gap-3", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setOwnerInitialTab("register");
                    setRegisterMode("banquet");
                  },
                  className: "p-4 rounded-2xl bg-white border-2 border-[#E7DFD1] hover:border-[#D5B477] text-left flex items-start gap-3.5 shadow-xs active:scale-[0.99] transition-transform",
                  children: [
                    /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsx(Building2, { className: "w-6 h-6" }) }),
                    /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                      /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Register Banquet" }),
                      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "List your marriage hall, marquee, shade hall, or lawn with shift availability & pricing." })
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setRegisterMode("caterer"),
                  className: "p-4 rounded-2xl bg-white border-2 border-[#E7DFD1] hover:border-[#D5B477] text-left flex items-start gap-3.5 shadow-xs active:scale-[0.99] transition-transform",
                  children: [
                    /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#D5B477] text-[#14243A] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-6 h-6" }) }),
                    /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                      /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Register as Caterer" }),
                      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "List your catering business, cuisines, food packages, PDF menu & gallery for Admin verification." })
                    ] })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-[#E7DFD1] space-y-2", children: [
              /* @__PURE__ */ jsx("p", { className: "text-[11px] font-semibold uppercase tracking-wider text-slate-500", children: "Already Registered?" }),
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setOwnerInitialTab("venues");
                      setRegisterMode("owner_manage");
                    },
                    className: "h-10 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs font-semibold text-[#14243A] hover:bg-[#FAF7F2]",
                    children: "Manage My Banquets"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setRegisterMode("caterer_manage"),
                    className: "h-10 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs font-semibold text-[#14243A] hover:bg-[#FAF7F2]",
                    children: "Caterer Posts & Profile"
                  }
                )
              ] })
            ] })
          ] }) : registerMode === "banquet" || registerMode === "owner_manage" ? /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => setRegisterMode("choose"), className: "inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A2B]", children: [
              /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" }),
              "Back to Registration Options"
            ] }),
            /* @__PURE__ */ jsx(Suspense, { fallback: /* @__PURE__ */ jsx("div", { className: "p-8 text-center text-sm text-slate-500", children: "Loading Owner Console..." }), children: /* @__PURE__ */ jsx(
              OwnerPanel,
              {
                user,
                isAdmin,
                initialTab: registerMode === "banquet" ? "register" : "venues",
                myVenues: myOwnedVenues,
                allSlots: liveSlots,
                ownerInquiries: myOwnedInquiries,
                customerInquiries,
                onSignIn: handleSignIn,
                onRefreshData: refreshData,
                onPreviewVenue: (venue) => {
                  setSelectedInitialDate(void 0);
                  setSelectedVenue(venue);
                }
              }
            ) })
          ] }) : registerMode === "caterer_manage" ? /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => setRegisterMode("choose"), className: "inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A2B]", children: [
              /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" }),
              "Back to Registration Options"
            ] }),
            /* @__PURE__ */ jsx(
              CatererDashboard,
              {
                user,
                myCaterers,
                myPosts: myCatererPosts,
                onSignIn: handleSignIn,
                onRegisterCaterer: () => setRegisterMode("caterer"),
                onRefreshCaterers: refreshData
              }
            )
          ] }) : !user ? /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => setRegisterMode("choose"), className: "inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A2B]", children: [
              /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" }),
              "Back to Registration Options"
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-4", children: [
              /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-6 h-6" }) }),
              /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Register as Caterer" }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Sign in with Google to submit your catering business, upload your PDF menu, track Admin approval, and publish menu posts from your phone." })
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => void handleSignIn(),
                  className: "w-full h-12 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-sm font-bold active:scale-[0.99] transition-all",
                  children: "Continue with Google"
                }
              )
            ] })
          ] }) : /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => setRegisterMode("choose"), className: "inline-flex items-center gap-1 text-xs font-semibold text-[#8C6A2B]", children: [
              /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" }),
              "Back to Registration Options"
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Register as Caterer" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-0.5", children: "Submit your catering profile and PDF menu for Ronaq Admin approval." })
            ] }),
            /* @__PURE__ */ jsx(
              CatererForm,
              {
                defaultOwnerName: user.displayName || "",
                isAdmin,
                onCancel: () => setRegisterMode("choose"),
                onSubmit: async (data) => {
                  await createCatererRegistration(user.uid, data, false);
                  await refreshData();
                  setCatererSubmitNotice("Catering business submitted! Once Ronaq Admin approves your registration, your profile & approved posts will appear live on Mobile.");
                  setRegisterMode("choose");
                  scrollMobileTop();
                }
              }
            )
          ] })
        ] }) : !user ? /* @__PURE__ */ jsx("div", { className: "px-4 py-10", children: /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-4", children: [
          /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(ClipboardList, { className: "w-6 h-6" }) }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Book a Banquet" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Sign in with Google to submit a booking request, browse available banquets & halls, and track confirmation updates." })
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void handleSignIn(), className: "w-full h-12 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-sm font-bold active:scale-[0.99] transition-all", children: "Sign in with Google" })
        ] }) }) : /* @__PURE__ */ jsxs("div", { className: "py-4 space-y-4 overflow-x-clip", children: [
          /* @__PURE__ */ jsxs("div", { className: "px-4 space-y-1", children: [
            /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Book a Banquet" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600", children: "Your current city is selected automatically. Enter your event details to view available banquets, halls & ballrooms." })
          ] }),
          /* @__PURE__ */ jsxs("section", { "aria-label": "Booking search panel", className: "mx-3 bg-gradient-to-b from-[#14243A] to-[#1B2F4B] text-white rounded-[20px] border-2 border-[#A67C37] p-3.5 space-y-2.5 shadow-[0_6px_18px_rgba(20,36,58,0.14)]", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0 h-9 rounded-xl bg-white text-[#14243A] px-2.5 flex items-center gap-1.5 border border-[#E7DFD1] shadow-xs", children: [
                /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0" }),
                /* @__PURE__ */ jsx("label", { htmlFor: "booking-location-select", className: "sr-only", children: "Current city" }),
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    id: "booking-location-select",
                    value: bookingFilters.location,
                    onChange: (e) => {
                      userChangedLocationRef.current = true;
                      setBookingFilters((prev) => ({ ...prev, location: e.target.value }));
                    },
                    className: "w-full bg-transparent text-xs font-semibold text-[#14243A] focus:outline-none truncate cursor-pointer",
                    children: [
                      /* @__PURE__ */ jsx("option", { value: "", children: detectingLocation ? "Detecting current city..." : "All Cities" }),
                      detectedCity && !locationOptions.includes(detectedCity) && /* @__PURE__ */ jsx("option", { value: detectedCity, children: `${detectedCity} (Current City)` }),
                      locationOptions.map((loc) => /* @__PURE__ */ jsx("option", { value: loc, children: loc === detectedCity ? `${loc} (Current City)` : loc }, loc))
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => void runAutoDetectCity(true),
                  disabled: detectingLocation,
                  "aria-label": "Detect my current city",
                  title: "Detect my current city",
                  className: "w-9 h-9 rounded-xl bg-white text-[#14243A] border border-[#D5B477]/70 flex items-center justify-center shadow-xs shrink-0 active:scale-95 transition-transform disabled:opacity-60",
                  children: /* @__PURE__ */ jsx(Crosshair, { className: `w-4 h-4 text-[#8C6A2B] ${detectingLocation ? "animate-spin" : ""}` })
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsx("label", { htmlFor: "booking-banquet-search", className: "sr-only", children: "Search banquet, hall, ballroom or area" }),
              /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  id: "booking-banquet-search",
                  type: "text",
                  value: bookingFilters.query,
                  onChange: (e) => setBookingFilters((prev) => ({ ...prev, query: e.target.value })),
                  placeholder: "Search banquet, hall, ballroom or area",
                  className: "w-full h-9 pl-8 pr-8 rounded-xl bg-white text-xs text-[#14243A] placeholder:text-slate-500 border border-[#E7DFD1] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                }
              ),
              bookingFilters.query && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setBookingFilters((prev) => ({ ...prev, query: "" })),
                  "aria-label": "Clear search",
                  className: "absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#14243A]",
                  children: /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" })
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
              /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("label", { htmlFor: "booking-event-date", className: "block text-[10px] font-semibold uppercase tracking-wide text-[#D5B477]", children: "Event Date" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    id: "booking-event-date",
                    type: "date",
                    value: bookingFilters.date,
                    onChange: (e) => setBookingFilters((prev) => ({ ...prev, date: e.target.value })),
                    className: "w-full h-9 px-2.5 rounded-xl bg-white text-xs font-medium text-[#14243A] border border-[#E7DFD1] focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("label", { htmlFor: "booking-guests", className: "block text-[10px] font-semibold uppercase tracking-wide text-[#D5B477]", children: "Guests" }),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    id: "booking-guests",
                    type: "number",
                    min: 1,
                    value: bookingFilters.guestCapacity,
                    onChange: (e) => setBookingFilters((prev) => ({ ...prev, guestCapacity: e.target.value })),
                    placeholder: "e.g. 300",
                    className: "w-full h-9 px-2.5 rounded-xl bg-white text-xs font-medium text-[#14243A] placeholder:text-slate-400 border border-[#E7DFD1] focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
              /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("label", { htmlFor: "booking-shift", className: "block text-[10px] font-semibold uppercase tracking-wide text-[#D5B477]", children: "Shift" }),
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    id: "booking-shift",
                    value: bookingFilters.shift,
                    onChange: (e) => setBookingFilters((prev) => ({ ...prev, shift: e.target.value })),
                    className: "w-full h-9 px-2.5 rounded-xl bg-white text-xs font-semibold text-[#14243A] border border-[#E7DFD1] focus:outline-none",
                    children: [
                      /* @__PURE__ */ jsx("option", { value: "any", children: "Day or Night" }),
                      /* @__PURE__ */ jsx("option", { value: "day", children: "Daytime" }),
                      /* @__PURE__ */ jsx("option", { value: "night", children: "Night" })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("label", { htmlFor: "booking-category", className: "block text-[10px] font-semibold uppercase tracking-wide text-[#D5B477]", children: "Venue Type" }),
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    id: "booking-category",
                    value: bookingFilters.category,
                    onChange: (e) => setBookingFilters((prev) => ({ ...prev, category: e.target.value })),
                    className: "w-full h-9 px-2.5 rounded-xl bg-white text-xs font-semibold text-[#14243A] border border-[#E7DFD1] focus:outline-none",
                    children: [
                      /* @__PURE__ */ jsx("option", { value: "all", children: "All Banquets & Halls" }),
                      VENUE_CATEGORIES.map((cat) => /* @__PURE__ */ jsx("option", { value: cat.value, children: cat.label }, cat.value))
                    ]
                  }
                )
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("section", { className: "px-4 space-y-3", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxs("h2", { className: "font-display text-base font-semibold text-[#14243A]", children: [
                bookingFilters.location ? `Available in ${bookingFilters.location}` : "Available Banquets, Halls & Ballrooms",
                " (",
                bookingFilteredVenues.length,
                ")"
              ] }),
              (bookingFilters.query || bookingFilters.date || bookingFilters.guestCapacity || bookingFilters.shift !== "any" || bookingFilters.category !== "all" || bookingFilters.location) && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setBookingFilters({
                    location: "",
                    query: "",
                    date: "",
                    shift: "any",
                    guestCapacity: "",
                    category: "all"
                  }),
                  className: "text-[11px] font-semibold text-[#8C6A2B] underline shrink-0",
                  children: "Show All Cities"
                }
              )
            ] }),
            bookingFilteredVenues.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-2", children: [
              /* @__PURE__ */ jsx(Building2, { className: "w-7 h-7 text-[#8C6A2B] mx-auto" }),
              /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: "No available banquets match this search" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Try choosing another city, date, shift, or guest capacity." }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setBookingFilters({
                    location: "",
                    query: "",
                    date: "",
                    shift: "any",
                    guestCapacity: "",
                    category: "all"
                  }),
                  className: "mt-1 h-9 px-4 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold",
                  children: "Show All Available Banquets"
                }
              )
            ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: bookingFilteredVenues.map((venue) => /* @__PURE__ */ jsx(
              MobileVenueCard,
              {
                venue,
                compact: false,
                saved: savedIds.includes(venue.id),
                onToggleSave: toggleSaveVenue,
                nextAvailableDate: bookingFilters.date || nextAvailableMap[venue.id] || null,
                onSelect: (v) => {
                  setSelectedInitialDate(bookingFilters.date || nextAvailableMap[v.id] || void 0);
                  setSelectedVenue(v);
                }
              },
              `booking_card_${venue.id}`
            )) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "px-4 space-y-2.5 pt-2 border-t border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-[#14243A]", children: "My Banquet Bookings" }),
            !user ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 flex items-center justify-between gap-3", children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A]", children: "Track your booking requests" }),
                /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Sign in with Google to view confirmation updates." })
              ] }),
              /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void handleSignIn(), className: "h-9 px-3.5 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold shrink-0", children: "Sign In" })
            ] }) : customerInquiries.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-5 text-center space-y-1", children: [
              /* @__PURE__ */ jsx(ClipboardList, { className: "w-6 h-6 text-[#8C6A2B] mx-auto" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A]", children: "No bookings submitted yet" }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Tap any available banquet above to view details and send your booking inquiry." })
            ] }) : customerInquiries.map((inq) => /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-3.5 space-y-1.5", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsx("p", { className: "text-sm font-bold text-[#14243A] truncate", children: inq.venueName }),
                /* @__PURE__ */ jsx("span", { className: `px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${inq.status === "confirmed" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : inq.status === "declined" || inq.status === "cancelled" ? "bg-rose-50 text-rose-800 border border-rose-200" : "bg-amber-50 text-amber-900 border border-amber-200"}`, children: inq.status })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-600", children: [
                formatShortDate(inq.eventDate),
                " · ",
                inq.shift === "day" ? "Daytime" : "Night",
                " · ",
                inq.guestCount,
                " guests"
              ] }),
              inq.ownerNotes && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 pt-1 border-t border-[#F0EAE0]", children: [
                "Owner note: ",
                inq.ownerNotes
              ] })
            ] }, inq.id))
          ] })
        ] })
      }
    ),
    /* @__PURE__ */ jsx(
      "nav",
      {
        "aria-label": "Mobile app navigation",
        className: "fixed lg:sticky bottom-0 inset-x-0 z-30 shrink-0 bg-white border-t border-[#E7DFD1] pb-safe shadow-[0_-2px_10px_rgba(20,36,58,0.06)]",
        children: /* @__PURE__ */ jsx("div", { className: "grid grid-cols-5 h-16", children: [
          {
            id: "customer",
            label: "Explore",
            icon: Compass,
            active: panel === "customer" && !supportModalOpen
          },
          {
            id: "caterers",
            label: "Caterers",
            icon: UtensilsCrossed,
            active: panel === "caterers" && !supportModalOpen
          },
          {
            id: "calendar",
            label: "Schedule",
            icon: CalendarDays,
            active: panel === "calendar" && !supportModalOpen
          },
          {
            id: "register",
            label: "Register",
            icon: Plus,
            active: panel === "register" && !supportModalOpen
          },
          {
            id: "booking",
            label: "Booking",
            icon: ClipboardList,
            active: (panel === "booking" || panel === "owner") && !supportModalOpen
          }
        ].map((tab) => {
          const Icon = tab.icon;
          return /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                setSupportModalOpen(false);
                openMobileScreen(tab.id);
              },
              className: `relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${tab.active ? "text-[#14243A] font-semibold" : "text-slate-500"}`,
              children: [
                tab.active && /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: "absolute top-0 inset-x-3 h-[2.5px] rounded-full bg-[#D5B477]",
                    "aria-hidden": "true"
                  }
                ),
                /* @__PURE__ */ jsx(Icon, { className: "w-5 h-5" }),
                /* @__PURE__ */ jsx("span", { children: tab.label })
              ]
            },
            tab.id
          );
        }) })
      }
    ),
    filterSheetOpen && /* @__PURE__ */ jsxs(
      "div",
      {
        className: "fixed lg:absolute inset-0 z-50 bg-[#0D192B]/65 backdrop-blur-xs flex flex-col justify-start pt-3 pb-3 gap-3 overflow-hidden",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "Advanced Search",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "mx-2.5 bg-white rounded-3xl max-h-[calc(100%-122px)] flex flex-col overflow-hidden shadow-2xl border border-[#E7DFD1]", children: [
            /* @__PURE__ */ jsx("div", { className: "pt-2 pb-0.5 flex justify-center", children: /* @__PURE__ */ jsx("span", { className: "w-9 h-1 rounded-full bg-[#DFD6C5]", "aria-hidden": "true" }) }),
            /* @__PURE__ */ jsxs("div", { className: "px-4 py-1.5 border-b border-[#F0EAE0] flex items-center justify-between", children: [
              /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-semibold text-[#14243A]", children: "Advanced Search" }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setFilterSheetOpen(false),
                  "aria-label": "Close advanced search",
                  className: "w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-[#14243A] hover:bg-[#F8F5EF]",
                  children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "p-3 space-y-2.5 overflow-y-auto flex-1 min-h-0", children: [
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "City" }),
                  /* @__PURE__ */ jsxs(
                    "select",
                    {
                      value: filters.city,
                      onChange: (e) => {
                        const nextCity = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          city: nextCity,
                          area: ""
                        }));
                      },
                      className: "w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60",
                      children: [
                        /* @__PURE__ */ jsx("option", { value: "", children: "All Cities" }),
                        cityOptions.map((c) => /* @__PURE__ */ jsx("option", { value: c, children: c }, c))
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Area" }),
                  /* @__PURE__ */ jsxs(
                    "select",
                    {
                      value: filters.area,
                      onChange: (e) => setFilters((prev) => ({ ...prev, area: e.target.value })),
                      className: "w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60",
                      children: [
                        /* @__PURE__ */ jsx("option", { value: "", children: filters.city ? `All in ${filters.city}` : "All Areas" }),
                        areaOptions.map((a) => /* @__PURE__ */ jsx("option", { value: a, children: a }, a))
                      ]
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Event Date" }),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "date",
                      value: filters.date,
                      onChange: (e) => setFilters((prev) => ({ ...prev, date: e.target.value })),
                      className: "w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-mono tabular-nums text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Guests" }),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "number",
                      min: 10,
                      max: 2e4,
                      step: 50,
                      value: filters.guestCapacity,
                      onChange: (e) => setFilters((prev) => ({ ...prev, guestCapacity: e.target.value })),
                      placeholder: "e.g. 400",
                      className: "w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-mono tabular-nums text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Event Time / Shift" }),
                /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-1 p-0.5 bg-[#EFE8DA] rounded-xl", children: [
                  ["any", "Any Shift"],
                  ["day", "Daytime"],
                  ["night", "Night"]
                ].map(([val, label]) => /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setFilters((prev) => ({ ...prev, shift: val })),
                    className: `h-8 rounded-lg text-[11px] font-semibold transition-colors ${filters.shift === val ? "bg-[#14243A] text-[#D5B477] shadow-xs" : "text-[#5A677A] hover:text-[#14243A]"}`,
                    children: label
                  },
                  val
                )) })
              ] }),
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Pricing Preference (Rs.)" }),
                /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: [
                  ["all", "All Venues"],
                  ["listed", "Price Listed"],
                  ["custom", "Custom Quote"],
                  ["under_300k", "Under Rs. 300,000"],
                  ["under_600k", "Under Rs. 600,000"]
                ].map(([val, label]) => /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setFilters((prev) => ({ ...prev, pricingFilter: val })),
                    className: `h-8 px-2.5 rounded-xl text-[11px] font-medium border transition-colors ${filters.pricingFilter === val ? "border-[#14243A] bg-[#14243A] text-[#F8F5EF]" : "border-[#E7DFD1] bg-white text-[#14243A]"}`,
                    children: label
                  },
                  val
                )) })
              ] }),
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Amenities" }),
                /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: ALL_AMENITIES.map((am) => {
                  const selected = filters.amenities.includes(am);
                  return /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => toggleAmenityFilter(am),
                      className: `h-8 px-2.5 rounded-xl text-[11px] font-medium border transition-colors ${selected ? "border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold" : "border-[#E7DFD1] bg-white text-slate-700"}`,
                      children: am
                    },
                    am
                  );
                }) })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "px-3.5 py-2.5 border-t border-[#E7DFD1] bg-white flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setFilters(DEFAULT_FILTERS),
                  className: "h-10 px-3.5 rounded-xl border border-[#DFD6C5] text-xs font-semibold text-[#14243A]",
                  children: "Reset"
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setFilterSheetOpen(false),
                  className: "flex-1 h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold transition-colors",
                  children: "Show Available Banquets"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            PromoBannerStrip,
            {
              compact: true,
              banners: activeBanners,
              onSelectBanner: (banner) => {
                setFilterSheetOpen(false);
                if (banner.action.type === "category") {
                  const targetCat = banner.action.category;
                  setFilters((prev) => ({ ...prev, category: targetCat }));
                } else {
                  openMobileScreen(banner.action.screen);
                }
              }
            }
          )
        ]
      }
    ),
    selectedVenue && isMobileAppActive && /* @__PURE__ */ jsx(
      VenueDetailModal,
      {
        venue: selectedVenue,
        slots: catalogSlots,
        user,
        mobileSheet: true,
        onSignIn: handleSignIn,
        onClose: () => {
          setSelectedVenue(null);
          setSelectedInitialDate(void 0);
        },
        onInquiryCreated: () => {
          void refreshData();
        },
        onReviewCreated: () => {
          void refreshData();
        },
        initialDate: selectedInitialDate
      }
    )
  ] }) });
  return /* @__PURE__ */ jsxs("div", { className: "min-h-[100dvh] bg-[#F2EDE3] text-[#14243A] flex flex-col overflow-x-clip", children: [
    quotaExceeded && /* @__PURE__ */ jsx(
      "div",
      {
        role: "alert",
        className: "sticky top-0 z-50 bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2.5 text-sm text-center",
        children: "This app uses a free demo Google Maps key that has reached its daily quota. To restore map functionality, switch to your own Google Cloud project with billing enabled and update VITE_GOOGLE_MAPS_API_KEY."
      }
    ),
    authError && /* @__PURE__ */ jsx(
      "div",
      {
        role: "alert",
        className: "sticky top-0 z-[60] bg-rose-50 border-b border-rose-200 text-rose-950 px-4 py-3 shadow-sm",
        children: /* @__PURE__ */ jsxs("div", { className: "max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-start gap-2.5 justify-between", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2.5 min-w-0", children: [
            /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 text-rose-600 shrink-0 mt-0.5" }),
            /* @__PURE__ */ jsxs("div", { className: "text-xs leading-relaxed space-y-1.5 min-w-0", children: [
              /* @__PURE__ */ jsx("p", { className: "font-semibold text-rose-900", children: "Sign-in failed" }),
              /* @__PURE__ */ jsx("p", { className: "text-rose-800 break-words", children: authError.message }),
              authError.unauthorizedDomain && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 pt-0.5", children: [
                /* @__PURE__ */ jsx("span", { className: "text-rose-800", children: "Add this domain under Firebase Console → Authentication → Settings → Authorized domains:" }),
                /* @__PURE__ */ jsx("code", { className: "px-2 py-0.5 rounded bg-white border border-rose-200 font-mono text-[11px] text-rose-950 break-all", children: authError.unauthorizedDomain }),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => void handleCopyDomain(authError.unauthorizedDomain),
                    className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-rose-300 text-[11px] font-semibold text-rose-900 hover:bg-rose-100 transition-colors",
                    children: copiedDomain ? /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx(Check, { className: "w-3 h-3 text-emerald-700" }),
                      "Copied"
                    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx(Copy, { className: "w-3 h-3" }),
                      "Copy domain"
                    ] })
                  }
                ),
                /* @__PURE__ */ jsxs(
                  "a",
                  {
                    href: `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#14243A] text-[#F8F5EF] text-[11px] font-semibold hover:bg-[#1E3454] transition-colors",
                    children: [
                      "Open Firebase Auth Settings",
                      /* @__PURE__ */ jsx(ExternalLink, { className: "w-3 h-3" })
                    ]
                  }
                )
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setAuthError(null),
              className: "self-end sm:self-start text-xs font-semibold text-rose-800 hover:text-rose-950 underline shrink-0",
              children: "Dismiss"
            }
          )
        ] })
      }
    ),
    !isMobileAppActive && desktopView === "admin" && /* @__PURE__ */ jsx("header", { className: "sticky top-0 z-40 bg-[#14243A] text-white border-b border-[#D5B477]/25", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 whitespace-nowrap shrink-0", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: openLandingPage,
            className: "flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity",
            children: [
              /* @__PURE__ */ jsx(PavilionLogoMark, { size: "sm", inverted: true }),
              /* @__PURE__ */ jsxs("span", { className: "font-display text-xl font-semibold tracking-tight text-[#F8F5EF]", children: [
                "Ronaq",
                " ",
                /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.92em] font-semibold text-[#D5B477]", children: [
                  "(",
                  /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                  ")"
                ] })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxs("span", { className: "text-xs font-semibold uppercase tracking-wider text-[#D5B477]/90 border-l border-[#D5B477]/30 pl-3 inline-flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx(Laptop, { className: "w-3.5 h-3.5" }),
          "Admin Panel",
          isAdmin && pendingApprovalsCount > 0 && /* @__PURE__ */ jsxs("span", { className: "font-mono tabular-nums text-[#F8F5EF]", children: [
            "(",
            pendingApprovalsCount,
            ")"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 shrink-0", children: [
        user && isAdmin && /* @__PURE__ */ jsxs("div", { ref: notifRef, className: "relative", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              "aria-label": totalAdminAlerts > 0 ? `Notifications (${totalAdminAlerts} pending)` : "Notifications",
              "aria-expanded": notifOpen,
              onClick: () => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next) void refreshData();
              },
              className: "relative h-9 w-9 rounded-lg border border-[#D5B477]/35 bg-white/10 text-[#F8F5EF] hover:bg-white/20 hover:text-[#D5B477] flex items-center justify-center transition-colors",
              children: [
                /* @__PURE__ */ jsx(Bell, { className: "w-4 h-4" }),
                totalAdminAlerts > 0 && /* @__PURE__ */ jsx("span", { className: "absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center leading-none shadow-sm border border-[#14243A]", children: totalAdminAlerts > 99 ? "99+" : totalAdminAlerts })
              ]
            }
          ),
          notifOpen && /* @__PURE__ */ jsxs("div", { className: "absolute right-0 mt-2.5 w-[360px] max-w-[92vw] rounded-2xl bg-white border border-[#E7DFD1] shadow-2xl overflow-hidden z-50 text-slate-900", children: [
            /* @__PURE__ */ jsxs("div", { className: "px-4 py-3 border-b border-[#F0EAE0] bg-[#FAF7F2] flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: "Notifications" }),
                /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: totalAdminAlerts > 0 ? `${totalAdminAlerts} item${totalAdminAlerts === 1 ? "" : "s"} waiting for review` : "All queues are caught up" })
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => void refreshData(),
                  disabled: loadingData,
                  title: "Refresh notifications",
                  className: "h-8 w-8 rounded-lg border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF] flex items-center justify-center disabled:opacity-50",
                  children: /* @__PURE__ */ jsx(
                    RefreshCw,
                    {
                      className: `w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`
                    }
                  )
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 divide-x divide-[#F0EAE0] border-b border-[#F0EAE0] text-center", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setAdminInitialSection("approvals");
                    setNotifOpen(false);
                  },
                  className: "py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-[#8C6A2B] leading-tight", children: pendingRegistrations.length }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium text-slate-600 mt-0.5 leading-tight", children: "Registration" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setAdminInitialSection("bookings");
                    setNotifOpen(false);
                  },
                  className: "py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-[#14243A] leading-tight", children: pendingBookingRequests.length }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium text-slate-600 mt-0.5 leading-tight", children: "Bookings" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setAdminInitialSection("support");
                    setNotifOpen(false);
                  },
                  className: "py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-rose-600 leading-tight", children: openSupportAlerts.length }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium text-slate-600 mt-0.5 leading-tight", children: "Support" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsx("div", { className: "max-h-80 overflow-y-auto divide-y divide-slate-100", children: recentAdminAlerts.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "px-4 py-8 text-center space-y-1", children: [
              /* @__PURE__ */ jsx(Bell, { className: "w-6 h-6 text-slate-300 mx-auto" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs font-medium text-slate-700", children: "No new notifications" }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "New Banquet Registrations, Booking Requests, and Support Messages will appear here." })
            ] }) : recentAdminAlerts.map((alert) => {
              const IconComp = alert.kind === "registration" ? Clock : alert.kind === "booking" ? Inbox : Headphones;
              const badgeClasses = alert.kind === "registration" ? "bg-amber-50 text-amber-800 border-amber-200" : alert.kind === "booking" ? "bg-[#F0F4FA] text-[#14243A] border-[#D7E0EE]" : "bg-rose-50 text-rose-700 border-rose-200";
              return /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setAdminInitialSection(alert.section);
                    setNotifOpen(false);
                  },
                  className: "w-full px-4 py-3 text-left hover:bg-[#FAF7F2] transition-colors flex items-start gap-3",
                  children: [
                    /* @__PURE__ */ jsx(
                      "span",
                      {
                        className: `w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${badgeClasses}`,
                        children: /* @__PURE__ */ jsx(IconComp, { className: "w-3.5 h-3.5" })
                      }
                    ),
                    /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-slate-900 truncate", children: alert.title }),
                      /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 truncate mt-0.5", children: alert.subtitle })
                    ] })
                  ]
                },
                alert.id
              );
            }) })
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: openLandingPage,
            className: "text-xs font-medium text-[#F8F5EF]/80 hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap",
            children: "Back to Website"
          }
        ),
        user && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-200 max-w-[200px] truncate", children: user.displayName || user.email }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => void handleSignOut(),
              className: "h-9 px-3 rounded-lg border border-[#D5B477]/40 bg-white/10 text-xs font-medium text-[#F8F5EF] hover:bg-white/20 inline-flex items-center gap-1.5 whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx(LogOut, { className: "w-3.5 h-3.5" }),
                "Sign Out"
              ]
            }
          )
        ] })
      ] })
    ] }) }),
    isMobileAppActive ? /* @__PURE__ */ jsx("div", { className: "flex-1 w-full", children: mobileAppView }) : desktopView === "landing" ? /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
      /* @__PURE__ */ jsx(Suspense, { fallback: /* @__PURE__ */ jsx("div", { className: "min-h-[60vh] flex items-center justify-center text-sm text-slate-500", children: "Loading Ronaq (رونق)..." }), children: /* @__PURE__ */ jsx(
        LandingPage,
        {
          venues: catalogVenues,
          caterers: allCaterers,
          catererPosts: allCatererPosts,
          banners: liveBanners,
          user,
          onSignIn: handleSignIn,
          onOpenVenue: (venue) => {
            setSelectedInitialDate(void 0);
            setSelectedVenue(venue);
          },
          onOpenAdmin: openAdminConsole,
          isAdmin,
          totalAdminAlerts,
          pendingRegistrationsCount: pendingRegistrations.length,
          pendingBookingsCount: pendingBookingRequests.length,
          openSupportCount: openSupportAlerts.length,
          recentAdminAlerts,
          loadingAlerts: loadingData,
          onRefreshAlerts: refreshData,
          isInstalledApp,
          canDirectInstall: Boolean(installPrompt),
          onInstallApp: handleInstallAndroidApp
        }
      ) }),
      selectedVenue && /* @__PURE__ */ jsx(
        VenueDetailModal,
        {
          venue: selectedVenue,
          slots: catalogSlots,
          user,
          onSignIn: handleSignIn,
          onClose: () => {
            setSelectedVenue(null);
            setSelectedInitialDate(void 0);
          },
          onInquiryCreated: () => {
            void refreshData();
          },
          onReviewCreated: () => {
            void refreshData();
          },
          initialDate: selectedInitialDate
        }
      )
    ] }) : /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
      /* @__PURE__ */ jsx(Suspense, { fallback: /* @__PURE__ */ jsx("div", { className: "min-h-[60vh] flex items-center justify-center text-sm text-slate-500", children: "Loading Admin Panel..." }), children: /* @__PURE__ */ jsx(
        AdminPanel,
        {
          user,
          isAdmin,
          allVenues: managedVenues,
          allSlots: liveSlots,
          allInquiries: ownerInquiries,
          initialSection: adminInitialSection,
          activeSection: adminInitialSection,
          onSectionChange: setAdminInitialSection,
          onSupportMessagesChange: setAdminSupportMessages,
          onSignIn: handleSignIn,
          onRefreshData: refreshData,
          onPreviewVenue: (venue) => {
            setSelectedInitialDate(void 0);
            setSelectedVenue(venue);
          }
        }
      ) }),
      selectedVenue && /* @__PURE__ */ jsx(
        VenueDetailModal,
        {
          venue: selectedVenue,
          slots: catalogSlots,
          user,
          onSignIn: handleSignIn,
          onClose: () => {
            setSelectedVenue(null);
            setSelectedInitialDate(void 0);
          },
          onInquiryCreated: () => {
            void refreshData();
          },
          onReviewCreated: () => {
            void refreshData();
          },
          initialDate: selectedInitialDate
        }
      )
    ] }),
    !isMobileAppActive && /* @__PURE__ */ jsx(
      FloatingActions,
      {
        scrollContainerRef: void 0,
        offsetBottomForNav: false,
        onOpenSupport: desktopView === "landing" ? () => setSupportModalOpen(true) : void 0
      }
    ),
    supportModalOpen && /* @__PURE__ */ jsx(
      SupportModal,
      {
        user,
        onSignIn: handleSignIn,
        onClose: () => setSupportModalOpen(false),
        onMessageSent: () => {
          void refreshData();
        }
      }
    )
  ] });
}
export {
  App as default
};
