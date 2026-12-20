import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
function SimpleBarChart({
  data,
  xKey,
  series,
  valueFormatter,
  compact = false
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  if (!data || data.length === 0) {
    return /* @__PURE__ */ jsx("div", { className: "w-full h-full flex items-center justify-center text-xs text-slate-400", children: "No chart data available" });
  }
  const maxRaw = Math.max(
    1,
    ...data.flatMap(
      (row) => series.map((s) => {
        const v = Number(row[s.dataKey] ?? 0);
        return Number.isFinite(v) ? v : 0;
      })
    )
  );
  const tickCount = 4;
  const rawStep = maxRaw / tickCount;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(1, rawStep))));
  const normalized = rawStep / magnitude;
  const niceNorm = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const step = Math.max(1, Math.ceil(niceNorm * magnitude));
  const yMax = step * tickCount;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * step);
  const fmtAxis = (v) => {
    if (v >= 1e6) return `${(v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1)}M`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(v % 1e3 === 0 ? 0 : 1)}k`;
    return String(v);
  };
  const fmtTip = (v) => valueFormatter ? valueFormatter(v) : String(v);
  const viewW = 600;
  const viewH = compact ? 180 : 240;
  const padLeft = valueFormatter ? 52 : 34;
  const padRight = 12;
  const padTop = 12;
  const padBottom = 30;
  const plotW = viewW - padLeft - padRight;
  const plotH = viewH - padTop - padBottom;
  const groupW = plotW / data.length;
  const barGap = 4;
  const maxBarW = Math.min(28, (groupW * 0.68 - barGap * (series.length - 1)) / series.length);
  const barW = Math.max(6, maxBarW);
  const clusterW = barW * series.length + barGap * (series.length - 1);
  const hoveredRow = hoveredIdx !== null ? data[hoveredIdx] : null;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: "relative w-full h-full select-none",
      onMouseLeave: () => setHoveredIdx(null),
      children: [
        /* @__PURE__ */ jsxs(
          "svg",
          {
            viewBox: `0 0 ${viewW} ${viewH}`,
            preserveAspectRatio: "none",
            className: "w-full h-full overflow-visible",
            role: "img",
            "aria-label": "Bar chart",
            children: [
              ticks.map((tick) => {
                const y = padTop + plotH - tick / yMax * plotH;
                return /* @__PURE__ */ jsxs("g", { children: [
                  /* @__PURE__ */ jsx(
                    "line",
                    {
                      x1: padLeft,
                      x2: viewW - padRight,
                      y1: y,
                      y2: y,
                      stroke: "#E7DFD1",
                      strokeDasharray: tick === 0 ? void 0 : "3 3",
                      strokeWidth: "1"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "text",
                    {
                      x: padLeft - 8,
                      y: y + 4,
                      textAnchor: "end",
                      fill: "#64748B",
                      fontSize: compact ? 11 : 12,
                      children: fmtAxis(tick)
                    }
                  )
                ] }, tick);
              }),
              data.map((row, idx) => {
                const groupX = padLeft + idx * groupW;
                const startX = groupX + (groupW - clusterW) / 2;
                const label = String(row[xKey] ?? "");
                const isHovered = hoveredIdx === idx;
                return /* @__PURE__ */ jsxs(
                  "g",
                  {
                    onMouseEnter: () => setHoveredIdx(idx),
                    onClick: () => setHoveredIdx(idx === hoveredIdx ? null : idx),
                    className: "cursor-pointer",
                    children: [
                      /* @__PURE__ */ jsx(
                        "rect",
                        {
                          x: groupX,
                          y: padTop,
                          width: groupW,
                          height: plotH,
                          fill: isHovered ? "rgba(213, 180, 119, 0.12)" : "transparent",
                          rx: "4"
                        }
                      ),
                      series.map((s, sIdx) => {
                        const rawVal = Number(row[s.dataKey] ?? 0);
                        const val = Number.isFinite(rawVal) && rawVal > 0 ? rawVal : 0;
                        const h = Math.max(val > 0 ? 3 : 0, val / yMax * plotH);
                        const x = startX + sIdx * (barW + barGap);
                        const y = padTop + plotH - h;
                        return /* @__PURE__ */ jsx(
                          "rect",
                          {
                            x,
                            y,
                            width: barW,
                            height: h,
                            fill: s.fill,
                            rx: "3",
                            opacity: hoveredIdx === null || isHovered ? 1 : 0.65
                          },
                          s.dataKey
                        );
                      }),
                      /* @__PURE__ */ jsx(
                        "text",
                        {
                          x: groupX + groupW / 2,
                          y: viewH - 8,
                          textAnchor: "middle",
                          fill: "#475569",
                          fontSize: compact ? 11 : 12,
                          children: label.length > 14 ? `${label.slice(0, 12)}…` : label
                        }
                      )
                    ]
                  },
                  `${label}_${idx}`
                );
              })
            ]
          }
        ),
        hoveredRow && hoveredIdx !== null && /* @__PURE__ */ jsxs(
          "div",
          {
            className: "pointer-events-none absolute top-1 z-20 rounded-xl border border-[#E7DFD1] bg-white/95 px-3 py-2 shadow-md text-[11px] text-[#14243A] backdrop-blur-xs",
            style: {
              left: hoveredIdx > data.length / 2 ? "8px" : void 0,
              right: hoveredIdx <= data.length / 2 ? "8px" : void 0
            },
            children: [
              /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A] mb-1", children: String(hoveredRow[xKey] ?? "") }),
              /* @__PURE__ */ jsx("div", { className: "space-y-0.5", children: series.map((s) => {
                const val = Number(hoveredRow[s.dataKey] ?? 0);
                return /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
                  /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5 text-slate-600", children: [
                    /* @__PURE__ */ jsx(
                      "span",
                      {
                        className: "w-2 h-2 rounded-xs shrink-0",
                        style: { backgroundColor: s.fill }
                      }
                    ),
                    s.name
                  ] }),
                  /* @__PURE__ */ jsx("span", { className: "font-semibold tabular-nums", children: fmtTip(Number.isFinite(val) ? val : 0) })
                ] }, s.dataKey);
              }) })
            ]
          }
        )
      ]
    }
  );
}
export {
  SimpleBarChart
};
