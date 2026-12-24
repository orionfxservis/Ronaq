import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Layers,
  Maximize2,
  Navigation,
  Phone,
  Send,
  Smartphone,
  Star,
  Users,
  X
} from "lucide-react";
import {
  CATEGORY_LABEL,
  EVENT_TYPES,
  SEATING_LABEL,
  SERVICE_OPTIONS,
  SHIFT_LABEL,
  SHOWCASE_REVIEWS
} from "../data/showcase.js";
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
  fetchVenueReviews,
  submitBookingInquiry,
  submitVenueReview
} from "../lib/firestoreService.js";
import { VenueMapPreview } from "./MapLocationPicker.js";
import { VenueImage } from "./VenueImage.js";
function VenueDetailModal({
  venue,
  slots,
  user,
  onSignIn,
  onClose,
  onInquiryCreated,
  onReviewCreated,
  initialDate,
  mobileSheet = false
}) {
  const bookingSectionRef = useRef(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [calendarMonth, setCalendarMonth] = useState(
    initialDate ? initialDate.slice(0, 7) : "2026-12"
  );
  const [reviews, setReviews] = useState(
    venue.isShowcase ? SHOWCASE_REVIEWS[venue.id] ?? [] : []
  );
  const [loadingReviews, setLoadingReviews] = useState(!venue.isShowcase);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewEventType, setReviewEventType] = useState(EVENT_TYPES[0]);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState("");
  const defaultShift = venueSupportsShift(venue, "day") ? "day" : "night";
  const [eventDate, setEventDate] = useState(initialDate || "2026-12-26");
  const [shift, setShift] = useState(defaultShift);
  const [guestCount, setGuestCount] = useState(
    Math.min(venue.maxCapacity, Math.max(venue.minCapacity, 300))
  );
  const [eventType, setEventType] = useState(EVENT_TYPES[0]);
  const [servicesRequested, setServicesRequested] = useState([
    "Venue Hall Only",
    "Furniture & Fixtures"
  ]);
  const [customerName, setCustomerName] = useState(user?.displayName ?? "");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? "");
  const [message, setMessage] = useState("");
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState("");
  const [inquiryError, setInquiryError] = useState("");
  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.displayName || "");
      setCustomerEmail((prev) => prev || user.email || "");
    }
  }, [user]);
  useEffect(() => {
    let active = true;
    if (venue.isShowcase) {
      setReviews(SHOWCASE_REVIEWS[venue.id] ?? []);
      setLoadingReviews(false);
      return;
    }
    setLoadingReviews(true);
    fetchVenueReviews(venue.id).then((list) => {
      if (active) setReviews(list);
    }).catch(() => {
      if (active) setReviews([]);
    }).finally(() => {
      if (active) setLoadingReviews(false);
    });
    return () => {
      active = false;
    };
  }, [venue.id, venue.isShowcase]);
  useEffect(() => {
    if (venue.isShowcase || venue.approvalStatus !== "approved") return;
    const scriptId = "ronaq-venue-jsonld";
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    const schema = {
      "@context": "https://schema.org",
      "@type": "EventVenue",
      name: venue.name,
      description: venue.description || undefined,
      telephone: venue.banquetPhone || undefined,
      maximumAttendeeCapacity: venue.maxCapacity || undefined,
      address: {
        "@type": "PostalAddress",
        streetAddress: venue.address || undefined,
        addressLocality: venue.city || undefined,
        addressRegion: venue.area || undefined,
        addressCountry: venue.country || "PK"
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
  }, [venue]);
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
  const selectedDateInfo = useMemo(
    () => getVenueDaySlots(venue, eventDate, slots),
    [venue, eventDate, slots]
  );
  const selectedSlotTaken = shift === "day" && (!selectedDateInfo.daySupported || Boolean(selectedDateInfo.daySlot)) || shift === "night" && (!selectedDateInfo.nightSupported || Boolean(selectedDateInfo.nightSlot));
  const toggleService = (service) => {
    setServicesRequested(
      (prev) => prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };
  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setInquiryError("");
    setInquirySuccess("");
    if (selectedSlotTaken) {
      setInquiryError(
        "The selected date and shift is unavailable. Please select an open date from the calendar."
      );
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      setInquiryError("Please provide your name, phone number, and email address.");
      return;
    }
    if (venue.isShowcase) {
      setInquirySuccess(
        `Inquiry preview recorded for ${venue.name} on ${formatShortDate(eventDate)} (${shift === "day" ? "Daytime" : "Night"}). Load sample venues in the Admin Panel or register a live venue to save inquiries to Firestore.`
      );
      return;
    }
    if (!user) {
      try {
        await onSignIn();
      } catch {
        setInquiryError("Please sign in with Google to submit a verified booking inquiry.");
      }
      return;
    }
    setSubmittingInquiry(true);
    try {
      await submitBookingInquiry({
        venue,
        customerId: user.uid,
        customerName,
        customerPhone,
        customerEmail,
        eventDate,
        shift,
        guestCount,
        eventType,
        servicesRequested,
        message
      });
      setInquirySuccess(
        `Booking inquiry sent to ${venue.ownerName} for ${formatShortDate(eventDate)} (${shift === "day" ? "Daytime" : "Night"}).`
      );
      setMessage("");
      onInquiryCreated();
    } catch (err) {
      setInquiryError(err instanceof Error ? err.message : "Unable to send booking inquiry.");
    } finally {
      setSubmittingInquiry(false);
    }
  };
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewFeedback("");
    if (reviewComment.trim().length < 5) {
      setReviewFeedback("Please share at least a short sentence about your event experience.");
      return;
    }
    if (venue.isShowcase) {
      const localRev = {
        id: `local_${Date.now()}`,
        venueId: venue.id,
        authorId: user?.uid || "guest_local",
        authorName: user?.displayName || "Guest Reviewer",
        rating: reviewRating,
        eventType: reviewEventType,
        comment: reviewComment.trim(),
        createdAtMs: Date.now(),
        isShowcase: true
      };
      setReviews((prev) => [localRev, ...prev]);
      setReviewComment("");
      setReviewFeedback("Review added to preview.");
      return;
    }
    if (!user) {
      await onSignIn();
      return;
    }
    setSubmittingReview(true);
    try {
      await submitVenueReview({
        venue,
        authorId: user.uid,
        authorName: user.displayName || "Verified Guest",
        rating: reviewRating,
        eventType: reviewEventType,
        comment: reviewComment,
        existingReviews: reviews
      });
      const updated = await fetchVenueReviews(venue.id);
      setReviews(updated);
      setReviewComment("");
      setReviewFeedback("Thank you — your review has been published.");
      onReviewCreated();
    } catch (err) {
      setReviewFeedback(err instanceof Error ? err.message : "Could not submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };
  const photos = venue.gallery.length > 0 ? venue.gallery : [""];
  const averageRating = reviews.length > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) : venue.ratingAvg > 0 ? venue.ratingAvg.toFixed(1) : "New";
  const fullAddressLine = [
    venue.address,
    venue.landmark ? `Near ${venue.landmark}` : "",
    `${venue.area}, ${venue.city}`,
    venue.country,
    venue.postalCode
  ].filter(Boolean).join(" · ");
  return /* @__PURE__ */ jsx(
    "div",
    {
      className: mobileSheet ? "fixed lg:absolute inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end justify-center" : "fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end md:items-center justify-center md:p-6 overflow-y-auto",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": venue.name,
      children: /* @__PURE__ */ jsxs(
        "div",
        {
          className: mobileSheet ? "@container bg-white w-full rounded-t-3xl h-[93%] overflow-y-auto border-t border-slate-200 shadow-2xl" : "@container bg-white w-full max-w-6xl md:rounded-2xl rounded-t-3xl max-h-[94vh] overflow-y-auto border border-slate-200 shadow-2xl",
          children: [
            mobileSheet && /* @__PURE__ */ jsx("div", { className: "pt-2.5 pb-1 bg-white sticky top-0 z-20 flex justify-center", children: /* @__PURE__ */ jsx("span", { className: "w-10 h-1 rounded-full bg-slate-300", "aria-hidden": "true" }) }),
            /* @__PURE__ */ jsxs("div", { className: "sticky top-0 z-20 flex items-center justify-between gap-3 px-4 @3xl:px-6 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200", children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 truncate", children: [
                  CATEGORY_LABEL[venue.category],
                  " · ",
                  venue.area,
                  ", ",
                  venue.city,
                  venue.establishedYear ? ` · Est. ${venue.establishedYear}` : ""
                ] }),
                /* @__PURE__ */ jsx("h2", { className: "font-display text-lg @3xl:text-xl font-semibold text-slate-900 truncate", children: venue.name })
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: onClose,
                  "aria-label": "Close venue details",
                  className: "min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0",
                  children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" })
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "p-5 @3xl:p-8 space-y-8", children: [
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @3xl:grid-cols-12 gap-6 items-start", children: [
                /* @__PURE__ */ jsxs("div", { className: "@3xl:col-span-7 space-y-3", children: [
                  /* @__PURE__ */ jsxs("div", { className: "relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200", children: [
                    /* @__PURE__ */ jsx(
                      VenueImage,
                      {
                        src: photos[activePhotoIdx] || photos[0],
                        alt: `${venue.name} photo ${activePhotoIdx + 1}`,
                        title: venue.name,
                        className: "w-full h-full object-cover"
                      }
                    ),
                    photos.length > 1 && /* @__PURE__ */ jsxs("div", { className: "absolute inset-x-3 bottom-3 flex items-center justify-between pointer-events-none", children: [
                      /* @__PURE__ */ jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => setActivePhotoIdx((i) => (i - 1 + photos.length) % photos.length),
                          "aria-label": "Previous photo",
                          className: "pointer-events-auto min-h-[40px] min-w-[40px] rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-sm hover:bg-white transition-colors",
                          children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
                        }
                      ),
                      /* @__PURE__ */ jsxs("span", { className: "px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-xs font-mono tabular-nums", children: [
                        activePhotoIdx + 1,
                        " / ",
                        photos.length
                      ] }),
                      /* @__PURE__ */ jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => setActivePhotoIdx((i) => (i + 1) % photos.length),
                          "aria-label": "Next photo",
                          className: "pointer-events-auto min-h-[40px] min-w-[40px] rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-sm hover:bg-white transition-colors",
                          children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" })
                        }
                      )
                    ] })
                  ] }),
                  photos.length > 1 && /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 @2xl:grid-cols-5 gap-2", children: photos.map((url, idx) => /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setActivePhotoIdx(idx),
                      className: `aspect-[4/3] rounded-lg overflow-hidden border transition-all ${idx === activePhotoIdx ? "border-[#14243A] ring-2 ring-[#D5B477]/70" : "border-[#E7DFD1] opacity-75 hover:opacity-100"}`,
                      children: /* @__PURE__ */ jsx(
                        VenueImage,
                        {
                          src: url,
                          alt: `${venue.name} thumbnail ${idx + 1}`,
                          className: "w-full h-full object-cover"
                        }
                      )
                    },
                    `${url}_${idx}`
                  )) })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "@3xl:col-span-5 space-y-5", children: [
                  /* @__PURE__ */ jsxs("div", { children: [
                    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 mb-2", children: [
                      /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums", children: [
                        /* @__PURE__ */ jsx(Star, { className: "w-4 h-4 text-amber-500 fill-amber-500" }),
                        averageRating
                      ] }),
                      /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "·" }),
                      /* @__PURE__ */ jsxs("span", { className: "tabular-nums", children: [
                        reviews.length,
                        " reviews"
                      ] }),
                      /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "·" }),
                      /* @__PURE__ */ jsxs("span", { children: [
                        "Manager: ",
                        venue.managerName || venue.ownerName
                      ] })
                    ] }),
                    /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-700 leading-relaxed", children: venue.description })
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-4 py-4 border-y border-[#E7DFD1]", children: [
                    /* @__PURE__ */ jsxs("div", { children: [
                      /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 flex items-center gap-1.5 mb-1", children: [
                        /* @__PURE__ */ jsx(Users, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                        "Guest Capacity"
                      ] }),
                      /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold text-[#14243A] font-mono tabular-nums", children: [
                        venue.minCapacity.toLocaleString(),
                        " – ",
                        venue.maxCapacity.toLocaleString()
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { children: [
                      /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 flex items-center gap-1.5 mb-1", children: [
                        /* @__PURE__ */ jsx(Maximize2, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                        "Covered Area"
                      ] }),
                      /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold text-[#14243A] font-mono tabular-nums", children: [
                        venue.sizeSqFt.toLocaleString(),
                        " sq. ft."
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { children: [
                      /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 flex items-center gap-1.5 mb-1", children: [
                        /* @__PURE__ */ jsx(Building2, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                        "Halls & Seating"
                      ] }),
                      /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold text-[#14243A]", children: [
                        venue.hallCount,
                        " ",
                        venue.hallCount === 1 ? "Hall" : "Halls",
                        " ·",
                        " ",
                        SEATING_LABEL[venue.seatingArrangement]
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { children: [
                      /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 flex items-center gap-1.5 mb-1", children: [
                        /* @__PURE__ */ jsx(Car, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                        "Parking Capacity"
                      ] }),
                      /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold text-[#14243A] font-mono tabular-nums", children: [
                        venue.parkingCapacity.toLocaleString(),
                        " vehicles"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { children: [
                      /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 flex items-center gap-1.5 mb-1", children: [
                        /* @__PURE__ */ jsx(Clock, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                        "Operating Shifts"
                      ] }),
                      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A]", children: SHIFT_LABEL[venue.shiftAvailability] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { children: [
                      /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 flex items-center gap-1.5 mb-1", children: [
                        /* @__PURE__ */ jsx(Phone, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                        "Booking Desk"
                      ] }),
                      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A] font-mono tabular-nums", children: venue.banquetPhone || "Via Inquiry" })
                    ] })
                  ] }),
                  venue.hallCount > 1 && venue.hallNames.length > 0 && /* @__PURE__ */ jsxs("div", { className: "text-xs text-slate-700 flex items-start gap-2", children: [
                    /* @__PURE__ */ jsx(Layers, { className: "w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" }),
                    /* @__PURE__ */ jsxs("span", { children: [
                      /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: "Halls:" }),
                      " ",
                      venue.hallNames.join(" · ")
                    ] })
                  ] }),
                  (venue.website || venue.facebookUrl || venue.instagramUrl || venue.altPhone) && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#14243A]", children: [
                    venue.altPhone && /* @__PURE__ */ jsxs("span", { className: "text-slate-600 font-mono", children: [
                      "Alt: ",
                      venue.altPhone
                    ] }),
                    venue.website && /* @__PURE__ */ jsxs(
                      "a",
                      {
                        href: venue.website,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "inline-flex items-center gap-1 hover:underline font-medium",
                        children: [
                          /* @__PURE__ */ jsx(Globe, { className: "w-3.5 h-3.5" }),
                          "Website"
                        ]
                      }
                    ),
                    venue.facebookUrl && /* @__PURE__ */ jsx(
                      "a",
                      {
                        href: venue.facebookUrl,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "hover:underline font-medium",
                        children: "Facebook"
                      }
                    ),
                    venue.instagramUrl && /* @__PURE__ */ jsx(
                      "a",
                      {
                        href: venue.instagramUrl,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "hover:underline font-medium",
                        children: "Instagram"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxs("div", { children: [
                    /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-slate-900 mb-2.5", children: "Amenities & Facilities" }),
                    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-y-2 gap-x-3", children: venue.amenities.map((am) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-xs text-slate-700", children: [
                      /* @__PURE__ */ jsx(Check, { className: "w-3.5 h-3.5 text-[#8C6A2B] shrink-0" }),
                      /* @__PURE__ */ jsx("span", { children: am })
                    ] }, am)) })
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsx("section", { className: "pt-6 border-t border-slate-200", children: /* @__PURE__ */ jsx(
                VenueMapPreview,
                {
                  venueName: venue.name,
                  address: fullAddressLine,
                  lat: venue.mapLat,
                  lng: venue.mapLng
                }
              ) }),
              /* @__PURE__ */ jsxs("section", { className: "pt-6 border-t border-slate-200", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex flex-col @2xl:flex-row @2xl:items-baseline justify-between gap-2 mb-4", children: [
                  /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-slate-900", children: "Pricing & Charges Schedule" }),
                  /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-500", children: venue.pricingEnabled ? "Optional indicative rate table published by venue" : "Custom quote — varies by Venue, Catering & Fixtures" })
                ] }),
                venue.pricingEnabled && venue.priceTable.length > 0 ? /* @__PURE__ */ jsx("div", { className: "overflow-x-auto border border-[#E7DFD1] rounded-xl", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse", children: [
                  /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-[#F8F5EF] border-b border-[#E7DFD1] text-xs text-[#14243A]", children: [
                    /* @__PURE__ */ jsx("th", { className: "py-3 px-4 font-semibold", children: "Item / Package" }),
                    /* @__PURE__ */ jsx("th", { className: "py-3 px-4 font-semibold", children: "Basis" }),
                    /* @__PURE__ */ jsx("th", { className: "py-3 px-4 font-semibold text-right", children: "Indicative Rate" }),
                    /* @__PURE__ */ jsx("th", { className: "py-3 px-4 font-semibold", children: "Notes" })
                  ] }) }),
                  /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-[#F0EAE0] text-sm", children: venue.priceTable.map((row, idx) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-[#F8F5EF]/70", children: [
                    /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-medium text-[#14243A]", children: row.label }),
                    /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: row.unit }),
                    /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right font-mono font-semibold text-[#14243A] tabular-nums", children: formatCurrency(row.amount) }),
                    /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-xs text-slate-500", children: row.note || "—" })
                  ] }, `${row.label}_${idx}`)) })
                ] }) }) : /* @__PURE__ */ jsxs("div", { className: "bg-[#F8F5EF] border border-[#E7DFD1] rounded-xl p-5", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-sm font-medium text-slate-900 mb-1", children: "Price on Request (Custom Tailored Quote)" }),
                  /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600", children: venue.pricingNote || "Charges depend on event date, daytime vs. night slot, catering menu, furniture & fixtures, and stage setup. Submit the booking inquiry below for a tailored quote." })
                ] })
              ] }),
              /* @__PURE__ */ jsxs(
                "section",
                {
                  ref: bookingSectionRef,
                  className: "pt-6 border-t border-slate-200 grid grid-cols-1 @3xl:grid-cols-12 gap-8",
                  children: [
                    /* @__PURE__ */ jsxs("div", { className: "@3xl:col-span-6 space-y-4", children: [
                      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
                        /* @__PURE__ */ jsxs("div", { children: [
                          /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-slate-900", children: "Monthly Availability" }),
                          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Tap any open date to pre-fill your booking inquiry." })
                        ] }),
                        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
                          /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              disabled: calendarMonth === SCHEDULE_MONTHS[0].key,
                              onClick: () => setCalendarMonth((m) => stepScheduleMonth(m, -1)),
                              "aria-label": "Previous month",
                              className: "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-30",
                              children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
                            }
                          ),
                          /* @__PURE__ */ jsx("span", { className: "px-2.5 text-sm font-semibold text-slate-900 whitespace-nowrap tabular-nums", children: formatMonthLabel(calendarMonth) }),
                          /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              disabled: calendarMonth === SCHEDULE_MONTHS[SCHEDULE_MONTHS.length - 1].key,
                              onClick: () => setCalendarMonth((m) => stepScheduleMonth(m, 1)),
                              "aria-label": "Next month",
                              className: "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-30",
                              children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" })
                            }
                          )
                        ] })
                      ] }),
                      /* @__PURE__ */ jsx("div", { className: "w-full max-w-full overflow-x-auto overscroll-x-contain touch-manipulation flex flex-nowrap items-center gap-1.5 no-scrollbar", children: SCHEDULE_MONTHS.map((m) => /* @__PURE__ */ jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => setCalendarMonth(m.key),
                          className: `h-8 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border shrink-0 tabular-nums ${calendarMonth === m.key ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#E7DFD1] bg-white text-slate-600"}`,
                          children: m.shortLabel
                        },
                        m.key
                      )) }),
                      /* @__PURE__ */ jsxs("div", { className: "border border-slate-200 rounded-xl p-4 bg-white", children: [
                        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1 mb-2 text-center text-xs font-medium text-slate-500", children: WEEKDAYS.map((wd) => /* @__PURE__ */ jsx("div", { className: "py-1", children: wd.slice(0, 2) }, wd)) }),
                        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1.5", children: calendarCells.map((cell, idx) => {
                          if (!cell) return /* @__PURE__ */ jsx("div", { className: "h-12" }, `empty_${idx}`);
                          const info = getVenueDaySlots(venue, cell.date, slots);
                          const isSelected = cell.date === eventDate;
                          const bgClass = info.state === "booked" ? "bg-rose-50 text-rose-800 border-rose-200" : info.state === "blocked" ? "bg-slate-100 text-slate-600 border-slate-300" : info.state === "partial" ? "bg-amber-50 text-amber-900 border-amber-200" : "bg-emerald-50/70 text-emerald-950 border-emerald-200/80 hover:bg-emerald-100/70";
                          return /* @__PURE__ */ jsxs(
                            "button",
                            {
                              type: "button",
                              onClick: () => {
                                setEventDate(cell.date);
                                if (info.daySupported && !info.daySlot) setShift("day");
                                else if (info.nightSupported && !info.nightSlot) setShift("night");
                              },
                              className: `h-12 rounded-lg border flex flex-col items-center justify-center transition-all ${bgClass} ${isSelected ? "ring-2 ring-[#14243A] ring-offset-1" : ""}`,
                              children: [
                                /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold font-mono tabular-nums", children: cell.day }),
                                /* @__PURE__ */ jsx("span", { className: "text-[9px] leading-none mt-0.5 font-medium", children: info.state === "booked" ? "Booked" : info.state === "blocked" ? "Block" : info.state === "partial" ? "1 Left" : "Open" })
                              ]
                            },
                            cell.date
                          );
                        }) }),
                        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3 mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-600", children: [
                          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                            /* @__PURE__ */ jsx("span", { className: "w-3 h-3 rounded bg-emerald-100 border border-emerald-300" }),
                            "Available"
                          ] }),
                          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                            /* @__PURE__ */ jsx("span", { className: "w-3 h-3 rounded bg-amber-100 border border-amber-300" }),
                            "1 Slot Left"
                          ] }),
                          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                            /* @__PURE__ */ jsx("span", { className: "w-3 h-3 rounded bg-rose-100 border border-rose-300" }),
                            "Booked"
                          ] }),
                          /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                            /* @__PURE__ */ jsx("span", { className: "w-3 h-3 rounded bg-slate-200 border border-slate-400" }),
                            "Blocked"
                          ] })
                        ] })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "@3xl:col-span-6", children: [
                      !mobileSheet ? /* @__PURE__ */ jsxs("div", { className: "h-full rounded-2xl bg-[#14243A] text-[#F8F5EF] border border-[#D5B477]/45 p-6 flex flex-col justify-between space-y-5 shadow-sm", children: [
                        /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
                          /* @__PURE__ */ jsx("div", { className: "w-11 h-11 rounded-xl bg-[#D5B477]/20 text-[#D5B477] flex items-center justify-center", children: /* @__PURE__ */ jsx(Smartphone, { className: "w-5 h-5" }) }),
                          /* @__PURE__ */ jsx("h3", { className: "font-display text-2xl font-semibold text-[#F8F5EF]", children: "Book Exclusively on Mobile App" }),
                          /* @__PURE__ */ jsx("p", { className: "text-sm text-[#F8F5EF]/80 leading-relaxed", children: "Banquet bookings and Banquet / Caterer registrations are processed exclusively through the Ronaq Mobile App for fast, verified booking confirmation." }),
                          /* @__PURE__ */ jsxs("div", { className: "p-3.5 rounded-xl bg-white/10 border border-[#D5B477]/30 space-y-1 text-xs", children: [
                            /* @__PURE__ */ jsxs("p", { className: "font-semibold text-[#D5B477]", children: [
                              "Selected Date: ",
                              formatShortDate(eventDate)
                            ] }),
                            /* @__PURE__ */ jsx("p", { className: "text-[#F8F5EF]/85", children: selectedSlotTaken ? "This shift is already booked or blocked — pick an open date on the calendar." : "Open for booking! Open Ronaq on your mobile phone and tap Booking to send your request." })
                          ] })
                        ] }),
                        venue.banquetPhone && /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-white/15 flex items-center justify-between gap-3 text-xs", children: [
                          /* @__PURE__ */ jsx("span", { className: "text-[#F8F5EF]/70", children: "Venue Booking Desk" }),
                          /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-[#D5B477] inline-flex items-center gap-1.5", children: [
                            /* @__PURE__ */ jsx(Phone, { className: "w-3.5 h-3.5" }),
                            venue.banquetPhone
                          ] })
                        ] })
                      ] }) : !user ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-4", children: [
                        /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center mx-auto", children: /* @__PURE__ */ jsx(Building2, { className: "w-6 h-6" }) }),
                        /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
                          /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-[#14243A]", children: "Send Booking Inquiry" }),
                          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Sign in with Google first to submit a booking request and track confirmation updates." })
                        ] }),
                        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void onSignIn(), className: "w-full h-12 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-sm font-bold active:scale-[0.99] transition-all", children: "Sign in with Google" })
                      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-slate-900 mb-1", children: "Send Booking Inquiry" }),
                      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mb-4", children: [
                        "Request availability confirmation and a tailored quote from ",
                        venue.ownerName,
                        "."
                      ] }),
                      /* @__PURE__ */ jsxs("form", { onSubmit: handleInquirySubmit, className: "space-y-4", children: [
                        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-2 gap-3", children: [
                          /* @__PURE__ */ jsxs("div", { children: [
                            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Preferred Date" }),
                            /* @__PURE__ */ jsx(
                              "input",
                              {
                                type: "date",
                                value: eventDate,
                                onChange: (e) => setEventDate(e.target.value),
                                required: true,
                                className: "w-full h-11 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                              }
                            )
                          ] }),
                          /* @__PURE__ */ jsxs("div", { children: [
                            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Preferred Shift" }),
                            /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl h-11", children: [
                              /* @__PURE__ */ jsx(
                                "button",
                                {
                                  type: "button",
                                  disabled: !selectedDateInfo.daySupported || Boolean(selectedDateInfo.daySlot),
                                  onClick: () => setShift("day"),
                                  className: `text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${shift === "day" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"} disabled:opacity-40`,
                                  children: !selectedDateInfo.daySupported ? "No Daytime" : selectedDateInfo.daySlot ? "Day Booked" : "Daytime"
                                }
                              ),
                              /* @__PURE__ */ jsx(
                                "button",
                                {
                                  type: "button",
                                  disabled: !selectedDateInfo.nightSupported || Boolean(selectedDateInfo.nightSlot),
                                  onClick: () => setShift("night"),
                                  className: `text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${shift === "night" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"} disabled:opacity-40`,
                                  children: !selectedDateInfo.nightSupported ? "No Night" : selectedDateInfo.nightSlot ? "Night Booked" : "Night"
                                }
                              )
                            ] })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-2 gap-3", children: [
                          /* @__PURE__ */ jsxs("div", { children: [
                            /* @__PURE__ */ jsxs("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: [
                              "Guests (",
                              venue.minCapacity,
                              "–",
                              venue.maxCapacity,
                              ")"
                            ] }),
                            /* @__PURE__ */ jsx(
                              "input",
                              {
                                type: "number",
                                min: 10,
                                max: venue.maxCapacity,
                                value: guestCount,
                                onChange: (e) => setGuestCount(Number(e.target.value)),
                                required: true,
                                className: "w-full h-11 px-3 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                              }
                            )
                          ] }),
                          /* @__PURE__ */ jsxs("div", { children: [
                            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Event Type" }),
                            /* @__PURE__ */ jsx(
                              "select",
                              {
                                value: eventType,
                                onChange: (e) => setEventType(e.target.value),
                                className: "w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white",
                                children: EVENT_TYPES.map((t) => /* @__PURE__ */ jsx("option", { value: t, children: t }, t))
                              }
                            )
                          ] })
                        ] }),
                        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: SERVICE_OPTIONS.map((service) => {
                          const active = servicesRequested.includes(service);
                          return /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              onClick: () => toggleService(service),
                              className: `px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${active ? "bg-[#14243A] text-[#F8F5EF] border-[#14243A]" : "bg-white text-slate-700 border-[#E7DFD1] hover:border-[#D5B477]"}`,
                              children: service
                            },
                            service
                          );
                        }) }),
                        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-3 gap-3", children: [
                          /* @__PURE__ */ jsx(
                            "input",
                            {
                              type: "text",
                              value: customerName,
                              onChange: (e) => setCustomerName(e.target.value),
                              placeholder: "Your Name *",
                              required: true,
                              maxLength: 100,
                              className: "w-full h-11 px-3 rounded-xl border border-slate-300 text-sm"
                            }
                          ),
                          /* @__PURE__ */ jsx(
                            "input",
                            {
                              type: "tel",
                              value: customerPhone,
                              onChange: (e) => setCustomerPhone(e.target.value),
                              placeholder: "Phone Number *",
                              required: true,
                              maxLength: 30,
                              className: "w-full h-11 px-3 rounded-xl border border-slate-300 text-sm font-mono"
                            }
                          ),
                          /* @__PURE__ */ jsx(
                            "input",
                            {
                              type: "email",
                              value: customerEmail,
                              onChange: (e) => setCustomerEmail(e.target.value),
                              placeholder: "Email *",
                              required: true,
                              maxLength: 120,
                              className: "w-full h-11 px-3 rounded-xl border border-slate-300 text-sm"
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsx(
                          "textarea",
                          {
                            rows: 2,
                            value: message,
                            onChange: (e) => setMessage(e.target.value),
                            maxLength: 1e3,
                            placeholder: "Share seating layout, catering menu, or stage preferences...",
                            className: "w-full p-3 rounded-xl border border-slate-300 text-sm"
                          }
                        ),
                        inquiryError && /* @__PURE__ */ jsx("p", { className: "text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5", children: inquiryError }),
                        inquirySuccess && /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A] bg-[#F6EFE1] border border-[#E7D8B9] rounded-xl px-3.5 py-2.5", children: inquirySuccess }),
                        /* @__PURE__ */ jsxs(
                          "button",
                          {
                            type: "submit",
                            disabled: submittingInquiry || selectedSlotTaken,
                            className: "w-full h-12 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs",
                            children: [
                              /* @__PURE__ */ jsx(Send, { className: "w-4 h-4" }),
                              submittingInquiry ? "Sending Inquiry..." : !user && !venue.isShowcase ? "Sign In & Submit Inquiry" : "Submit Booking Inquiry"
                            ]
                          }
                        )
                      ] })
                      ] })
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs("section", { className: "pt-6 border-t border-slate-200 space-y-5", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxs("div", { children: [
                    /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-semibold text-slate-900", children: "Guest & Host Reviews" }),
                    /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Verified event feedback from families and corporate planners." })
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-sm text-slate-700", children: [
                    /* @__PURE__ */ jsx(Star, { className: "w-4 h-4 text-amber-500 fill-amber-500" }),
                    /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 font-mono tabular-nums", children: averageRating }),
                    /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "·" }),
                    /* @__PURE__ */ jsxs("span", { className: "tabular-nums", children: [
                      reviews.length,
                      " reviews"
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @3xl:grid-cols-12 gap-6", children: [
                  /* @__PURE__ */ jsx("div", { className: "@3xl:col-span-7 space-y-4", children: loadingReviews ? /* @__PURE__ */ jsx("div", { className: "h-24 rounded-xl bg-slate-100 animate-pulse" }) : reviews.length === 0 ? /* @__PURE__ */ jsx("div", { className: "border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500", children: "No reviews yet for this venue." }) : /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white", children: reviews.map((rev) => /* @__PURE__ */ jsxs("article", { className: "p-4 @2xl:p-5", children: [
                    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3 mb-2", children: [
                      /* @__PURE__ */ jsxs("div", { children: [
                        /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold text-slate-900", children: rev.authorName }),
                        /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
                          rev.eventType,
                          " ·",
                          " ",
                          new Date(rev.createdAtMs).toLocaleDateString("en-US", {
                            month: "short",
                            year: "numeric"
                          })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-0.5 text-amber-500 shrink-0", children: Array.from({ length: 5 }).map((_, i) => /* @__PURE__ */ jsx(
                        Star,
                        {
                          className: `w-3.5 h-3.5 ${i < rev.rating ? "fill-amber-500 text-amber-500" : "text-slate-200"}`
                        },
                        i
                      )) })
                    ] }),
                    /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-700 leading-relaxed", children: rev.comment })
                  ] }, rev.id)) }) }),
                  /* @__PURE__ */ jsx("div", { className: "@3xl:col-span-5", children: /* @__PURE__ */ jsxs(
                    "form",
                    {
                      onSubmit: handleReviewSubmit,
                      className: "border border-slate-200 rounded-xl p-5 bg-slate-50/70 space-y-4",
                      children: [
                        /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold text-slate-900", children: "Write a Review" }),
                        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                          /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-600", children: "Rating" }),
                          /* @__PURE__ */ jsx("div", { className: "flex items-center gap-1", children: [1, 2, 3, 4, 5].map((star) => /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              onClick: () => setReviewRating(star),
                              "aria-label": `Rate ${star} stars`,
                              className: "min-h-[40px] min-w-[36px] flex items-center justify-center",
                              children: /* @__PURE__ */ jsx(
                                Star,
                                {
                                  className: `w-5 h-5 ${star <= reviewRating ? "fill-amber-500 text-amber-500" : "text-slate-300"}`
                                }
                              )
                            },
                            star
                          )) })
                        ] }),
                        /* @__PURE__ */ jsx(
                          "select",
                          {
                            value: reviewEventType,
                            onChange: (e) => setReviewEventType(e.target.value),
                            className: "w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm",
                            children: EVENT_TYPES.map((t) => /* @__PURE__ */ jsx("option", { value: t, children: t }, t))
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          "textarea",
                          {
                            rows: 3,
                            value: reviewComment,
                            onChange: (e) => setReviewComment(e.target.value),
                            maxLength: 1e3,
                            placeholder: "Share your experience with the hall, parking, seating, and hospitality...",
                            className: "w-full p-3 rounded-lg border border-slate-300 bg-white text-sm"
                          }
                        ),
                        reviewFeedback && /* @__PURE__ */ jsx("p", { className: "text-xs text-[#8C6A2B] font-medium", children: reviewFeedback }),
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            type: "submit",
                            disabled: submittingReview,
                            className: "w-full h-11 px-4 rounded-xl bg-[#14243A] text-[#F8F5EF] text-xs font-semibold hover:bg-[#1E3454] transition-colors disabled:opacity-50",
                            children: submittingReview ? "Publishing..." : !user && !venue.isShowcase ? "Sign In to Review" : "Publish Review"
                          }
                        )
                      ]
                    }
                  ) })
                ] })
              ] })
            ] }),
            mobileSheet && /* @__PURE__ */ jsxs("div", { className: "sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 pb-safe flex items-center justify-between gap-2.5", children: [
              /* @__PURE__ */ jsx("div", { className: "min-w-0", children: venue.pricingEnabled && venue.startingPrice > 0 ? /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500 leading-none", children: "Starting from" }),
                /* @__PURE__ */ jsx("p", { className: "font-mono font-bold text-sm text-slate-900 tabular-nums mt-0.5 truncate", children: formatCurrency(venue.startingPrice) })
              ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500 leading-none", children: "Pricing" }),
                /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-slate-900 mt-0.5 truncate", children: "Custom Quote" })
              ] }) }),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                venue.banquetPhone && /* @__PURE__ */ jsx(
                  "a",
                  {
                    href: `tel:${venue.banquetPhone}`,
                    "aria-label": "Call banquet desk",
                    className: "h-11 w-11 rounded-xl border border-slate-300 bg-white text-slate-800 flex items-center justify-center active:bg-slate-100",
                    children: /* @__PURE__ */ jsx(Phone, { className: "w-4 h-4" })
                  }
                ),
                /* @__PURE__ */ jsx(
                  "a",
                  {
                    href: `https://www.google.com/maps/dir/?api=1&destination=${venue.mapLat},${venue.mapLng}`,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    "aria-label": "Navigate with Google Maps",
                    className: "h-11 w-11 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] flex items-center justify-center active:bg-[#F8F5EF]",
                    children: /* @__PURE__ */ jsx(Navigation, { className: "w-4 h-4 text-[#8C6A2B]" })
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => bookingSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
                    className: "h-11 px-4 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold active:scale-[0.98] transition-all whitespace-nowrap shadow-xs",
                    children: "Dates & Inquire"
                  }
                )
              ] })
            ] })
          ]
        }
      )
    }
  );
}
export {
  VenueDetailModal
};
