import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Headphones,
  Inbox,
  Laptop,
  LayoutDashboard,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ApprovalStatus,
  AvailabilitySlot,
  BookingInquiry,
  EventShift,
  InquiryStatus,
  SupportMessage,
  SupportStatus,
  UserProfile,
  Venue,
  VenuePrivateContact,
} from '../types';
import { CATEGORY_LABEL, SEATING_LABEL, SHIFT_LABEL } from '../data/showcase';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getMonthlyChartSeries,
  getVenueDaySlots,
  pad2,
  parseMonthKey,
  shiftMonthKey,
  venueSupportsShift,
  WEEKDAYS,
} from '../lib/dateUtils';
import {
  adminModerateVenue,
  createVenue,
  deleteSupportMessage,
  deleteVenue,
  fetchAllSupportMessages,
  fetchAllUsers,
  fetchVenuePrivateContact,
  removeAvailabilitySlot,
  seedSampleVenuesToFirestore,
  updateInquiryDecision,
  updateSupportMessageAdmin,
  updateUserRole,
  updateVenue,
  upsertAvailabilitySlot,
  VenueFormInput,
} from '../lib/firestoreService';
import { VenueMapPreview } from './MapLocationPicker';
import { VenueForm } from './VenueForm';
import { VenueImage } from './VenueImage';
import { SUPPORT_CATEGORY_LABELS } from './SupportModal';

type AdminSection = 'overview' | 'approvals' | 'listings' | 'users' | 'bookings' | 'support';

interface AdminPanelProps {
  user: User | null;
  isAdmin: boolean;
  allVenues: Venue[];
  allSlots: AvailabilitySlot[];
  allInquiries: BookingInquiry[];
  onSignIn: () => Promise<void>;
  onRefreshData: () => Promise<void>;
  onPreviewVenue: (venue: Venue) => void;
  onNavigateCustomer: () => void;
  onNavigateOwner: () => void;
}

