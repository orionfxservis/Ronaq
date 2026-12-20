import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import {
  ALL_AMENITIES,
  PRESET_GALLERY_IMAGES,
  SEATING_ARRANGEMENTS,
  VENUE_CATEGORIES
} from "../data/showcase.js";
import { MapLocationPicker } from "./MapLocationPicker.js";
import { VenueImage } from "./VenueImage.js";
function VenueForm({
  initialVenue,
  initialPrivateContact,
  defaultOwnerName,
  defaultOwnerEmail,
  onSubmit,
  onCancel,
  submitLabel = "Submit Banquet Registration"
}) {
  const [name, setName] = useState(initialVenue?.name || "");
  const [category, setCategory] = useState(
    initialVenue?.category || "wedding_banquet"
  );
  const [banquetPhone, setBanquetPhone] = useState(initialVenue?.banquetPhone || "");
  const [altPhone, setAltPhone] = useState(initialVenue?.altPhone || "");
  const [ownerName, setOwnerName] = useState(
    initialVenue?.ownerName || defaultOwnerName || ""
  );
  const [ownerMobile, setOwnerMobile] = useState(
    initialPrivateContact?.ownerMobile || ""
  );
  const [ownerEmail, setOwnerEmail] = useState(
    initialPrivateContact?.ownerEmail || defaultOwnerEmail || ""
  );
  const [managerName, setManagerName] = useState(initialVenue?.managerName || "");
  const [managerMobile, setManagerMobile] = useState(
    initialPrivateContact?.managerMobile || ""
  );
  const [establishedYear, setEstablishedYear] = useState(
    initialVenue?.establishedYear ? String(initialVenue.establishedYear) : ""
  );
  const [website, setWebsite] = useState(initialVenue?.website || "");
  const [facebookUrl, setFacebookUrl] = useState(initialVenue?.facebookUrl || "");
  const [instagramUrl, setInstagramUrl] = useState(initialVenue?.instagramUrl || "");
  const [country, setCountry] = useState(initialVenue?.country || "Pakistan");
  const [city, setCity] = useState(initialVenue?.city || "");
  const [area, setArea] = useState(initialVenue?.area || "");
  const [address, setAddress] = useState(initialVenue?.address || "");
  const [landmark, setLandmark] = useState(initialVenue?.landmark || "");
  const [postalCode, setPostalCode] = useState(initialVenue?.postalCode || "");
  const [mapLat, setMapLat] = useState(initialVenue?.mapLat ?? 24.8607);
  const [mapLng, setMapLng] = useState(initialVenue?.mapLng ?? 67.0011);
  const [mapPlaceId, setMapPlaceId] = useState(initialVenue?.mapPlaceId || "");
  const [sizeSqFt, setSizeSqFt] = useState(initialVenue?.sizeSqFt || 12e3);
  const [minCapacity, setMinCapacity] = useState(initialVenue?.minCapacity || 150);
  const [maxCapacity, setMaxCapacity] = useState(initialVenue?.maxCapacity || 600);
  const [hallCount, setHallCount] = useState(initialVenue?.hallCount || 1);
  const [hallNames, setHallNames] = useState(
    initialVenue?.hallNames?.length ? initialVenue.hallNames : ["Main Hall"]
  );
  const [seatingArrangement, setSeatingArrangement] = useState(
    initialVenue?.seatingArrangement || "round_table"
  );
  const [parkingCapacity, setParkingCapacity] = useState(
    initialVenue?.parkingCapacity ?? 120
  );
  const [description, setDescription] = useState(initialVenue?.description || "");
  const [shiftAvailability, setShiftAvailability] = useState(
    initialVenue?.shiftAvailability || "day_and_night"
  );
  const [amenities, setAmenities] = useState(
    initialVenue?.amenities || ["Central AC", "Valet Parking", "Shade Canopy", "Power Backup"]
  );
  const [gallery, setGallery] = useState(
    initialVenue?.gallery?.length ? initialVenue.gallery : [PRESET_GALLERY_IMAGES[0].url]
  );
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [pricingEnabled, setPricingEnabled] = useState(
    initialVenue?.pricingEnabled ?? false
  );
  const [startingPrice, setStartingPrice] = useState(
    initialVenue?.startingPrice ?? 0
  );
  const [pricingNote, setPricingNote] = useState(
    initialVenue?.pricingNote || "Charges depend on Venue, Catering, Furniture & Fixtures. Request a custom quote for your date."
  );
  const [priceTable, setPriceTable] = useState(
    initialVenue?.priceTable?.length ? initialVenue.priceTable : [
      {
        label: "Daytime Shift Rental",
        unit: "per event",
        amount: 2500,
        note: "Hall, shade canopy & basic seating"
      },
      {
        label: "Night Shift Rental",
        unit: "per event",
        amount: 3400,
        note: "Evening lighting & hall access"
      },
      {
        label: "Catering Service (Optional)",
        unit: "per guest",
        amount: 30,
        note: "Customizable buffet or plated menu"
      }
    ]
  );
  const [status, setStatus] = useState(initialVenue?.status || "active");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (initialPrivateContact) {
      setOwnerMobile((prev) => prev || initialPrivateContact.ownerMobile);
      setOwnerEmail((prev) => prev || initialPrivateContact.ownerEmail);
      setManagerMobile((prev) => prev || initialPrivateContact.managerMobile);
    }
  }, [initialPrivateContact]);
  const handleHallCountChange = (count) => {
    const safe = Math.max(1, Math.min(20, count || 1));
    setHallCount(safe);
    setHallNames((prev) => {
      const next = [...prev];
      while (next.length < safe) {
        next.push(`Hall ${next.length + 1}`);
      }
      return next.slice(0, safe);
    });
  };
  const handleMapPick = (loc) => {
    setMapLat(loc.lat);
    setMapLng(loc.lng);
    if (loc.placeId) setMapPlaceId(loc.placeId);
    if (loc.formattedAddress && !address.trim()) setAddress(loc.formattedAddress);
    if (loc.country) setCountry(loc.country);
    if (loc.city) setCity(loc.city);
    if (loc.area) setArea(loc.area);
    if (loc.postalCode) setPostalCode(loc.postalCode);
  };
  const toggleAmenity = (am) => {
    setAmenities(
      (prev) => prev.includes(am) ? prev.filter((item) => item !== am) : [...prev, am]
    );
  };
  const addGalleryUrl = (url) => {
    const clean = url.trim();
    if (!clean) return;
    if (gallery.length >= 8) {
      setError("Maximum 8 gallery photos allowed per banquet.");
      return;
    }
    if (!gallery.includes(clean)) {
      setGallery((prev) => [...prev, clean]);
    }
    setCustomImageUrl("");
    setError("");
  };
  const removeGalleryUrl = (idx) => {
    setGallery((prev) => prev.filter((_, i) => i !== idx));
  };
  const updatePriceRow = (idx, patch) => {
    setPriceTable(
      (prev) => prev.map((row, i) => i === idx ? { ...row, ...patch } : row)
    );
  };
  const addPriceRow = () => {
    if (priceTable.length >= 10) return;
    setPriceTable((prev) => [...prev, { label: "", unit: "per event", amount: 0, note: "" }]);
  };
  const removePriceRow = (idx) => {
    setPriceTable((prev) => prev.filter((_, i) => i !== idx));
  };
  const [step, setStep] = useState(0);
  const validateStep = (targetStep) => {
    if (targetStep === 0) {
      if (name.trim().length < 2) return "Banquet Name is required.";
      if (banquetPhone.trim().length < 5) return "Banquet Contact Number is required.";
      if (ownerName.trim().length < 2) return "Owner Full Name is required.";
      if (ownerMobile.trim().length < 5) return "Owner Mobile Number is required.";
      if (managerName.trim().length < 2) return "Manager Name is required.";
      if (managerMobile.trim().length < 5) return "Manager Mobile Number is required.";
      const parsedEstYear = establishedYear.trim() ? Number(establishedYear) : 0;
      if (parsedEstYear !== 0 && (parsedEstYear < 1900 || parsedEstYear > 2035)) {
        return "Established Year must be between 1900 and 2035.";
      }
    }
    if (targetStep === 1) {
      if (country.trim().length < 2 || city.trim().length < 2 || area.trim().length < 2) {
        return "Country, City, and Area / Town are required.";
      }
      if (address.trim().length < 5) return "Complete Address is required.";
      if (!Number.isFinite(mapLat) || !Number.isFinite(mapLng)) {
        return "Please pick your Google Maps Location on the map.";
      }
    }
    if (targetStep === 2) {
      if (maxCapacity < minCapacity) {
        return "Maximum Guest Capacity must be greater than or equal to Minimum Capacity.";
      }
      if (hallCount > 1 && hallNames.some((h) => h.trim().length === 0)) {
        return "Please enter a name for each hall when listing multiple halls.";
      }
      if (description.trim().length < 10) {
        return "Please provide a short venue description (at least 10 characters).";
      }
    }
    if (targetStep === 3) {
      if (gallery.length === 0) {
        return "Please include at least one venue photo in the gallery.";
      }
    }
    return null;
  };
  const handleNextStep = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => s < 3 ? s + 1 : s);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    for (const s of [0, 1, 2, 3]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        return setError(err);
      }
    }
    const parsedEstYear = establishedYear.trim() ? Number(establishedYear) : 0;
    setSubmitting(true);
    try {
      await onSubmit({
        name,
        category,
        banquetPhone,
        altPhone,
        ownerName,
        ownerMobile,
        ownerEmail,
        managerName,
        managerMobile,
        establishedYear: parsedEstYear,
        website,
        facebookUrl,
        instagramUrl,
        country,
        city,
        area,
        address,
        landmark,
        postalCode,
        mapLat,
        mapLng,
        mapPlaceId,
        description,
        sizeSqFt,
        minCapacity,
        maxCapacity,
        hallCount,
        hallNames: hallCount > 1 ? hallNames : hallNames.slice(0, 1),
        seatingArrangement,
        parkingCapacity,
        shiftAvailability,
        amenities,
        gallery,
        pricingEnabled,
        startingPrice: pricingEnabled ? startingPrice : 0,
        pricingNote,
        priceTable: pricingEnabled ? priceTable : [],
        status
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save banquet registration.");
    } finally {
      setSubmitting(false);
    }
  };
  const stepMeta = [
    { idx: 0, short: "1. Basic", full: "A. Basic Banquet Information" },
    { idx: 1, short: "2. Map", full: "B. Location & Map Pin" },
    { idx: 2, short: "3. Size", full: "C. Capacity & Seating" },
    { idx: 3, short: "4. Pricing", full: "D. Shifts, Photos & Pricing" }
  ];
  return /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, noValidate: true, className: "@container space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 gap-1 p-1 bg-[#EAE3D5] rounded-xl", children: stepMeta.map((item) => {
        const isCurrent = step === item.idx;
        const isDone = step > item.idx;
        return /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              setError("");
              setStep(item.idx);
            },
            className: `min-h-[38px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${isCurrent ? "bg-[#14243A] text-[#D5B477] shadow-xs" : isDone ? "bg-[#F8F5EF] text-[#14243A]" : "text-[#5A677A] hover:text-[#14243A]"}`,
            children: item.short
          },
          item.idx
        );
      }) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-[11px] text-slate-500", children: [
        /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-700", children: stepMeta[step].full }),
        /* @__PURE__ */ jsxs("span", { className: "font-mono tabular-nums", children: [
          "Step ",
          step + 1,
          " of 4"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: step === 0 ? "space-y-4" : "hidden", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-slate-900", children: "A. Basic Banquet Information" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Owner and manager mobile numbers are stored privately for admin verification only." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-2 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Banquet Name *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 120,
              value: name,
              onChange: (e) => setName(e.target.value),
              placeholder: "e.g., The Ivory Canopy Wedding Banquet",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Banquet Category / Type *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              value: category,
              onChange: (e) => setCategory(e.target.value),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60",
              children: VENUE_CATEGORIES.map((c) => /* @__PURE__ */ jsx("option", { value: c.value, children: c.label }, c.value))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Banquet Contact Number * (Public booking desk)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "tel",
              required: true,
              minLength: 5,
              maxLength: 30,
              value: banquetPhone,
              onChange: (e) => setBanquetPhone(e.target.value),
              placeholder: "+92 21 3555 0140",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Alternative Contact Number (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "tel",
              maxLength: 30,
              value: altPhone,
              onChange: (e) => setAltPhone(e.target.value),
              placeholder: "Secondary phone or landline",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Owner Full Name *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 100,
              value: ownerName,
              onChange: (e) => setOwnerName(e.target.value),
              placeholder: "Full legal or business owner name",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Owner Mobile Number * (Private — Admin & Owner only)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "tel",
              required: true,
              minLength: 5,
              maxLength: 30,
              value: ownerMobile,
              onChange: (e) => setOwnerMobile(e.target.value),
              placeholder: "+92 300 5550199",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Owner Email Address (Optional — Private)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "email",
              maxLength: 120,
              value: ownerEmail,
              onChange: (e) => setOwnerEmail(e.target.value),
              placeholder: "owner@banquet.com",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Banquet Established Year (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              min: 1900,
              max: 2035,
              value: establishedYear,
              onChange: (e) => setEstablishedYear(e.target.value),
              placeholder: "e.g., 2018",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Manager Name *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 100,
              value: managerName,
              onChange: (e) => setManagerName(e.target.value),
              placeholder: "On-site operations manager",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Manager Mobile Number * (Private)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "tel",
              required: true,
              minLength: 5,
              maxLength: 30,
              value: managerMobile,
              onChange: (e) => setManagerMobile(e.target.value),
              placeholder: "+92 321 5550144",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-3 gap-4 pt-1", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Website (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "url",
              maxLength: 200,
              value: website,
              onChange: (e) => setWebsite(e.target.value),
              placeholder: "https://yourbanquet.com",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Facebook Page (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "url",
              maxLength: 200,
              value: facebookUrl,
              onChange: (e) => setFacebookUrl(e.target.value),
              placeholder: "https://facebook.com/...",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Instagram Page (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "url",
              maxLength: 200,
              value: instagramUrl,
              onChange: (e) => setInstagramUrl(e.target.value),
              placeholder: "https://instagram.com/...",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: step === 1 ? "space-y-4" : "hidden", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-slate-900", children: "B. Location & Address" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Search or tap on the interactive Google Map so customers can navigate directly to your banquet entrance." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-3 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Country *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 60,
              value: country,
              onChange: (e) => setCountry(e.target.value),
              placeholder: "e.g., Pakistan",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "City *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 60,
              value: city,
              onChange: (e) => setCity(e.target.value),
              placeholder: "e.g., Karachi",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Area / Town *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 80,
              value: area,
              onChange: (e) => setArea(e.target.value),
              placeholder: "e.g., DHA Phase 6",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Complete Address *" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            required: true,
            minLength: 5,
            maxLength: 240,
            value: address,
            onChange: (e) => setAddress(e.target.value),
            placeholder: "Plot number, street, sector/block, main avenue",
            className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-2 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Nearby Landmark (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              maxLength: 120,
              value: landmark,
              onChange: (e) => setLandmark(e.target.value),
              placeholder: "e.g., Opposite Botanical Park",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Postal Code (Optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              maxLength: 20,
              value: postalCode,
              onChange: (e) => setPostalCode(e.target.value),
              placeholder: "e.g., 75500",
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "pt-1", children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-800 mb-2", children: "Google Maps Location Picker *" }),
        /* @__PURE__ */ jsx(MapLocationPicker, { lat: mapLat, lng: mapLng, onChange: handleMapPick })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: step === 2 ? "space-y-4" : "hidden", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-slate-900", children: "C. Banquet Capacity & Size" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Specify covered area, guest capacity, number of halls, seating layout, and parking." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-3 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Total Covered Area (Sq. Ft.) *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              required: true,
              min: 200,
              max: 5e5,
              value: sizeSqFt,
              onChange: (e) => setSizeSqFt(Number(e.target.value)),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Minimum Guest Capacity *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              required: true,
              min: 10,
              max: 5e4,
              value: minCapacity,
              onChange: (e) => setMinCapacity(Number(e.target.value)),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Maximum Guest Capacity *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              required: true,
              min: 10,
              max: 5e4,
              value: maxCapacity,
              onChange: (e) => setMaxCapacity(Number(e.target.value)),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 @2xl:grid-cols-3 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Number of Halls *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              required: true,
              min: 1,
              max: 20,
              value: hallCount,
              onChange: (e) => handleHallCountChange(Number(e.target.value)),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Seating Arrangement *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              value: seatingArrangement,
              onChange: (e) => setSeatingArrangement(e.target.value),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60",
              children: SEATING_ARRANGEMENTS.map((opt) => /* @__PURE__ */ jsx("option", { value: opt.value, children: opt.label }, opt.value))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Parking Capacity (Vehicles) *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              required: true,
              min: 0,
              max: 1e4,
              value: parkingCapacity,
              onChange: (e) => setParkingCapacity(Number(e.target.value)),
              className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          )
        ] })
      ] }),
      hallCount > 1 && /* @__PURE__ */ jsxs("div", { className: "bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5", children: [
        /* @__PURE__ */ jsxs("label", { className: "block text-xs font-semibold text-slate-800", children: [
          "Hall Names * (",
          hallCount,
          " halls)"
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 @2xl:grid-cols-2 gap-2.5", children: hallNames.map((hName, idx) => /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            required: true,
            maxLength: 80,
            value: hName,
            onChange: (e) => setHallNames(
              (prev) => prev.map((item, i) => i === idx ? e.target.value : item)
            ),
            placeholder: `Hall ${idx + 1} name (e.g., Royal Lawn / Crystal Hall)`,
            className: "h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          },
          idx
        )) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Banquet Overview & Highlights *" }),
        /* @__PURE__ */ jsx(
          "textarea",
          {
            rows: 3,
            required: true,
            minLength: 10,
            maxLength: 1200,
            value: description,
            onChange: (e) => setDescription(e.target.value),
            placeholder: "Describe ceiling height, shade canopy comfort, acoustic stage, catering setup, and entrance flow...",
            className: "w-full p-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: step === 3 ? "space-y-5" : "hidden", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-slate-900", children: "D. Shifts, Amenities, Gallery & Optional Pricing" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Configure daytime/night operations, photos, and optional rate schedule." })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-2", children: "Daytime & Night Availability *" }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 @2xl:grid-cols-3 gap-2.5", children: [
          { value: "day_and_night", title: "Daytime & Night", desc: "Both afternoon & evening slots" },
          { value: "night_only", title: "Night Only", desc: "Evening & night events only" },
          { value: "day_only", title: "Daytime Only", desc: "Morning & afternoon only" }
        ].map((opt) => /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setShiftAvailability(opt.value),
            className: `p-3.5 rounded-xl border text-left transition-colors ${shiftAvailability === opt.value ? "border-[#14243A] bg-[#F6EFE1] text-[#14243A]" : "border-[#E7DFD1] bg-white text-slate-700 hover:border-[#D5B477]"}`,
            children: [
              /* @__PURE__ */ jsx("div", { className: "text-sm font-semibold", children: opt.title }),
              /* @__PURE__ */ jsx("div", { className: "text-xs text-slate-500 mt-0.5", children: opt.desc })
            ]
          },
          opt.value
        )) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-2", children: "Facilities & Amenities" }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2", children: ALL_AMENITIES.map((am) => {
          const active = amenities.includes(am);
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => toggleAmenity(am),
              className: `min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors ${active ? "bg-[#14243A] text-[#F8F5EF] border-[#14243A]" : "bg-white text-slate-700 border-[#E7DFD1] hover:border-[#D5B477]"}`,
              children: am
            },
            am
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxs("label", { className: "block text-xs font-semibold text-slate-800", children: [
          "Image Gallery (",
          gallery.length,
          "/8) *"
        ] }),
        gallery.length > 0 && /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 @2xl:grid-cols-4 gap-3", children: gallery.map((url, idx) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: "relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100",
            children: [
              /* @__PURE__ */ jsx(
                VenueImage,
                {
                  src: url,
                  alt: `Gallery photo ${idx + 1}`,
                  className: "w-full h-full object-cover"
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => removeGalleryUrl(idx),
                  "aria-label": "Remove photo",
                  className: "absolute top-2 right-2 w-8 h-8 rounded-lg bg-white/95 text-rose-700 flex items-center justify-center shadow-xs hover:bg-rose-50",
                  children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" })
                }
              ),
              idx === 0 && /* @__PURE__ */ jsx("span", { className: "absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-medium", children: "Cover Photo" })
            ]
          },
          `${url}_${idx}`
        )) }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col @2xl:flex-row gap-2", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "url",
              value: customImageUrl,
              onChange: (e) => setCustomImageUrl(e.target.value),
              placeholder: "Paste photo URL (https://...)",
              className: "flex-1 h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => addGalleryUrl(customImageUrl),
              className: "h-11 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsx(ImagePlus, { className: "w-4 h-4" }),
                "Add URL"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mb-2", children: "Or select architectural gallery presets:" }),
          /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 @2xl:grid-cols-6 gap-2", children: PRESET_GALLERY_IMAGES.map((preset) => {
            const selected = gallery.includes(preset.url);
            return /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => addGalleryUrl(preset.url),
                disabled: selected || gallery.length >= 8,
                className: `aspect-[4/3] rounded-lg overflow-hidden border transition-all ${selected ? "border-[#D5B477] opacity-50" : "border-[#E7DFD1] hover:border-[#14243A]"}`,
                title: preset.label,
                children: /* @__PURE__ */ jsx(
                  VenueImage,
                  {
                    src: preset.url,
                    alt: preset.label,
                    className: "w-full h-full object-cover"
                  }
                )
              },
              preset.url
            );
          }) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-slate-200 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold text-slate-900", children: "Price Table (Optional — Not Compulsory)" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Leave off to show Custom Quote when charges depend on Venue, Catering, and Furniture." })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "inline-flex p-1 bg-[#EAE3D5] rounded-xl shrink-0", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setPricingEnabled(false),
                className: `px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${!pricingEnabled ? "bg-white text-[#14243A] shadow-xs" : "text-[#5A677A]"}`,
                children: "Custom Quote Only"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setPricingEnabled(true),
                className: `px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${pricingEnabled ? "bg-[#14243A] text-[#D5B477] shadow-xs" : "text-[#5A677A]"}`,
                children: "Publish Price Table"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            maxLength: 300,
            value: pricingNote,
            onChange: (e) => setPricingNote(e.target.value),
            placeholder: "Optional pricing note...",
            className: "w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          }
        ),
        pricingEnabled && /* @__PURE__ */ jsxs("div", { className: "space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 mb-1", children: "Starting Package Price (Rs.)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: 0,
                max: 1e8,
                value: startingPrice,
                onChange: (e) => setStartingPrice(Number(e.target.value)),
                className: "w-full @2xl:w-64 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums"
              }
            )
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-2", children: priceTable.map((row, idx) => /* @__PURE__ */ jsxs(
            "div",
            {
              className: "grid grid-cols-1 @2xl:grid-cols-12 gap-2 items-center bg-white p-3 rounded-lg border border-slate-200",
              children: [
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    value: row.label,
                    onChange: (e) => updatePriceRow(idx, { label: e.target.value }),
                    placeholder: "Item (e.g., Daytime Rental)",
                    maxLength: 80,
                    className: "@2xl:col-span-4 h-10 px-2.5 rounded-lg border border-slate-200 text-xs"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    value: row.unit,
                    onChange: (e) => updatePriceRow(idx, { unit: e.target.value }),
                    placeholder: "per event",
                    maxLength: 40,
                    className: "@2xl:col-span-2 h-10 px-2.5 rounded-lg border border-slate-200 text-xs"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "number",
                    min: 0,
                    value: row.amount,
                    onChange: (e) => updatePriceRow(idx, { amount: Number(e.target.value) }),
                    placeholder: "Amount",
                    className: "@2xl:col-span-2 h-10 px-2.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    value: row.note,
                    onChange: (e) => updatePriceRow(idx, { note: e.target.value }),
                    placeholder: "Optional note",
                    maxLength: 160,
                    className: "@2xl:col-span-3 h-10 px-2.5 rounded-lg border border-slate-200 text-xs"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => removePriceRow(idx),
                    "aria-label": "Remove pricing row",
                    className: "@2xl:col-span-1 h-10 flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded-lg",
                    children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" })
                  }
                )
              ]
            },
            idx
          )) }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: addPriceRow,
              disabled: priceTable.length >= 10,
              className: "inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6A2B] hover:text-[#14243A] disabled:opacity-40",
              children: [
                /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
                "Add Charge Row"
              ]
            }
          )
        ] })
      ] }),
      initialVenue && /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-slate-200 flex items-center justify-between gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold text-slate-900", children: "Listing Visibility" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Pause temporarily without deleting data." })
        ] }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: status,
            onChange: (e) => setStatus(e.target.value),
            className: "h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "active", children: "Active" }),
              /* @__PURE__ */ jsx("option", { value: "paused", children: "Paused" })
            ]
          }
        )
      ] })
    ] }),
    error && /* @__PURE__ */ jsx("p", { className: "text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3", children: error }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2.5 pt-4 border-t border-slate-200", children: [
      step > 0 ? /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            setError("");
            setStep((s) => s > 0 ? s - 1 : s);
          },
          className: "h-12 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap",
          children: "Back"
        }
      ) : onCancel ? /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onCancel,
          className: "h-12 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap",
          children: "Cancel"
        }
      ) : /* @__PURE__ */ jsx("span", {}),
      step < 3 ? /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: handleNextStep,
          className: "flex-1 @2xl:flex-initial h-12 px-6 rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors whitespace-nowrap",
          children: [
            "Next: ",
            stepMeta[step + 1].short.slice(3),
            " →"
          ]
        }
      ) : /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          disabled: submitting,
          className: "flex-1 @2xl:flex-initial h-12 px-6 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors disabled:opacity-50 whitespace-nowrap shadow-xs",
          children: submitting ? "Saving..." : submitLabel
        }
      )
    ] })
  ] });
}
export {
  VenueForm
};
