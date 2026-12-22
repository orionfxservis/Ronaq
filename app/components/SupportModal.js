import { jsx, jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Headphones,
  MessageCircle,
  MessageSquare,
  Send,
  X
} from "lucide-react";
import { createSupportMessage, fetchMySupportMessages } from "../lib/firestoreService.js";
import {
  buildWhatsAppSupportUrl,
  loadGeneralSettings,
  normalizeWhatsAppNumber
} from "../lib/settingsService.js";

const SUPPORT_CATEGORY_LABELS = {
  booking_issue: "Booking Issue",
  venue_listing: "Venue Listing",
  pricing_payment: "Pricing & Rates",
  account_help: "Account & Login",
  other: "Other Problem"
};

const PREDEFINED_ERROR_MESSAGES = [
  {
    id: "signin_problem",
    shortLabel: "Sign In Problem",
    label: "Sign In problem — unable to sign in",
    category: "account_help"
  },
  {
    id: "login_issue",
    shortLabel: "Login Issue",
    label: "Login issue — account not opening",
    category: "account_help"
  },
  {
    id: "message_not_sending",
    shortLabel: "Message Not Sending",
    label: "Message not sending — form or inquiry failed",
    category: "other"
  },
  {
    id: "booking_not_done",
    shortLabel: "Booking Not Done",
    label: "Booking not done — unable to complete booking",
    category: "booking_issue"
  },
  {
    id: "not_receiving_message",
    shortLabel: "Not Receiving Message",
    label: "Not receiving message or confirmation",
    category: "other"
  },
  {
    id: "registration_issue",
    shortLabel: "Registration Issue",
    label: "Banquet or Caterer registration problem",
    category: "venue_listing"
  },
  {
    id: "pricing_issue",
    shortLabel: "Pricing / Availability",
    label: "Pricing or availability schedule issue",
    category: "pricing_payment"
  },
  {
    id: "other_error",
    shortLabel: "Other",
    label: "Other error / problem",
    category: "other"
  }
];

const SUPPORT_STATUS_META = {
  open: {
    label: "Sent to Admin",
    badgeClass: "bg-[#F6EFE1] text-[#8C6A2B] border border-[#E7D8B9]"
  },
  in_review: {
    label: "In Review",
    badgeClass: "bg-sky-50 text-sky-800 border border-sky-200"
  },
  resolved: {
    label: "Resolved",
    badgeClass: "bg-emerald-50 text-emerald-800 border border-emerald-200"
  }
};

function formatDateTime(ms) {
  try {
    return new Date(ms).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  } catch {
    return "";
  }
}

