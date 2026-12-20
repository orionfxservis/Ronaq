import { jsx, jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquare,
  Send,
  ShieldCheck,
  X
} from "lucide-react";
import { createSupportMessage, fetchMySupportMessages } from "../lib/firestoreService.js";
const SUPPORT_CATEGORY_LABELS = {
  booking_issue: "Booking Issue",
  venue_listing: "Venue Listing",
  pricing_payment: "Pricing & Rates",
  account_help: "Account & Login",
  other: "Other Problem"
};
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
  onSignIn,
  onClose,
  onMessageSent
}) {
  const [activeTab, setActiveTab] = useState("compose");
  const [userName, setUserName] = useState(user?.displayName || "");
  const [userPhone, setUserPhone] = useState("");
  const [category, setCategory] = useState("booking_issue");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorText, setErrorText] = useState(null);
  const [sentTicketId, setSentTicketId] = useState(null);
  const [myMessages, setMyMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  useEffect(() => {
    if (user?.displayName && !userName) {
      setUserName(user.displayName);
    }
  }, [user?.displayName, userName]);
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
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);
  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);
  const handleSignInClick = async () => {
    setSigningIn(true);
    setErrorText(null);
    try {
      await onSignIn();
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Sign-in could not be completed.");
    } finally {
      setSigningIn(false);
    }
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    setErrorText(null);
    const trimmedName = userName.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    if (trimmedName.length < 2) {
      setErrorText("Please enter your name (at least 2 characters).");
      return;
    }
    if (trimmedSubject.length < 3) {
      setErrorText("Please add a short subject (at least 3 characters).");
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorText("Please describe your issue in at least 10 characters so our admin can help.");
      return;
    }
    setSubmitting(true);
    try {
      const ticketId = await createSupportMessage({
        userId: user.uid,
        userName: trimmedName,
        userEmail: user.email || "",
        userPhone: userPhone.trim(),
        category,
        subject: trimmedSubject,
        message: trimmedMessage
      });
      setSentTicketId(ticketId);
      setSubject("");
      setMessage("");
      await loadHistory();
      onMessageSent?.();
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
      children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md max-h-[88dvh] bg-[#F8F5EF] rounded-3xl border-2 border-[#A67C37] shadow-2xl flex flex-col overflow-hidden", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-gradient-to-b from-[#14243A] to-[#1B2F4B] px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0 border-b border-[#D5B477]/30", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
            /* @__PURE__ */ jsx("span", { className: "w-9 h-9 rounded-xl bg-[#D5B477] text-[#14243A] flex items-center justify-center shrink-0 shadow-xs", children: /* @__PURE__ */ jsx(Headphones, { className: "w-4.5 h-4.5" }) }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-bold text-[#F8F5EF] leading-tight", children: "Online Support" }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-[#D5B477] leading-tight truncate", children: "Direct message to Ronaq (رونق) Admin" })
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
                setSentTicketId(null);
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
        /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto overscroll-contain p-4", children: !user ? /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-5 text-center space-y-3.5 shadow-xs", children: [
          /* @__PURE__ */ jsx("div", { className: "w-11 h-11 rounded-2xl bg-[#F6EFE1] text-[#8C6A2B] mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(ShieldCheck, { className: "w-5 h-5" }) }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "Need Help? Message Our Admin" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Sign in with your Google account to send your issue directly to the Ronaq admin team and receive replies inside this window." })
          ] }),
          errorText && /* @__PURE__ */ jsx("div", { className: "p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 text-left", children: errorText }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: signingIn,
              onClick: () => void handleSignInClick(),
              className: "w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold shadow-xs transition-colors disabled:opacity-60",
              children: signingIn ? "Signing In..." : "Sign In with Google to Contact Support"
            }
          )
        ] }) : activeTab === "compose" ? sentTicketId ? /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-5 text-center space-y-3.5 shadow-xs", children: [
          /* @__PURE__ */ jsx("div", { className: "w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(CheckCircle2, { className: "w-6 h-6" }) }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-base font-semibold text-[#14243A]", children: "Message Sent to Admin" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 leading-relaxed", children: "Thank you! Our support administrator has received your message and will review it shortly." }),
            /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-mono text-[#8C6A2B] pt-1", children: [
              "Ref: ",
              sentTicketId.slice(0, 18)
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 pt-1", children: [
            /* @__PURE__ */ jsx(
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
                onClick: () => setSentTicketId(null),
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
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx(
                "label",
                {
                  htmlFor: "sup-name",
                  className: "block text-[11px] font-semibold text-[#14243A] mb-1",
                  children: "Your Name"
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
                  placeholder: "Full name",
                  className: "w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx(
                "label",
                {
                  htmlFor: "sup-phone",
                  className: "block text-[11px] font-semibold text-[#14243A] mb-1",
                  children: "Phone / WhatsApp"
                }
              ),
              /* @__PURE__ */ jsx(
                "input",
                {
                  id: "sup-phone",
                  type: "tel",
                  maxLength: 30,
                  value: userPhone,
                  onChange: (e) => setUserPhone(e.target.value),
                  placeholder: "+92 300 ...",
                  className: "w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("span", { className: "block text-[11px] font-semibold text-[#14243A] mb-1", children: "Problem Category" }),
            /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-1.5", children: Object.keys(SUPPORT_CATEGORY_LABELS).map((cat) => {
              const active = category === cat;
              return /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setCategory(cat),
                  className: `h-8 px-2.5 rounded-xl text-[11px] font-medium border text-left truncate transition-colors ${active ? "bg-[#14243A] text-[#D5B477] border-[#14243A]" : "bg-white text-[#14243A]/85 border-[#DFD6C5] hover:bg-[#F6EFE1]"}`,
                  children: SUPPORT_CATEGORY_LABELS[cat]
                },
                cat
              );
            }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx(
              "label",
              {
                htmlFor: "sup-subject",
                className: "block text-[11px] font-semibold text-[#14243A] mb-1",
                children: "Subject"
              }
            ),
            /* @__PURE__ */ jsx(
              "input",
              {
                id: "sup-subject",
                type: "text",
                required: true,
                maxLength: 120,
                value: subject,
                onChange: (e) => setSubject(e.target.value),
                placeholder: "e.g., Unable to book date or venue listing issue",
                className: "w-full h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-1", children: [
              /* @__PURE__ */ jsx(
                "label",
                {
                  htmlFor: "sup-message",
                  className: "text-[11px] font-semibold text-[#14243A]",
                  children: "Describe Your Problem"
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
                placeholder: "Share details of the problem you are facing so our admin team can assist you quickly...",
                className: "w-full p-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] leading-relaxed resize-none focus:outline-none focus:border-[#A67C37]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60",
              children: [
                /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                submitting ? "Sending Message..." : "Send Message to Admin"
              ]
            }
          )
        ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: loadingHistory ? /* @__PURE__ */ jsx("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-6 text-center text-xs text-slate-500", children: "Loading your messages..." }) : myMessages.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl border border-[#E7DFD1] p-6 text-center space-y-2", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A]", children: "No support messages yet" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "If you face any issue with bookings, venues, or your account, send a message to the admin." }),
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
          const statusMeta = SUPPORT_STATUS_META[item.status];
          return /* @__PURE__ */ jsxs(
            "div",
            {
              className: "bg-white rounded-2xl border border-[#E7DFD1] p-3.5 space-y-2 shadow-xs",
              children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                  /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-[#14243A] leading-snug", children: item.subject }),
                    /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5", children: [
                      /* @__PURE__ */ jsx("span", { children: SUPPORT_CATEGORY_LABELS[item.category] }),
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
  SUPPORT_CATEGORY_LABELS,
  SupportModal
};
