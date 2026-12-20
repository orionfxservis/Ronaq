import { jsx, jsxs } from "react/jsx-runtime";
import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error.message || "An unexpected error occurred."
    };
  }
  componentDidCatch(error, info) {
    console.error("Pavilion ErrorBoundary caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed.error) {
          friendly = `Database ${parsed.operationType ?? "operation"} notice: ${parsed.error}`;
        }
      } catch {
      }
      return /* @__PURE__ */ jsx("div", { className: "min-h-screen bg-slate-50 flex items-center justify-center p-6", children: /* @__PURE__ */ jsxs("div", { className: "max-w-lg w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 shadow-xs", children: [
        /* @__PURE__ */ jsx("div", { className: "w-11 h-11 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center mb-4", children: /* @__PURE__ */ jsx(AlertTriangle, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl font-semibold text-[#14243A] mb-2", children: "Something interrupted this view" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 leading-relaxed mb-6 break-words", children: friendly }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => this.setState({ hasError: false, errorMessage: "" }),
            className: "inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[#14243A] bg-[#D5B477] rounded-xl hover:bg-[#C4A05D] transition-colors",
            children: [
              /* @__PURE__ */ jsx(RotateCcw, { className: "w-4 h-4" }),
              "Reload View"
            ]
          }
        )
      ] }) });
    }
    return this.props.children;
  }
}
export {
  ErrorBoundary
};