function SupportModal({
  user,
  onClose,
  onMessageSent
}) {
  const [activeTab, setActiveTab] = useState("compose");
  const [userName, setUserName] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [selectedErrorId, setSelectedErrorId] = useState(PREDEFINED_ERROR_MESSAGES[0].id);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState(null);
  const [sentInfo, setSentInfo] = useState(null);
  const [adminWhatsapp, setAdminWhatsapp] = useState("");
  const [myMessages, setMyMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    let active = true;
    loadGeneralSettings()
      .then((s) => {
        if (active) setAdminWhatsapp(s.whatsappNumber || s.supportPhone || "");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadHistory = useCallback(async () => {
    if (!user) {
      setMyMessages([]);
      return;
    }
    setLoadingHistory(true);
    try {
      const items = await fetchMySupportMessages(user.uid);
      setMyMessages(items);
    } catch {
      // Ignore history error
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const selectedErrorObj =
    PREDEFINED_ERROR_MESSAGES.find((item) => item.id === selectedErrorId) || PREDEFINED_ERROR_MESSAGES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorText(null);
    const trimmedName = userName.trim();
    const trimmedPhone = userPhone.trim();
    const trimmedMessage = message.trim();
    const phoneDigits = trimmedPhone.replace(/\D+/g, "");

    if (trimmedName.length < 2) {
      setErrorText("Please enter your name (at least 2 characters).");
      return;
    }
    if (phoneDigits.length < 7) {
      setErrorText("Please enter a valid mobile number so admin can reply.");
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorText("Please describe your problem in at least 10 characters so our admin can help.");
      return;
    }

    setSubmitting(true);
    try {
      const ticketId = await createSupportMessage({
        userId: user?.uid || "guest",
        userName: trimmedName,
        userEmail: user?.email || "guest@ronaq.app",
        userPhone: trimmedPhone,
        category: selectedErrorObj.category,
        subject: selectedErrorObj.label,
        message: trimmedMessage
      });

      const latestSettings = await loadGeneralSettings().catch(() => null);
      const targetWaNumber = (latestSettings?.whatsappNumber || latestSettings?.supportPhone || adminWhatsapp || "").trim();
      const waUrl = buildWhatsAppSupportUrl(targetWaNumber, {
        ticketId,
        name: trimmedName,
        phone: trimmedPhone,
        issue: selectedErrorObj.label,
        message: trimmedMessage
      });

      setSentInfo({
        ticketId,
        waUrl,
        waNumber: targetWaNumber,
        hasValidWa: Boolean(normalizeWhatsAppNumber(targetWaNumber)),
        issueLabel: selectedErrorObj.label
      });
      setUserName("");
      setUserPhone("");
      setMessage("");
      if (user) {
        await loadHistory();
      }
      onMessageSent?.();

      if (waUrl) {
        try {
          window.open(waUrl, "_blank", "noopener,noreferrer");
        } catch {
          // Popup blocker fallback button is shown in confirmation view
        }
      }
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Could not send your support message right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return /* @__PURE__ */ jsx(
    "div",
    {
      className: "fixed inset-0 z-50 bg-[#0D192B]/70 backdrop-blur-xs flex items-center justify-center p-4",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Online Support",
      onClick: (e) => {
        if (e.target === e.currentTarget) onClose();
      },
      children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md max-h-[90dvh] bg-[#F8F5EF] rounded-3xl border-2 border-[#A67C37] shadow-2xl flex flex-col overflow-hidden", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-gradient-to-b from-[#14243A] to-[#1B2F4B] px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0 border-b border-[#D5B477]/30", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
            /* @__PURE__ */ jsx("span", { className: "w-9 h-9 rounded-xl bg-[#D5B477] text-[#14243A] flex items-center justify-center shrink-0 shadow-xs", children: /* @__PURE__ */ jsx(Headphones, { className: "w-4.5 h-4.5" }) }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-bold text-[#F8F5EF] leading-tight", children: "Online Support" }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#D5B477] leading-tight truncate", children: "No login needed · Alert Admin & WhatsApp" })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close online support",
              className: "w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D5B477]/30 text-[#F8F5EF] flex items-center justify-center shrink-0 transition-colors",
              children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
            }
          )
        ] }),
        user && /* @__PURE__ */ jsxs("div", { className: "px-3.5 pt-2.5 pb-1 bg-white border-b border-[#EAE2D3] flex items-center gap-1.5 shrink-0", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                setActiveTab("compose");
                setSentInfo(null);
              },
              className: `flex-1 h-8 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${activeTab === "compose" ? "bg-[#14243A] text-[#D5B477]" : "bg-[#F8F5EF] text-[#14243A]/75 hover:bg-[#EFE9DC]"}`,
              children: [
                /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                "New Message"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                setActiveTab("history");
                void loadHistory();
              },
              className: `flex-1 h-8 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${activeTab === "history" ? "bg-[#14243A] text-[#D5B477]" : "bg-[#F8F5EF] text-[#14243A]/75 hover:bg-[#EFE9DC]"}`,
              children: [
                /* @__PURE__ */ jsx(MessageSquare, { className: "w-3.5 h-3.5" }),
                "My Messages",
                myMessages.length > 0 && /* @__PURE__ */ jsx("span", { className: "font-mono tabular-nums text-[10px] px-1.5 py-0.2 rounded-md bg-[#D5B477]/20", children: myMessages.length })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto overscroll-contain p-4", children: !user || activeTab === "compose" ? sentInfo ? /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-5 text-center space-y-3.5 shadow-xs", children: [
          /* @__PURE__ */ jsx("div", { className: "w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(CheckCircle2, { className: "w-6 h-6" }) }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "Support Alert Sent to Admin" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Your message has been logged in Admin Notifications. Tap below to send it directly to Admin on WhatsApp as well." }),
            /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-mono text-[#8C6A2B] pt-1", children: [
              "Ref: ",
              sentInfo.ticketId.slice(0, 18)
            ] })
          ] }),
          sentInfo.hasValidWa && sentInfo.waUrl && /* @__PURE__ */ jsxs(
            "a",
            {
              href: sentInfo.waUrl,
              target: "_blank",
              rel: "noopener noreferrer",
              className: "w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs inline-flex items-center justify-center gap-2 transition-colors",
              children: [
                /* @__PURE__ */ jsx(MessageCircle, { className: "w-4 h-4" }),
                `Send on WhatsApp (${sentInfo.waNumber})`
              ]
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 pt-1", children: [
            user && /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setActiveTab("history"),
                className: "flex-1 h-9 rounded-xl border border-[#DFD6C5] bg-[#F8F5EF] text-[#14243A] text-xs font-semibold hover:bg-[#EFE9DC]",
                children: "View My Messages"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setSentInfo(null),
                className: "flex-1 h-9 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold",
                children: "Send Another"
              }
            )
          ] })
        ] }) : /* @__PURE__ */ jsxs("form", { onSubmit: (e) => void handleSubmit(e), className: "space-y-3", children: [
          errorText && /* @__PURE__ */ jsx(
            "div",
            {
              role: "alert",
              className: "p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800",
              children: errorText
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx(
                "label",
                {
                  htmlFor: "sup-name",
                  className: "block text-[11px] font-semibold text-[#14243A] mb-1",
                  children: "Name *"
                }
              ),
              /* @__PURE__ */ jsx(
                "input",
                {
                  id: "sup-name",
                  type: "text",
                  required: true,
                  maxLength: 100,
                  value: userName,
                  onChange: (e) => setUserName(e.target.value),
                  placeholder: "Enter your full name",
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx(
                "label",
                {
                  htmlFor: "sup-phone",
                  className: "block text-[11px] font-semibold text-[#14243A] mb-1",
                  children: "Mobile No *"
                }
              ),
              /* @__PURE__ */ jsx(
                "input",
                {
                  id: "sup-phone",
                  type: "tel",
                  required: true,
                  maxLength: 30,
                  value: userPhone,
                  onChange: (e) => setUserPhone(e.target.value),
                  placeholder: "0300 1234567",
                  className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsx(
              "label",
              {
                htmlFor: "sup-error",
                className: "block text-[11px] font-semibold text-[#14243A]",
                children: "Error Message *"
              }
            ),
            /* @__PURE__ */ jsx(
              "select",
              {
                id: "sup-error",
                value: selectedErrorId,
                onChange: (e) => setSelectedErrorId(e.target.value),
                className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]",
                children: PREDEFINED_ERROR_MESSAGES.map((item) => /* @__PURE__ */ jsx(
                  "option",
                  {
                    value: item.id,
                    children: item.label
                  },
                  item.id
                ))
              }
            ),
            /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5 pt-0.5", children: PREDEFINED_ERROR_MESSAGES.slice(0, 5).map((item) => {
              const active = selectedErrorId === item.id;
              return /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setSelectedErrorId(item.id),
                  className: `px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${active ? "bg-[#14243A] text-[#D5B477] border-[#14243A]" : "bg-white text-[#14243A]/80 border-[#DFD6C5] hover:bg-[#F6EFE1]"}`,
                  children: item.shortLabel
                },
                item.id
              );
            }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-1", children: [
              /* @__PURE__ */ jsx(
                "label",
                {
                  htmlFor: "sup-message",
                  className: "text-[11px] font-semibold text-[#14243A]",
                  children: "Message *"
                }
              ),
              /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-mono text-slate-400 tabular-nums", children: [
                message.length,
                "/1200"
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              "textarea",
              {
                id: "sup-message",
                required: true,
                rows: 4,
                maxLength: 1200,
                value: message,
                onChange: (e) => setMessage(e.target.value),
                placeholder: "Write details of your problem (e.g., error shown on screen, booking date, or banquet name)...",
                className: "w-full p-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] leading-relaxed resize-none focus:outline-none focus:border-[#A67C37]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-500 flex items-center gap-1.5 px-0.5", children: [
            /* @__PURE__ */ jsx(MessageCircle, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }),
            "Sends notification to Admin Panel and opens WhatsApp support."
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60",
              children: [
                /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                submitting ? "Sending..." : "Send Message & Notify WhatsApp"
              ]
            }
          )
        ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: loadingHistory ? /* @__PURE__ */ jsx("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-6 text-center text-xs text-slate-500", children: "Loading your messages..." }) : myMessages.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-6 text-center space-y-2", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A]", children: "No support messages yet" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "If you face any issue with sign in, bookings, venues, or messages, contact our admin directly." }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setActiveTab("compose"),
              className: "h-8 px-3.5 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold",
              children: "Write a Message"
            }
          )
        ] }) : myMessages.map((item) => {
          const statusMeta = SUPPORT_STATUS_META[item.status] || SUPPORT_STATUS_META.open;
          return /* @__PURE__ */ jsxs(
            "div",
            {
              className: "bg-white rounded-2xl border border-[#E7DFD1] p-3.5 space-y-2 shadow-xs",
              children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                  /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A] leading-snug", children: item.subject }),
                    /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5", children: [
                      /* @__PURE__ */ jsx("span", { children: SUPPORT_CATEGORY_LABELS[item.category] || "Support" }),
                      /* @__PURE__ */ jsx("span", { children: "·" }),
                      /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-0.5", children: [
                        /* @__PURE__ */ jsx(Clock, { className: "w-2.5 h-2.5" }),
                        formatDateTime(item.createdAtMs)
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsx(
                    "span",
                    {
                      className: `text-[10px] font-semibold px-2 py-0.5 rounded-lg shrink-0 ${statusMeta.badgeClass}`,
                      children: statusMeta.label
                    }
                  )
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-700 leading-relaxed whitespace-pre-wrap", children: item.message }),
                item.adminReply && /* @__PURE__ */ jsxs("div", { className: "rounded-xl bg-[#F6EFE1] border border-[#E7D8B9] p-2.5 space-y-1", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-[10px] font-bold text-[#8C6A2B] uppercase tracking-wide", children: "Admin Reply" }),
                  /* @__PURE__ */ jsx("p", { className: "text-xs text-[#14243A] leading-relaxed whitespace-pre-wrap", children: item.adminReply })
                ] })
              ]
            },
            item.id
          );
        }) }) })
      ] })
    }
  );
}

export {
  PREDEFINED_ERROR_MESSAGES,
  SUPPORT_CATEGORY_LABELS,
  SupportModal
};
