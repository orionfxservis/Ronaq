import React, { useEffect, useMemo, useState } from 'react';
import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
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
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Image as ImageIcon,
  Inbox,
  Laptop,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ActivityLogEntry,
  ApprovalStatus,
  AvailabilitySlot,
  BookingInquiry,
  FundaEntry,
  InquiryStatus,
  PromoBanner,
  SupportMessage,
  SupportStatus,
  UserProfile,
  Venue,
  VenuePrivateContact,
} from '../types';
import { CATEGORY_LABEL, SEATING_LABEL, SHIFT_LABEL } from '../data/showcase';
import {
  formatCurrency,
  formatShortDate,
  getMonthlyChartSeries,
} from '../lib/dateUtils';
import {
  adminModerateVenue,
  deleteSupportMessage,
  deleteVenue,
  fetchActivityLogs,
  fetchAllBanners,
  fetchAllFundEntries,
  fetchAllSupportMessages,
  fetchAllUsers,
  fetchVenuePrivateContact,
  seedSampleVenuesToFirestore,
  updateSupportMessageAdmin,
  updateUserRole,
  updateVenue,
  VenueFormInput,
} from '../lib/firestoreService';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, FIREBASE_PROJECT_ID } from '../lib/firebase';
import { VenueMapPreview } from './MapLocationPicker';
import { VenueForm } from './VenueForm';
import { VenueImage } from './VenueImage';
import { SUPPORT_CATEGORY_LABELS } from './SupportModal';
import { ManageBannersSection } from './ManageBannersSection';
import { ManageFundaSection } from './ManageFundaSection';
import { AdminAvailabilityCalendar } from './AdminAvailabilityCalendar';
import {
  ActivityLogsSection,
  CategoriesSection,
  ComplaintsSection,
  GeneralSettingsSection,
  NotificationsCenterSection,
  PaymentsSection,
  RefundsSection,
  RevenueReportsSection,
  ReviewsSection,
  RolesPermissionsSection,
  TermsPoliciesSection,
  VerificationSection,
} from './AdminExtraSections';

export type AdminSection =
  | 'overview'
  | 'approvals'
  | 'bookings'
  | 'listings'
  | 'calendar'
  | 'funda'
  | 'payments'
  | 'refunds'
  | 'revenue'
  | 'banners'
  | 'categories'
  | 'users'
  | 'reviews'
  | 'verification'
  | 'notifications'
  | 'support'
  | 'complaints'
  | 'roles'
  | 'policies'
  | 'settings'
  | 'logs';

interface AdminPanelProps {
  user: User | null;
  isAdmin: boolean;
  allVenues: Venue[];
  allSlots: AvailabilitySlot[];
  allInquiries: BookingInquiry[];
  initialSection?: AdminSection;
  activeSection?: AdminSection;
  onSectionChange?: (section: AdminSection) => void;
  onSupportMessagesChange?: (messages: SupportMessage[]) => void;
  onSignIn: () => Promise<void>;
  onRefreshData: () => Promise<void>;
  onPreviewVenue: (venue: Venue) => void;
  onNavigateCustomer?: () => void;
  onNavigateOwner?: () => void;
}