export function AdminPanel({
  user,
  isAdmin,
  allVenues,
  allSlots,
  allInquiries,
  onSignIn,
  onRefreshData,
  onPreviewVenue,
  onNavigateCustomer,
  onNavigateOwner,
}: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [loadingSupport, setLoadingSupport] = useState(false);
  const [supportFilter, setSupportFilter] = useState<'all' | SupportStatus>('all');
  const [supportDrafts, setSupportDrafts] = useState<
    Record<string, { status: SupportStatus; reply: string }>
  >({});

  // Venue editing / creating state
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [editingPrivateContact, setEditingPrivateContact] = useState<VenuePrivateContact | null>(
    null,
  );
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Approvals inspection state
  const [expandedApprovalId, setExpandedApprovalId] = useState<string | null>(null);
  const [privateContactCache, setPrivateContactCache] = useState<
    Record<string, VenuePrivateContact | null>
  >({});
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'rejected'>('pending');

  // Listings filter & delete confirm
  const [listingSearch, setListingSearch] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Bookings & calendar sub-view
  const [bookingsSubTab, setBookingsSubTab] = useState<'inquiries' | 'calendar'>('inquiries');
  const [quoteEdits, setQuoteEdits] = useState<Record<string, { amount: string; notes: string }>>(
    {},
  );
  const [calVenueId, setCalVenueId] = useState<string>(allVenues[0]?.id || '');
  const [calMonth, setCalMonth] = useState('2026-12');
  const [calEventLabel, setCalEventLabel] = useState('Confirmed Event');

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    if (!calVenueId && allVenues.length > 0) {
      setCalVenueId(allVenues[0].id);
    }
  }, [allVenues, calVenueId]);

  const loadUsers = async () => {
    if (!user || !isAdmin) return;
    setLoadingUsers(true);
    try {
      const list = await fetchAllUsers();
      setUsersList(list);
    } catch {
      // handled silently
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadSupportMessages = async () => {
    if (!user || !isAdmin) return;
    setLoadingSupport(true);
    try {
      const list = await fetchAllSupportMessages();
      setSupportMessages(list);
    } catch {
      // handled silently
    } finally {
      setLoadingSupport(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin) {
      void loadUsers();
      void loadSupportMessages();
    }
  }, [user, isAdmin]);

  const pendingVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === 'pending'),
    [allVenues],
  );
  const rejectedVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === 'rejected'),
    [allVenues],
  );
  const approvedLiveVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === 'approved' && v.status === 'active'),
    [allVenues],
  );
  const pendingInquiries = useMemo(
    () => allInquiries.filter((i) => i.status === 'pending'),
    [allInquiries],
  );
  const openSupportCount = useMemo(
    () => supportMessages.filter((m) => m.status !== 'resolved').length,
    [supportMessages],
  );
  const filteredSupportMessages = useMemo(
    () =>
      supportFilter === 'all'
        ? supportMessages
        : supportMessages.filter((m) => m.status === supportFilter),
    [supportMessages, supportFilter],
  );

  const chartData = useMemo(
    () => getMonthlyChartSeries(allVenues, allSlots, '2026-12', 6),
    [allVenues, allSlots],
  );

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return allVenues.filter((v) => {
      if (listingStatusFilter !== 'all' && v.approvalStatus !== listingStatusFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.area.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q)
      );
    });
  }, [allVenues, listingSearch, listingStatusFilter]);

  const venueCountByOwner = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of allVenues) {
      counts[v.ownerId] = (counts[v.ownerId] || 0) + 1;
    }
    return counts;
  }, [allVenues]);

  const handleInspectApproval = async (venueId: string) => {
    if (expandedApprovalId === venueId) {
      setExpandedApprovalId(null);
      return;
    }
    setExpandedApprovalId(venueId);
    if (!(venueId in privateContactCache)) {
      const contact = await fetchVenuePrivateContact(venueId);
      setPrivateContactCache((prev) => ({ ...prev, [venueId]: contact }));
    }
  };

  const handleModerate = async (
    venue: Venue,
    approvalStatus: ApprovalStatus,
    featured: boolean,
    status = venue.status,
    rejectionReason = '',
  ) => {
    setBusyKey(`mod_${venue.id}`);
    try {
      await adminModerateVenue({
        venueId: venue.id,
        approvalStatus,
        featured,
        status,
        rejectionReason,
      });
      await onRefreshData();
      showToast(
        'ok',
        approvalStatus === 'approved'
          ? `"${venue.name}" approved${featured ? ' & featured' : ''}.`
          : approvalStatus === 'rejected'
            ? `"${venue.name}" marked rejected.`
            : `"${venue.name}" updated.`,
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Moderation failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleStartEdit = async (venue: Venue) => {
    setBusyKey(`load_${venue.id}`);
    try {
      const priv = await fetchVenuePrivateContact(venue.id);
      setEditingPrivateContact(priv);
      setEditingVenue(venue);
      setShowCreateForm(false);
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveVenue = async (input: VenueFormInput) => {
    if (!user) return;
    if (editingVenue) {
      await updateVenue(editingVenue.id, editingVenue.ownerId, input);
      showToast('ok', `Updated "${input.name}".`);
      setEditingVenue(null);
      setEditingPrivateContact(null);
    } else {
      await createVenue(user.uid, input, true);
      showToast('ok', `Created & published "${input.name}".`);
      setShowCreateForm(false);
    }
    await onRefreshData();
  };

  const handleDeleteVenue = async (venue: Venue) => {
    setBusyKey(`del_${venue.id}`);
    try {
      await deleteVenue(venue.id);
      setConfirmDeleteId(null);
      await onRefreshData();
      showToast('ok', `Deleted "${venue.name}".`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSeedSamples = async () => {
    if (!user) return;
    setBusyKey('seed');
    try {
      const count = await seedSampleVenuesToFirestore(
        user.uid,
        user.displayName || 'Ronaq Admin',
        true,
      );
      await onRefreshData();
      showToast('ok', `Loaded ${count} approved sample venues with monthly bookings.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not load sample venues.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRoleToggle = async (profile: UserProfile) => {
    const nextRole = profile.role === 'owner' ? 'customer' : 'owner';
    setBusyKey(`user_${profile.id}`);
    try {
      await updateUserRole(profile.id, nextRole, profile.displayName, profile.businessName);
      setUsersList((prev) =>
        prev.map((u) => (u.id === profile.id ? { ...u, role: nextRole } : u)),
      );
      showToast('ok', `Updated ${profile.displayName} to ${nextRole}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update role.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleInquiryDecision = async (inquiry: BookingInquiry, status: InquiryStatus) => {
    const edit = quoteEdits[inquiry.id];
    const amount = edit ? Number(edit.amount) || 0 : inquiry.quotedAmount;
    const notes = edit ? edit.notes : inquiry.ownerNotes;
    setBusyKey(`inq_${inquiry.id}`);
    try {
      await updateInquiryDecision({ inquiry, status, quotedAmount: amount, ownerNotes: notes });
      await onRefreshData();
      showToast(
        'ok',
        status === 'confirmed'
          ? `Booking confirmed & calendar slot locked for ${inquiry.venueName}.`
          : `Inquiry updated (${status}).`,
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update inquiry.');
    } finally {
      setBusyKey(null);
    }
  };

  const activeCalVenue = allVenues.find((v) => v.id === calVenueId) || null;

  const handleToggleSlot = async (date: string, shift: EventShift, isCurrentlyBooked: boolean) => {
    if (!activeCalVenue) return;
    setBusyKey(`slot_${date}_${shift}`);
    try {
      if (isCurrentlyBooked) {
        await removeAvailabilitySlot(activeCalVenue.id, date, shift);
      } else {
        await upsertAvailabilitySlot({
          venueId: activeCalVenue.id,
          ownerId: activeCalVenue.ownerId,
          date,
          shift,
          status: 'booked',
          eventType: calEventLabel.trim() || 'Confirmed Event',
        });
      }
      await onRefreshData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update calendar.');
    } finally {
      setBusyKey(null);
    }
  };

  const { year: calYear, monthIndex0: calMonthIdx0 } = parseMonthKey(calMonth);
  const calDaysInMonth = getDaysInMonth(calYear, calMonthIdx0);
  const calFirstWeekday = getFirstWeekdayOfMonth(calYear, calMonthIdx0);

  const navItems: {
    id: AdminSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
    {
      id: 'approvals',
      label: 'Pending Approvals',
      icon: Clock,
      badge: pendingVenues.length > 0 ? pendingVenues.length : undefined,
    },
    { id: 'listings', label: 'All Banquets', icon: Building2, badge: allVenues.length || undefined },
    { id: 'users', label: 'Users', icon: Users, badge: usersList.length || undefined },
    {
      id: 'bookings',
      label: 'Bookings & Calendar',
      icon: Inbox,
      badge: pendingInquiries.length > 0 ? pendingInquiries.length : undefined,
    },
    {
      id: 'support',
      label: 'Support Messages',
      icon: Headphones,
      badge: openSupportCount > 0 ? openSupportCount : undefined,
    },
  ];

  const handleSaveSupportReply = async (msg: SupportMessage) => {
    const draft = supportDrafts[msg.id] ?? { status: msg.status, reply: msg.adminReply };
    setBusyKey(`sup_${msg.id}`);
    try {
      await updateSupportMessageAdmin(msg.id, draft.status, draft.reply);
      await loadSupportMessages();
      showToast('ok', `Updated support ticket "${msg.subject}".`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update support ticket.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteSupport = async (msg: SupportMessage) => {
    setBusyKey(`sup_del_${msg.id}`);
    try {
      await deleteSupportMessage(msg.id);
      await loadSupportMessages();
      showToast('ok', 'Support message deleted.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not delete support message.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <>
      {/* Mobile / Tablet Block: Admin Panel is strictly Laptop / Desktop only */}
      <div className="lg:hidden max-w-md mx-auto px-5 py-16 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 mx-auto flex items-center justify-center">
          <Laptop className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Admin Panel Is for Laptop & Desktop
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Approving banquet registrations, moderating users, and auditing global bookings require
            a laptop or desktop display (1024px or wider).
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={onNavigateOwner}
            className="min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors"
          >
            Open Banquet Owner Panel
          </button>
          <button
            type="button"
            onClick={onNavigateCustomer}
            className="min-h-[44px] w-full rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-sm font-medium hover:bg-[#F8F5EF] transition-colors"
          >
            Return to Customer App
          </button>
        </div>
      </div>

      {/* Desktop / Laptop Admin Console (>= 1024px) */}
      <div className="hidden lg:flex min-h-[calc(100vh-64px)] bg-[#F8F5EF]">
        {!user ? (
          <div className="flex-1 flex items-center justify-center p-10">
            <div className="max-w-md w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 text-center space-y-5 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#14243A] text-[#D5B477] mx-auto flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#14243A]">
                  Ronaq{' '}
                  <span className="font-urdu text-[0.92em] font-semibold text-[#8C6A2B]">
                    (<bdi lang="ur" dir="rtl">رونق</bdi>)
                  </span>{' '}
                  Admin Console
                </h1>
                <p className="text-sm text-slate-600 mt-1.5">
                  Sign in with your administrator Google account to approve registered banquets,
                  manage listings, users, and platform bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors shadow-xs"
              >
                Sign In with Google
              </button>
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="flex-1 flex items-center justify-center p-10">
            <div className="max-w-md w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 text-center space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#F6EFE1] text-[#8C6A2B] mx-auto flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="font-display text-2xl font-semibold text-[#14243A]">
                Administrator Permission Required
              </h1>
              <p className="text-sm text-slate-600">
                Signed in as <span className="font-medium text-[#14243A]">{user.email}</span>.
                Platform moderation is restricted to verified Ronaq (رونق) administrators. Venue owners
                can register and manage their own halls from the Owner Panel.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onNavigateOwner}
                  className="min-h-[44px] px-5 rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454]"
                >
                  Go to Owner Panel
                </button>
                <button
                  type="button"
                  onClick={onNavigateCustomer}
                  className="min-h-[44px] px-5 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-sm font-medium hover:bg-[#F8F5EF]"
                >
                  Explore Venues
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Fixed Left Sidebar */}
            <aside className="w-64 shrink-0 bg-white border-r border-[#E7DFD1] flex flex-col">
              <div className="px-5 py-5 border-b border-[#F0EAE0]">
                <p className="text-xs font-semibold text-[#8C6A2B]">Laptop Console</p>
                <h2 className="font-display text-xl font-semibold text-[#14243A] mt-0.5">
                  Admin Panel
                </h2>
                <p className="text-xs text-slate-500 mt-1 truncate">{user.email}</p>
              </div>

              <nav className="p-3 space-y-1 flex-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id && !editingVenue && !showCreateForm;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setEditingVenue(null);
                        setShowCreateForm(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#14243A] text-[#D5B477]'
                          : 'text-[#14243A]/80 hover:bg-[#F8F5EF]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                            active
                              ? 'bg-[#D5B477]/20 text-[#D5B477]'
                              : item.id === 'approvals'
                                ? 'bg-[#F6EFE1] text-[#8C6A2B]'
                                : 'bg-[#F8F5EF] text-slate-600'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-[#F0EAE0] space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingVenue(null);
                    setEditingPrivateContact(null);
                    setShowCreateForm(true);
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add New Banquet
                </button>
                <button
                  type="button"
                  disabled={busyKey === 'seed'}
                  onClick={handleSeedSamples}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#E7DFD1] bg-[#F8F5EF] text-[#14243A] text-xs font-medium hover:bg-[#EFE9DC] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8C6A2B]" />
                  {busyKey === 'seed' ? 'Loading Samples...' : 'Load 5 Sample Banquets'}
                </button>
              </div>
            </aside>

            {/* Main Admin Content Area */}
            <main className="flex-1 min-w-0 p-8 space-y-6">
              {toast && (
                <div
                  role="status"
                  className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between ${
                    toast.kind === 'ok'
                      ? 'bg-[#F6EFE1] border-[#E7D8B9] text-[#14243A]'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <span>{toast.text}</span>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="text-xs font-semibold underline ml-4"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Create / Edit Venue Form */}
              {(showCreateForm || editingVenue) ? (
                <div className="max-w-4xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="font-display text-2xl font-semibold text-slate-900">
                        {editingVenue ? `Edit Banquet: ${editingVenue.name}` : 'Add Banquet Listing'}
                      </h1>
                      <p className="text-sm text-slate-600">
                        Admin-created banquets are published immediately as approved listings.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVenue(null);
                        setEditingPrivateContact(null);
                        setShowCreateForm(false);
                      }}
                      className="min-h-[40px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Back to Console
                    </button>
                  </div>

                  <VenueForm
                    initialVenue={editingVenue}
                    initialPrivateContact={editingPrivateContact}
                    defaultOwnerName={user.displayName || 'Ronaq Admin'}
                    defaultOwnerEmail={user.email || ''}
                    submitLabel={editingVenue ? 'Save Banquet Changes' : 'Publish Approved Banquet'}
                    onSubmit={handleSaveVenue}
                    onCancel={() => {
                      setEditingVenue(null);
                      setEditingPrivateContact(null);
                      setShowCreateForm(false);
                    }}
                  />
                </div>
              ) : section === 'overview' ? (
                <div className="space-y-6">
                  <div className="flex items-end justify-between">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-slate-900">
                        Platform Overview
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        Monitor banquet approvals, monthly shift occupancy, registered owners, and
                        active booking inquiries.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('approvals')}
                      className="min-h-[40px] px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors shadow-xs"
                    >
                      Review Pending ({pendingVenues.length})
                    </button>
                  </div>

                  {/* Clean Hairline KPI Strip */}
                  <div className="grid grid-cols-4 bg-white border border-[#E7DFD1] rounded-2xl divide-x divide-[#F0EAE0]">
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Pending Approvals</p>
                      <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#8C6A2B]">
                        {pendingVenues.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Awaiting admin review</p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Live Approved Banquets</p>
                      <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#14243A]">
                        {approvedLiveVenues.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {allVenues.filter((v) => v.featured).length} featured · {allVenues.length}{' '}
                        total
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Registered Users</p>
                      <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-slate-900">
                        {usersList.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {usersList.filter((u) => u.role === 'owner').length} banquet owners
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">Booking Inquiries</p>
                      <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-slate-900">
                        {allInquiries.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {pendingInquiries.length} awaiting response
                      </p>
                    </div>
                  </div>

                  {/* 6-Month Chart */}
                  <section className="bg-white border border-slate-200 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-slate-900">
                          6-Month Platform Bookings by Shift
                        </h2>
                        <p className="text-xs text-slate-500">
                          Daytime vs. night confirmed bookings across all listed banquets
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-xs bg-[#D5B477]" />
                          Daytime
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-xs bg-[#14243A]" />
                          Night
                        </span>
                      </div>
                    </div>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: '#475569', fontSize: 12 }}
                            axisLine={{ stroke: '#DFD6C5' }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: '#475569', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#ffffff',
                              borderColor: '#E7DFD1',
                              borderRadius: '12px',
                              fontSize: '12px',
                            }}
                          />
                          <Bar
                            dataKey="dayBookings"
                            name="Daytime Bookings"
                            fill="#D5B477"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="nightBookings"
                            name="Night Bookings"
                            fill="#14243A"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  {/* Quick Pending Queue Snapshot */}
                  <section className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-[#F0EAE0] flex items-center justify-between">
                      <h2 className="font-display text-lg font-semibold text-[#14243A]">
                        Latest Pending Registrations
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSection('approvals')}
                        className="text-xs font-semibold text-[#8C6A2B] hover:text-[#14243A] hover:underline"
                      >
                        Open Approval Queue →
                      </button>
                    </div>
                    {pendingVenues.length === 0 ? (
                      <div className="p-6 text-sm text-slate-500">
                        All banquet registrations are reviewed. New owner submissions will appear
                        here for approval.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {pendingVenues.slice(0, 4).map((v) => (
                          <div
                            key={v.id}
                            className="px-6 py-4 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{v.name}</p>
                              <p className="text-xs text-slate-500">
                                {CATEGORY_LABEL[v.category]} · {v.area}, {v.city} · Owner:{' '}
                                {v.ownerName} · {v.minCapacity}–{v.maxCapacity} guests
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={busyKey === `mod_${v.id}`}
                                  onClick={() => handleModerate(v, 'approved', false, 'active')}
                                  className="px-3.5 py-2 rounded-lg bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454] disabled:opacity-50"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSection('approvals');
                                    void handleInspectApproval(v.id);
                                  }}
                                  className="px-3 py-2 rounded-lg border border-[#DFD6C5] text-xs font-medium text-[#14243A] hover:bg-[#F8F5EF]"
                                >
                                  Inspect
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                ) : section === 'approvals' ? (
                  <div className="space-y-5">
                    <div className="flex items-end justify-between">
                      <div>
                        <h1 className="font-display text-3xl font-semibold text-[#14243A]">
                          Banquet Approval Queue
                        </h1>
                        <p className="text-sm text-slate-600 mt-1">
                          Verify owner & manager contact details, map pin accuracy, and hall capacity
                          before publishing banquets to the Customer App.
                        </p>
                      </div>
                      <div className="inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1">
                        <button
                          type="button"
                          onClick={() => setApprovalFilter('pending')}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            approvalFilter === 'pending'
                              ? 'bg-[#14243A] text-[#D5B477]'
                              : 'text-slate-600 hover:text-[#14243A]'
                          }`}
                        >
                          Pending ({pendingVenues.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setApprovalFilter('rejected')}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            approvalFilter === 'rejected'
                              ? 'bg-[#14243A] text-[#D5B477]'
                              : 'text-slate-600 hover:text-[#14243A]'
                          }`}
                        >
                          Rejected ({rejectedVenues.length})
                        </button>
                      </div>
                    </div>

                    {(approvalFilter === 'pending' ? pendingVenues : rejectedVenues).length === 0 ? (
                      <div className="bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2">
                        <CheckCircle2 className="w-8 h-8 text-[#8C6A2B] mx-auto" />
                      <p className="text-base font-semibold text-slate-900">
                        No {approvalFilter} banquet submissions
                      </p>
                      <p className="text-sm text-slate-500">
                        When banquet owners submit registrations from the mobile Owner Panel, they
                        appear here immediately.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(approvalFilter === 'pending' ? pendingVenues : rejectedVenues).map((v) => {
                        const isExpanded = expandedApprovalId === v.id;
                        const priv = privateContactCache[v.id];
                        return (
                          <div
                            key={v.id}
                            className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                          >
                            <div className="p-5 flex items-center justify-between gap-4">
                              <div className="flex items-center gap-4 min-w-0">
                                <VenueImage
                                  src={v.gallery[0]}
                                  alt={v.name}
                                  className="w-20 h-16 rounded-xl object-cover shrink-0 border border-slate-200"
                                />
                                <div className="min-w-0">
                                  <h3 className="text-base font-semibold text-slate-900 truncate">
                                    {v.name}
                                  </h3>
                                  <p className="text-xs text-slate-600 mt-0.5">
                                    {CATEGORY_LABEL[v.category]} · {v.area}, {v.city}, {v.country} ·{' '}
                                    {v.sizeSqFt.toLocaleString()} sq. ft. · {v.minCapacity}–
                                    {v.maxCapacity} guests
                                  </p>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    Owner: {v.ownerName} · Manager: {v.managerName} · Desk:{' '}
                                    {v.banquetPhone}
                                  </p>
                                  {v.rejectionReason && (
                                    <p className="text-xs text-rose-700 mt-1">
                                      Rejection note: {v.rejectionReason}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleInspectApproval(v.id)}
                                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {isExpanded ? 'Hide Verification' : 'Verify Details & Map'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `mod_${v.id}`}
                                  onClick={() => handleModerate(v, 'approved', false, 'active')}
                                  className="px-3.5 py-2 rounded-lg bg-[#14243A] text-[#F8F5EF] text-xs font-semibold hover:bg-[#1E3454] disabled:opacity-50"
                                >
                                  Approve & Publish
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `mod_${v.id}`}
                                  onClick={() => handleModerate(v, 'approved', true, 'active')}
                                  className="px-3.5 py-2 rounded-lg bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] disabled:opacity-50"
                                >
                                  Approve & Feature
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="px-5 pb-5 pt-4 border-t border-slate-100 bg-slate-50/50 space-y-5">
                                <div className="grid grid-cols-3 gap-5 text-xs">
                                  <div className="space-y-1.5">
                                    <p className="font-semibold text-slate-900">
                                      Private Owner & Manager Contacts
                                    </p>
                                    {priv === undefined ? (
                                      <p className="text-slate-500">Loading verified contacts...</p>
                                    ) : priv === null ? (
                                      <p className="text-slate-500">
                                        No private contact record stored.
                                      </p>
                                    ) : (
                                      <>
                                        <p className="text-slate-700">
                                          Owner Mobile:{' '}
                                          <span className="font-mono">{priv.ownerMobile}</span>
                                        </p>
                                        <p className="text-slate-700">
                                          Owner Email: {priv.ownerEmail || 'Not provided'}
                                        </p>
                                        <p className="text-slate-700">
                                          Manager Mobile:{' '}
                                          <span className="font-mono">{priv.managerMobile}</span>
                                        </p>
                                      </>
                                    )}
                                  </div>

                                  <div className="space-y-1.5">
                                    <p className="font-semibold text-slate-900">
                                      Capacity, Halls & Seating
                                    </p>
                                    <p className="text-slate-700">
                                      Covered Area: {v.sizeSqFt.toLocaleString()} sq. ft.
                                    </p>
                                    <p className="text-slate-700">
                                      Halls: {v.hallCount}{' '}
                                      {v.hallNames.length > 0 ? `(${v.hallNames.join(', ')})` : ''}
                                    </p>
                                    <p className="text-slate-700">
                                      Seating: {SEATING_LABEL[v.seatingArrangement]} · Parking:{' '}
                                      {v.parkingCapacity} cars
                                    </p>
                                    <p className="text-slate-700">
                                      Shifts: {SHIFT_LABEL[v.shiftAvailability]}
                                    </p>
                                  </div>

                                  <div className="space-y-1.5">
                                    <p className="font-semibold text-slate-900">
                                      Address & Pricing
                                    </p>
                                    <p className="text-slate-700">{v.address}</p>
                                    {v.landmark && (
                                      <p className="text-slate-500">Landmark: {v.landmark}</p>
                                    )}
                                    <p className="text-slate-700">
                                      Pricing:{' '}
                                      {v.pricingEnabled
                                        ? `From ${formatCurrency(v.startingPrice)} (${v.priceTable.length} rows)`
                                        : 'Custom Quote Only'}
                                    </p>
                                  </div>
                                </div>

                                <VenueMapPreview
                                  lat={v.mapLat}
                                  lng={v.mapLng}
                                  venueName={v.name}
                                  address={`${v.address}, ${v.city}`}
                                />

                                <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                                  <input
                                    type="text"
                                    value={rejectionReasons[v.id] || ''}
                                    onChange={(e) =>
                                      setRejectionReasons((prev) => ({
                                        ...prev,
                                        [v.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Optional rejection reason (e.g., incomplete address or unclear photos)..."
                                    className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                                  />
                                  <button
                                    type="button"
                                    disabled={busyKey === `mod_${v.id}`}
                                    onClick={() =>
                                      handleModerate(
                                        v,
                                        'rejected',
                                        false,
                                        'paused',
                                        rejectionReasons[v.id] ||
                                          'Please update banquet details and resubmit.',
                                      )
                                    }
                                    className="px-4 h-10 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    Reject Registration
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : section === 'listings' ? (
                <div className="space-y-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-slate-900">
                        Manage All Banquets
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        Edit venue specifications, toggle Featured placement on the Customer Home
                        Screen, pause listings, or remove entries.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVenue(null);
                        setEditingPrivateContact(null);
                        setShowCreateForm(true);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] flex items-center gap-1.5 shadow-xs"
                    >
                      <Plus className="w-4 h-4" />
                      Register Banquet
                    </button>
                  </div>

                  {/* Filter Bar */}
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={listingSearch}
                        onChange={(e) => setListingSearch(e.target.value)}
                        placeholder="Search by banquet name, city, area, or owner..."
                        className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                      />
                    </div>
                    <select
                      value={listingStatusFilter}
                      onChange={(e) =>
                        setListingStatusFilter(e.target.value as 'all' | ApprovalStatus)
                      }
                      aria-label="Filter by approval status"
                      className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800"
                    >
                      <option value="all">All Statuses ({allVenues.length})</option>
                      <option value="approved">
                        Approved ({allVenues.filter((v) => v.approvalStatus === 'approved').length})
                      </option>
                      <option value="pending">Pending ({pendingVenues.length})</option>
                      <option value="rejected">Rejected ({rejectedVenues.length})</option>
                    </select>
                  </div>

                  {/* Data Table */}
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                            <th className="py-3.5 px-5">Banquet & Category</th>
                            <th className="py-3.5 px-4">Location</th>
                            <th className="py-3.5 px-4">Capacity & Size</th>
                            <th className="py-3.5 px-4">Approval & Visibility</th>
                            <th className="py-3.5 px-4 text-center">Featured</th>
                            <th className="py-3.5 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {filteredListings.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-50/60">
                              <td className="py-3.5 px-5">
                                <div className="flex items-center gap-3">
                                  <VenueImage
                                    src={v.gallery[0]}
                                    alt={v.name}
                                    className="w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                  />
                                  <div>
                                    <p className="font-semibold text-slate-900">{v.name}</p>
                                    <p className="text-xs text-slate-500">
                                      {CATEGORY_LABEL[v.category]} · Owner: {v.ownerName}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-700">
                                <p className="font-medium text-slate-900">{v.area}</p>
                                <p className="text-slate-500">
                                  {v.city}, {v.country}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-700 font-mono tabular-nums">
                                <p>
                                  {v.minCapacity}–{v.maxCapacity} guests
                                </p>
                                <p className="text-slate-500">
                                  {v.sizeSqFt.toLocaleString()} sq. ft. · {v.hallCount}{' '}
                                  {v.hallCount === 1 ? 'hall' : 'halls'}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-xs">
                                <p
                                  className={`font-semibold capitalize ${
                                    v.approvalStatus === 'approved'
                                      ? 'text-emerald-800'
                                      : v.approvalStatus === 'pending'
                                        ? 'text-amber-700'
                                        : 'text-rose-700'
                                  }`}
                                >
                                  {v.approvalStatus}
                                </p>
                                <p className="text-slate-500 capitalize">
                                  {v.status === 'active' ? 'Live' : 'Paused'}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <button
                                  type="button"
                                  disabled={busyKey === `mod_${v.id}`}
                                  onClick={() =>
                                    handleModerate(v, v.approvalStatus, !v.featured, v.status)
                                  }
                                  title={
                                    v.featured ? 'Remove from Featured' : 'Feature on Home Screen'
                                  }
                                  className={`p-2 rounded-lg border transition-colors ${
                                    v.featured
                                      ? 'border-amber-300 bg-amber-50 text-amber-600'
                                      : 'border-slate-200 text-slate-400 hover:text-slate-700'
                                  }`}
                                >
                                  <Star
                                    className={`w-4 h-4 ${v.featured ? 'fill-amber-500' : ''}`}
                                  />
                                </button>
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  {v.approvalStatus !== 'approved' && (
                                    <button
                                      type="button"
                                      disabled={busyKey === `mod_${v.id}`}
                                      onClick={() =>
                                        handleModerate(v, 'approved', v.featured, 'active')
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454]"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleModerate(
                                        v,
                                        v.approvalStatus,
                                        v.featured,
                                        v.status === 'active' ? 'paused' : 'active',
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                                  >
                                    {v.status === 'active' ? 'Pause' : 'Activate'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onPreviewVenue(v)}
                                    title="Preview listing"
                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleStartEdit(v)}
                                    title="Edit banquet"
                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  {confirmDeleteId === v.id ? (
                                    <button
                                      type="button"
                                      disabled={busyKey === `del_${v.id}`}
                                      onClick={() => void handleDeleteVenue(v)}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
                                    >
                                      Confirm
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(v.id)}
                                      title="Delete banquet"
                                      className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredListings.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                                No banquets match your current filter.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : section === 'users' ? (
                <div className="space-y-5">
                  <div className="flex items-end justify-between">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-slate-900">
                        Registered Users & Venue Owners
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        View signed-in customers and banquet owners and manage their account roles.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadUsers()}
                      className="min-h-[40px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {loadingUsers ? 'Refreshing...' : 'Refresh Directory'}
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                          <th className="py-3.5 px-5">User</th>
                          <th className="py-3.5 px-4">Business / Banquet</th>
                          <th className="py-3.5 px-4">Role</th>
                          <th className="py-3.5 px-4">Listed Halls</th>
                          <th className="py-3.5 px-4">Updated</th>
                          <th className="py-3.5 px-5 text-right">Role Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {usersList.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/60">
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-slate-900">{u.displayName}</p>
                              <p className="text-xs font-mono text-slate-400">
                                {u.id.slice(0, 12)}…
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-700">
                              {u.businessName || '—'}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold capitalize">
                              <span
                                className={
                                  u.role === 'owner' ? 'text-[#8C6A2B]' : 'text-slate-600'
                                }
                              >
                                {u.role === 'owner' ? 'Banquet Owner' : 'Customer'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700">
                              {venueCountByOwner[u.id] || 0}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-500">
                              {new Date(u.updatedAtMs).toLocaleDateString()}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                disabled={busyKey === `user_${u.id}`}
                                onClick={() => void handleRoleToggle(u)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                Switch to {u.role === 'owner' ? 'Customer' : 'Banquet Owner'}
                              </button>
                            </td>
                          </tr>
                        ))}
                        {usersList.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                              No user profiles recorded yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* Bookings & Calendar Section */
                <div className="space-y-5">
                  <div className="flex items-end justify-between">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-slate-900">
                        Bookings & Availability Calendar
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        Confirm customer quotes (automatically locking the date & shift) or manage
                        hall calendars directly.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1">
                      <button
                        type="button"
                        onClick={() => setBookingsSubTab('inquiries')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
                          bookingsSubTab === 'inquiries'
                            ? 'bg-[#14243A] text-[#D5B477]'
                            : 'text-slate-600 hover:text-[#14243A]'
                        }`}
                      >
                        Booking Inquiries ({allInquiries.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingsSubTab('calendar')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
                          bookingsSubTab === 'calendar'
                            ? 'bg-[#14243A] text-[#D5B477]'
                            : 'text-slate-600 hover:text-[#14243A]'
                        }`}
                      >
                        Calendar Override
                      </button>
                    </div>
                  </div>

                  {bookingsSubTab === 'inquiries' ? (
                    <div className="space-y-4">
                      {allInquiries.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                          No booking inquiries have been submitted yet.
                        </div>
                      ) : (
                        allInquiries.map((inq) => {
                          const edit = quoteEdits[inq.id] || {
                            amount: inq.quotedAmount ? String(inq.quotedAmount) : '',
                            notes: inq.ownerNotes || '',
                          };
                          return (
                            <div
                              key={inq.id}
                              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <p className="text-base font-semibold text-slate-900">
                                    {inq.venueName}
                                  </p>
                                  <p className="text-xs text-slate-600 mt-0.5">
                                    {formatShortDate(inq.eventDate)} ·{' '}
                                    {inq.shift === 'day' ? 'Daytime Shift' : 'Night Shift'} ·{' '}
                                    {inq.guestCount} guests · {inq.eventType}
                                  </p>
                                  <p className="text-xs text-slate-500 mt-1">
                                    Client: {inq.customerName} · {inq.customerPhone} ·{' '}
                                    {inq.customerEmail}
                                  </p>
                                  {inq.servicesRequested.length > 0 && (
                                    <p className="text-xs text-slate-600 mt-1">
                                      Requested: {inq.servicesRequested.join(' · ')}
                                    </p>
                                  )}
                                  {inq.message && (
                                    <p className="text-xs text-slate-600 mt-1 italic">
                                      “{inq.message}”
                                    </p>
                                  )}
                                </div>
                                <span
                                  className={`text-xs font-semibold uppercase tracking-wide ${
                                    inq.status === 'confirmed'
                                      ? 'text-emerald-800'
                                      : inq.status === 'pending'
                                        ? 'text-amber-700'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {inq.status}
                                </span>
                              </div>

                              <div className="grid grid-cols-12 gap-3 pt-3 border-t border-slate-100 items-end">
                                <div className="col-span-3">
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Custom Quote (Rs.)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={edit.amount}
                                    onChange={(e) =>
                                      setQuoteEdits((prev) => ({
                                        ...prev,
                                        [inq.id]: { ...edit, amount: e.target.value },
                                      }))
                                    }
                                    placeholder="Optional quote"
                                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                                  />
                                </div>
                                <div className="col-span-5">
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Admin / Owner Notes
                                  </label>
                                  <input
                                    type="text"
                                    value={edit.notes}
                                    onChange={(e) =>
                                      setQuoteEdits((prev) => ({
                                        ...prev,
                                        [inq.id]: { ...edit, notes: e.target.value },
                                      }))
                                    }
                                    placeholder="Catering, fixtures, advance deposit details..."
                                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                                  />
                                </div>
                                <div className="col-span-4 flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={busyKey === `inq_${inq.id}`}
                                    onClick={() => void handleInquiryDecision(inq, 'confirmed')}
                                    className="h-10 px-4 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454] flex items-center gap-1.5 disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Confirm & Lock Slot
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyKey === `inq_${inq.id}`}
                                    onClick={() => void handleInquiryDecision(inq, 'declined')}
                                    className="h-10 px-3.5 rounded-xl border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50 flex items-center gap-1 disabled:opacity-50"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Decline
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    /* Calendar Override */
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <select
                            value={calVenueId}
                            onChange={(e) => setCalVenueId(e.target.value)}
                            aria-label="Select banquet calendar"
                            className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                          >
                            {allVenues.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name} ({v.area})
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={calEventLabel}
                            onChange={(e) => setCalEventLabel(e.target.value)}
                            placeholder="Label for booked slot"
                            className="h-10 px-3.5 rounded-xl border border-slate-300 text-sm w-56"
                          />
                        </div>

                        <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setCalMonth((m) => shiftMonthKey(m, -1))}
                            aria-label="Previous month"
                            className="h-10 w-10 flex items-center justify-center hover:bg-slate-50"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="px-3 text-sm font-semibold tabular-nums">
                            {formatMonthLabel(calMonth)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCalMonth((m) => shiftMonthKey(m, 1))}
                            aria-label="Next month"
                            className="h-10 w-10 flex items-center justify-center hover:bg-slate-50"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {!activeCalVenue ? (
                        <p className="text-sm text-slate-500">
                          No banquets available. Register or seed sample banquets first.
                        </p>
                      ) : (
                        <>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            Click Day or Night buttons on any date to toggle between Available and
                            Booked.
                          </p>
                          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
                            {WEEKDAYS.map((d) => (
                              <div key={d} className="py-1">
                                {d}
                              </div>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-2">
                            {Array.from({ length: calFirstWeekday }).map((_, i) => (
                              <div key={`pad_${i}`} />
                            ))}
                            {Array.from({ length: calDaysInMonth }).map((_, idx) => {
                              const day = idx + 1;
                              const dateStr = `${calYear}-${pad2(calMonthIdx0 + 1)}-${pad2(day)}`;
                              const info = getVenueDaySlots(activeCalVenue, dateStr, allSlots);
                              const canDay = venueSupportsShift(activeCalVenue, 'day');
                              const canNight = venueSupportsShift(activeCalVenue, 'night');

                              return (
                                <div
                                  key={dateStr}
                                  className="border border-slate-200 rounded-xl p-2 bg-slate-50/40 space-y-1.5"
                                >
                                  <div className="text-xs font-mono font-semibold text-slate-800 tabular-nums">
                                    {day}
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    {canDay && (
                                      <button
                                        type="button"
                                        disabled={busyKey === `slot_${dateStr}_day`}
                                        onClick={() =>
                                          void handleToggleSlot(dateStr, 'day', Boolean(info.daySlot))
                                        }
                                        className={`w-full py-1 rounded-md text-[11px] font-medium transition-colors ${
                                          info.daySlot
                                            ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                            : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                                        }`}
                                      >
                                        {info.daySlot ? 'Day: Booked' : 'Day: Open'}
                                      </button>
                                    )}
                                    {canNight && (
                                      <button
                                        type="button"
                                        disabled={busyKey === `slot_${dateStr}_night`}
                                        onClick={() =>
                                          void handleToggleSlot(
                                            dateStr,
                                            'night',
                                            Boolean(info.nightSlot),
                                          )
                                        }
                                        className={`w-full py-1 rounded-md text-[11px] font-medium transition-colors ${
                                          info.nightSlot
                                            ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                            : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                                        }`}
                                      >
                                        {info.nightSlot ? 'Night: Booked' : 'Night: Open'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ----------------------------------------------------------- */}
              {/* 6. SUPPORT MESSAGES INBOX */}
              {/* ----------------------------------------------------------- */}
              {!editingVenue && !showCreateForm && section === 'support' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-2xl font-semibold text-[#14243A]">
                        User Support Messages
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        Review problems reported via the Online Support popup and send replies back
                        to users.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { id: 'all', label: `All (${supportMessages.length})` },
                          {
                            id: 'open',
                            label: `Open (${supportMessages.filter((m) => m.status === 'open').length})`,
                          },
                          {
                            id: 'in_review',
                            label: `In Review (${supportMessages.filter((m) => m.status === 'in_review').length})`,
                          },
                          {
                            id: 'resolved',
                            label: `Resolved (${supportMessages.filter((m) => m.status === 'resolved').length})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSupportFilter(tab.id)}
                          className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                            supportFilter === tab.id
                              ? 'bg-[#14243A] text-[#D5B477]'
                              : 'bg-white border border-[#E7DFD1] text-[#14243A] hover:bg-[#F8F5EF]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => void loadSupportMessages()}
                        className="h-9 px-3.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A] hover:bg-[#F8F5EF]"
                      >
                        Refresh
                      </button>
                    </div>
                  </div>

                  {loadingSupport ? (
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl p-10 text-center text-sm text-slate-500">
                      Loading support messages...
                    </div>
                  ) : filteredSupportMessages.length === 0 ? (
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2">
                      <Headphones className="w-8 h-8 text-[#D5B477] mx-auto" />
                      <h2 className="font-display text-lg font-semibold text-[#14243A]">
                        No support messages in this view
                      </h2>
                      <p className="text-sm text-slate-500">
                        Messages submitted through the main page Support popup will appear here
                        automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredSupportMessages.map((msg) => {
                        const draft = supportDrafts[msg.id] ?? {
                          status: msg.status,
                          reply: msg.adminReply,
                        };
                        return (
                          <div
                            key={msg.id}
                            className="bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-4 shadow-xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg ${
                                      msg.status === 'open'
                                        ? 'bg-[#F6EFE1] text-[#8C6A2B]'
                                        : msg.status === 'in_review'
                                          ? 'bg-sky-50 text-sky-800'
                                          : 'bg-emerald-50 text-emerald-800'
                                    }`}
                                  >
                                    {msg.status === 'open'
                                      ? 'Open'
                                      : msg.status === 'in_review'
                                        ? 'In Review'
                                        : 'Resolved'}
                                  </span>
                                  <span className="text-xs font-medium text-slate-500">
                                    {SUPPORT_CATEGORY_LABELS[msg.category]}
                                  </span>
                                  <span className="text-xs text-slate-400">·</span>
                                  <span className="text-xs font-mono text-slate-500">
                                    {new Date(msg.createdAtMs).toLocaleString()}
                                  </span>
                                </div>
                                <h3 className="font-display text-lg font-semibold text-[#14243A]">
                                  {msg.subject}
                                </h3>
                                <p className="text-xs text-slate-600">
                                  From <strong className="text-[#14243A]">{msg.userName}</strong> (
                                  {msg.userEmail}
                                  {msg.userPhone ? ` · ${msg.userPhone}` : ''})
                                </p>
                              </div>

                              <button
                                type="button"
                                disabled={busyKey === `sup_del_${msg.id}`}
                                onClick={() => void handleDeleteSupport(msg)}
                                className="h-8 px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>

                            <div className="rounded-xl bg-[#F8F5EF] border border-[#EAE2D3] p-3.5 text-sm text-[#14243A] leading-relaxed whitespace-pre-wrap">
                              {msg.message}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                              <div className="lg:col-span-8">
                                <label className="block text-xs font-semibold text-[#14243A] mb-1">
                                  Admin Reply (visible to user in Online Support)
                                </label>
                                <textarea
                                  rows={2}
                                  maxLength={1000}
                                  value={draft.reply}
                                  onChange={(e) =>
                                    setSupportDrafts((prev) => ({
                                      ...prev,
                                      [msg.id]: { ...draft, reply: e.target.value },
                                    }))
                                  }
                                  placeholder="Write a helpful response to resolve the user's issue..."
                                  className="w-full p-2.5 rounded-xl border border-[#DFD6C5] bg-white text-sm text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                                />
                              </div>
                              <div className="lg:col-span-4 flex flex-col justify-between gap-2">
                                <div>
                                  <label className="block text-xs font-semibold text-[#14243A] mb-1">
                                    Ticket Status
                                  </label>
                                  <select
                                    value={draft.status}
                                    onChange={(e) =>
                                      setSupportDrafts((prev) => ({
                                        ...prev,
                                        [msg.id]: {
                                          ...draft,
                                          status: e.target.value as SupportStatus,
                                        },
                                      }))
                                    }
                                    className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-sm text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                                  >
                                    <option value="open">Open</option>
                                    <option value="in_review">In Review</option>
                                    <option value="resolved">Resolved</option>
                                  </select>
                                </div>
                                <button
                                  type="button"
                                  disabled={busyKey === `sup_${msg.id}`}
                                  onClick={() => void handleSaveSupportReply(msg)}
                                  className="w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shadow-xs"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  {busyKey === `sup_${msg.id}`
                                    ? 'Saving...'
                                    : 'Save Reply & Status'}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </main>
          </>
        )}
      </div>
    </>
  );
}
