import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Building2 } from "lucide-react";
function normalizeAssetSrc(src) {
  if (!src) return "";
  if (src.startsWith("/src/assets/")) return `./assets/${src.slice("/src/assets/".length)}`;
  if (src.startsWith("src/assets/")) return `./assets/${src.slice("src/assets/".length)}`;
  if (src.startsWith("/assets/")) return `.${src}`;
  return src;
}
function VenueImage({ src, alt, title, className = "" }) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = normalizeAssetSrc(src);
  if (!resolvedSrc || failed) {
    return /* @__PURE__ */ jsxs(
      "div",
      {
        className: `flex flex-col items-center justify-center bg-gradient-to-br from-[#F8F5EF] via-[#F2E9D8] to-[#F8F5EF] text-[#14243A]/70 p-4 text-center ${className}`,
        role: "img",
        "aria-label": alt,
        children: [
          /* @__PURE__ */ jsx(Building2, { className: "w-8 h-8 text-[#8C6A2B] mb-2" }),
          /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-[#14243A]/80 line-clamp-2", children: title || alt })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsx(
    "img",
    {
      src: resolvedSrc,
      alt,
      loading: "lazy",
      decoding: "async",
      referrerPolicy: "no-referrer",
      onError: () => setFailed(true),
      className
    }
  );
}
export {
  VenueImage
};