export function AdminPanel({
  user,
  isAdmin,
  allVenues,
  allSlots,
  allInquiries,
  initialSection = 'overview',
  activeSection,
  onSectionChange,
  onSupportMessagesChange,
  onSignIn,
  onRefreshData,
  onPreviewVenue,
  onNavigateCustomer,
  onNavigateOwner,
}: AdminPanelProps) {
  const [internalSection, setInternalSection] = useState<AdminSection>(
    activeSection ?? initialSection,
  );
  const section = activeSection ?? internalSection;
  const setSection = (next: AdminSection) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };

  useEffect(() => {
    if (activeSection) {
      setInternalSection(activeSection);
    } else {
      setInternalSection(initialSection);
    }
  }, [activeSection, initialSection]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [loadingSupport, setLoadingSupport] = useState(false);
  const [supportFilter, setSupportFilter] = useState<'all' | SupportStatus>('all');
  const [supportDrafts, setSupportDrafts] = useState<
    Record<string, { status: SupportStatus; reply: string }>
  >({});
  const [bannersList, setBannersList] = useState<PromoBanner[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(false);
  const [fundEntries, setFundEntries] = useState<FundaEntry[]>([]);
  const [loadingFunda, setLoadingFunda] = useState(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Venue editing state (registration is performed strictly on the mobile app)
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [editingPrivateContact, setEditingPrivateContact] = useState<VenuePrivateContact | null>(
    null,
  );

  // Approvals inspection state
  const [expandedApprovalId, setExpandedApprovalId] = useState<string | null>(null);
  const [privateContactCache, setPrivateContactCache] = useState<
    Record<string, VenuePrivateContact | null>
  >({});
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'approved' | 'rejected'>(
    'pending',
  );

  // Listings filter & delete confirm
  const [listingSearch, setListingSearch] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Booking monitor state (read-only monitoring — owners confirm on mobile)
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [adminLoginEmail, setAdminLoginEmail] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminAuthBusy, setAdminAuthBusy] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState<{
    code?: string;
    message: string;
    unauthorizedDomain?: string;
  } | null>(null);
  const [adminAuthNotice, setAdminAuthNotice] = useState('');

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4500);
  };

  const handleAdminPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = adminLoginEmail.trim();
    const password = adminLoginPassword;
    if (!email || !password) {
      setAdminAuthError({ message: 'Please enter both your Admin Login ID (email) and password.' });
      setAdminAuthNotice('');
      return;
    }
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      setAdminLoginPassword('');
      if (!cred.user.emailVerified) {
        setAdminAuthNotice(
          'Signed in. Please verify your admin email address to unlock the Admin Panel.',
        );
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code || '') : '';
      if (code === 'auth/operation-not-allowed') {
        setAdminAuthError({
          code,
          message: `Email/Password sign-in is not enabled yet for Firebase project "${FIREBASE_PROJECT_ID}". Enable it under Firebase Console → Authentication → Sign-in method → Email/Password.`,
        });
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email'
      ) {
        setAdminAuthError({
          code,
          message: 'Invalid Login ID or password. Please check your credentials and try again.',
        });
      } else if (code === 'auth/too-many-requests') {
        setAdminAuthError({
          code,
          message: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
        });
      } else if (code === 'auth/unauthorized-domain') {
        const hostname = window.location.hostname;
        setAdminAuthError({
          code,
          unauthorizedDomain: hostname,
          message: `This domain (${hostname}) is not authorized in Firebase Authentication for project "${FIREBASE_PROJECT_ID}".`,
        });
      } else if (code === 'auth/network-request-failed') {
        setAdminAuthError({
          code,
          message: 'Network error during sign-in. Please check your connection and try again.',
        });
      } else {
        setAdminAuthError({
          code,
          message: err instanceof Error ? err.message : 'Admin sign-in could not be completed.',
        });
      }
    } finally {
      setAdminAuthBusy(false);
    }
  };

  const handleAdminResetPassword = async () => {
    const email = adminLoginEmail.trim();
    if (!email) {
      setAdminAuthError({
        message: 'Enter your Admin Login ID (email) above first, then click Forgot password.',
      });
      setAdminAuthNotice('');
      return;
    }
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice('');
    try {
      await sendPasswordResetEmail(auth, email);
      setAdminAuthNotice(`If an account exists for ${email}, a password reset link has been sent.`);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code || '') : '';
      if (code === 'auth/invalid-email') {
        setAdminAuthError({ code, message: 'Please enter a valid email address.' });
      } else if (code === 'auth/operation-not-allowed') {
        setAdminAuthError({
          code,
          message:
            'Email/Password sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.',
        });
      } else {
        setAdminAuthError({
          code,
          message: 'Could not send password reset email. Please try again.',
        });
      }
    } finally {
      setAdminAuthBusy(false);
    }
  };

  const handleSendAdminVerification = async () => {
    if (!user) return;
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice('');
    try {
      await sendEmailVerification(user);
      setAdminAuthNotice(
        `Verification link sent to ${user.email}. Check your inbox, click the link, then click "I've Verified — Refresh".`,
      );
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code || '') : '';
      if (code === 'auth/too-many-requests') {
        setAdminAuthError({
          code,
          message:
            'Verification email was already sent recently. Please check your inbox or wait a moment.',
        });
      } else {
        setAdminAuthError({
          code,
          message: 'Could not send verification email right now. Please try again.',
        });
      }
    } finally {
      setAdminAuthBusy(false);
    }
  };

  const handleRefreshAdminVerification = async () => {
    if (!user) return;
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice('');
    try {
      await user.reload();
      await user.getIdToken(true);
      if (user.emailVerified) {
        window.location.reload();
      } else {
        setAdminAuthNotice(
          'Your email is not verified yet. Please click the verification link in your inbox and try again.',
        );
      }
    } catch {
      setAdminAuthError({
        message: 'Could not refresh verification status. Please sign out and sign in again.',
      });
    } finally {
      setAdminAuthBusy(false);
    }
  };

  const handleAdminSignOutAndSwitch = async () => {
    setAdminAuthError(null);
    setAdminAuthNotice('');
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
  };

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
      onSupportMessagesChange?.(list);
    } catch {
      // handled silently
    } finally {
      setLoadingSupport(false);
    }
  };

  const loadBanners = async () => {
    if (!user || !isAdmin) return;
    setLoadingBanners(true);
    try {
      const list = await fetchAllBanners();
      setBannersList(list);
    } catch {
      // handled silently
    } finally {
      setLoadingBanners(false);
    }
  };

  const loadFunda = async () => {
    if (!user || !isAdmin) return;
    setLoadingFunda(true);
    try {
      const list = await fetchAllFundEntries();
      setFundEntries(list);
    } catch {
      // handled silently
    } finally {
      setLoadingFunda(false);
    }
  };

  const loadActivityLogs = async () => {
    if (!user || !isAdmin) return;
    setLoadingLogs(true);
    try {
      const list = await fetchActivityLogs(150);
      setActivityLogs(list);
    } catch {
      // handled silently
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin) {
      void loadUsers();
      void loadSupportMessages();
      void loadBanners();
      void loadFunda();
      void loadActivityLogs();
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
  const approvedVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === 'approved'),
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
  const activeBannersCount = useMemo(
    () => bannersList.filter((b) => b.active).length,
    [bannersList],
  );
  const fundaBalance = useMemo(() => {
    let collected = 0;
    let outflow = 0;
    for (const item of fundEntries) {
      if (item.status !== 'paid') continue;
      if (item.direction === 'inflow') collected += item.amount;
      else outflow += item.amount;
    }
    return { collected, outflow, net: collected - outflow };
  }, [fundEntries]);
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
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveVenue = async (input: VenueFormInput) => {
    if (!user || !editingVenue) return;
    await updateVenue(editingVenue.id, editingVenue.ownerId, input);
    showToast('ok', `Updated "${input.name}".`);
    setEditingVenue(null);
    setEditingPrivateContact(null);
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

  const bookingCounts = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let declinedOrCancelled = 0;
    for (const inq of allInquiries) {
      if (inq.status === 'pending') pending += 1;
      else if (inq.status === 'confirmed') confirmed += 1;
      else declinedOrCancelled += 1;
    }
    return {
      total: allInquiries.length,
      pending,
      confirmed,
      closed: declinedOrCancelled,
    };
  }, [allInquiries]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return [...allInquiries]
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .filter((inq) => {
        if (bookingStatusFilter !== 'all' && inq.status !== bookingStatusFilter) return false;
        if (!q) return true;
        return (
          inq.venueName.toLowerCase().includes(q) ||
          inq.customerName.toLowerCase().includes(q) ||
          inq.customerPhone.toLowerCase().includes(q) ||
          inq.customerEmail.toLowerCase().includes(q) ||
          inq.eventType.toLowerCase().includes(q)
        );
      });
  }, [allInquiries, bookingSearch, bookingStatusFilter]);

  const totalAlertsCount = pendingVenues.length + pendingInquiries.length + openSupportCount;
  const complaintsCount = supportMessages.filter(
    (m) =>
      m.status !== 'resolved' &&
      (m.category === 'booking_issue' || m.category === 'pricing_payment' || m.category === 'other'),
  ).length;

  const navGroups: {
    heading: string;
    items: {
      id: AdminSection;
      label: string;
      icon: typeof LayoutDashboard;
      badge?: number;
      badgeText?: string;
    }[];
  }[] = [
    {
      heading: 'MAIN',
      items: [
        { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
        {
          id: 'approvals',
          label: 'Banquet Registration',
          icon: Clock,
          badge: pendingVenues.length > 0 ? pendingVenues.length : undefined,
          badgeText: pendingVenues.length > 0 ? `Pending ${pendingVenues.length}` : 'Pending',
        },
        {
          id: 'bookings',
          label: 'Bookings',
          icon: Inbox,
          badge: pendingInquiries.length > 0 ? pendingInquiries.length : undefined,
        },
        {
          id: 'listings',
          label: 'All Banquets',
          icon: Building2,
          badge: allVenues.length || undefined,
        },
        { id: 'calendar', label: 'Availability Calendar', icon: Calendar },
      ],
    },
    {
      heading: 'FINANCIAL MANAGEMENT',
      items: [
        {
          id: 'funda',
          label: 'Manage Funds',
          icon: Wallet,
          badge: fundEntries.length > 0 ? fundEntries.length : undefined,
        },
        { id: 'payments', label: 'Payments & Transactions', icon: CreditCard },
        { id: 'refunds', label: 'Refunds & Cancellations', icon: RotateCcw },
        { id: 'revenue', label: 'Revenue & Reports', icon: BarChart3 },
      ],
    },
    {
      heading: 'PLATFORM MANAGEMENT',
      items: [
        {
          id: 'banners',
          label: 'Manage Banners',
          icon: ImageIcon,
          badge: activeBannersCount > 0 ? activeBannersCount : undefined,
        },
        { id: 'categories', label: 'Banquet Categories', icon: Tag },
        {
          id: 'users',
          label: 'Users & Owners',
          icon: Users,
          badge: usersList.length || undefined,
        },
        { id: 'reviews', label: 'Reviews & Ratings', icon: Star },
        { id: 'verification', label: 'Verification Management', icon: UserCheck },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          badge: totalAlertsCount > 0 ? totalAlertsCount : undefined,
        },
      ],
    },
    {
      heading: 'COMMUNICATION',
      items: [
        {
          id: 'support',
          label: 'Support Messages',
          icon: Headphones,
          badge: openSupportCount > 0 ? openSupportCount : undefined,
        },
        {
          id: 'complaints',
          label: 'Complaints & Disputes',
          icon: AlertTriangle,
          badge: complaintsCount > 0 ? complaintsCount : undefined,
        },
      ],
    },
    {
      heading: 'SYSTEM SETTINGS',
      items: [
        { id: 'roles', label: 'Admin Roles & Permissions', icon: ShieldCheck },
        { id: 'policies', label: 'Terms & Policies', icon: FileText },
        { id: 'settings', label: 'General Settings', icon: Settings },
        { id: 'logs', label: 'Activity Logs', icon: Activity },
      ],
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
            Managing Banquet Registration, Funda ledger, Banners, and the Dashboard requires a
            laptop or desktop screen (1024px or wider).
          </p>
        </div>
        {(onNavigateOwner || onNavigateCustomer) && (
          <div className="flex flex-col gap-2.5 pt-2">
            {onNavigateOwner && (
              <button
                type="button"
                onClick={onNavigateOwner}
                className="min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors"
              >
                Open Banquet Owner Panel
              </button>
            )}
            {onNavigateCustomer && (
              <button
                type="button"
                onClick={onNavigateCustomer}
                className="min-h-[44px] w-full rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-sm font-medium hover:bg-[#F8F5EF] transition-colors"
              >
                Return to Mobile App
              </button>
            )}
          </div>
        )}
      </div>

      {/* Desktop / Laptop Admin Console (>= 1024px) */}
      <div className="hidden lg:flex h-[calc(100vh-64px)] overflow-hidden bg-[#F8F5EF]">
        {!user ? (
          <div className="flex-1 flex items-center justify-center p-10">
            <div className="max-w-md w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 space-y-5 shadow-xs">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#07152B] border-2 border-[#D5B477]/70 mx-auto shadow-md">
                  <img
                    src="./assets/images/ronaq-logo.jpg"
                    alt="Ronaq (رونق) Logo"
                    className="w-full h-full object-cover"
                  />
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
                    Sign in with your administrator Login ID and password to manage listings,
                    approvals, users, and bookings.
                  </p>
                </div>
              </div>
              {adminAuthError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 space-y-1.5"
                >
                  <p className="font-semibold">{adminAuthError.message}</p>
                  {adminAuthError.unauthorizedDomain && (
                    <p className="text-[11px] text-rose-800 break-all">
                      Firebase Console → Authentication → Settings → Authorized domains:{' '}
                      <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-rose-200">
                        {adminAuthError.unauthorizedDomain}
                      </code>
                    </p>
                  )}
                </div>
              )}
              {adminAuthNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 font-medium"
                >
                  {adminAuthNotice}
                </div>
              )}
              <form onSubmit={handleAdminPasswordLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-semibold text-[#14243A]"
                  >
                    Login ID (Email)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-login-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      value={adminLoginEmail}
                      onChange={(e) => setAdminLoginEmail(e.target.value)}
                      placeholder={BOOTSTRAPPED_ADMIN_EMAIL}
                      className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2] text-sm text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477] focus:border-[#14243A]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-login-password"
                      className="block text-xs font-semibold text-[#14243A]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={handleAdminResetPassword}
                      disabled={adminAuthBusy}
                      className="text-[11px] font-semibold text-[#8C6A2B] hover:text-[#14243A] hover:underline disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-login-password"
                      name="password"
                      type={showAdminPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={adminLoginPassword}
                      onChange={(e) => setAdminLoginPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2] text-sm text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477] focus:border-[#14243A]"
                    />
                    <button
                      type="button"
                      aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowAdminPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#14243A] rounded-md"
                    >
                      {showAdminPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={adminAuthBusy}
                  className="min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {adminAuthBusy ? 'Signing in...' : 'Sign In to Admin Panel'}
                </button>
              </form>
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="flex-1 flex items-center justify-center p-10">
            <div className="max-w-md w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 text-center space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#F6EFE1] text-[#8C6A2B] mx-auto flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              {user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
              !user.emailVerified ? (
                <>
                  <h1 className="font-display text-2xl font-semibold text-[#14243A]">
                    Verify Your Admin Email
                  </h1>
                  <p className="text-sm text-slate-600">
                    Signed in as <span className="font-medium text-[#14243A]">{user.email}</span>.
                    For security, verify your email address once before accessing the Admin Panel.
                  </p>
                  {adminAuthError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 font-medium text-left"
                    >
                      {adminAuthError.message}
                    </div>
                  )}
                  {adminAuthNotice && (
                    <div
                      role="status"
                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 font-medium text-left"
                    >
                      {adminAuthNotice}
                    </div>
                  )}
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleSendAdminVerification}
                      disabled={adminAuthBusy}
                      className="min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors disabled:opacity-60"
                    >
                      {adminAuthBusy ? 'Please wait...' : 'Send Verification Email'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRefreshAdminVerification}
                      disabled={adminAuthBusy}
                      className="min-h-[44px] w-full rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors disabled:opacity-60"
                    >
                      I&apos;ve Verified — Refresh Access
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminSignOutAndSwitch}
                      className="min-h-[40px] w-full rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] inline-flex items-center justify-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="font-display text-2xl font-semibold text-[#14243A]">
                    Administrator Permission Required
                  </h1>
                  <p className="text-sm text-slate-600">
                    Signed in as <span className="font-medium text-[#14243A]">{user.email}</span>.
                    This laptop console is restricted to verified Ronaq (رونق) administrators.
                    Please sign out and log in with your admin Login ID and password.
                  </p>
                  <button
                    type="button"
                    onClick={handleAdminSignOutAndSwitch}
                    className="min-h-[44px] w-full rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out &amp; Use Admin Login
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Fixed Left Sidebar */}
            <aside className="w-64 shrink-0 h-full bg-white border-r border-[#E7DFD1] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#F0EAE0] shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C6A2B]">
                  Laptop Console
                </p>
                <h2 className="font-display text-xl font-semibold text-[#14243A] mt-0.5">
                  Admin Panel
                </h2>
                <p className="text-[11px] font-medium text-slate-600 mt-1">Administrator Account</p>
                <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
              </div>

              <nav className="p-3 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain">
                {navGroups.map((group) => (
                  <div key={group.heading} className="space-y-0.5">
                    <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.heading}
                    </p>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id && !editingVenue;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSection(item.id);
                            setEditingVenue(null);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors text-left ${
                            active
                              ? 'bg-[#14243A] text-[#D5B477]'
                              : 'text-[#14243A]/80 hover:bg-[#F8F5EF]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badgeText ? (
                            <span
                              className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                                active
                                  ? 'bg-[#D5B477]/20 text-[#D5B477]'
                                  : pendingVenues.length > 0
                                    ? 'bg-[#F6EFE1] text-[#8C6A2B]'
                                    : 'bg-[#F8F5EF] text-slate-500'
                              }`}
                            >
                              {item.badgeText}
                            </span>
                          ) : (
                            item.badge !== undefined && (
                              <span
                                className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                                  active
                                    ? 'bg-[#D5B477]/20 text-[#D5B477]'
                                    : 'bg-[#F8F5EF] text-slate-600'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="p-4 border-t border-[#F0EAE0] space-y-2.5">
                <p className="text-[11px] leading-snug text-slate-500 px-1">
                  New banquets are registered via the mobile app. Review &amp; approve submissions
                  here.
                </p>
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
            <main className="flex-1 min-w-0 h-full overflow-y-auto overscroll-contain p-8 space-y-6">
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

              {/* Edit Venue Form (registration is mobile-only) */}
              {editingVenue ? (
                <div className="max-w-4xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="font-display text-2xl font-semibold text-slate-900">
                        Edit Banquet: {editingVenue.name}
                      </h1>
                      <p className="text-sm text-slate-600">
                        Update existing listing details. New banquet registrations are submitted
                        only through the mobile app.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVenue(null);
                        setEditingPrivateContact(null);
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
                    submitLabel="Save Banquet Changes"
                    onSubmit={handleSaveVenue}
                    onCancel={() => {
                      setEditingVenue(null);
                      setEditingPrivateContact(null);
                    }}
                  />
                </div>
              ) : section === 'overview' ? (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-3xl font-semibold text-slate-900">
                      Dashboard
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Manage Banquet Registration, Funda ledger, Mobile Banners, and live
                      booking performance.
                    </p>
                  </div>

                  {/* Four Separate Compact KPI Cards (~25% shorter) */}
                  <div className="grid grid-cols-4 gap-4">
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                      <p className="text-xs leading-tight text-slate-500">Registered Banquets</p>
                      <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-[#8C6A2B]">
                        {allVenues.length}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-tight text-slate-500 truncate">
                        {approvedLiveVenues.length} live · {pendingVenues.length} pending
                      </p>
                    </div>
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                      <p className="text-xs leading-tight text-slate-500">Active Banners</p>
                      <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-[#14243A]">
                        {activeBannersCount}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-tight text-slate-500 truncate">
                        {bannersList.length} total banners
                      </p>
                    </div>
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                      <p className="text-xs leading-tight text-slate-500">Funds</p>
                      <p className="mt-0.5 text-xl leading-tight font-bold font-mono tabular-nums text-emerald-700 truncate">
                        {formatCurrency(fundaBalance.net)}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-tight text-slate-500 truncate">
                        {formatCurrency(fundaBalance.collected)} collected
                      </p>
                    </div>
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                      <p className="text-xs leading-tight text-slate-500">Booking Requests</p>
                      <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-slate-900">
                        {pendingInquiries.length}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-tight text-slate-500 truncate">
                        {allInquiries.length} total inquiries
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
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <h1 className="font-display text-3xl font-semibold text-[#14243A]">
                          Banquet Registration
                        </h1>
                        <p className="text-sm text-slate-600 mt-1">
                          Review every Banquet &amp; Shade Hall registration submitted from the
                          mobile app. Once approved, listings appear live on the mobile app.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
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
                            onClick={() => setApprovalFilter('approved')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                              approvalFilter === 'approved'
                                ? 'bg-[#14243A] text-[#D5B477]'
                                : 'text-slate-600 hover:text-[#14243A]'
                            }`}
                          >
                            Approved ({approvedVenues.length})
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
                    </div>

                    {(() => {
                      const registrationRows =
                        approvalFilter === 'pending'
                          ? pendingVenues
                          : approvalFilter === 'approved'
                            ? approvedVenues
                            : rejectedVenues;

                      if (registrationRows.length === 0) {
                        return (
                          <div className="bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2">
                            <CheckCircle2 className="w-8 h-8 text-[#8C6A2B] mx-auto" />
                            <p className="text-base font-semibold text-slate-900">
                              No {approvalFilter} banquet registrations
                            </p>
                            <p className="text-sm text-slate-500">
                              When owners submit a Banquet or Shade Hall registration from the
                              mobile app, all details appear in this table for admin review and
                              approval.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                  <th className="py-3 px-4">Banquet / Shade Hall</th>
                                  <th className="py-3 px-4">Owner &amp; Manager</th>
                                  <th className="py-3 px-4">Location</th>
                                  <th className="py-3 px-4">Capacity &amp; Size</th>
                                  <th className="py-3 px-4">Shifts &amp; Pricing</th>
                                  <th className="py-3 px-4">Status</th>
                                  <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-xs">
                                {registrationRows.map((v) => {
                                  const isExpanded = expandedApprovalId === v.id;
                                  const priv = privateContactCache[v.id];
                                  return (
                                    <React.Fragment key={v.id}>
                                      <tr
                                        className={`align-top transition-colors ${
                                          isExpanded ? 'bg-[#FAF7F2]/70' : 'hover:bg-slate-50/70'
                                        }`}
                                      >
                                        <td className="py-3.5 px-4 min-w-[230px]">
                                          <div className="flex items-start gap-3">
                                            <VenueImage
                                              src={v.gallery[0]}
                                              alt={v.name}
                                              className="w-16 h-12 rounded-lg object-cover shrink-0 border border-[#E7DFD1]"
                                            />
                                            <div className="min-w-0">
                                              <p className="text-sm font-semibold text-[#14243A] leading-snug">
                                                {v.name}
                                              </p>
                                              <p className="text-[11px] text-slate-600 mt-0.5">
                                                {CATEGORY_LABEL[v.category]}
                                              </p>
                                              <p className="text-[11px] text-slate-500 mt-0.5">
                                                {v.hallCount} {v.hallCount === 1 ? 'hall' : 'halls'}
                                                {v.establishedYear > 0
                                                  ? ` · Est. ${v.establishedYear}`
                                                  : ''}
                                                {` · ${v.gallery.length} ${v.gallery.length === 1 ? 'photo' : 'photos'}`}
                                              </p>
                                            </div>
                                          </div>
                                        </td>

                                        <td className="py-3.5 px-4 min-w-[170px]">
                                          <p className="font-semibold text-slate-900">
                                            {v.ownerName || '—'}
                                          </p>
                                          <p className="text-[11px] text-slate-600 mt-0.5">
                                            Mgr: {v.managerName || '—'}
                                          </p>
                                          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                                            Desk: {v.banquetPhone || '—'}
                                          </p>
                                        </td>

                                        <td className="py-3.5 px-4 min-w-[170px]">
                                          <p className="font-medium text-slate-900">
                                            {v.area}, {v.city}
                                          </p>
                                          <p className="text-[11px] text-slate-500 mt-0.5">
                                            {v.country}
                                          </p>
                                          {v.landmark && (
                                            <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[180px]">
                                              Near {v.landmark}
                                            </p>
                                          )}
                                        </td>

                                        <td className="py-3.5 px-4 min-w-[155px]">
                                          <p className="font-mono font-semibold text-slate-900 tabular-nums">
                                            {v.minCapacity}–{v.maxCapacity} guests
                                          </p>
                                          <p className="text-[11px] text-slate-600 mt-0.5">
                                            {v.sizeSqFt.toLocaleString()} sq. ft.
                                          </p>
                                          <p className="text-[11px] text-slate-500 mt-0.5">
                                            {SEATING_LABEL[v.seatingArrangement]} ·{' '}
                                            {v.parkingCapacity} parking
                                          </p>
                                        </td>

                                        <td className="py-3.5 px-4 min-w-[145px]">
                                          <p className="font-medium text-slate-900">
                                            {SHIFT_LABEL[v.shiftAvailability]}
                                          </p>
                                          <p className="text-[11px] text-slate-600 mt-0.5">
                                            {v.pricingEnabled
                                              ? `From ${formatCurrency(v.startingPrice)}`
                                              : 'Custom Quote'}
                                          </p>
                                          {v.pricingEnabled && v.priceTable.length > 0 && (
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                              {v.priceTable.length} price rows
                                            </p>
                                          )}
                                        </td>

                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                          {v.approvalStatus === 'approved' ? (
                                            <div className="space-y-1">
                                              <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                  v.status === 'active'
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                                }`}
                                              >
                                                {v.status === 'active'
                                                  ? 'Live on Mobile App'
                                                  : 'Approved · Paused'}
                                              </span>
                                              {v.featured && (
                                                <p className="text-[10px] font-semibold text-[#8C6A2B]">
                                                  Featured Listing
                                                </p>
                                              )}
                                            </div>
                                          ) : v.approvalStatus === 'rejected' ? (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                              Rejected
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                              Pending Review
                                            </span>
                                          )}
                                        </td>

                                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                          <div className="inline-flex items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => void handleInspectApproval(v.id)}
                                              className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                                                isExpanded
                                                  ? 'border-[#14243A] bg-[#14243A] text-[#D5B477]'
                                                  : 'border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF]'
                                              }`}
                                            >
                                              {isExpanded ? 'Hide Details' : 'Check Details'}
                                            </button>
                                            {v.approvalStatus !== 'approved' && (
                                              <button
                                                type="button"
                                                disabled={busyKey === `mod_${v.id}`}
                                                onClick={() =>
                                                  handleModerate(v, 'approved', false, 'active')
                                                }
                                                className="px-3 py-1.5 rounded-lg bg-[#D5B477] text-[#14243A] text-[11px] font-bold hover:bg-[#C4A05D] disabled:opacity-50"
                                              >
                                                Approve
                                              </button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>

                                      {isExpanded && (
                                        <tr className="bg-[#FAF7F2]">
                                          <td colSpan={7} className="p-5 border-t border-[#E7DFD1]">
                                            <div className="space-y-5">
                                              {v.rejectionReason && (
                                                <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                                                  <span className="font-semibold">
                                                    Rejection note:
                                                  </span>{' '}
                                                  {v.rejectionReason}
                                                </div>
                                              )}

                                              {/* Mirror of all 4 Mobile Registration Form sections */}
                                              <div className="grid grid-cols-3 gap-4">
                                                {/* Section A */}
                                                <div className="bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2">
                                                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                    1. Basic &amp; Contact Details
                                                  </p>
                                                  <dl className="space-y-1 text-xs">
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Banquet Desk</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.banquetPhone || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Alt Phone</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.altPhone || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Owner Name</dt>
                                                      <dd className="text-slate-900 font-medium">
                                                        {v.ownerName || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Owner Mobile</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {priv === undefined
                                                          ? 'Loading...'
                                                          : priv?.ownerMobile || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Owner Email</dt>
                                                      <dd className="text-slate-900 truncate max-w-[170px]">
                                                        {priv === undefined
                                                          ? 'Loading...'
                                                          : priv?.ownerEmail || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Manager Name</dt>
                                                      <dd className="text-slate-900 font-medium">
                                                        {v.managerName || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">
                                                        Manager Mobile
                                                      </dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {priv === undefined
                                                          ? 'Loading...'
                                                          : priv?.managerMobile || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Est. Year</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.establishedYear > 0
                                                          ? v.establishedYear
                                                          : '—'}
                                                      </dd>
                                                    </div>
                                                    {(v.website || v.facebookUrl || v.instagramUrl) && (
                                                      <div className="pt-1.5 border-t border-slate-100 flex flex-wrap gap-2 text-[11px]">
                                                        {v.website && (
                                                          <a
                                                            href={v.website}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-[#8C6A2B] underline"
                                                          >
                                                            Website
                                                          </a>
                                                        )}
                                                        {v.facebookUrl && (
                                                          <a
                                                            href={v.facebookUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-[#8C6A2B] underline"
                                                          >
                                                            Facebook
                                                          </a>
                                                        )}
                                                        {v.instagramUrl && (
                                                          <a
                                                            href={v.instagramUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-[#8C6A2B] underline"
                                                          >
                                                            Instagram
                                                          </a>
                                                        )}
                                                      </div>
                                                    )}
                                                  </dl>
                                                </div>

                                                {/* Section B */}
                                                <div className="bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2">
                                                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                    2. Location &amp; Address
                                                  </p>
                                                  <dl className="space-y-1 text-xs">
                                                    <div>
                                                      <dt className="text-slate-500">Full Address</dt>
                                                      <dd className="text-slate-900 mt-0.5 leading-relaxed">
                                                        {v.address || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Area / Town</dt>
                                                      <dd className="text-slate-900">{v.area || '—'}</dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">
                                                        City / Country
                                                      </dt>
                                                      <dd className="text-slate-900">
                                                        {v.city}, {v.country}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Landmark</dt>
                                                      <dd className="text-slate-900">
                                                        {v.landmark || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Postal Code</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.postalCode || '—'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Coordinates</dt>
                                                      <dd className="font-mono text-slate-900 text-[11px]">
                                                        {v.mapLat.toFixed(4)}, {v.mapLng.toFixed(4)}
                                                      </dd>
                                                    </div>
                                                  </dl>
                                                </div>

                                                {/* Section C */}
                                                <div className="bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2">
                                                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                    3. Capacity, Halls &amp; Size
                                                  </p>
                                                  <dl className="space-y-1 text-xs">
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Covered Area</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.sizeSqFt.toLocaleString()} sq. ft.
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">
                                                        Guest Capacity
                                                      </dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.minCapacity}–{v.maxCapacity} guests
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">
                                                        Halls ({v.hallCount})
                                                      </dt>
                                                      <dd className="text-slate-900 text-right max-w-[170px]">
                                                        {v.hallNames.length > 0
                                                          ? v.hallNames.join(', ')
                                                          : 'Main Hall'}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Seating</dt>
                                                      <dd className="text-slate-900">
                                                        {SEATING_LABEL[v.seatingArrangement]}
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Parking</dt>
                                                      <dd className="font-mono text-slate-900">
                                                        {v.parkingCapacity} cars
                                                      </dd>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                      <dt className="text-slate-500">Shifts</dt>
                                                      <dd className="text-slate-900">
                                                        {SHIFT_LABEL[v.shiftAvailability]}
                                                      </dd>
                                                    </div>
                                                  </dl>
                                                  {v.description && (
                                                    <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                                                      {v.description}
                                                    </p>
                                                  )}
                                                </div>
                                              </div>

                                              {/* Section D: Gallery, Amenities & Pricing Table */}
                                              <div className="grid grid-cols-12 gap-4">
                                                <div className="col-span-7 bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-3">
                                                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                    4. Photos &amp; Amenities
                                                  </p>
                                                  {v.gallery.length > 0 && (
                                                    <div className="flex gap-2 overflow-x-auto pb-1">
                                                      {v.gallery.map((imgUrl, idx) => (
                                                        <VenueImage
                                                          key={`${v.id}_img_${idx}`}
                                                          src={imgUrl}
                                                          alt={`${v.name} photo ${idx + 1}`}
                                                          className="w-24 h-16 rounded-lg object-cover shrink-0 border border-[#E7DFD1]"
                                                        />
                                                      ))}
                                                    </div>
                                                  )}
                                                  <div className="flex flex-wrap gap-1.5">
                                                    {v.amenities.length > 0 ? (
                                                      v.amenities.map((am) => (
                                                        <span
                                                          key={am}
                                                          className="px-2.5 py-1 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[11px] text-[#14243A]"
                                                        >
                                                          {am}
                                                        </span>
                                                      ))
                                                    ) : (
                                                      <span className="text-xs text-slate-500">
                                                        No amenities listed.
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>

                                                <div className="col-span-5 bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2.5">
                                                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                    Pricing Breakdown
                                                  </p>
                                                  {v.pricingEnabled ? (
                                                    <>
                                                      <p className="text-xs font-semibold text-slate-900">
                                                        Starting from{' '}
                                                        <span className="font-mono text-[#8C6A2B]">
                                                          {formatCurrency(v.startingPrice)}
                                                        </span>
                                                      </p>
                                                      {v.priceTable.length > 0 && (
                                                        <table className="w-full text-[11px]">
                                                          <tbody className="divide-y divide-slate-100">
                                                            {v.priceTable.map((row, idx) => (
                                                              <tr key={`${v.id}_pr_${idx}`}>
                                                                <td className="py-1 text-slate-700 pr-2">
                                                                  {row.label}
                                                                  <span className="text-slate-400">
                                                                    {' '}
                                                                    ({row.unit})
                                                                  </span>
                                                                </td>
                                                                <td className="py-1 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                                                                  {formatCurrency(row.amount)}
                                                                </td>
                                                              </tr>
                                                            ))}
                                                          </tbody>
                                                        </table>
                                                      )}
                                                    </>
                                                  ) : (
                                                    <p className="text-xs text-slate-600">
                                                      Custom Quote Only
                                                    </p>
                                                  )}
                                                  {v.pricingNote && (
                                                    <p className="text-[11px] text-slate-500 leading-relaxed">
                                                      {v.pricingNote}
                                                    </p>
                                                  )}
                                                </div>
                                              </div>

                                              {/* Map Verification */}
                                              <VenueMapPreview
                                                lat={v.mapLat}
                                                lng={v.mapLng}
                                                venueName={v.name}
                                                address={`${v.address}, ${v.city}`}
                                              />

                                              {/* Approval / Moderation Controls */}
                                              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7DFD1]">
                                                <div className="flex items-center gap-2 flex-1 min-w-[260px]">
                                                  <input
                                                    type="text"
                                                    value={rejectionReasons[v.id] || ''}
                                                    onChange={(e) =>
                                                      setRejectionReasons((prev) => ({
                                                        ...prev,
                                                        [v.id]: e.target.value,
                                                      }))
                                                    }
                                                    placeholder="Optional rejection note (e.g., incomplete address or unclear photos)..."
                                                    className="flex-1 h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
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
                                                    className="px-3.5 h-9 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap"
                                                  >
                                                    Reject Request
                                                  </button>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                  {v.approvalStatus === 'approved' && (
                                                    <button
                                                      type="button"
                                                      disabled={busyKey === `mod_${v.id}`}
                                                      onClick={() =>
                                                        handleModerate(
                                                          v,
                                                          'approved',
                                                          v.featured,
                                                          v.status === 'active'
                                                            ? 'paused'
                                                            : 'active',
                                                        )
                                                      }
                                                      className="px-3.5 h-9 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] disabled:opacity-50 whitespace-nowrap"
                                                    >
                                                      {v.status === 'active'
                                                        ? 'Pause on Mobile App'
                                                        : 'Publish Live on App'}
                                                    </button>
                                                  )}
                                                  <button
                                                    type="button"
                                                    disabled={busyKey === `mod_${v.id}`}
                                                    onClick={() =>
                                                      handleModerate(v, 'approved', false, 'active')
                                                    }
                                                    className="px-4 h-9 rounded-xl bg-[#14243A] text-[#F8F5EF] text-xs font-semibold hover:bg-[#1E3454] disabled:opacity-50 whitespace-nowrap"
                                                  >
                                                    {v.approvalStatus === 'approved'
                                                      ? 'Keep Live'
                                                      : 'Approve & Publish to App'}
                                                  </button>
                                                  <button
                                                    type="button"
                                                    disabled={busyKey === `mod_${v.id}`}
                                                    onClick={() =>
                                                      handleModerate(v, 'approved', true, 'active')
                                                    }
                                                    className="px-4 h-9 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] disabled:opacity-50 whitespace-nowrap"
                                                  >
                                                    Approve &amp; Feature
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          </td>
                                        </tr>
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
              ) : section === 'listings' ? (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-display text-3xl font-semibold text-slate-900">
                      Manage All Banquets
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Review live listings, toggle Featured placement on the Customer Home Screen,
                      pause listings, or remove entries. New banquets are registered via the mobile
                      app.
                    </p>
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
                      <h1 className="font-display text-3xl font-semibold text-[#14243A]">
                        Users &amp; Owners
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
              ) : section === 'bookings' || section === 'calendar' ? (
                /* Bookings Monitor OR Dedicated Availability Calendar Section */
                <div className="space-y-5">
                  <div>
                    <h1 className="font-display text-3xl font-semibold text-[#14243A]">
                      {section === 'calendar' ? 'Availability Calendar' : 'Bookings'}
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      {section === 'calendar'
                        ? 'View availability across all registered banquets for December 2026, January–December 2027, and future years — including Available, Booked, and Blocked dates.'
                        : 'Monitor all booking requests forwarded from Customers to Banquets. Requests are handled directly by banquet owners on the mobile app.'}
                    </p>
                  </div>

                  {section === 'bookings' ? (
                    <div className="space-y-4">
                      {/* 4 Compact Monitor Cards */}
                      <div className="grid grid-cols-4 gap-4">
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                          <p className="text-xs leading-tight text-slate-500">Total Requests</p>
                          <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-[#14243A]">
                            {bookingCounts.total}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                            Forwarded to banquets
                          </p>
                        </div>
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                          <p className="text-xs leading-tight text-slate-500">Pending</p>
                          <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-amber-700">
                            {bookingCounts.pending}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                            Awaiting owner reply
                          </p>
                        </div>
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                          <p className="text-xs leading-tight text-slate-500">Confirmed</p>
                          <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-emerald-700">
                            {bookingCounts.confirmed}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                            Confirmed by owner
                          </p>
                        </div>
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
                          <p className="text-xs leading-tight text-slate-500">Declined / Cancelled</p>
                          <p className="mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-slate-600">
                            {bookingCounts.closed}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                            Closed requests
                          </p>
                        </div>
                      </div>

                      {/* Search & Status Filter */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[240px] max-w-md">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={bookingSearch}
                            onChange={(e) => setBookingSearch(e.target.value)}
                            placeholder="Search customer, banquet, phone, or event type..."
                            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#DFD6C5] bg-white text-sm text-slate-900"
                          />
                        </div>
                        <div className="inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1">
                          {(
                            [
                              { id: 'all', label: 'All' },
                              { id: 'pending', label: 'Pending' },
                              { id: 'confirmed', label: 'Confirmed' },
                              { id: 'declined', label: 'Declined' },
                              { id: 'cancelled', label: 'Cancelled' },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setBookingStatusFilter(tab.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                bookingStatusFilter === tab.id
                                  ? 'bg-[#14243A] text-[#D5B477]'
                                  : 'text-slate-600 hover:text-[#14243A]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Read-Only Booking Requests Table */}
                      {filteredBookings.length === 0 ? (
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-1.5">
                          <Inbox className="w-7 h-7 text-slate-300 mx-auto" />
                          <p className="text-sm font-semibold text-slate-800">
                            No booking requests found
                          </p>
                          <p className="text-xs text-slate-500">
                            Booking requests forwarded from Customers to Banquets appear here for
                            live monitoring.
                          </p>
                        </div>
                      ) : (
                        <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                  <th className="py-3 px-4">Customer</th>
                                  <th className="py-3 px-4">Forwarded To Banquet</th>
                                  <th className="py-3 px-4">Event Date &amp; Shift</th>
                                  <th className="py-3 px-4">Guests &amp; Event</th>
                                  <th className="py-3 px-4">Owner Quote</th>
                                  <th className="py-3 px-4">Status</th>
                                  <th className="py-3 px-4 text-right">Details</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-xs">
                                {filteredBookings.map((inq) => {
                                  const isOpen = expandedBookingId === inq.id;
                                  return (
                                    <React.Fragment key={inq.id}>
                                      <tr
                                        className={`align-top transition-colors ${
                                          isOpen ? 'bg-[#FAF7F2]/70' : 'hover:bg-slate-50/70'
                                        }`}
                                      >
                                        <td className="py-3.5 px-4 min-w-[180px]">
                                          <p className="font-semibold text-slate-900">
                                            {inq.customerName}
                                          </p>
                                          <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                                            {inq.customerPhone || '—'}
                                          </p>
                                          <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px]">
                                            {inq.customerEmail || '—'}
                                          </p>
                                        </td>
                                        <td className="py-3.5 px-4 min-w-[190px]">
                                          <p className="font-semibold text-[#14243A]">
                                            {inq.venueName}
                                          </p>
                                          {inq.servicesRequested.length > 0 && (
                                            <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]">
                                              {inq.servicesRequested.join(' · ')}
                                            </p>
                                          )}
                                        </td>
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                          <p className="font-medium text-slate-900">
                                            {formatShortDate(inq.eventDate)}
                                          </p>
                                          <p className="text-[11px] text-slate-500 mt-0.5">
                                            {inq.shift === 'day' ? 'Daytime Shift' : 'Night Shift'}
                                          </p>
                                        </td>
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                          <p className="font-mono font-semibold text-slate-900 tabular-nums">
                                            {inq.guestCount} guests
                                          </p>
                                          <p className="text-[11px] text-slate-500 mt-0.5">
                                            {inq.eventType}
                                          </p>
                                        </td>
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                          {inq.quotedAmount > 0 ? (
                                            <p className="font-mono font-semibold text-emerald-700 tabular-nums">
                                              {formatCurrency(inq.quotedAmount)}
                                            </p>
                                          ) : (
                                            <span className="text-[11px] text-slate-400">
                                              Awaiting quote
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                          <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                                              inq.status === 'confirmed'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : inq.status === 'pending'
                                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                  : inq.status === 'declined'
                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                            }`}
                                          >
                                            {inq.status}
                                          </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedBookingId(isOpen ? null : inq.id)
                                            }
                                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                                              isOpen
                                                ? 'border-[#14243A] bg-[#14243A] text-[#D5B477]'
                                                : 'border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF]'
                                            }`}
                                          >
                                            {isOpen ? 'Hide' : 'View'}
                                          </button>
                                        </td>
                                      </tr>
                                      {isOpen && (
                                        <tr className="bg-[#FAF7F2]">
                                          <td colSpan={7} className="px-5 py-4 border-t border-[#E7DFD1]">
                                            <div className="grid grid-cols-3 gap-4 text-xs">
                                              <div className="bg-white border border-[#E7DFD1] rounded-xl p-3.5 space-y-1.5">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                  Customer Message
                                                </p>
                                                <p className="text-slate-700 leading-relaxed">
                                                  {inq.message || 'No additional message provided.'}
                                                </p>
                                              </div>
                                              <div className="bg-white border border-[#E7DFD1] rounded-xl p-3.5 space-y-1.5">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                  Services Requested
                                                </p>
                                                {inq.servicesRequested.length > 0 ? (
                                                  <div className="flex flex-wrap gap-1.5">
                                                    {inq.servicesRequested.map((srv) => (
                                                      <span
                                                        key={srv}
                                                        className="px-2 py-0.5 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[11px] text-[#14243A]"
                                                      >
                                                        {srv}
                                                      </span>
                                                    ))}
                                                  </div>
                                                ) : (
                                                  <p className="text-slate-500">
                                                    Venue hall only (no add-ons listed).
                                                  </p>
                                                )}
                                              </div>
                                              <div className="bg-white border border-[#E7DFD1] rounded-xl p-3.5 space-y-1.5">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]">
                                                  Banquet Owner Response
                                                </p>
                                                <p className="text-slate-700">
                                                  Status:{' '}
                                                  <span className="font-semibold capitalize">
                                                    {inq.status}
                                                  </span>
                                                </p>
                                                <p className="text-slate-700">
                                                  Quoted:{' '}
                                                  <span className="font-mono font-semibold">
                                                    {inq.quotedAmount > 0
                                                      ? formatCurrency(inq.quotedAmount)
                                                      : 'Not quoted yet'}
                                                  </span>
                                                </p>
                                                <p className="text-slate-600 leading-relaxed">
                                                  {inq.ownerNotes ||
                                                    'No owner notes recorded yet.'}
                                                </p>
                                              </div>
                                            </div>
                                          </td>
                                        </tr>
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <AdminAvailabilityCalendar
                      venues={allVenues}
                      slots={allSlots}
                      adminUser={{
                        uid: user.uid,
                        email: user.email || '',
                        displayName: user.displayName || 'Administrator',
                      }}
                      activityLogs={activityLogs}
                      loadingLogs={loadingLogs}
                      onRefreshData={onRefreshData}
                      onActivityLogged={loadActivityLogs}
                      onToast={showToast}
                    />
                  )}
                </div>
              ) : null}

              {/* ----------------------------------------------------------- */}
              {/* 6. SUPPORT MESSAGES INBOX */}
              {/* ----------------------------------------------------------- */}
              {!editingVenue && section === 'support' && (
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

              {!editingVenue && section === 'funda' && (
                <ManageFundaSection
                  entries={fundEntries}
                  venues={allVenues}
                  loading={loadingFunda}
                  onRefresh={loadFunda}
                  onToast={showToast}
                />
              )}

              {!editingVenue && section === 'banners' && (
                <ManageBannersSection
                  banners={bannersList}
                  loading={loadingBanners}
                  onRefresh={loadBanners}
                  onToast={showToast}
                />
              )}

              {!editingVenue && section === 'payments' && (
                <PaymentsSection
                  entries={fundEntries}
                  loading={loadingFunda}
                  onRefresh={loadFunda}
                  onOpenFunda={() => setSection('funda')}
                  onToast={showToast}
                />
              )}

              {!editingVenue && section === 'refunds' && (
                <RefundsSection inquiries={allInquiries} entries={fundEntries} />
              )}

              {!editingVenue && section === 'revenue' && (
                <RevenueReportsSection
                  entries={fundEntries}
                  venues={allVenues}
                  inquiries={allInquiries}
                />
              )}

              {!editingVenue && section === 'categories' && (
                <CategoriesSection
                  venues={allVenues}
                  onViewListings={() => setSection('listings')}
                />
              )}

              {!editingVenue && section === 'reviews' && <ReviewsSection venues={allVenues} />}

              {!editingVenue && section === 'verification' && (
                <VerificationSection
                  venues={allVenues}
                  onOpenRegistration={() => setSection('approvals')}
                />
              )}

              {!editingVenue && section === 'notifications' && (
                <NotificationsCenterSection
                  pendingVenues={pendingVenues}
                  pendingInquiries={pendingInquiries}
                  supportMessages={supportMessages}
                  onNavigate={(target) => setSection(target)}
                  onRefresh={async () => {
                    await onRefreshData();
                    await loadSupportMessages();
                  }}
                />
              )}

              {!editingVenue && section === 'complaints' && (
                <ComplaintsSection
                  messages={supportMessages}
                  onRefresh={loadSupportMessages}
                  onToast={showToast}
                />
              )}

              {!editingVenue && section === 'roles' && (
                <RolesPermissionsSection adminEmail={user.email || ''} users={usersList} />
              )}

              {!editingVenue && section === 'policies' && (
                <TermsPoliciesSection onToast={showToast} />
              )}

              {!editingVenue && section === 'settings' && (
                <GeneralSettingsSection onToast={showToast} />
              )}

              {!editingVenue && section === 'logs' && (
                <ActivityLogsSection
                  venues={allVenues}
                  inquiries={allInquiries}
                  supportMessages={supportMessages}
                  fundEntries={fundEntries}
                  banners={bannersList}
                  activityLogs={activityLogs}
                  loadingLogs={loadingLogs}
                  onRefreshLogs={loadActivityLogs}
                />
              )}
            </main>
          </>
        )}
      </div>
    </>
  );
}
