import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Headphones,
  Inbox,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
  Users,
  UtensilsCrossed,
  X
} from "lucide-react";
import { CATEGORY_LABEL } from "../data/showcase.js";
import { CATERING_CATEGORIES, CATERING_CATEGORY_LABEL, SHOWCASE_CATERERS } from "../data/caterers.js";
import { formatCurrency } from "../lib/dateUtils.js";
import { createSupportMessage } from "../lib/firestoreService.js";
import { VenueImage } from "./VenueImage.js";
import { CatererDetailModal } from "./CaterersView.js";
const HERO_SLIDES = [
  {
    image: "./assets/images/landing_hero_banquet_1_1797755534418.jpg",
    title: "Grand Glass Pavilion",
    subtitle: "Signature Wedding Banquets · Up to 1,200 Guests",
    location: "Lahore & Karachi Collection"
  },
  {
    image: "./assets/images/landing_hero_marquee_2_1797755534608.jpg",
    title: "Architectural Garden Marquee",
    subtitle: "Open-Air Canopies · Day & Night Shifts",
    location: "Islamabad & Rawalpindi"
  },
  {
    image: "./assets/images/landing_hero_ballroom_3_1797755535703.jpg",
    title: "Crystal Grand Ballroom",
    subtitle: "Formal Receptions · Central AC & Valet",
    location: "Clifton & Gulberg"
  },
  {
    image: "./assets/images/landing_hero_courtyard_4_1797755534717.jpg",
    title: "Sandstone Courtyard Terrace",
    subtitle: "Corporate Dinners & Intimate Nikah Gatherings",
    location: "DHA & Bahria Town"
  }
];
const CATEGORY_SHOWCASE = [
  {
    category: "wedding_banquet",
    title: "Wedding Banquets",
    caption: "Grand indoor halls built for Barat, Walima, and formal receptions.",
    image: "./assets/images/hero_shade_pavilion_1797700079671.jpg"
  },
  {
    category: "marquee",
    title: "Garden Marquees",
    caption: "High-peaked architectural canopies framed by lawns and lighting.",
    image: "./assets/images/venue_emerald_courtyard_1797700080907.jpg"
  },
  {
    category: "marriage_hall",
    title: "Marriage Halls",
    caption: "Climate-controlled ballrooms with dedicated bridal suites and parking.",
    image: "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg"
  },
  {
    category: "corporate_event_venue",
    title: "Corporate Venues",
    caption: "Configured for conferences, annual dinners, and executive summits.",
    image: "./assets/images/venue_terrace_veranda_1797700084984.jpg"
  }
];
const PROCESS_STEPS = [
  {
    num: "01.",
    title: "Live Shift Calendars",
    desc: "Every banquet maintains separate daytime and night booking slots so families verify open dates across 2026 and 2027 before calling."
  },
  {
    num: "02.",
    title: "Verified Capacity & Pricing",
    desc: "Compare guest capacity, seating layouts, hall dimensions, parking space, and transparent optional pricing tables in one place."
  },
  {
    num: "03.",
    title: "Direct Owner Registration",
    desc: "Venue owners list their halls from mobile with Google Maps pins, gallery photos, and instant booking lead notifications."
  },
  {
    num: "04.",
    title: "Unified Admin Control",
    desc: "Platform administrators approve registrations, manage Funda fees and payouts, update mobile banners, and review analytics on laptop."
  }
];
function LandingPage({
  venues,
  caterers = [],
  catererPosts = [],
  banners,
  user,
  onSignIn,
  onOpenVenue,
  onOpenAdmin,
  isAdmin = false,
  totalAdminAlerts = 0,
  pendingRegistrationsCount = 0,
  pendingBookingsCount = 0,
  openSupportCount = 0,
  recentAdminAlerts = [],
  loadingAlerts = false,
  onRefreshAlerts,
  isInstalledApp = false,
  canDirectInstall = false,
  onInstallApp
}) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeCity, setActiveCity] = useState("all");
  const [activeCateringCat, setActiveCateringCat] = useState("all");
  const [selectedCaterer, setSelectedCaterer] = useState(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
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
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactCategory, setContactCategory] = useState("booking_issue");
  const [contactMessage, setContactMessage] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const [contactError, setContactError] = useState(null);
  const [contactSuccess, setContactSuccess] = useState(false);
  useEffect(() => {
    if (paused) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [paused]);
  const totalCities = useMemo(() => {
    const s = /* @__PURE__ */ new Set();
    for (const v of venues) {
      if (v.city.trim()) s.add(v.city.trim().toLowerCase());
    }
    return Math.max(s.size, 1);
  }, [venues]);
  const discoveryCities = useMemo(() => {
    const base = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Hyderabad"];
    const set = new Set(base);
    for (const v of venues) {
      if (v.city && v.city.trim()) set.add(v.city.trim());
    }
    return Array.from(set);
  }, [venues]);
  const filteredVenues = useMemo(() => {
    return venues.filter((v) => {
      if (activeCategory !== "all" && v.category !== activeCategory) return false;
      if (activeCity !== "all" && v.city.trim().toLowerCase() !== activeCity.toLowerCase()) return false;
      return true;
    });
  }, [venues, activeCategory, activeCity]);
  const approvedCaterers = useMemo(() => {
    const source = caterers && caterers.length > 0 ? caterers : SHOWCASE_CATERERS;
    return source.filter((c) => c.approvalStatus === "approved");
  }, [caterers]);
  const approvedCatererIds = useMemo(() => new Set(approvedCaterers.map((c) => c.id)), [approvedCaterers]);
  const approvedPosts = useMemo(
    () => (catererPosts || []).filter((p) => p.approvalStatus === "approved" && approvedCatererIds.has(p.catererId)),
    [catererPosts, approvedCatererIds]
  );
  const filteredCaterers = useMemo(() => {
    return approvedCaterers.filter((c) => {
      if (activeCateringCat !== "all" && c.cateringType !== activeCateringCat) return false;
      if (activeCity !== "all" && !`${c.serviceAreas} ${c.businessAddress}`.toLowerCase().includes(activeCity.toLowerCase())) return false;
      return true;
    });
  }, [approvedCaterers, activeCateringCat, activeCity]);
  const liveActiveBanners = useMemo(
    () => banners.filter((b) => b.active).slice(0, 4),
    [banners]
  );
  const handleCategoryJump = (category) => {
    setActiveCategory(category);
    const el = document.getElementById("venues");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactError(null);
    setContactSuccess(false);
    const name = contactName.trim();
    const email = contactEmail.trim();
    const msg = contactMessage.trim();
    if (name.length < 2) {
      setContactError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.includes("@") || email.length < 5) {
      setContactError("Please enter a valid email address.");
      return;
    }
    if (msg.length < 10) {
      setContactError("Please include a short message (at least 10 characters).");
      return;
    }
    if (!user) {
      setContactError("Please sign in with Google first to submit a direct message to the Ronaq team.");
      return;
    }
    setContactBusy(true);
    try {
      await createSupportMessage({
        userId: user.uid,
        userName: name,
        userEmail: email,
        userPhone: contactPhone.trim(),
        category: contactCategory,
        subject: `Website Inquiry from ${name}`.slice(0, 120),
        message: msg
      });
      setContactSuccess(true);
      setContactName("");
      setContactEmail("");
      setContactMessage("");
      setContactPhone("");
    } catch (err) {
      setContactError(err instanceof Error ? err.message : "Could not send your message. Please try again.");
    } finally {
      setContactBusy(false);
    }
  };
  const handleGoHome = (e) => {
    e.preventDefault();
    try {
      const cleanPath = window.location.pathname.replace(/\/index\.html$/, "/");
      window.history.replaceState(null, "", cleanPath + window.location.search);
    } catch {
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const currentSlide = HERO_SLIDES[slideIndex];
  return /* @__PURE__ */ jsxs("div", { id: "home", className: "min-h-screen flex flex-col bg-[#F8F5EF] text-[#14243A] pt-16", children: [
    /* @__PURE__ */ jsx("header", { className: "fixed top-0 inset-x-0 z-50 bg-[#14243A]/95 backdrop-blur-md text-[#F8F5EF] border-b border-[#D5B477]/20 shadow-sm", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8", children: [
      /* @__PURE__ */ jsxs(
        "a",
        {
          href: "./",
          onClick: handleGoHome,
          className: "flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-[#F8F5EF] whitespace-nowrap shrink-0",
          children: [
            /* @__PURE__ */ jsx("img", { src: "./assets/images/ronaq-logo.jpg", alt: "Ronaq (رونق) Logo", decoding: "async", className: "w-10 h-10 rounded-xl object-cover border border-[#D5B477]/70 bg-[#07152B] shadow-xs shrink-0" }),
            /* @__PURE__ */ jsxs("span", { children: [
              "Ronaq",
              " ",
              /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.9em] font-semibold text-[#D5B477]", children: [
                "(",
                /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                ")"
              ] })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("nav", { className: "flex items-center gap-5 text-sm font-medium text-[#F8F5EF]/85", "aria-label": "Main navigation", children: [
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "./",
            onClick: handleGoHome,
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "Home"
          }
        ),
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "#venues",
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "Venues"
          }
        ),
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "#caterers",
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "Caterers"
          }
        ),
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "#how-it-works",
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "How It Works"
          }
        ),
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "#categories",
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "Categories"
          }
        ),
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "#about-us",
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "About Us"
          }
        ),
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "#contact",
            className: "hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0",
            children: "Contact"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 shrink-0", children: [
        isAdmin && /* @__PURE__ */ jsxs("div", { ref: notifRef, className: "relative", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              "aria-label": totalAdminAlerts > 0 ? `Notifications (${totalAdminAlerts} pending)` : "Notifications",
              "aria-expanded": notifOpen,
              onClick: () => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next && onRefreshAlerts) void onRefreshAlerts();
              },
              className: "relative h-10 w-10 rounded-xl border border-[#D5B477]/45 bg-white/10 text-[#F8F5EF] hover:bg-white/20 hover:text-[#D5B477] flex items-center justify-center transition-colors shrink-0",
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
              onRefreshAlerts && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => void onRefreshAlerts(),
                  disabled: loadingAlerts,
                  title: "Refresh notifications",
                  className: "h-8 w-8 rounded-lg border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF] flex items-center justify-center disabled:opacity-50",
                  children: /* @__PURE__ */ jsx(
                    RefreshCw,
                    {
                      className: `w-3.5 h-3.5 ${loadingAlerts ? "animate-spin" : ""}`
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
                    setNotifOpen(false);
                    onOpenAdmin("approvals");
                  },
                  className: "py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-[#8C6A2B] leading-tight", children: pendingRegistrationsCount }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium text-slate-600 mt-0.5 leading-tight", children: "Registration" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setNotifOpen(false);
                    onOpenAdmin("bookings");
                  },
                  className: "py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-[#14243A] leading-tight", children: pendingBookingsCount }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium text-slate-600 mt-0.5 leading-tight", children: "Bookings" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setNotifOpen(false);
                    onOpenAdmin("support");
                  },
                  className: "py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-base font-bold font-mono tabular-nums text-rose-600 leading-tight", children: openSupportCount }),
                    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium text-slate-600 mt-0.5 leading-tight", children: "Support" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsx("div", { className: "max-h-80 overflow-y-auto divide-y divide-slate-100", children: recentAdminAlerts.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "px-4 py-8 text-center space-y-1", children: [
              /* @__PURE__ */ jsx(Bell, { className: "w-6 h-6 text-slate-300 mx-auto" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs font-medium text-slate-700", children: "No new notifications" }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "New Registrations, Booking Requests, and Support Messages will appear here." })
            ] }) : recentAdminAlerts.map((alert) => {
              const IconComp = alert.kind === "registration" ? Clock : alert.kind === "booking" ? Inbox : Headphones;
              const badgeClasses = alert.kind === "registration" ? "bg-amber-50 text-amber-800 border-amber-200" : alert.kind === "booking" ? "bg-[#F0F4FA] text-[#14243A] border-[#D7E0EE]" : "bg-rose-50 text-rose-700 border-rose-200";
              return /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setNotifOpen(false);
                    onOpenAdmin(alert.section);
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
        !isInstalledApp && /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: async () => {
              if (canDirectInstall && onInstallApp) {
                await onInstallApp();
              } else {
                setInstallGuideOpen(true);
              }
            },
            className: "h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D5B477]/55 text-[#F8F5EF] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-4 h-4 text-[#D5B477]" }),
              "Install App"
            ]
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => onOpenAdmin("overview"),
            className: "h-10 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-semibold hover:bg-[#C4A05D] transition-colors whitespace-nowrap shrink-0",
            children: "Admin Panel"
          }
        )
      ] })
    ] }) }),
    /* @__PURE__ */ jsxs("main", { className: "flex-1", children: [
      /* @__PURE__ */ jsxs("section", { className: "max-w-7xl mx-auto px-6 pt-12 pb-10", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch", children: [
          /* @__PURE__ */ jsxs("div", { className: "lg:col-span-5 flex flex-col justify-center space-y-6 py-4", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#8C6A2B]", children: "Shade Halls · Marriage Halls · Marquees" }),
            /* @__PURE__ */ jsx(
              "h1",
              {
                className: "font-display font-semibold tracking-tight text-[#14243A] leading-[1.12] text-balance",
                style: { fontSize: "clamp(2rem, 3.25vw, 2.95rem)" },
                children: "Ronaq (رونق) – Banquet Booking, Marquees & Catering Services in Pakistan"
              }
            ),
            /* @__PURE__ */ jsx("p", { className: "text-base leading-relaxed text-[#14243A]/75 max-w-[54ch]", children: "Ronaq (رونق) brings verified wedding banquets, architectural marquees, and corporate event spaces together with real-time daytime and night shift calendars, clear guest capacities, and direct owner inquiries." }),
            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-w-lg", children: [
              /* @__PURE__ */ jsxs(
                "a",
                {
                  href: "#venues",
                  className: "h-11 px-5 rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap",
                  children: [
                    "Explore Banquets",
                    /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4 text-[#D5B477]" })
                  ]
                }
              ),
              /* @__PURE__ */ jsx(
                "a",
                {
                  href: "#caterers",
                  className: "h-11 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors inline-flex items-center justify-center whitespace-nowrap",
                  children: "Find Caterers"
                }
              ),
              /* @__PURE__ */ jsx(
                "a",
                {
                  href: "#venues",
                  className: "h-11 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors inline-flex items-center justify-center whitespace-nowrap",
                  children: "Check Availability"
                }
              ),
              /* @__PURE__ */ jsx(
                "a",
                {
                  href: "#how-it-works",
                  className: "h-11 px-5 rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center justify-center whitespace-nowrap",
                  children: "Register Your Business"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-[#E5DDD0] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#14243A]/70", children: [
              /* @__PURE__ */ jsx("span", { children: "Day & Night Shifts" }),
              /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "·" }),
              /* @__PURE__ */ jsx("span", { children: "Banquets & Caterers" }),
              /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "·" }),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: async () => {
                    if (canDirectInstall && onInstallApp) {
                      await onInstallApp();
                    } else {
                      setInstallGuideOpen(true);
                    }
                  },
                  className: "h-8 px-3.5 rounded-lg bg-[#14243A] hover:bg-[#1E3454] text-[#D5B477] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  children: [
                    /* @__PURE__ */ jsx(Smartphone, { className: "w-3.5 h-3.5 shrink-0" }),
                    "Book & Register on Mobile App"
                  ]
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs(
            "div",
            {
              className: "lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#14243A] min-h-[420px] lg:min-h-[520px] lg:h-full shadow-lg",
              onMouseEnter: () => setPaused(true),
              onMouseLeave: () => setPaused(false),
              children: [
                HERO_SLIDES.map((slide, idx) => /* @__PURE__ */ jsx(
                  "div",
                  {
                    "aria-hidden": idx !== slideIndex,
                    className: `absolute inset-0 transition-opacity duration-700 ease-out ${idx === slideIndex ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`,
                    children: /* @__PURE__ */ jsx(
                      VenueImage,
                      {
                        src: slide.image,
                        alt: slide.title,
                        className: `w-full h-full object-cover object-center transition-transform duration-[4800ms] ease-out ${idx === slideIndex ? "scale-105" : "scale-100"}`
                      }
                    )
                  },
                  slide.image
                )),
                /* @__PURE__ */ jsx("div", { className: "absolute inset-0 z-20 bg-gradient-to-t from-[#0D192B]/90 via-[#0D192B]/20 to-transparent pointer-events-none" }),
                /* @__PURE__ */ jsxs("div", { className: "absolute inset-x-0 bottom-0 z-30 p-6 flex items-end justify-between gap-4", children: [
                  /* @__PURE__ */ jsxs("div", { className: "space-y-1 text-[#F8F5EF] min-w-0", children: [
                    /* @__PURE__ */ jsx("p", { className: "text-xs font-medium text-[#D5B477]", children: currentSlide.location }),
                    /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl font-semibold leading-tight truncate", children: currentSlide.title }),
                    /* @__PURE__ */ jsx("p", { className: "text-sm text-[#F8F5EF]/85 truncate", children: currentSlide.subtitle })
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                    /* @__PURE__ */ jsx(
                      "button",
                      {
                        type: "button",
                        "aria-label": "Previous banquet image",
                        onClick: () => setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length),
                        className: "w-10 h-10 rounded-xl bg-[#0D192B]/70 hover:bg-[#D5B477] text-[#F8F5EF] hover:text-[#14243A] border border-[#F8F5EF]/25 flex items-center justify-center transition-colors backdrop-blur-xs",
                        children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
                      }
                    ),
                    /* @__PURE__ */ jsx(
                      "button",
                      {
                        type: "button",
                        "aria-label": "Next banquet image",
                        onClick: () => setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length),
                        className: "w-10 h-10 rounded-xl bg-[#0D192B]/70 hover:bg-[#D5B477] text-[#F8F5EF] hover:text-[#14243A] border border-[#F8F5EF]/25 flex items-center justify-center transition-colors backdrop-blur-xs",
                        children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" })
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsx("div", { className: "absolute top-4 right-4 z-30 flex items-center gap-1.5", children: HERO_SLIDES.map((slide, idx) => /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    "aria-label": `View slide ${idx + 1}: ${slide.title}`,
                    onClick: () => setSlideIndex(idx),
                    className: `h-1.5 rounded-full transition-all ${idx === slideIndex ? "w-7 bg-[#D5B477]" : "w-2.5 bg-[#F8F5EF]/50 hover:bg-[#F8F5EF]"}`
                  },
                  slide.title
                )) })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-10 grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5DDD0] rounded-2xl divide-x divide-[#EFE8DC]", children: [
          /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/60", children: "Active Banquets" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-[#14243A]", children: venues.length }),
            /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xs text-[#14243A]/60", children: "Approved venues on Ronaq" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/60", children: "Cities Covered" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-[#14243A]", children: totalCities }),
            /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xs text-[#14243A]/60", children: "Major urban wedding hubs" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/60", children: "Shift Availability" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-[#8C6A2B]", children: "Day & Night" }),
            /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xs text-[#14243A]/60", children: "Separate calendar tracking" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-5", children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/60", children: "Booking Horizon" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-bold font-mono tabular-nums text-[#14243A]", children: "2026–2027" }),
            /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xs text-[#14243A]/60", children: "13 months live schedule" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("section", { id: "venues", className: "max-w-7xl mx-auto px-6 py-16 scroll-mt-16 space-y-8", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2 max-w-2xl", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#8C6A2B]", children: "Dedicated Banquet Discovery" }),
            /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance", children: "Explore wedding banquets, marriage halls & marquees by city" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "flex items-center gap-1 p-1 bg-[#EFE8DC] rounded-xl flex-wrap", children: [
            { id: "all", label: "All Types" },
            { id: "wedding_banquet", label: "Wedding Banquet" },
            { id: "marriage_hall", label: "Marriage Hall" },
            { id: "marquee", label: "Marquee" },
            { id: "corporate_event_venue", label: "Corporate" }
          ].map((tab) => /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setActiveCategory(tab.id),
              className: `px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${activeCategory === tab.id ? "bg-[#14243A] text-[#D5B477]" : "text-[#14243A]/75 hover:text-[#14243A]"}`,
              children: tab.label
            },
            tab.id
          )) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E5DDD0] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-xs font-semibold text-[#14243A]", children: [
            /* @__PURE__ */ jsx(MapPin, { className: "w-4 h-4 text-[#8C6A2B] shrink-0" }),
            /* @__PURE__ */ jsx("span", { children: "Location-Based Discovery:" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setActiveCity("all"),
                className: `h-8 px-3 rounded-lg text-xs font-semibold border transition-colors ${activeCity === "all" ? "bg-[#14243A] border-[#14243A] text-[#D5B477]" : "bg-[#FAF7F2] border-[#E2D8C7] text-[#14243A] hover:border-[#C4A05D]"}`,
                children: `All Cities (${venues.length})`
              }
            ),
            discoveryCities.map((city) => {
              const cityCount = venues.filter((v) => v.city.trim().toLowerCase() === city.toLowerCase()).length;
              return /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setActiveCity(city),
                  className: `h-8 px-3 rounded-lg text-xs font-semibold border transition-colors ${activeCity.toLowerCase() === city.toLowerCase() ? "bg-[#14243A] border-[#14243A] text-[#D5B477]" : "bg-[#FAF7F2] border-[#E2D8C7] text-[#14243A] hover:border-[#C4A05D]"}`,
                  children: cityCount > 0 ? `${city} (${cityCount})` : city
                },
                city
              );
            })
          ] })
        ] }),
        filteredVenues.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E5DDD0] rounded-2xl p-10 text-center space-y-3", children: [
          /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold text-[#14243A]", children: [
            "No venues listed for ",
            activeCity !== "all" ? activeCity : "this filter",
            " yet."
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                setActiveCategory("all");
                setActiveCity("all");
              },
              className: "text-sm font-semibold text-[#8C6A2B] underline underline-offset-4",
              children: "Show all banquets across Pakistan"
            }
          )
        ] }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6", children: filteredVenues.slice(0, 5).map((venue, idx) => /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => onOpenVenue(venue),
            className: `group text-left bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden hover:border-[#C4A05D] transition-colors flex flex-col ${idx === 0 && filteredVenues.length >= 4 ? "lg:col-span-2" : ""}`,
            children: [
              /* @__PURE__ */ jsxs(
                "div",
                {
                  className: `relative w-full overflow-hidden bg-[#14243A] ${idx === 0 && filteredVenues.length >= 4 ? "aspect-[16/9] lg:aspect-[21/9]" : "aspect-[4/3]"}`,
                  children: [
                    /* @__PURE__ */ jsx(
                      VenueImage,
                      {
                        src: venue.gallery[0] || "./assets/images/hero_shade_pavilion_1797700079671.jpg",
                        alt: `${venue.name} in ${venue.area}, ${venue.city}`,
                        className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      }
                    ),
                    /* @__PURE__ */ jsx("span", { className: "absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#14243A]/95 text-[#D5B477] text-[11px] font-semibold border border-[#D5B477]/40", children: CATEGORY_LABEL[venue.category] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs("div", { className: "p-5 flex-1 flex flex-col justify-between gap-3", children: [
                /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
                  /* @__PURE__ */ jsxs("p", { className: "text-xs text-[#8C6A2B] font-medium flex items-center gap-1", children: [
                    /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5 shrink-0" }),
                    venue.area,
                    ", ",
                    venue.city
                  ] }),
                  /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#14243A] group-hover:text-[#8C6A2B] transition-colors", children: venue.name }),
                  /* @__PURE__ */ jsx("p", { className: "text-sm text-[#14243A]/70 line-clamp-2", children: venue.description }),
                  (venue.amenities || []).length > 0 && /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5 pt-0.5", children: venue.amenities.slice(0, 4).map((fac) => /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[11px] font-medium text-[#14243A]", children: fac }, fac)) })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "pt-3 border-t border-[#F0EAE0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#14243A]/75", children: [
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-3", children: [
                    /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 tabular-nums font-medium", children: [
                      /* @__PURE__ */ jsx(Users, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                      venue.minCapacity,
                      "–",
                      venue.maxCapacity,
                      " guests"
                    ] }),
                    /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 tabular-nums", children: [
                      /* @__PURE__ */ jsx(Star, { className: "w-3.5 h-3.5 text-[#C4A05D] fill-[#C4A05D]" }),
                      venue.ratingAvg > 0 ? venue.ratingAvg.toFixed(1) : "Verified"
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-2", children: [
                    /* @__PURE__ */ jsx("span", { className: "font-bold text-[#14243A] tabular-nums", children: venue.pricingEnabled && venue.startingPrice > 0 ? `From ${formatCurrency(venue.startingPrice)}` : "Custom Quote" }),
                    /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold text-[#8C6A2B] group-hover:underline", children: "Check Availability →" })
                  ] })
                ] })
              ] })
            ]
          },
          venue.id
        )) }),
        filteredVenues.length > 0 && /* @__PURE__ */ jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxs("a", { href: "./pages/banquets/index.html", className: "inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#14243A] hover:bg-[#1E3454] text-[#D5B477] text-xs font-bold transition-colors", children: ["View More", /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4" })] }) })
      ] }),
      /* @__PURE__ */ jsxs("section", { id: "caterers", className: "max-w-7xl mx-auto px-6 py-16 scroll-mt-16 border-t border-[#E2D8C7] space-y-8", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2 max-w-2xl", children: [
            /* @__PURE__ */ jsxs("p", { className: "text-sm font-medium text-[#8C6A2B] inline-flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsx(UtensilsCrossed, { className: "w-4 h-4" }),
              "Verified Catering Partners"
            ] }),
            /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance", children: "Curated caterers, live BBQ counters & downloadable PDF menus" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-[#14243A]/75 leading-relaxed", children: "Every catering company on Ronaq is verified by our admin team before their profile and menu offers appear live." })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "w-full max-w-full overflow-x-auto overscroll-x-contain pb-2.5 flex flex-nowrap items-center gap-2 pavilion-scrollbar-x", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setActiveCateringCat("all"),
                className: `h-9 px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${activeCateringCat === "all" ? "bg-[#14243A] border-[#14243A] text-[#D5B477]" : "bg-white border-[#E2D8C7] text-[#14243A] hover:border-[#C4A05D]"}`,
                children: "All Caterers"
              }
            ),
            CATERING_CATEGORIES.map((cat) => /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setActiveCateringCat(cat.value),
                className: `h-9 px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${activeCateringCat === cat.value ? "bg-[#14243A] border-[#14243A] text-[#D5B477]" : "bg-white border-[#E2D8C7] text-[#14243A] hover:border-[#C4A05D]"}`,
                children: cat.label
              },
              cat.value
            ))
          ] })
        ] }),
        filteredCaterers.length === 0 ? /* @__PURE__ */ jsx("p", { className: "py-10 text-center text-sm text-[#14243A]/60 bg-white border border-[#E2D8C7] rounded-2xl", children: "No verified caterers in this category yet. Select All Caterers to view all partners." }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6", children: filteredCaterers.map((caterer) => /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setSelectedCaterer(caterer),
            className: "group text-left bg-white border border-[#E2D8C7] hover:border-[#C4A05D] rounded-2xl overflow-hidden transition-colors flex flex-col",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "relative aspect-[16/10] w-full overflow-hidden bg-[#14243A]/10", children: [
                /* @__PURE__ */ jsx(VenueImage, { src: caterer.gallery?.[0] || "", alt: caterer.businessName, className: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" }),
                /* @__PURE__ */ jsx("span", { className: "absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#14243A]/95 text-[#D5B477] text-[11px] font-semibold border border-[#D5B477]/40", children: CATERING_CATEGORY_LABEL[caterer.cateringType] || caterer.cateringType }),
                caterer.menuPdfDataUrl && /* @__PURE__ */ jsxs("span", { className: "absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/95 text-[#14243A] text-[11px] font-bold inline-flex items-center gap-1", children: [
                  /* @__PURE__ */ jsx(FileText, { className: "w-3 h-3 text-[#8C6A2B]" }),
                  "PDF Menu"
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "p-5 flex-1 flex flex-col justify-between space-y-3", children: [
                /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#14243A] group-hover:text-[#8C6A2B] transition-colors", children: caterer.businessName }),
                  /* @__PURE__ */ jsxs("p", { className: "text-xs text-[#14243A]/70 flex items-center gap-1.5", children: [
                    /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0" }),
                    /* @__PURE__ */ jsx("span", { className: "truncate", children: caterer.serviceAreas })
                  ] }),
                  /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1 pt-1", children: (caterer.cuisineTypes || []).slice(0, 4).map((cu) => /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[11px] font-medium text-[#14243A]", children: cu }, cu)) }),
                  caterer.menuPackages?.[0] && /* @__PURE__ */ jsxs("div", { className: "mt-2 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-0.5", children: [
                    /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-bold text-[#14243A] flex items-center justify-between gap-2", children: [
                      /* @__PURE__ */ jsx("span", { className: "truncate", children: caterer.menuPackages[0].name }),
                      /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-[#8C6A2B] shrink-0", children: [
                        caterer.menuPackages.length,
                        " pkg",
                        caterer.menuPackages.length > 1 ? "s" : ""
                      ] })
                    ] }),
                    /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#14243A]/70 line-clamp-2", children: caterer.menuPackages[0].items })
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "pt-3 border-t border-[#F0EAE0] flex flex-wrap items-center justify-between gap-2 text-xs", children: [
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 text-[#14243A]/70 tabular-nums", children: [
                    /* @__PURE__ */ jsx(Users, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                    "Min ",
                    caterer.minGuests,
                    " guests"
                  ] }),
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-2", children: [
                    /* @__PURE__ */ jsx("span", { className: "font-bold text-[#14243A] tabular-nums", children: caterer.perPersonPrice ? `From ${formatCurrency(caterer.perPersonPrice)}/head` : "Custom Quote" }),
                    /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold text-[#8C6A2B] group-hover:underline", children: "View Menu →" })
                  ] })
                ] })
              ] })
            ]
          },
          caterer.id
        )) }),
        approvedPosts.length > 0 && /* @__PURE__ */ jsxs("div", { className: "pt-4 space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Approved Caterer Menu Posts & Offers" }),
            /* @__PURE__ */ jsxs("span", { className: "text-xs font-semibold text-[#8C6A2B]", children: [
              approvedPosts.length,
              " live offers"
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-5", children: approvedPosts.map((post) => {
            const parent = approvedCaterers.find((c) => c.id === post.catererId);
            return /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => parent && setSelectedCaterer(parent),
                className: "text-left bg-white border border-[#E2D8C7] hover:border-[#C4A05D] rounded-2xl overflow-hidden transition-colors flex flex-col",
                children: [
                  /* @__PURE__ */ jsxs("div", { className: "relative h-40 w-full bg-[#14243A]/10", children: [
                    /* @__PURE__ */ jsx(VenueImage, { src: post.imageUrl || parent?.gallery?.[0] || "", alt: post.title, className: "w-full h-full object-cover" }),
                    post.priceLabel && /* @__PURE__ */ jsx("span", { className: "absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-[#14243A]/95 text-[#D5B477] text-xs font-bold", children: post.priceLabel })
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-1.5 flex-1", children: [
                    /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#8C6A2B] truncate", children: post.catererName }),
                    /* @__PURE__ */ jsx("h4", { className: "font-display text-base font-semibold text-[#14243A] line-clamp-2", children: post.title }),
                    /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/70 line-clamp-2 leading-relaxed", children: post.description })
                  ] })
                ]
              },
              post.id
            );
          }) })
        ] })
      ] }),
      /* @__PURE__ */ jsx("section", { id: "how-it-works", className: "bg-[#14243A] text-[#F8F5EF] py-20 scroll-mt-16", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-6 space-y-12", children: [
        /* @__PURE__ */ jsxs("div", { className: "max-w-3xl space-y-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#D5B477]", children: "How Ronaq Works · Trust & Verification" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-balance", children: "Transparent booking, business verification & platform policies" }),
          /* @__PURE__ */ jsx("p", { className: "text-base text-[#F8F5EF]/75 leading-relaxed", children: "Every banquet hall, marquee, catering company, and promotional post on Ronaq (رونق) follows a clear verification process before going live." })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6", children: [
          {
            num: "01",
            title: "How Ronaq Works",
            desc: "Browse verified wedding banquets, marriage halls, marquees, lawns, and catering services by city. Compare facilities, guest capacities, menus, and open dates, then book through the Ronaq Mobile App."
          },
          {
            num: "02",
            title: "How Venue Registration Works",
            desc: "Banquet and marquee owners use the Register Banquet option on mobile to submit hall name, location pin, capacities, amenities, shift schedules, pricing, and photos for admin review."
          },
          {
            num: "03",
            title: "How Caterer Registration Works",
            desc: "Catering businesses use Register as Caterer on mobile to submit cuisines, minimum guest counts, food packages, staff & service options, food galleries, and downloadable PDF menus."
          },
          {
            num: "04",
            title: "How Booking Inquiries Are Handled",
            desc: "Customers select their city, date, shift, and guest count on the mobile Booking tab and send an inquiry directly to the venue owner. Venue owners confirm dates and quotes directly."
          },
          {
            num: "05",
            title: "Business Verification Explanation",
            desc: "All new banquet listings, catering profiles, and caterer menu posts start as Pending and are reviewed by the Ronaq Admin team before appearing publicly on the website and mobile app."
          },
          {
            num: "06",
            title: "Support, Privacy & Terms",
            desc: "Need assistance with a venue, catering listing, or booking? Reach our team 7 days a week via Contact & Support, and review our Privacy Policy and Terms of Service anytime."
          }
        ].map((step) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: "p-6 rounded-2xl bg-white/5 border border-[#D5B477]/25 space-y-2.5",
            children: [
              /* @__PURE__ */ jsx("p", { className: "font-mono text-xs font-bold text-[#D5B477]", children: step.num }),
              /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#F8F5EF]", children: step.title }),
              /* @__PURE__ */ jsx("p", { className: "text-sm text-[#F8F5EF]/75 leading-relaxed", children: step.desc })
            ]
          },
          step.num
        )) }),
        /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-[#D5B477]/20 flex flex-wrap items-center justify-between gap-4 text-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [
            /* @__PURE__ */ jsx("a", { href: "#contact", className: "text-[#D5B477] font-semibold hover:underline underline-offset-4", children: "Contact & Customer Support →" }),
            /* @__PURE__ */ jsx("a", { href: "./pages/privacy-policy/", className: "text-[#F8F5EF]/80 hover:text-[#D5B477] underline underline-offset-4", children: "Privacy Policy" }),
            /* @__PURE__ */ jsx("a", { href: "./pages/terms-of-service/", className: "text-[#F8F5EF]/80 hover:text-[#D5B477] underline underline-offset-4", children: "Terms of Service" })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "text-[#F8F5EF]/60", children: "Booking & Registration processed exclusively via Ronaq Mobile App" })
        ] })
      ] }) }),
      /* @__PURE__ */ jsxs("section", { id: "categories", className: "max-w-7xl mx-auto px-6 py-20 scroll-mt-16 space-y-10", children: [
        /* @__PURE__ */ jsxs("div", { className: "max-w-2xl space-y-2", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#8C6A2B]", children: "Venue Categories" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance", children: "Spaces shaped for every celebration" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6", children: CATEGORY_SHOWCASE.map((cat) => /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => handleCategoryJump(cat.category),
            className: "group text-left bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden hover:border-[#C4A05D] transition-colors flex flex-col",
            children: [
              /* @__PURE__ */ jsx("div", { className: "aspect-[4/3] w-full overflow-hidden bg-[#14243A]", children: /* @__PURE__ */ jsx(
                VenueImage,
                {
                  src: cat.image,
                  alt: cat.title,
                  className: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                }
              ) }),
              /* @__PURE__ */ jsxs("div", { className: "p-5 space-y-1.5 flex-1", children: [
                /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-[#14243A] group-hover:text-[#8C6A2B] transition-colors", children: cat.title }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/70 leading-relaxed", children: cat.caption })
              ] })
            ]
          },
          cat.category
        )) }),
        liveActiveBanners.length > 0 && /* @__PURE__ */ jsxs("div", { className: "pt-6 space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#14243A]", children: "Featured Seasonal Campaigns" }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("banners"),
                className: "text-xs font-semibold text-[#8C6A2B] hover:text-[#14243A] underline underline-offset-4",
                children: "Manage in Admin Panel"
              }
            )
          ] }),
          /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5", children: liveActiveBanners.map((b) => /* @__PURE__ */ jsxs(
            "div",
            {
              className: "relative h-40 rounded-2xl overflow-hidden bg-[#14243A] flex items-end",
              children: [
                /* @__PURE__ */ jsx(
                  VenueImage,
                  {
                    src: b.imageUrl,
                    alt: b.title,
                    className: "absolute inset-0 w-full h-full object-cover"
                  }
                ),
                /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-[#0D192B]/90 via-[#0D192B]/65 to-transparent" }),
                /* @__PURE__ */ jsxs("div", { className: "relative p-6 space-y-1 text-[#F8F5EF] max-w-md", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-xs font-medium text-[#D5B477]", children: b.kicker }),
                  /* @__PURE__ */ jsx("h4", { className: "font-display text-xl font-semibold leading-tight", children: b.title }),
                  /* @__PURE__ */ jsx("p", { className: "text-xs text-[#F8F5EF]/80", children: b.subtitle })
                ] })
              ]
            },
            b.id
          )) })
        ] })
      ] }),
      /* @__PURE__ */ jsx("section", { id: "about-us", className: "bg-[#EFE8DC] py-20 scroll-mt-16 border-y border-[#E2D8C7]", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-6 space-y-12", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-10 items-start", children: [
          /* @__PURE__ */ jsxs("div", { className: "lg:col-span-7 space-y-4", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#8C6A2B]", children: "About Us" }),
            /* @__PURE__ */ jsxs("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance", children: [
              "About Ronaq ",
              /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.9em] text-[#8C6A2B]", children: [
                "(",
                /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                ")"
              ] })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-base text-[#14243A]/80 leading-relaxed", children: "Ronaq is an online platform which aids users to locate appropriate venues and caterers for their events in Pakistan." }),
            /* @__PURE__ */ jsx("p", { className: "text-base text-[#14243A]/80 leading-relaxed", children: "From weddings (Mehndi, Barat, Walima), engagement parties, birthdays and other corporate functions - Ronaq enables the user to identify potential venues, obtain information regarding their facilities and caterers, and make enquiries to secure bookings." }),
            /* @__PURE__ */ jsxs("div", { className: "pt-2 space-y-2.5", children: [
              /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#14243A]", children: "Our Platform Services" }),
              /* @__PURE__ */ jsxs("ul", { className: "space-y-2 text-sm text-[#14243A]/80 leading-relaxed", children: [
                /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Banquet Booking: " }),
                    "Discover marriage halls, wedding venues and banquet facilities."
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Marquee & Lawn Discovery: " }),
                    "Explore outdoor marquees, event lawns and covered venues."
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Catering Services: " }),
                    "Find catering businesses, food menus, cuisines and event packages."
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Availability Discovery: " }),
                    "Explore event dates and venue availability."
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Business Registration: " }),
                    "Allow banquet owners and catering businesses to list their services."
                  ] })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-[#14243A]/75 leading-relaxed pt-1", children: "Ronaq aims to make event venue discovery and booking inquiries easier, more organized and more convenient for customers and event businesses across Pakistan." })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "lg:col-span-5 space-y-4", children: [
            /* @__PURE__ */ jsxs("div", { className: "bg-[#14243A] text-[#F8F5EF] border border-[#D5B477]/40 rounded-2xl p-6 space-y-4 shadow-sm", children: [
              /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsx("p", { className: "text-xs font-bold uppercase tracking-wider text-[#D5B477]", children: "Platform Identity" }),
                /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#F8F5EF]", children: "Ronaq (رونق) at a Glance" })
              ] }),
              /* @__PURE__ */ jsxs("dl", { className: "divide-y divide-white/10 text-xs", children: [
                [
                  { label: "Brand", value: "Ronaq" },
                  { label: "Urdu Name", value: "رونق", urdu: true },
                  { label: "Business Type", value: "Event venue and catering marketplace" },
                  { label: "Primary Market", value: "Pakistan" },
                  { label: "Main Services", value: "Banquets, marquees and catering" },
                  { label: "Audience", value: "Customers, banquet owners and catering businesses" }
                ].map((row) => /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-start justify-between gap-4", children: [
                  /* @__PURE__ */ jsx("dt", { className: "text-[#D5B477] font-semibold shrink-0", children: row.label }),
                  /* @__PURE__ */ jsx("dd", { className: `text-right text-[#F8F5EF]/90 ${row.urdu ? "font-urdu text-sm" : ""}`, children: row.value })
                ] }, row.label))
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "pt-2 flex flex-wrap items-center gap-3", children: [
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => onOpenAdmin("overview"),
                    className: "h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] transition-colors inline-flex items-center gap-1.5",
                    children: [
                      /* @__PURE__ */ jsx(ShieldCheck, { className: "w-4 h-4" }),
                      "Open Admin Panel"
                    ]
                  }
                ),
                /* @__PURE__ */ jsx("a", { href: "./pages/about/", className: "text-xs font-semibold text-[#D5B477] hover:underline underline-offset-4", children: "Read Full About Page →" })
              ] })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-3", children: [
              { section: "approvals", title: "Banquet Registration", desc: "Verify & publish halls" },
              { section: "caterers", title: "Manage Caterers", desc: "Approve caterers & posts" },
              { section: "funda", title: "Manage Funds", desc: "Fees & ledger records" },
              { section: "banners", title: "Manage Banners", desc: "Sync promo banners" }
            ].map((card) => /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin(card.section),
                className: "text-left bg-white border border-[#E2D8C7] hover:border-[#C4A05D] rounded-xl p-4 space-y-1 transition-colors group",
                children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-1", children: [
                    /* @__PURE__ */ jsx("h4", { className: "font-display text-sm font-semibold text-[#14243A] group-hover:text-[#8C6A2B]", children: card.title }),
                    /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0" })
                  ] }),
                  /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#14243A]/70", children: card.desc })
                ]
              },
              card.section
            )) })
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "faqs", className: "max-w-7xl mx-auto px-6 py-20 scroll-mt-16 border-b border-[#E2D8C7]", children: /* @__PURE__ */ jsxs("div", { className: "space-y-10", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col md:flex-row md:items-end justify-between gap-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2 max-w-2xl", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#8C6A2B]", children: "Answers for Families, Venue Owners & Caterers" }),
            /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A]", children: "Frequently Asked Questions" })
          ] }),
          /* @__PURE__ */ jsx("a", { href: "./pages/faqs/", className: "text-sm font-semibold text-[#8C6A2B] hover:text-[#14243A] underline underline-offset-4 shrink-0", children: "View Dedicated FAQs Page →" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5", children: [
          {
            q: "What is Ronaq?",
            a: "Ronaq is an online platform for discovering banquet halls, marriage halls, marquees and catering services in Pakistan."
          },
          {
            q: "How can I find a banquet for my wedding?",
            a: "Explore banquet listings, search by location, check guest capacity, review facilities and submit a booking inquiry for your preferred venue."
          },
          {
            q: "Can I check banquet availability before booking?",
            a: "Ronaq provides availability information for listed venues. Customers should confirm their selected event date with the venue owner before finalizing a booking."
          },
          {
            q: "Can I register my banquet on Ronaq?",
            a: "Yes. Banquet owners can use the Register Banquet option to submit their business information, venue facilities, photographs and availability for administrative review."
          },
          {
            q: "Does Ronaq provide catering services?",
            a: "Ronaq allows customers to discover registered catering businesses, explore their cuisines, menus and food packages, and submit catering inquiries."
          },
          {
            q: "Can catering businesses register on Ronaq?",
            a: "Yes. Catering businesses can submit their business profiles, service areas, menus, packages and photographs through the Register as Caterer option."
          },
          {
            q: "Which cities does Ronaq serve?",
            a: "Ronaq's service coverage depends on registered businesses and available listings. Customers should check the platform for venues and caterers in their city."
          }
        ].map((item) => /* @__PURE__ */ jsxs("article", { className: "bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-2 shadow-2xs", children: [
          /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-[#14243A]", children: item.q }),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-[#14243A]/75 leading-relaxed", children: item.a })
        ] }, item.q)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "contact", className: "max-w-7xl mx-auto px-6 pt-16 pb-10 scroll-mt-16", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-12 items-start", children: [
        /* @__PURE__ */ jsxs("div", { className: "lg:col-span-5 space-y-4", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-[#8C6A2B]", children: "Contact & Support" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance", children: "Speak directly with the Ronaq team" }),
          /* @__PURE__ */ jsx("p", { className: "text-base text-[#14243A]/75 leading-relaxed", children: "Questions about listing your shade hall, verifying a booking, or managing your account? Send a message directly to the platform admin inbox." }),
          /* @__PURE__ */ jsxs("div", { className: "pt-4 space-y-2 text-sm text-[#14243A]/75", children: [
            /* @__PURE__ */ jsxs("p", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(MapPin, { className: "w-4 h-4 text-[#8C6A2B] shrink-0" }),
              "Karachi · Lahore · Islamabad · Rawalpindi"
            ] }),
            /* @__PURE__ */ jsx("p", { children: "Hours: Monday – Sunday, 9:00 AM – 10:00 PM PKT" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs(
          "form",
          {
            onSubmit: handleContactSubmit,
            className: "lg:col-span-7 bg-white border border-[#E5DDD0] rounded-2xl p-8 space-y-5",
            children: [
              contactSuccess && /* @__PURE__ */ jsxs("div", { className: "p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-2.5", children: [
                /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-emerald-700 shrink-0" }),
                /* @__PURE__ */ jsx("span", { children: "Thank you. Your message has been sent to the Ronaq Admin Panel." })
              ] }),
              contactError && /* @__PURE__ */ jsxs("div", { className: "p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex flex-wrap items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsx("span", { children: contactError }),
                !user && /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => void onSignIn(),
                    className: "font-semibold underline shrink-0",
                    children: "Sign in with Google"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: [
                /* @__PURE__ */ jsxs("label", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-[#14243A]", children: "Full Name *" }),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "text",
                      required: true,
                      maxLength: 100,
                      value: contactName,
                      onChange: (e) => setContactName(e.target.value),
                      placeholder: "Your full name",
                      className: "w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("label", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-[#14243A]", children: "Email Address *" }),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "email",
                      required: true,
                      maxLength: 120,
                      value: contactEmail,
                      onChange: (e) => setContactEmail(e.target.value),
                      placeholder: "you@example.com",
                      className: "w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("label", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-[#14243A]", children: "Phone Number" }),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "tel",
                      maxLength: 30,
                      value: contactPhone,
                      onChange: (e) => setContactPhone(e.target.value),
                      placeholder: "+92 300 0000000",
                      className: "w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("label", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-[#14243A]", children: "Topic" }),
                  /* @__PURE__ */ jsxs(
                    "select",
                    {
                      value: contactCategory,
                      onChange: (e) => setContactCategory(e.target.value),
                      className: "w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]",
                      children: [
                        /* @__PURE__ */ jsx("option", { value: "booking_issue", children: "Booking Inquiry" }),
                        /* @__PURE__ */ jsx("option", { value: "venue_listing", children: "Banquet Registration" }),
                        /* @__PURE__ */ jsx("option", { value: "pricing_payment", children: "Pricing & Funda" }),
                        /* @__PURE__ */ jsx("option", { value: "account_help", children: "Account Help" }),
                        /* @__PURE__ */ jsx("option", { value: "other", children: "Other" })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("label", { className: "space-y-1.5 sm:col-span-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-[#14243A]", children: "Message *" }),
                  /* @__PURE__ */ jsx(
                    "textarea",
                    {
                      required: true,
                      rows: 4,
                      maxLength: 1200,
                      value: contactMessage,
                      onChange: (e) => setContactMessage(e.target.value),
                      placeholder: "Tell us about your event date, guest count, or banquet hall...",
                      className: "w-full px-3.5 py-2.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477] resize-y"
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-4 pt-1", children: [
                /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A]/60", children: user ? "Fill in your details above to submit directly to the support queue." : "Sign in with Google to submit directly to the support queue." }),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "submit",
                    disabled: contactBusy,
                    className: "h-11 px-7 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0",
                    children: contactBusy ? "Sending..." : "Send Message"
                  }
                )
              ] })
            ]
          }
        )
      ] }) })
    ] }),
    /* @__PURE__ */ jsxs("footer", { className: "bg-[#0D192B] text-[#F8F5EF] border-t border-[#D5B477]/20", children: [
      /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10", children: [
        /* @__PURE__ */ jsxs("div", { className: "md:col-span-4 space-y-3", children: [
          /* @__PURE__ */ jsxs(
            "a",
            {
              href: "./",
              onClick: handleGoHome,
              className: "inline-flex items-center gap-3 font-display text-2xl font-semibold tracking-tight text-[#F8F5EF]",
              children: [
                /* @__PURE__ */ jsx("img", { src: "./assets/images/ronaq-logo.jpg", alt: "Ronaq (رونق) Logo", className: "w-12 h-12 rounded-xl object-cover border border-[#D5B477]/70 bg-[#07152B] shadow-xs shrink-0" }),
                /* @__PURE__ */ jsxs("span", { children: [
                  "Ronaq",
                  " ",
                  /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.9em] font-semibold text-[#D5B477]", children: [
                    "(",
                    /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
                    ")"
                  ] })
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-[#F8F5EF]/70 leading-relaxed max-w-sm", children: "Discover wedding banquets, marriage halls, marquees, lawns and professional catering services in Pakistan with live availability calendars and verified listings." }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 pt-2", "aria-label": "Social media links", children: [
            /* @__PURE__ */ jsx("a", { href: "https://facebook.com/", target: "_blank", rel: "noopener noreferrer", "aria-label": "Facebook", title: "Facebook", className: "w-9 h-9 rounded-lg bg-[#14243A] border border-[#D5B477]/25 hover:border-[#D5B477] hover:bg-[#1E3454] text-[#F8F5EF]/80 hover:text-[#D5B477] inline-flex items-center justify-center transition-colors", children: /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "currentColor", className: "w-4 h-4", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M13.5 22v-8.2h2.75l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.3-.04-1.3-.14-2.47-.14-2.44 0-4.12 1.49-4.12 4.23v2.37H7.44v3.2h2.76V22h3.3z" }) }) }),
            /* @__PURE__ */ jsx("a", { href: "https://instagram.com/", target: "_blank", rel: "noopener noreferrer", "aria-label": "Instagram", title: "Instagram", className: "w-9 h-9 rounded-lg bg-[#14243A] border border-[#D5B477]/25 hover:border-[#D5B477] hover:bg-[#1E3454] text-[#F8F5EF]/80 hover:text-[#D5B477] inline-flex items-center justify-center transition-colors", children: /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "currentColor", className: "w-4 h-4", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" }) }) }),
            /* @__PURE__ */ jsx("a", { href: "https://tiktok.com/", target: "_blank", rel: "noopener noreferrer", "aria-label": "TikTok", title: "TikTok", className: "w-9 h-9 rounded-lg bg-[#14243A] border border-[#D5B477]/25 hover:border-[#D5B477] hover:bg-[#1E3454] text-[#F8F5EF]/80 hover:text-[#D5B477] inline-flex items-center justify-center transition-colors", children: /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "currentColor", className: "w-4 h-4", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" }) }) }),
            /* @__PURE__ */ jsx("a", { href: "https://youtube.com/", target: "_blank", rel: "noopener noreferrer", "aria-label": "YouTube", title: "YouTube", className: "w-9 h-9 rounded-lg bg-[#14243A] border border-[#D5B477]/25 hover:border-[#D5B477] hover:bg-[#1E3454] text-[#F8F5EF]/80 hover:text-[#D5B477] inline-flex items-center justify-center transition-colors", children: /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "currentColor", className: "w-4 h-4", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.81zM9.6 15.6V8.4l6.24 3.6-6.24 3.6z" }) }) }),
            /* @__PURE__ */ jsx("a", { href: "https://wa.me/923000000000", target: "_blank", rel: "noopener noreferrer", "aria-label": "WhatsApp", title: "WhatsApp", className: "w-9 h-9 rounded-lg bg-[#14243A] border border-[#D5B477]/25 hover:border-[#D5B477] hover:bg-[#1E3454] text-[#F8F5EF]/80 hover:text-[#D5B477] inline-flex items-center justify-center transition-colors", children: /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "currentColor", className: "w-4 h-4", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 2a9.94 9.94 0 0 0-8.56 14.99L2 22l5.16-1.35A9.94 9.94 0 1 0 12.05 2zm0 18.14a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.06.8.82-2.98-.2-.31a8.2 8.2 0 1 1 6.92 3.82z" }) }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "md:col-span-2 space-y-3", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-[#D5B477]", children: "Navigation" }),
          /* @__PURE__ */ jsxs("ul", { className: "space-y-2 text-sm text-[#F8F5EF]/75", children: [
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./", onClick: handleGoHome, className: "hover:text-[#D5B477] transition-colors", children: "Home" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "#venues", className: "hover:text-[#D5B477] transition-colors", children: "Venues" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "#caterers", className: "hover:text-[#D5B477] transition-colors", children: "Caterers" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "#how-it-works", className: "hover:text-[#D5B477] transition-colors", children: "How It Works" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "#categories", className: "hover:text-[#D5B477] transition-colors", children: "Categories" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "#about-us", className: "hover:text-[#D5B477] transition-colors", children: "About Us" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "#contact", className: "hover:text-[#D5B477] transition-colors", children: "Contact" }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "md:col-span-3 space-y-3", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-[#D5B477]", children: "Explore Pages" }),
          /* @__PURE__ */ jsxs("ul", { className: "space-y-2 text-sm text-[#F8F5EF]/75", children: [
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/banquets/", className: "hover:text-[#D5B477] transition-colors", children: "Banquets" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/marriage-halls/", className: "hover:text-[#D5B477] transition-colors", children: "Marriage Halls" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/marquees/", className: "hover:text-[#D5B477] transition-colors", children: "Marquees" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/caterers/", className: "hover:text-[#D5B477] transition-colors", children: "Catering Services" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/about/", className: "hover:text-[#D5B477] transition-colors", children: "About Us" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/contact/", className: "hover:text-[#D5B477] transition-colors", children: "Contact Us" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/blog/", className: "hover:text-[#D5B477] transition-colors", children: "Blog" }) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: "./pages/faqs/", className: "hover:text-[#D5B477] transition-colors", children: "FAQs" }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "md:col-span-3 space-y-3", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-[#D5B477]", children: "Admin Panel" }),
          /* @__PURE__ */ jsxs("ul", { className: "space-y-2 text-sm text-[#F8F5EF]/75", children: [
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("overview"),
                className: "hover:text-[#D5B477] transition-colors",
                children: "Dashboard"
              }
            ) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("approvals"),
                className: "hover:text-[#D5B477] transition-colors",
                children: "Banquet Registration"
              }
            ) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("caterers"),
                className: "hover:text-[#D5B477] transition-colors",
                children: "Manage Caterers"
              }
            ) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("funda"),
                className: "hover:text-[#D5B477] transition-colors",
                children: "Manage Funda"
              }
            ) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("banners"),
                className: "hover:text-[#D5B477] transition-colors",
                children: "Manage Banners"
              }
            ) }),
            /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => onOpenAdmin("support"),
                className: "hover:text-[#D5B477] transition-colors",
                children: "Support Messages"
              }
            ) })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "border-t border-[#F8F5EF]/10", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#F8F5EF]/60", children: [
        /* @__PURE__ */ jsx("p", { children: "© 2026 Ronaq (رونق). All rights reserved." }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [
          /* @__PURE__ */ jsx("a", { href: "./pages/privacy-policy/", className: "hover:text-[#D5B477] transition-colors", children: "Privacy Policy" }),
          /* @__PURE__ */ jsx("a", { href: "./pages/terms-of-service/", className: "hover:text-[#D5B477] transition-colors", children: "Terms of Service" }),
          /* @__PURE__ */ jsx("a", { href: "./llms.txt", className: "hover:text-[#D5B477] transition-colors", children: "llms.txt" }),
          /* @__PURE__ */ jsx("a", { href: "./sitemap.xml", className: "hover:text-[#D5B477] transition-colors", children: "Sitemap" })
        ] })
      ] }) })
    ] }),
    selectedCaterer && /* @__PURE__ */ jsx(
      CatererDetailModal,
      {
        caterer: selectedCaterer,
        posts: catererPosts,
        onClose: () => setSelectedCaterer(null)
      }
    ),
    installGuideOpen && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-[#0D192B]/70 flex items-center justify-center p-4", role: "dialog", "aria-modal": "true", "aria-label": "Install Ronaq App", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden shadow-2xl", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 bg-[#14243A] text-[#F8F5EF] flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5", children: [
          /* @__PURE__ */ jsx(Smartphone, { className: "w-5 h-5 text-[#D5B477]" }),
          /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold", children: "Install Ronaq Mobile App" })
        ] }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setInstallGuideOpen(false), "aria-label": "Close install instructions", className: "w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center", children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-5 space-y-4 text-xs text-slate-600 leading-relaxed", children: [
        /* @__PURE__ */ jsxs("div", { className: "p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-1.5", children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A]", children: "Android (Google Chrome)" }),
          /* @__PURE__ */ jsx("p", { children: "Open this link in Chrome on your phone, tap the Install button (or tap ⋮ Menu → Install app), and Ronaq will install full-screen on your Home Screen." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-1.5", children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A]", children: "iPhone / iPad (Safari)" }),
          /* @__PURE__ */ jsx("p", { children: "Open this link in Safari, tap the Share icon at the bottom, then tap Add to Home Screen → Add." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-1.5", children: [
          /* @__PURE__ */ jsx("p", { className: "font-bold text-[#14243A]", children: "Desktop (Chrome / Edge)" }),
          /* @__PURE__ */ jsx("p", { children: "Click the Install icon in your browser's address bar (top right) to install Ronaq as a standalone app. Once installed, the Install App button hides automatically." })
        ] }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setInstallGuideOpen(false), className: "w-full h-10 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold hover:bg-[#1E3454]", children: "Got It" })
      ] })
    ] }) })
  ] });
}
export {
  LandingPage
};
