import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import {
  CheckCircle2,
  FileText,
  ImagePlus,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from "lucide-react";
import {
  CATERER_GALLERY_PRESETS,
  CATERING_CATEGORIES,
  CUISINE_OPTIONS,
  SERVICE_MODE_OPTIONS,
  STAFF_AVAILABILITY_OPTIONS
} from "../data/caterers.js";
import { VenueImage } from "./VenueImage.js";

function compressImageFile(file, maxWidth = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function readPdfAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      reject(new Error("Please choose a valid PDF file (.pdf)."));
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      reject(new Error("PDF menu must be under 2.5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read PDF file."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

function CatererForm({
  initialData,
  defaultOwnerName = "",
  isAdmin = false,
  onSubmit,
  onCancel
}) {
  const [businessName, setBusinessName] = useState(initialData?.businessName || "");
  const [ownerName, setOwnerName] = useState(initialData?.ownerName || defaultOwnerName || "");
  const [businessPhone, setBusinessPhone] = useState(initialData?.businessPhone || "");
  const [ownerMobile, setOwnerMobile] = useState(initialData?.ownerMobile || "");
  const [managerName, setManagerName] = useState(initialData?.managerName || "");
  const [managerMobile, setManagerMobile] = useState(initialData?.managerMobile || "");
  const [businessAddress, setBusinessAddress] = useState(initialData?.businessAddress || "");
  const [serviceAreas, setServiceAreas] = useState(initialData?.serviceAreas || "");
  const [cateringType, setCateringType] = useState(initialData?.cateringType || "wedding_catering");
  const [cuisineTypes, setCuisineTypes] = useState(
    initialData?.cuisineTypes?.length ? initialData.cuisineTypes : ["Pakistani"]
  );
  const [customCuisine, setCustomCuisine] = useState("");
  const [minGuests, setMinGuests] = useState(String(initialData?.minGuests || 100));
  const [perPersonPrice, setPerPersonPrice] = useState(
    initialData?.perPersonPrice ? String(initialData.perPersonPrice) : ""
  );
  const [menuPackages, setMenuPackages] = useState(
    initialData?.menuPackages?.length
      ? initialData.menuPackages
      : [{ name: "Standard Wedding Package", pricePerPerson: "", items: "" }]
  );
  const [menuPdfName, setMenuPdfName] = useState(initialData?.menuPdfName || "");
  const [menuPdfDataUrl, setMenuPdfDataUrl] = useState(initialData?.menuPdfDataUrl || "");
  const [gallery, setGallery] = useState(
    initialData?.gallery?.length ? initialData.gallery : [CATERER_GALLERY_PRESETS[0].url]
  );
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [staffAvailable, setStaffAvailable] = useState(initialData?.staffAvailable || "yes");
  const [serviceMode, setServiceMode] = useState(initialData?.serviceMode || "both");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const toggleCuisine = (item) => {
    setCuisineTypes((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const addCustomCuisine = () => {
    const clean = customCuisine.trim();
    if (!clean) return;
    if (!cuisineTypes.includes(clean)) {
      setCuisineTypes((prev) => [...prev, clean]);
    }
    setCustomCuisine("");
  };

  const updatePackage = (index, key, val) => {
    setMenuPackages((prev) => prev.map((p, i) => (i === index ? { ...p, [key]: val } : p)));
  };

  const addPackageRow = () => {
    setMenuPackages((prev) => [...prev, { name: "", pricePerPerson: "", items: "" }]);
  };

  const removePackageRow = (index) => {
    setMenuPackages((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    try {
      const dataUrl = await readPdfAsDataUrl(file);
      setMenuPdfName(file.name);
      setMenuPdfDataUrl(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not attach PDF menu.");
    } finally {
      e.target.value = "";
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setErrorMsg("");
    try {
      const compressed = [];
      for (const f of files.slice(0, 4)) {
        compressed.push(await compressImageFile(f));
      }
      setGallery((prev) => [...prev, ...compressed].slice(0, 8));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      e.target.value = "";
    }
  };

  const addGalleryUrl = () => {
    const clean = galleryUrlInput.trim();
    if (!clean) return;
    setGallery((prev) => [...prev, clean].slice(0, 8));
    setGalleryUrlInput("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!businessName.trim()) return setErrorMsg("Catering Business Name is required.");
    if (!ownerName.trim()) return setErrorMsg("Owner Name is required.");
    if (!businessPhone.trim()) return setErrorMsg("Business Contact Number is required.");
    if (!ownerMobile.trim()) return setErrorMsg("Owner Mobile Number is required.");
    if (!businessAddress.trim()) return setErrorMsg("Business Address is required.");
    if (!serviceAreas.trim()) return setErrorMsg("Service Areas / Cities is required.");
    if (cuisineTypes.length === 0) return setErrorMsg("Select at least one Cuisine Type.");
    const guestsNum = Number(minGuests);
    if (!Number.isFinite(guestsNum) || guestsNum < 1) {
      return setErrorMsg("Enter a valid Minimum Order / Guests count.");
    }
    const validPackages = menuPackages
      .map((p) => ({
        name: String(p.name || "").trim(),
        pricePerPerson: p.pricePerPerson !== "" && p.pricePerPerson !== null ? Number(p.pricePerPerson) : null,
        items: String(p.items || "").trim()
      }))
      .filter((p) => p.name && p.items);
    if (validPackages.length === 0) {
      return setErrorMsg("Add at least one Menu & Food Package with a name and dishes list.");
    }
    if (gallery.length === 0) {
      return setErrorMsg("Add at least one Food Gallery photo.");
    }

    setSubmitting(true);
    try {
      await onSubmit({
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        businessPhone: businessPhone.trim(),
        ownerMobile: ownerMobile.trim(),
        managerName: managerName.trim(),
        managerMobile: managerMobile.trim(),
        businessAddress: businessAddress.trim(),
        serviceAreas: serviceAreas.trim(),
        cateringType,
        cuisineTypes,
        minGuests: guestsNum,
        perPersonPrice: perPersonPrice.trim() ? Number(perPersonPrice) : null,
        menuPackages: validPackages,
        menuPdfName,
        menuPdfDataUrl,
        gallery,
        staffAvailable,
        serviceMode
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save caterer registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full h-11 px-3.5 rounded-xl border border-[#E7DFD1] bg-white text-sm text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60 focus:border-[#14243A]";
  const labelClass = "block text-xs font-semibold text-[#14243A] mb-1";

  return /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
    /* @__PURE__ */ jsxs("div", { className: "rounded-2xl bg-[#14243A] text-[#F8F5EF] p-4 border border-[#D5B477]/40 space-y-1", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-[#D5B477] text-xs font-bold uppercase tracking-wider", children: [
        /* @__PURE__ */ jsx(ShieldCheck, { className: "w-4 h-4 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: isAdmin ? "Admin Direct Caterer Entry" : "Business Verification Required" })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-[#F8F5EF]/80 leading-relaxed", children: isAdmin
        ? "Caterers created by Admin are immediately verified and displayed live on Mobile."
        : "Complete your catering profile below. After Ronaq Admin approves your business registration, your caterer profile and approved posts will appear live on Mobile." })
    ] }),
    errorMsg && /* @__PURE__ */ jsx("div", { className: "rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800", children: errorMsg }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 space-y-3.5", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "1. Business & Contact Details" }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Catering Business Name *" }),
        /* @__PURE__ */ jsx("input", { type: "text", required: true, value: businessName, onChange: (e) => setBusinessName(e.target.value), placeholder: "e.g. Royal Dastarkhwan Caterers", className: inputClass })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Owner Name *" }),
          /* @__PURE__ */ jsx("input", { type: "text", required: true, value: ownerName, onChange: (e) => setOwnerName(e.target.value), placeholder: "Full name of owner", className: inputClass })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Owner Mobile Number *" }),
          /* @__PURE__ */ jsx("input", { type: "tel", required: true, value: ownerMobile, onChange: (e) => setOwnerMobile(e.target.value), placeholder: "+92 300 0000000", className: inputClass })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Business Contact Number *" }),
          /* @__PURE__ */ jsx("input", { type: "tel", required: true, value: businessPhone, onChange: (e) => setBusinessPhone(e.target.value), placeholder: "+92 21 00000000", className: inputClass })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Manager Name (Optional)" }),
          /* @__PURE__ */ jsx("input", { type: "text", value: managerName, onChange: (e) => setManagerName(e.target.value), placeholder: "Event manager name", className: inputClass })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Manager Mobile Number (Optional)" }),
        /* @__PURE__ */ jsx("input", { type: "tel", value: managerMobile, onChange: (e) => setManagerMobile(e.target.value), placeholder: "+92 321 0000000", className: inputClass })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Business Address *" }),
        /* @__PURE__ */ jsx("input", { type: "text", required: true, value: businessAddress, onChange: (e) => setBusinessAddress(e.target.value), placeholder: "Kitchen / office street address", className: inputClass })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Service Areas / Cities *" }),
        /* @__PURE__ */ jsx("input", { type: "text", required: true, value: serviceAreas, onChange: (e) => setServiceAreas(e.target.value), placeholder: "e.g. Karachi (DHA, Clifton, PECHS), Hyderabad", className: inputClass })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 space-y-3.5", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "2. Catering Type, Cuisines & Capacity" }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Catering Type *" }),
        /* @__PURE__ */ jsx("select", { value: cateringType, onChange: (e) => setCateringType(e.target.value), className: inputClass, children: CATERING_CATEGORIES.map((c) => /* @__PURE__ */ jsx("option", { value: c.value, children: c.label }, c.value)) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Cuisine Types * (Select one or more)" }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: CUISINE_OPTIONS.map((item) => {
          const active = cuisineTypes.includes(item);
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => toggleCuisine(item),
              className: `px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${active ? "bg-[#14243A] border-[#14243A] text-[#D5B477]" : "bg-[#FAF7F2] border-[#E7DFD1] text-[#14243A]"}`,
              children: item
            },
            item
          );
        }) }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2 pt-1", children: [
          /* @__PURE__ */ jsx("input", { type: "text", value: customCuisine, onChange: (e) => setCustomCuisine(e.target.value), placeholder: "Add custom cuisine...", className: "flex-1 h-9 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs" }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: addCustomCuisine, className: "h-9 px-3 rounded-xl bg-[#F6EFE1] border border-[#D5B477]/60 text-xs font-bold text-[#14243A]", children: "Add" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Minimum Order / Guests *" }),
          /* @__PURE__ */ jsx("input", { type: "number", min: 1, required: true, value: minGuests, onChange: (e) => setMinGuests(e.target.value), placeholder: "e.g. 100", className: inputClass })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Per Person Package Price (PKR — Optional)" }),
          /* @__PURE__ */ jsx("input", { type: "number", min: 0, value: perPersonPrice, onChange: (e) => setPerPersonPrice(e.target.value), placeholder: "Leave blank for custom quote", className: inputClass })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Catering Staff Availability *" }),
          /* @__PURE__ */ jsx("select", { value: staffAvailable, onChange: (e) => setStaffAvailable(e.target.value), className: inputClass, children: STAFF_AVAILABILITY_OPTIONS.map((o) => /* @__PURE__ */ jsx("option", { value: o.value, children: o.label }, o.value)) })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: labelClass, children: "Delivery / On-site Service *" }),
          /* @__PURE__ */ jsx("select", { value: serviceMode, onChange: (e) => setServiceMode(e.target.value), className: inputClass, children: SERVICE_MODE_OPTIONS.map((o) => /* @__PURE__ */ jsx("option", { value: o.value, children: o.label }, o.value)) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 space-y-3.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "3. Menu & Food Packages *" }),
        /* @__PURE__ */ jsxs("button", { type: "button", onClick: addPackageRow, className: "h-8 px-2.5 rounded-lg bg-[#F6EFE1] border border-[#D5B477]/60 text-[11px] font-bold text-[#14243A] inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
          "Add Package"
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "space-y-3", children: menuPackages.map((pkg, idx) => /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] space-y-2.5", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxs("span", { className: "text-[11px] font-bold text-[#8C6A2B]", children: [
            "Package #",
            idx + 1
          ] }),
          menuPackages.length > 1 && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => removePackageRow(idx), className: "text-rose-600 hover:text-rose-800 p-1", "aria-label": "Remove package", children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("input", { type: "text", required: true, value: pkg.name, onChange: (e) => updatePackage(idx, "name", e.target.value), placeholder: "Package name (e.g. Royal Barat Menu)", className: "h-10 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs text-[#14243A]" }),
          /* @__PURE__ */ jsx("input", { type: "number", min: 0, value: pkg.pricePerPerson ?? "", onChange: (e) => updatePackage(idx, "pricePerPerson", e.target.value), placeholder: "Price / head (PKR, optional)", className: "h-10 px-3 rounded-xl border border-[#E7DFD1] bg-white text-xs text-[#14243A]" })
        ] }),
        /* @__PURE__ */ jsx("textarea", { rows: 2, required: true, value: pkg.items, onChange: (e) => updatePackage(idx, "items", e.target.value), placeholder: "List dishes included (e.g. Mutton Qorma, Chicken Biryani, Live Malai Boti, Naan, Desserts...)", className: "w-full p-3 rounded-xl border border-[#E7DFD1] bg-white text-xs text-[#14243A]" })
      ] }, `pkg_${idx}`)) }),
      /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-[#F0EAE0] space-y-2", children: [
        /* @__PURE__ */ jsx("label", { className: labelClass, children: "Upload Menu in PDF Format (Optional, max 2.5 MB)" }),
        menuPdfDataUrl ? /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsx(FileText, { className: "w-4 h-4 text-emerald-700 shrink-0" }),
            /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-emerald-900 truncate", children: menuPdfName || "Uploaded_Menu.pdf" })
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => { setMenuPdfName(""); setMenuPdfDataUrl(""); }, className: "text-xs font-semibold text-rose-700 hover:underline shrink-0", children: "Remove" })
        ] }) : /* @__PURE__ */ jsxs("label", { className: "flex items-center justify-center gap-2 h-11 px-4 rounded-xl border-2 border-dashed border-[#D5B477] bg-[#FAF7F2] text-xs font-semibold text-[#14243A] cursor-pointer hover:bg-[#F6EFE1] transition-colors", children: [
          /* @__PURE__ */ jsx(Upload, { className: "w-4 h-4 text-[#8C6A2B]" }),
          /* @__PURE__ */ jsx("span", { children: "Choose PDF Menu File (.pdf)" }),
          /* @__PURE__ */ jsx("input", { type: "file", accept: "application/pdf,.pdf", onChange: handlePdfUpload, className: "sr-only" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-4 space-y-3", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "4. Food Gallery *" }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
        /* @__PURE__ */ jsxs("label", { className: "h-10 px-3.5 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer", children: [
          /* @__PURE__ */ jsx(ImagePlus, { className: "w-4 h-4" }),
          /* @__PURE__ */ jsx("span", { children: "Upload Food Photos" }),
          /* @__PURE__ */ jsx("input", { type: "file", accept: "image/*", multiple: true, onChange: handlePhotoUpload, className: "sr-only" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex-1 flex gap-1.5 min-w-[200px]", children: [
          /* @__PURE__ */ jsx("input", { type: "url", value: galleryUrlInput, onChange: (e) => setGalleryUrlInput(e.target.value), placeholder: "Or paste image URL...", className: "flex-1 h-10 px-3 rounded-xl border border-[#E7DFD1] text-xs" }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: addGalleryUrl, className: "h-10 px-3 rounded-xl bg-[#F6EFE1] border border-[#D5B477]/60 text-xs font-bold text-[#14243A]", children: "Add" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Quick gallery presets:" }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: CATERER_GALLERY_PRESETS.map((p) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setGallery((prev) => (prev.includes(p.url) ? prev : [...prev, p.url].slice(0, 8))),
            className: "px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E7DFD1] text-[10px] font-semibold text-[#14243A]",
            children: `+ ${p.label}`
          },
          p.url
        )) })
      ] }),
      gallery.length > 0 && /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-2 pt-1", children: gallery.map((img, i) => /* @__PURE__ */ jsxs("div", { className: "relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E7DFD1] bg-[#F8F5EF]", children: [
        /* @__PURE__ */ jsx(VenueImage, { src: img, alt: `Food photo ${i + 1}`, className: "w-full h-full object-cover" }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setGallery((prev) => prev.filter((_, idx) => idx !== i)), "aria-label": "Remove photo", className: "absolute top-1 right-1 w-6 h-6 rounded-full bg-[#14243A]/90 text-white flex items-center justify-center", children: /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" }) })
      ] }, `${img}_${i}`)) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 pt-1", children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "submit",
          disabled: submitting,
          className: "flex-1 h-12 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs disabled:opacity-60",
          children: [
            /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4" }),
            submitting ? "Submitting..." : initialData ? "Update Caterer Profile" : isAdmin ? "Save & Approve Caterer" : "Submit Caterer for Approval"
          ]
        }
      ),
      onCancel && /* @__PURE__ */ jsx("button", { type: "button", onClick: onCancel, className: "h-12 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-sm font-semibold", children: "Cancel" })
    ] })
  ] });
}

export {
  CatererForm,
  compressImageFile,
  readPdfAsDataUrl
};
