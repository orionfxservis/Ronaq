import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Crosshair, ExternalLink, MapPin, Navigation } from "lucide-react";
const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };
function MapLocationPicker({ lat, lng, onChange }) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState("");
  const validCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  const center = validCoords ? { lat, lng } : DEFAULT_CENTER;
  const embedUrl = `https://maps.google.com/maps?q=${center.lat},${center.lng}&z=15&output=embed`;
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage("Location services are unavailable in this browser. Enter coordinates directly.");
      return;
    }
    setLocating(true);
    setGeoMessage("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        });
        setLocating(false);
      },
      () => {
        setGeoMessage("Location permission denied. Enter latitude and longitude directly below.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8e3 }
    );
  };
  return /* @__PURE__ */ jsxs("div", { className: "@container space-y-3 border border-[#E7DFD1] rounded-xl p-4 bg-[#FAF7F2]", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col @lg:flex-row @lg:items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-xs font-medium text-[#14243A]", children: [
        /* @__PURE__ */ jsx(MapPin, { className: "w-4 h-4 text-[#8C6A2B] shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: "Pin exact banquet coordinates or detect your current location." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          disabled: locating,
          onClick: handleUseCurrentLocation,
          className: "h-10 px-3.5 rounded-xl border border-[#D5B477]/60 bg-white text-xs font-semibold text-[#14243A] hover:bg-[#F8F5EF] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0",
          children: [
            /* @__PURE__ */ jsx(Crosshair, { className: "w-4 h-4 text-[#8C6A2B]" }),
            locating ? "Locating..." : "Use My Location"
          ]
        }
      )
    ] }),
    geoMessage && /* @__PURE__ */ jsx("p", { className: "text-xs text-amber-800", children: geoMessage }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-medium text-slate-600 mb-1", children: "Latitude *" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            step: "any",
            required: true,
            value: lat,
            onChange: (e) => onChange({ lat: Number(e.target.value), lng }),
            className: "w-full h-10 px-3 rounded-lg border border-[#E7DFD1] bg-white text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-medium text-slate-600 mb-1", children: "Longitude *" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "number",
            step: "any",
            required: true,
            value: lng,
            onChange: (e) => onChange({ lat, lng: Number(e.target.value) }),
            className: "w-full h-10 px-3 rounded-lg border border-[#E7DFD1] bg-white text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "h-[220px] @lg:h-[260px] w-full rounded-xl overflow-hidden border border-[#E7DFD1] bg-white", children: /* @__PURE__ */ jsx(
      "iframe",
      {
        title: "Banquet location map preview",
        src: embedUrl,
        loading: "lazy",
        referrerPolicy: "no-referrer-when-downgrade",
        className: "w-full h-full border-0"
      }
    ) }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600", children: [
      /* @__PURE__ */ jsx("span", { children: "Preview updates live when latitude or longitude changes." }),
      /* @__PURE__ */ jsxs("span", { className: "font-mono tabular-nums text-slate-800 font-medium", children: [
        "Pinned: ",
        center.lat.toFixed(5),
        ", ",
        center.lng.toFixed(5)
      ] })
    ] })
  ] });
}
function VenueMapPreview({ venueName, address, lat, lng }) {
  const validCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  const center = validCoords ? { lat, lng } : DEFAULT_CENTER;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${center.lat},${center.lng}`;
  const embedUrl = `https://maps.google.com/maps?q=${center.lat},${center.lng}&z=15&output=embed`;
  return /* @__PURE__ */ jsxs("div", { className: "@container space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col @lg:flex-row @lg:items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg @lg:text-xl font-semibold text-slate-900", children: "Location & Directions" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: address })
      ] }),
      /* @__PURE__ */ jsxs(
        "a",
        {
          href: directionsUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "h-10 px-4 rounded-xl bg-[#14243A] text-[#F8F5EF] text-xs font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap self-start @lg:self-auto",
          children: [
            /* @__PURE__ */ jsx(Navigation, { className: "w-3.5 h-3.5 text-[#D5B477]" }),
            "Navigate with Google Maps",
            /* @__PURE__ */ jsx(ExternalLink, { className: "w-3 h-3 opacity-80" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "h-[210px] @lg:h-[260px] w-full rounded-xl overflow-hidden border border-[#E7DFD1] bg-[#F8F5EF]", children: /* @__PURE__ */ jsx(
      "iframe",
      {
        title: `Map for ${venueName}`,
        src: embedUrl,
        loading: "lazy",
        referrerPolicy: "no-referrer-when-downgrade",
        className: "w-full h-full border-0"
      }
    ) }),
    /* @__PURE__ */ jsxs("div", { className: "p-3 rounded-xl bg-[#F8F5EF] border border-[#E7DFD1] text-xs text-slate-600 flex items-center justify-between", children: [
      /* @__PURE__ */ jsxs("span", { className: "font-mono tabular-nums", children: [
        "Coordinates: ",
        center.lat.toFixed(5),
        ", ",
        center.lng.toFixed(5)
      ] }),
      /* @__PURE__ */ jsx(
        "a",
        {
          href: directionsUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "font-semibold text-[#14243A] underline",
          children: "Open Directions"
        }
      )
    ] })
  ] });
}
export {
  MapLocationPicker,
  VenueMapPreview
};
