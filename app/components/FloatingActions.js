import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Headphones } from "lucide-react";
function FloatingActions({
  onOpenSupport,
  scrollContainerRef,
  offsetBottomForNav = false
}) {
  const [showTop, setShowTop] = useState(false);
  const showTopRef = useRef(false);
  useEffect(() => {
    let rafId = 0;
    const checkScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const containerY = scrollContainerRef?.current?.scrollTop ?? 0;
        const winY = window.scrollY || document.documentElement.scrollTop || 0;
        const next = Math.max(containerY, winY) > 120;
        if (next !== showTopRef.current) {
          showTopRef.current = next;
          setShowTop(next);
        }
      });
    };
    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    const node = scrollContainerRef?.current;
    if (node) {
      node.addEventListener("scroll", checkScroll, { passive: true });
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", checkScroll);
      if (node) {
        node.removeEventListener("scroll", checkScroll);
      }
    };
  }, [scrollContainerRef]);
  const handleScrollTop = () => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = prefersReduced ? "auto" : "smooth";
    if (scrollContainerRef?.current && scrollContainerRef.current.scrollTop > 0) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior });
    }
    window.scrollTo({ top: 0, behavior });
  };
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: `fixed right-4 lg:right-6 z-40 flex flex-row items-center gap-2.5 pointer-events-none ${offsetBottomForNav ? "bottom-20" : "bottom-5 lg:bottom-6"}`,
      children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: handleScrollTop,
            "aria-label": "Go to top",
            title: "Go to top",
            "aria-hidden": !showTop,
            tabIndex: showTop ? 0 : -1,
            className: `w-11 h-11 rounded-full bg-[#14243A] text-[#D5B477] border border-[#D5B477]/50 shadow-[0_6px_16px_rgba(13,25,43,0.24)] hover:bg-[#1E3454] active:scale-95 transition-[opacity,transform] duration-200 ease-out flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477] ${showTop ? "opacity-100 translate-y-0 scale-100 pointer-events-auto" : "opacity-0 translate-y-2 scale-90 pointer-events-none"}`,
            children: /* @__PURE__ */ jsx(ArrowUp, { className: "w-5 h-5" })
          }
        ),
        onOpenSupport && /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: onOpenSupport,
            "aria-label": "Online Support",
            className: "pointer-events-auto h-11 px-4 rounded-full bg-[#D5B477] text-[#14243A] border border-[#A67C37]/60 shadow-[0_8px_24px_rgba(13,25,43,0.25)] hover:bg-[#C4A05D] hover:-translate-y-0.5 active:scale-95 transition-all duration-150 inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14243A]",
            children: [
              /* @__PURE__ */ jsx(Headphones, { className: "w-4 h-4 shrink-0" }),
              /* @__PURE__ */ jsx("span", { children: "Online Support" })
            ]
          }
        )
      ]
    }
  );
}
export {
  FloatingActions
};
