import { FormEvent, useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquare,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SupportCategory, SupportMessage, SupportStatus } from '../types';
import { createSupportMessage, fetchMySupportMessages } from '../lib/firestoreService';

export const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  booking_issue: 'Booking Issue',
  venue_listing: 'Venue Listing',
  pricing_payment: 'Pricing & Rates',
  account_help: 'Account & Login',
  other: 'Other Problem',
};

const SUPPORT_STATUS_META: Record<
  SupportStatus,
  { label: string; badgeClass: string }
> = {
  open: {
    label: 'Sent to Admin',
    badgeClass: 'bg-[#F6EFE1] text-[#8C6A2B] border border-[#E7D8B9]',
  },
  in_review: {
    label: 'In Review',
    badgeClass: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
};

function formatDateTime(ms: number): string {
  try {
    return new Date(ms).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

interface SupportModalProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onMessageSent?: () => void;
}

export function SupportModal({
  user,
  onSignIn,
  onClose,
  onMessageSent,
}: SupportModalProps) {
  const [activeTab, setActiveTab] = useState<'compose' | 'history'>('compose');
  const [userName, setUserName] = useState(user?.displayName || '');
  const [userPhone, setUserPhone] = useState('');
  const [category, setCategory] = useState<SupportCategory>('booking_issue');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [sentTicketId, setSentTicketId] = useState<string | null>(null);

  const [myMessages, setMyMessages] = useState<SupportMessage[]>([]);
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
      // keep silent in history badge fetch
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
      setErrorText(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorText(null);

    const trimmedName = userName.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setErrorText('Please enter your name (at least 2 characters).');
      return;
    }
    if (trimmedSubject.length < 3) {
      setErrorText('Please add a short subject (at least 3 characters).');
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorText('Please describe your issue in at least 10 characters so our admin can help.');
      return;
    }

    setSubmitting(true);
    try {
      const ticketId = await createSupportMessage({
        userId: user.uid,
        userName: trimmedName,
        userEmail: user.email || '',
        userPhone: userPhone.trim(),
        category,
        subject: trimmedSubject,
        message: trimmedMessage,
      });
      setSentTicketId(ticketId);
      setSubject('');
      setMessage('');
      await loadHistory();
      onMessageSent?.();
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Could not send your support message right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed lg:absolute inset-0 z-50 bg-[#0D192B]/70 backdrop-blur-xs flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Online Support"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[392px] max-h-[86%] bg-[#F8F5EF] rounded-3xl border-2 border-[#A67C37] shadow-2xl flex flex-col overflow-hidden">
        {/* Luxury Navy Header */}
        <div className="bg-gradient-to-b from-[#14243A] to-[#1B2F4B] px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0 border-b border-[#D5B477]/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#D5B477] text-[#14243A] flex items-center justify-center shrink-0 shadow-xs">
              <Headphones className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#F8F5EF] leading-tight">
                Online Support
              </h2>
              <p className="text-[11px] text-[#D5B477] leading-tight truncate">
                Direct message to Ronaq (رونق) Admin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close online support"
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D5B477]/30 text-[#F8F5EF] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs when signed in */}
        {user && (
          <div className="px-3.5 pt-2.5 pb-1 bg-white border-b border-[#EAE2D3] flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('compose');
                setSentTicketId(null);
              }}
              className={`flex-1 h-8 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'compose'
                  ? 'bg-[#14243A] text-[#D5B477]'
                  : 'bg-[#F8F5EF] text-[#14243A]/75 hover:bg-[#EFE9DC]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              New Message
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('history');
                void loadHistory();
              }}
              className={`flex-1 h-8 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'history'
                  ? 'bg-[#14243A] text-[#D5B477]'
                  : 'bg-[#F8F5EF] text-[#14243A]/75 hover:bg-[#EFE9DC]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              My Messages
              {myMessages.length > 0 && (
                <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.2 rounded-md bg-[#D5B477]/20">
                  {myMessages.length}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {!user ? (
            <div className="bg-white rounded-2xl border border-[#E7DFD1] p-5 text-center space-y-3.5 shadow-xs">
              <div className="w-11 h-11 rounded-2xl bg-[#F6EFE1] text-[#8C6A2B] mx-auto flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-semibold text-[#14243A]">
                  Need Help? Message Our Admin
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sign in with your Google account to send your issue directly to the Ronaq admin
                  team and receive replies inside this window.
                </p>
              </div>
              {errorText && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 text-left">
                  {errorText}
                </div>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleSignInClick()}
                className="w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold shadow-xs transition-colors disabled:opacity-60"
              >
                {signingIn ? 'Signing In...' : 'Sign In with Google to Contact Support'}
              </button>
            </div>
          ) : activeTab === 'compose' ? (
            sentTicketId ? (
              <div className="bg-white rounded-2xl border border-[#E7DFD1] p-5 text-center space-y-3.5 shadow-xs">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-[#14243A]">
                    Message Sent to Admin
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Thank you! Our support administrator has received your message and will review
                    it shortly.
                  </p>
                  <p className="text-[11px] font-mono text-[#8C6A2B] pt-1">
                    Ref: {sentTicketId.slice(0, 18)}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="flex-1 h-9 rounded-xl border border-[#DFD6C5] bg-[#F8F5EF] text-[#14243A] text-xs font-semibold hover:bg-[#EFE9DC]"
                  >
                    View My Messages
                  </button>
                  <button
                    type="button"
                    onClick={() => setSentTicketId(null)}
                    className="flex-1 h-9 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold"
                  >
                    Send Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                {errorText && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800"
                  >
                    {errorText}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="sup-name"
                      className="block text-[11px] font-semibold text-[#14243A] mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="sup-name"
                      type="text"
                      required
                      maxLength={100}
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="Full name"
                      className="w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sup-phone"
                      className="block text-[11px] font-semibold text-[#14243A] mb-1"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="sup-phone"
                      type="tel"
                      maxLength={30}
                      value={userPhone}
                      onChange={(e) => setUserPhone(e.target.value)}
                      placeholder="+92 300 ..."
                      className="w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold text-[#14243A] mb-1">
                    Problem Category
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(SUPPORT_CATEGORY_LABELS) as SupportCategory[]).map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`h-8 px-2.5 rounded-xl text-[11px] font-medium border text-left truncate transition-colors ${
                            active
                              ? 'bg-[#14243A] text-[#D5B477] border-[#14243A]'
                              : 'bg-white text-[#14243A]/85 border-[#DFD6C5] hover:bg-[#F6EFE1]'
                          }`}
                        >
                          {SUPPORT_CATEGORY_LABELS[cat]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sup-subject"
                    className="block text-[11px] font-semibold text-[#14243A] mb-1"
                  >
                    Subject
                  </label>
                  <input
                    id="sup-subject"
                    type="text"
                    required
                    maxLength={120}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Unable to book date or venue listing issue"
                    className="w-full h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="sup-message"
                      className="text-[11px] font-semibold text-[#14243A]"
                    >
                      Describe Your Problem
                    </label>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      {message.length}/1200
                    </span>
                  </div>
                  <textarea
                    id="sup-message"
                    required
                    rows={4}
                    maxLength={1200}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share details of the problem you are facing so our admin team can assist you quickly..."
                    className="w-full p-3 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] leading-relaxed resize-none focus:outline-none focus:border-[#A67C37]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Sending Message...' : 'Send Message to Admin'}
                </button>
              </form>
            )
          ) : (
            <div className="space-y-2.5">
              {loadingHistory ? (
                <div className="bg-white rounded-2xl border border-[#E7DFD1] p-6 text-center text-xs text-slate-500">
                  Loading your messages...
                </div>
              ) : myMessages.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E7DFD1] p-6 text-center space-y-2">
                  <p className="text-xs font-semibold text-[#14243A]">No support messages yet</p>
                  <p className="text-[11px] text-slate-500">
                    If you face any issue with bookings, venues, or your account, send a message to
                    the admin.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('compose')}
                    className="h-8 px-3.5 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold"
                  >
                    Write a Message
                  </button>
                </div>
              ) : (
                myMessages.map((item) => {
                  const statusMeta = SUPPORT_STATUS_META[item.status];
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-[#E7DFD1] p-3.5 space-y-2 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#14243A] leading-snug">
                            {item.subject}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span>{SUPPORT_CATEGORY_LABELS[item.category]}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5" />
                              {formatDateTime(item.createdAtMs)}
                            </span>
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg shrink-0 ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {item.message}
                      </p>
                      {item.adminReply && (
                        <div className="rounded-xl bg-[#F6EFE1] border border-[#E7D8B9] p-2.5 space-y-1">
                          <p className="text-[10px] font-bold text-[#8C6A2B] uppercase tracking-wide">
                            Admin Reply
                          </p>
                          <p className="text-xs text-[#14243A] leading-relaxed whitespace-pre-wrap">
                            {item.adminReply}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
