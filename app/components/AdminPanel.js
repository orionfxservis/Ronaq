import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import React, { useEffect, useMemo, useState } from "react";
import { SimpleBarChart } from "./SimpleBarChart.js";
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
  UtensilsCrossed,
  Wallet
} from "lucide-react";
import { CATEGORY_LABEL, SEATING_LABEL, SHIFT_LABEL } from "../data/showcase.js";
import {
  formatCurrency,
  formatShortDate,
  getMonthlyChartSeries
} from "../lib/dateUtils.js";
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
  updateVenue
} from "../lib/firestoreService.js";
import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { BOOTSTRAPPED_ADMIN_EMAIL, FIREBASE_PROJECT_ID, auth } from "../lib/firebase.js";
import { VenueMapPreview } from "./MapLocationPicker.js";
import { VenueForm } from "./VenueForm.js";
import { VenueImage } from "./VenueImage.js";
import { SUPPORT_CATEGORY_LABELS } from "./SupportModal.js";
import { ManageBannersSection } from "./ManageBannersSection.js";
import { ManageCaterersSection } from "./ManageCaterersSection.js";
import { ManageFundaSection } from "./ManageFundaSection.js";
import { AdminAvailabilityCalendar } from "./AdminAvailabilityCalendar.js";
import { fetchAllCatererPosts, fetchAllCaterers } from "../lib/catererService.js";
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
  VerificationSection
} from "./AdminExtraSections.js";
function AdminPanel({
  user,
  isAdmin,
  allVenues,
  allSlots,
  allInquiries,
  initialSection = "overview",
  activeSection,
  onSectionChange,
  onSupportMessagesChange,
  onSignIn,
  onRefreshData,
  onPreviewVenue,
  onNavigateCustomer,
  onNavigateOwner
}) {
  const [internalSection, setInternalSection] = useState(
    activeSection ?? initialSection
  );
  const section = activeSection ?? internalSection;
  const setSection = (next) => {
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
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [supportMessages, setSupportMessages] = useState([]);
  const [loadingSupport, setLoadingSupport] = useState(false);
  const [supportFilter, setSupportFilter] = useState("all");
  const [supportDrafts, setSupportDrafts] = useState({});
  const [bannersList, setBannersList] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(false);
  const [fundEntries, setFundEntries] = useState([]);
  const [loadingFunda, setLoadingFunda] = useState(false);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [caterersList, setCaterersList] = useState([]);
  const [catererPostsList, setCatererPostsList] = useState([]);
  const [loadingCaterers, setLoadingCaterers] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [editingPrivateContact, setEditingPrivateContact] = useState(
    null
  );
  const [expandedApprovalId, setExpandedApprovalId] = useState(null);
  const [privateContactCache, setPrivateContactCache] = useState({});
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [approvalFilter, setApprovalFilter] = useState(
    "pending"
  );
  const [listingSearch, setListingSearch] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [toast, setToast] = useState(null);
  const [adminLoginEmail, setAdminLoginEmail] = useState("");
  const [adminLoginPassword, setAdminLoginPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminAuthBusy, setAdminAuthBusy] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState(null);
  const [adminAuthNotice, setAdminAuthNotice] = useState("");
  const showToast = (kind, text) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4500);
  };
  const handleAdminPasswordLogin = async (e) => {
    e.preventDefault();
    const email = adminLoginEmail.trim();
    const password = adminLoginPassword;
    if (!email || !password) {
      setAdminAuthError({ message: "Please enter both your Admin Login ID (email) and password." });
      setAdminAuthNotice("");
      return;
    }
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice("");
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      setAdminLoginPassword("");
      if (!cred.user.emailVerified) {
        setAdminAuthNotice("Signed in. Please verify your admin email address to unlock the Admin Panel.");
      }
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? String(err.code || "") : "";
      if (code === "auth/operation-not-allowed") {
        setAdminAuthError({
          code,
          message: `Email/Password sign-in is not enabled yet for Firebase project "${FIREBASE_PROJECT_ID}". Enable it under Firebase Console → Authentication → Sign-in method → Email/Password.`
        });
      } else if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found" ||
        code === "auth/invalid-email"
      ) {
        setAdminAuthError({ code, message: "Invalid Login ID or password. Please check your credentials and try again." });
      } else if (code === "auth/too-many-requests") {
        setAdminAuthError({ code, message: "Too many failed sign-in attempts. Please wait a few minutes and try again." });
      } else if (code === "auth/unauthorized-domain") {
        const hostname = window.location.hostname;
        setAdminAuthError({
          code,
          unauthorizedDomain: hostname,
          message: `This domain (${hostname}) is not authorized in Firebase Authentication for project "${FIREBASE_PROJECT_ID}".`
        });
      } else if (code === "auth/network-request-failed") {
        setAdminAuthError({ code, message: "Network error during sign-in. Please check your connection and try again." });
      } else {
        setAdminAuthError({
          code,
          message: err instanceof Error ? err.message : "Admin sign-in could not be completed."
        });
      }
    } finally {
      setAdminAuthBusy(false);
    }
  };
  const handleAdminResetPassword = async () => {
    const email = adminLoginEmail.trim();
    if (!email) {
      setAdminAuthError({ message: "Enter your Admin Login ID (email) above first, then click Forgot password." });
      setAdminAuthNotice("");
      return;
    }
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice("");
    try {
      await sendPasswordResetEmail(auth, email);
      setAdminAuthNotice(`If an account exists for ${email}, a password reset link has been sent.`);
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? String(err.code || "") : "";
      if (code === "auth/invalid-email") {
        setAdminAuthError({ code, message: "Please enter a valid email address." });
      } else if (code === "auth/operation-not-allowed") {
        setAdminAuthError({
          code,
          message: "Email/Password sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method."
        });
      } else {
        setAdminAuthError({ code, message: "Could not send password reset email. Please try again." });
      }
    } finally {
      setAdminAuthBusy(false);
    }
  };
  const handleSendAdminVerification = async () => {
    if (!user) return;
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice("");
    try {
      await sendEmailVerification(user);
      setAdminAuthNotice(`Verification link sent to ${user.email}. Check your inbox, click the link, then click "I've Verified — Refresh".`);
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? String(err.code || "") : "";
      if (code === "auth/too-many-requests") {
        setAdminAuthError({ code, message: "Verification email was already sent recently. Please check your inbox or wait a moment." });
      } else {
        setAdminAuthError({ code, message: "Could not send verification email right now. Please try again." });
      }
    } finally {
      setAdminAuthBusy(false);
    }
  };
  const handleRefreshAdminVerification = async () => {
    if (!user) return;
    setAdminAuthBusy(true);
    setAdminAuthError(null);
    setAdminAuthNotice("");
    try {
      await user.reload();
      await user.getIdToken(true);
      if (user.emailVerified) {
        window.location.reload();
      } else {
        setAdminAuthNotice("Your email is not verified yet. Please click the verification link in your inbox and try again.");
      }
    } catch {
      setAdminAuthError({ message: "Could not refresh verification status. Please sign out and sign in again." });
    } finally {
      setAdminAuthBusy(false);
    }
  };
  const handleAdminSignOutAndSwitch = async () => {
    setAdminAuthError(null);
    setAdminAuthNotice("");
    try {
      await signOut(auth);
    } catch {
    }
  };
  const loadUsers = async () => {
    if (!user || !isAdmin) return;
    setLoadingUsers(true);
    try {
      const list = await fetchAllUsers();
      setUsersList(list);
    } catch {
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
    } finally {
      setLoadingLogs(false);
    }
  };
  const loadCaterers = async () => {
    setLoadingCaterers(true);
    try {
      const [cats, posts] = await Promise.all([
        fetchAllCaterers(),
        fetchAllCatererPosts()
      ]);
      setCaterersList(cats);
      setCatererPostsList(posts);
    } catch {
    } finally {
      setLoadingCaterers(false);
    }
  };
  useEffect(() => {
    if (user && isAdmin) {
      void loadUsers();
      void loadSupportMessages();
      void loadBanners();
      void loadFunda();
      void loadActivityLogs();
      void loadCaterers();
    }
  }, [user, isAdmin]);
  const pendingVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === "pending"),
    [allVenues]
  );
  const rejectedVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === "rejected"),
    [allVenues]
  );
  const approvedVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === "approved"),
    [allVenues]
  );
  const approvedLiveVenues = useMemo(
    () => allVenues.filter((v) => v.approvalStatus === "approved" && v.status === "active"),
    [allVenues]
  );
  const pendingInquiries = useMemo(
    () => allInquiries.filter((i) => i.status === "pending"),
    [allInquiries]
  );
  const openSupportCount = useMemo(
    () => supportMessages.filter((m) => m.status !== "resolved").length,
    [supportMessages]
  );
  const activeBannersCount = useMemo(
    () => bannersList.filter((b) => b.active).length,
    [bannersList]
  );
  const fundaBalance = useMemo(() => {
    let collected = 0;
    let outflow = 0;
    for (const item of fundEntries) {
      if (item.status !== "paid") continue;
      if (item.direction === "inflow") collected += item.amount;
      else outflow += item.amount;
    }
    return { collected, outflow, net: collected - outflow };
  }, [fundEntries]);
  const filteredSupportMessages = useMemo(
    () => supportFilter === "all" ? supportMessages : supportMessages.filter((m) => m.status === supportFilter),
    [supportMessages, supportFilter]
  );
  const chartData = useMemo(
    () => getMonthlyChartSeries(allVenues, allSlots, "2026-12", 6),
    [allVenues, allSlots]
  );
  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return allVenues.filter((v) => {
      if (listingStatusFilter !== "all" && v.approvalStatus !== listingStatusFilter) return false;
      if (!q) return true;
      return v.name.toLowerCase().includes(q) || v.city.toLowerCase().includes(q) || v.area.toLowerCase().includes(q) || v.ownerName.toLowerCase().includes(q);
    });
  }, [allVenues, listingSearch, listingStatusFilter]);
  const venueCountByOwner = useMemo(() => {
    const counts = {};
    for (const v of allVenues) {
      counts[v.ownerId] = (counts[v.ownerId] || 0) + 1;
    }
    return counts;
  }, [allVenues]);
  const handleInspectApproval = async (venueId) => {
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
  const handleModerate = async (venue, approvalStatus, featured, status = venue.status, rejectionReason = "") => {
    setBusyKey(`mod_${venue.id}`);
    try {
      await adminModerateVenue({
        venueId: venue.id,
        approvalStatus,
        featured,
        status,
        rejectionReason
      });
      await onRefreshData();
      showToast(
        "ok",
        approvalStatus === "approved" ? `"${venue.name}" approved${featured ? " & featured" : ""}.` : approvalStatus === "rejected" ? `"${venue.name}" marked rejected.` : `"${venue.name}" updated.`
      );
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Moderation failed.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleStartEdit = async (venue) => {
    setBusyKey(`load_${venue.id}`);
    try {
      const priv = await fetchVenuePrivateContact(venue.id);
      setEditingPrivateContact(priv);
      setEditingVenue(venue);
    } finally {
      setBusyKey(null);
    }
  };
  const handleSaveVenue = async (input) => {
    if (!user || !editingVenue) return;
    await updateVenue(editingVenue.id, editingVenue.ownerId, input);
    showToast("ok", `Updated "${input.name}".`);
    setEditingVenue(null);
    setEditingPrivateContact(null);
    await onRefreshData();
  };
  const handleDeleteVenue = async (venue) => {
    setBusyKey(`del_${venue.id}`);
    try {
      await deleteVenue(venue.id);
      setConfirmDeleteId(null);
      await onRefreshData();
      showToast("ok", `Deleted "${venue.name}".`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleSeedSamples = async () => {
    if (!user) return;
    setBusyKey("seed");
    try {
      const count = await seedSampleVenuesToFirestore(
        user.uid,
        user.displayName || "Ronaq Admin",
        true
      );
      await onRefreshData();
      showToast("ok", `Loaded ${count} approved sample venues with monthly bookings.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not load sample venues.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleRoleToggle = async (profile) => {
    const nextRole = profile.role === "owner" ? "customer" : "owner";
    setBusyKey(`user_${profile.id}`);
    try {
      await updateUserRole(profile.id, nextRole, profile.displayName, profile.businessName);
      setUsersList(
        (prev) => prev.map((u) => u.id === profile.id ? { ...u, role: nextRole } : u)
      );
      showToast("ok", `Updated ${profile.displayName} to ${nextRole}.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not update role.");
    } finally {
      setBusyKey(null);
    }
  };
  const bookingCounts = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let declinedOrCancelled = 0;
    for (const inq of allInquiries) {
      if (inq.status === "pending") pending += 1;
      else if (inq.status === "confirmed") confirmed += 1;
      else declinedOrCancelled += 1;
    }
    return {
      total: allInquiries.length,
      pending,
      confirmed,
      closed: declinedOrCancelled
    };
  }, [allInquiries]);
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return [...allInquiries].sort((a, b) => b.createdAtMs - a.createdAtMs).filter((inq) => {
      if (bookingStatusFilter !== "all" && inq.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return inq.venueName.toLowerCase().includes(q) || inq.customerName.toLowerCase().includes(q) || inq.customerPhone.toLowerCase().includes(q) || inq.customerEmail.toLowerCase().includes(q) || inq.eventType.toLowerCase().includes(q);
    });
  }, [allInquiries, bookingSearch, bookingStatusFilter]);
  const pendingCaterersCount = useMemo(
    () => caterersList.filter((c) => c.approvalStatus === "pending").length + catererPostsList.filter((p) => p.approvalStatus === "pending").length,
    [caterersList, catererPostsList]
  );
  const totalAlertsCount = pendingVenues.length + pendingInquiries.length + openSupportCount + pendingCaterersCount;
  const complaintsCount = supportMessages.filter(
    (m) => m.status !== "resolved" && (m.category === "booking_issue" || m.category === "pricing_payment" || m.category === "other")
  ).length;
  const navGroups = [
    {
      heading: "MAIN",
      items: [
        { id: "overview", label: "Dashboard", icon: LayoutDashboard },
        {
          id: "approvals",
          label: "Banquet Registration",
          icon: Clock,
          badge: pendingVenues.length > 0 ? pendingVenues.length : void 0,
          badgeText: pendingVenues.length > 0 ? `Pending ${pendingVenues.length}` : "Pending"
        },
        {
          id: "caterers",
          label: "Manage Caterers",
          icon: UtensilsCrossed,
          badge: pendingCaterersCount > 0 ? pendingCaterersCount : caterersList.length || void 0,
          badgeText: pendingCaterersCount > 0 ? `Pending ${pendingCaterersCount}` : void 0
        },
        {
          id: "bookings",
          label: "Bookings",
          icon: Inbox,
          badge: pendingInquiries.length > 0 ? pendingInquiries.length : void 0
        },
        {
          id: "listings",
          label: "All Banquets",
          icon: Building2,
          badge: allVenues.length || void 0
        },
        { id: "calendar", label: "Availability Calendar", icon: Calendar }
      ]
    },
    {
      heading: "FINANCIAL MANAGEMENT",
      items: [
        {
          id: "funda",
          label: "Manage Funds",
          icon: Wallet,
          badge: fundEntries.length > 0 ? fundEntries.length : void 0
        },
        { id: "payments", label: "Payments & Transactions", icon: CreditCard },
        { id: "refunds", label: "Refunds & Cancellations", icon: RotateCcw },
        { id: "revenue", label: "Revenue & Reports", icon: BarChart3 }
      ]
    },
    {
      heading: "PLATFORM MANAGEMENT",
      items: [
        {
          id: "banners",
          label: "Manage Banners",
          icon: ImageIcon,
          badge: activeBannersCount > 0 ? activeBannersCount : void 0
        },
        { id: "categories", label: "Banquet Categories", icon: Tag },
        {
          id: "users",
          label: "Users & Owners",
          icon: Users,
          badge: usersList.length || void 0
        },
        { id: "reviews", label: "Reviews & Ratings", icon: Star },
        { id: "verification", label: "Verification Management", icon: UserCheck },
        {
          id: "notifications",
          label: "Notifications",
          icon: Bell,
          badge: totalAlertsCount > 0 ? totalAlertsCount : void 0
        }
      ]
    },
    {
      heading: "COMMUNICATION",
      items: [
        {
          id: "support",
          label: "Support Messages",
          icon: Headphones,
          badge: openSupportCount > 0 ? openSupportCount : void 0
        },
        {
          id: "complaints",
          label: "Complaints & Disputes",
          icon: AlertTriangle,
          badge: complaintsCount > 0 ? complaintsCount : void 0
        }
      ]
    },
    {
      heading: "SYSTEM SETTINGS",
      items: [
        { id: "roles", label: "Admin Roles & Permissions", icon: ShieldCheck },
        { id: "policies", label: "Terms & Policies", icon: FileText },
        { id: "settings", label: "General Settings", icon: Settings },
        { id: "logs", label: "Activity Logs", icon: Activity }
      ]
    }
  ];
  const handleSaveSupportReply = async (msg) => {
    const draft = supportDrafts[msg.id] ?? { status: msg.status, reply: msg.adminReply };
    setBusyKey(`sup_${msg.id}`);
    try {
      await updateSupportMessageAdmin(msg.id, draft.status, draft.reply);
      await loadSupportMessages();
      showToast("ok", `Updated support ticket "${msg.subject}".`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not update support ticket.");
    } finally {
      setBusyKey(null);
    }
  };
  const handleDeleteSupport = async (msg) => {
    setBusyKey(`sup_del_${msg.id}`);
    try {
      await deleteSupportMessage(msg.id);
      await loadSupportMessages();
      showToast("ok", "Support message deleted.");
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not delete support message.");
    } finally {
      setBusyKey(null);
    }
  };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("div", { className: "lg:hidden max-w-md mx-auto px-5 py-16 text-center space-y-5", children: [
      /* @__PURE__ */ jsx("div", { className: "w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(Laptop, { className: "w-7 h-7" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-slate-900", children: "Admin Panel Is for Laptop & Desktop" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 leading-relaxed", children: "Managing Banquet Registration, Funda ledger, Banners, and the Dashboard requires a laptop or desktop screen (1024px or wider)." })
      ] }),
      (onNavigateOwner || onNavigateCustomer) && /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2.5 pt-2", children: [
        onNavigateOwner && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: onNavigateOwner,
            className: "min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors",
            children: "Open Banquet Owner Panel"
          }
        ),
        onNavigateCustomer && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: onNavigateCustomer,
            className: "min-h-[44px] w-full rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-sm font-medium hover:bg-[#F8F5EF] transition-colors",
            children: "Return to Mobile App"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "hidden lg:flex h-[calc(100vh-64px)] overflow-hidden bg-[#F8F5EF]", children: !user ? /* @__PURE__ */ jsx("div", { className: "flex-1 flex items-center justify-center p-10", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 space-y-5 shadow-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "text-center space-y-3", children: [
        /* @__PURE__ */ jsx("div", { className: "w-16 h-16 rounded-2xl overflow-hidden bg-[#07152B] border-2 border-[#D5B477]/70 mx-auto shadow-md", children: /* @__PURE__ */ jsx("img", { src: "./assets/images/ronaq-logo.jpg", alt: "Ronaq (رونق) Logo", className: "w-full h-full object-cover" }) }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: [
            "Ronaq",
            " ",
            /* @__PURE__ */ jsxs("span", { className: "font-urdu text-[0.92em] font-semibold text-[#8C6A2B]", children: [
              "(",
              /* @__PURE__ */ jsx("bdi", { lang: "ur", dir: "rtl", children: "رونق" }),
              ")"
            ] }),
            " ",
            "Admin Console"
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1.5", children: "Sign in with your administrator Login ID and password to manage listings, approvals, users, and bookings." })
        ] })
      ] }),
      adminAuthError && /* @__PURE__ */ jsxs("div", { role: "alert", className: "rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 space-y-1.5", children: [
        /* @__PURE__ */ jsx("p", { className: "font-semibold", children: adminAuthError.message }),
        adminAuthError.unauthorizedDomain && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-rose-800 break-all", children: [
          "Firebase Console → Authentication → Settings → Authorized domains: ",
          /* @__PURE__ */ jsx("code", { className: "font-mono bg-white px-1.5 py-0.5 rounded border border-rose-200", children: adminAuthError.unauthorizedDomain })
        ] })
      ] }),
      adminAuthNotice && /* @__PURE__ */ jsx("div", { role: "status", className: "rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 font-medium", children: adminAuthNotice }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleAdminPasswordLogin, className: "space-y-4", noValidate: false, children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsx("label", { htmlFor: "admin-login-email", className: "block text-xs font-semibold text-[#14243A]", children: "Login ID (Email)" }),
          /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsx(Mail, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                id: "admin-login-email",
                name: "email",
                type: "email",
                required: true,
                autoComplete: "username",
                value: adminLoginEmail,
                onChange: (e) => setAdminLoginEmail(e.target.value),
                placeholder: BOOTSTRAPPED_ADMIN_EMAIL,
                className: "w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2] text-sm text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477] focus:border-[#14243A]"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("label", { htmlFor: "admin-login-password", className: "block text-xs font-semibold text-[#14243A]", children: "Password" }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: handleAdminResetPassword,
                disabled: adminAuthBusy,
                className: "text-[11px] font-semibold text-[#8C6A2B] hover:text-[#14243A] hover:underline disabled:opacity-50",
                children: "Forgot password?"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsx(Lock, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                id: "admin-login-password",
                name: "password",
                type: showAdminPassword ? "text" : "password",
                required: true,
                autoComplete: "current-password",
                value: adminLoginPassword,
                onChange: (e) => setAdminLoginPassword(e.target.value),
                placeholder: "Enter admin password",
                className: "w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2] text-sm text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477] focus:border-[#14243A]"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                "aria-label": showAdminPassword ? "Hide password" : "Show password",
                onClick: () => setShowAdminPassword((v) => !v),
                className: "absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#14243A] rounded-md",
                children: showAdminPassword ? /* @__PURE__ */ jsx(EyeOff, { className: "w-4 h-4" }) : /* @__PURE__ */ jsx(Eye, { className: "w-4 h-4" })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "submit",
            disabled: adminAuthBusy,
            className: "min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors shadow-xs disabled:opacity-60 disabled:cursor-not-allowed",
            children: adminAuthBusy ? "Signing in..." : "Sign In to Admin Panel"
          }
        )
      ] })
    ] }) }) : !isAdmin ? /* @__PURE__ */ jsx("div", { className: "flex-1 flex items-center justify-center p-10", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md w-full bg-white border border-[#E7DFD1] rounded-2xl p-8 text-center space-y-4 shadow-xs", children: [
      /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-xl bg-[#F6EFE1] text-[#8C6A2B] mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(ShieldCheck, { className: "w-6 h-6" }) }),
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && !user.emailVerified ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Verify Your Admin Email" }),
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-slate-600", children: [
          "Signed in as ",
          /* @__PURE__ */ jsx("span", { className: "font-medium text-[#14243A]", children: user.email }),
          ". For security, verify your email address once before accessing the Admin Panel."
        ] }),
        adminAuthError && /* @__PURE__ */ jsx("div", { role: "alert", className: "rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 font-medium text-left", children: adminAuthError.message }),
        adminAuthNotice && /* @__PURE__ */ jsx("div", { role: "status", className: "rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 font-medium text-left", children: adminAuthNotice }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2.5 pt-1", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: handleSendAdminVerification,
              disabled: adminAuthBusy,
              className: "min-h-[44px] w-full rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors disabled:opacity-60",
              children: adminAuthBusy ? "Please wait..." : "Send Verification Email"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: handleRefreshAdminVerification,
              disabled: adminAuthBusy,
              className: "min-h-[44px] w-full rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors disabled:opacity-60",
              children: "I've Verified — Refresh Access"
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: handleAdminSignOutAndSwitch,
              className: "min-h-[40px] w-full rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] inline-flex items-center justify-center gap-1.5",
              children: [
                /* @__PURE__ */ jsx(LogOut, { className: "w-3.5 h-3.5" }),
                "Sign Out"
              ]
            }
          )
        ] })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "Administrator Permission Required" }),
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-slate-600", children: [
          "Signed in as ",
          /* @__PURE__ */ jsx("span", { className: "font-medium text-[#14243A]", children: user.email }),
          ". This laptop console is restricted to verified Ronaq (رونق) administrators. Please sign out and log in with your admin Login ID and password."
        ] }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: handleAdminSignOutAndSwitch,
            className: "min-h-[44px] w-full rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center justify-center gap-2",
            children: [
              /* @__PURE__ */ jsx(LogOut, { className: "w-4 h-4" }),
              "Sign Out & Use Admin Login"
            ]
          }
        )
      ] })
    ] }) }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("aside", { className: "w-64 shrink-0 h-full bg-white border-r border-[#E7DFD1] flex flex-col overflow-hidden", children: [
        /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 border-b border-[#F0EAE0] shrink-0", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-semibold uppercase tracking-wider text-[#8C6A2B]", children: "Laptop Console" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-semibold text-[#14243A] mt-0.5", children: "Admin Panel" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium text-slate-600 mt-1", children: "Administrator Account" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-400 truncate", children: user.email })
        ] }),
        /* @__PURE__ */ jsx("nav", { className: "p-3 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain", children: navGroups.map((group) => /* @__PURE__ */ jsxs("div", { className: "space-y-0.5", children: [
          /* @__PURE__ */ jsx("p", { className: "px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400", children: group.heading }),
          group.items.map((item) => {
            const Icon = item.icon;
            const active = section === item.id && !editingVenue;
            return /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  setSection(item.id);
                  setEditingVenue(null);
                },
                className: `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors text-left ${active ? "bg-[#14243A] text-[#D5B477]" : "text-[#14243A]/80 hover:bg-[#F8F5EF]"}`,
                children: [
                  /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2.5 min-w-0", children: [
                    /* @__PURE__ */ jsx(Icon, { className: "w-4 h-4 shrink-0" }),
                    /* @__PURE__ */ jsx("span", { className: "truncate", children: item.label })
                  ] }),
                  item.badgeText ? /* @__PURE__ */ jsx(
                    "span",
                    {
                      className: `text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${active ? "bg-[#D5B477]/20 text-[#D5B477]" : pendingVenues.length > 0 ? "bg-[#F6EFE1] text-[#8C6A2B]" : "bg-[#F8F5EF] text-slate-500"}`,
                      children: item.badgeText
                    }
                  ) : item.badge !== void 0 && /* @__PURE__ */ jsx(
                    "span",
                    {
                      className: `text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${active ? "bg-[#D5B477]/20 text-[#D5B477]" : "bg-[#F8F5EF] text-slate-600"}`,
                      children: item.badge
                    }
                  )
                ]
              },
              item.id
            );
          })
        ] }, group.heading)) }),
        /* @__PURE__ */ jsxs("div", { className: "p-4 border-t border-[#F0EAE0] space-y-2.5", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] leading-snug text-slate-500 px-1", children: "New banquets are registered via the mobile app. Review & approve submissions here." }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              disabled: busyKey === "seed",
              onClick: handleSeedSamples,
              className: "w-full min-h-[40px] px-3 rounded-xl border border-[#E7DFD1] bg-[#F8F5EF] text-[#14243A] text-xs font-medium hover:bg-[#EFE9DC] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(Sparkles, { className: "w-3.5 h-3.5 text-[#8C6A2B]" }),
                busyKey === "seed" ? "Loading Samples..." : "Load 5 Sample Banquets"
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("main", { className: "flex-1 min-w-0 h-full overflow-y-auto overscroll-contain p-8 space-y-6", children: [
        toast && /* @__PURE__ */ jsxs(
          "div",
          {
            role: "status",
            className: `px-4 py-3 rounded-xl border text-sm flex items-center justify-between ${toast.kind === "ok" ? "bg-[#F6EFE1] border-[#E7D8B9] text-[#14243A]" : "bg-rose-50 border-rose-200 text-rose-900"}`,
            children: [
              /* @__PURE__ */ jsx("span", { children: toast.text }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setToast(null),
                  className: "text-xs font-semibold underline ml-4",
                  children: "Dismiss"
                }
              )
            ]
          }
        ),
        editingVenue ? /* @__PURE__ */ jsxs("div", { className: "max-w-4xl space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("h1", { className: "font-display text-2xl font-semibold text-slate-900", children: [
                "Edit Banquet: ",
                editingVenue.name
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600", children: "Update existing listing details. New banquet registrations are submitted only through the mobile app." })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setEditingVenue(null);
                  setEditingPrivateContact(null);
                },
                className: "min-h-[40px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-50",
                children: "Back to Console"
              }
            )
          ] }),
          /* @__PURE__ */ jsx(
            VenueForm,
            {
              initialVenue: editingVenue,
              initialPrivateContact: editingPrivateContact,
              defaultOwnerName: user.displayName || "Ronaq Admin",
              defaultOwnerEmail: user.email || "",
              submitLabel: "Save Banquet Changes",
              onSubmit: handleSaveVenue,
              onCancel: () => {
                setEditingVenue(null);
                setEditingPrivateContact(null);
              }
            }
          )
        ] }) : section === "overview" ? /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-slate-900", children: "Dashboard" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Manage Banquet Registration, Funda ledger, Mobile Banners, and live booking performance." })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-4 gap-4", children: [
            /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
              /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Registered Banquets" }),
              /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-[#8C6A2B]", children: allVenues.length }),
              /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500 truncate", children: [
                approvedLiveVenues.length,
                " live · ",
                pendingVenues.length,
                " pending"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
              /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Active Banners" }),
              /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-[#14243A]", children: activeBannersCount }),
              /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500 truncate", children: [
                bannersList.length,
                " total banners"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
              /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Funds" }),
              /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-xl leading-tight font-bold font-mono tabular-nums text-emerald-700 truncate", children: formatCurrency(fundaBalance.net) }),
              /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500 truncate", children: [
                formatCurrency(fundaBalance.collected),
                " collected"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
              /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Booking Requests" }),
              /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-slate-900", children: pendingInquiries.length }),
              /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500 truncate", children: [
                allInquiries.length,
                " total inquiries"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("section", { className: "bg-white border border-slate-200 rounded-2xl p-6", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-4", children: [
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-semibold text-slate-900", children: "6-Month Platform Bookings by Shift" }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Daytime vs. night confirmed bookings across all listed banquets" })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 text-xs text-slate-600", children: [
                /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "w-3 h-3 rounded-xs bg-[#D5B477]" }),
                  "Daytime"
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "w-3 h-3 rounded-xs bg-[#14243A]" }),
                  "Night"
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "h-64 w-full", children: /* @__PURE__ */ jsx(
              SimpleBarChart,
              {
                data: chartData,
                xKey: "label",
                series: [
                  { dataKey: "dayBookings", name: "Daytime Bookings", fill: "#D5B477" },
                  { dataKey: "nightBookings", name: "Night Bookings", fill: "#14243A" }
                ]
              }
            ) })
          ] }),
          /* @__PURE__ */ jsxs("section", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: [
            /* @__PURE__ */ jsxs("div", { className: "px-6 py-4 border-b border-[#F0EAE0] flex items-center justify-between", children: [
              /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "Latest Pending Registrations" }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setSection("approvals"),
                  className: "text-xs font-semibold text-[#8C6A2B] hover:text-[#14243A] hover:underline",
                  children: "Open Approval Queue →"
                }
              )
            ] }),
            pendingVenues.length === 0 ? /* @__PURE__ */ jsx("div", { className: "p-6 text-sm text-slate-500", children: "All banquet registrations are reviewed. New owner submissions will appear here for approval." }) : /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100", children: pendingVenues.slice(0, 4).map((v) => /* @__PURE__ */ jsxs(
              "div",
              {
                className: "px-6 py-4 flex items-center justify-between gap-4",
                children: [
                  /* @__PURE__ */ jsxs("div", { children: [
                    /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-slate-900", children: v.name }),
                    /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
                      CATEGORY_LABEL[v.category],
                      " · ",
                      v.area,
                      ", ",
                      v.city,
                      " · Owner:",
                      " ",
                      v.ownerName,
                      " · ",
                      v.minCapacity,
                      "–",
                      v.maxCapacity,
                      " guests"
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                    /* @__PURE__ */ jsx(
                      "button",
                      {
                        type: "button",
                        disabled: busyKey === `mod_${v.id}`,
                        onClick: () => handleModerate(v, "approved", false, "active"),
                        className: "px-3.5 py-2 rounded-lg bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454] disabled:opacity-50",
                        children: "Approve"
                      }
                    ),
                    /* @__PURE__ */ jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          setSection("approvals");
                          void handleInspectApproval(v.id);
                        },
                        className: "px-3 py-2 rounded-lg border border-[#DFD6C5] text-xs font-medium text-[#14243A] hover:bg-[#F8F5EF]",
                        children: "Inspect"
                      }
                    )
                  ] })
                ]
              },
              v.id
            )) })
          ] })
        ] }) : section === "approvals" ? /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end justify-between gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Banquet Registration" }),
              /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Review every Banquet & Shade Hall registration submitted from the mobile app. Once approved, listings appear live on the mobile app." })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "flex items-center gap-3", children: /* @__PURE__ */ jsxs("div", { className: "inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setApprovalFilter("pending"),
                  className: `px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${approvalFilter === "pending" ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
                  children: [
                    "Pending (",
                    pendingVenues.length,
                    ")"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setApprovalFilter("approved"),
                  className: `px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${approvalFilter === "approved" ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
                  children: [
                    "Approved (",
                    approvedVenues.length,
                    ")"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setApprovalFilter("rejected"),
                  className: `px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${approvalFilter === "rejected" ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
                  children: [
                    "Rejected (",
                    rejectedVenues.length,
                    ")"
                  ]
                }
              )
            ] }) })
          ] }),
          (() => {
            const registrationRows = approvalFilter === "pending" ? pendingVenues : approvalFilter === "approved" ? approvedVenues : rejectedVenues;
            if (registrationRows.length === 0) {
              return /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2", children: [
                /* @__PURE__ */ jsx(CheckCircle2, { className: "w-8 h-8 text-[#8C6A2B] mx-auto" }),
                /* @__PURE__ */ jsxs("p", { className: "text-base font-semibold text-slate-900", children: [
                  "No ",
                  approvalFilter,
                  " banquet registrations"
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-500", children: "When owners submit a Banquet or Shade Hall registration from the mobile app, all details appear in this table for admin review and approval." })
              ] });
            }
            return /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse", children: [
              /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600", children: [
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Banquet / Shade Hall" }),
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Owner & Manager" }),
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Location" }),
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Capacity & Size" }),
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Shifts & Pricing" }),
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
                /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
              ] }) }),
              /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 text-xs", children: registrationRows.map((v) => {
                const isExpanded = expandedApprovalId === v.id;
                const priv = privateContactCache[v.id];
                return /* @__PURE__ */ jsxs(React.Fragment, { children: [
                  /* @__PURE__ */ jsxs(
                    "tr",
                    {
                      className: `align-top transition-colors ${isExpanded ? "bg-[#FAF7F2]/70" : "hover:bg-slate-50/70"}`,
                      children: [
                        /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 min-w-[230px]", children: /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
                          /* @__PURE__ */ jsx(
                            VenueImage,
                            {
                              src: v.gallery[0],
                              alt: v.name,
                              className: "w-16 h-12 rounded-lg object-cover shrink-0 border border-[#E7DFD1]"
                            }
                          ),
                          /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#14243A] leading-snug", children: v.name }),
                            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 mt-0.5", children: CATEGORY_LABEL[v.category] }),
                            /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                              v.hallCount,
                              " ",
                              v.hallCount === 1 ? "hall" : "halls",
                              v.establishedYear > 0 ? ` · Est. ${v.establishedYear}` : "",
                              ` · ${v.gallery.length} ${v.gallery.length === 1 ? "photo" : "photos"}`
                            ] })
                          ] })
                        ] }) }),
                        /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 min-w-[170px]", children: [
                          /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: v.ownerName || "—" }),
                          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                            "Mgr: ",
                            v.managerName || "—"
                          ] }),
                          /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-mono text-slate-500 mt-0.5", children: [
                            "Desk: ",
                            v.banquetPhone || "—"
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 min-w-[170px]", children: [
                          /* @__PURE__ */ jsxs("p", { className: "font-medium text-slate-900", children: [
                            v.area,
                            ", ",
                            v.city
                          ] }),
                          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: v.country }),
                          v.landmark && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mt-0.5 truncate max-w-[180px]", children: [
                            "Near ",
                            v.landmark
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 min-w-[155px]", children: [
                          /* @__PURE__ */ jsxs("p", { className: "font-mono font-semibold text-slate-900 tabular-nums", children: [
                            v.minCapacity,
                            "–",
                            v.maxCapacity,
                            " guests"
                          ] }),
                          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                            v.sizeSqFt.toLocaleString(),
                            " sq. ft."
                          ] }),
                          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                            SEATING_LABEL[v.seatingArrangement],
                            " ·",
                            " ",
                            v.parkingCapacity,
                            " parking"
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 min-w-[145px]", children: [
                          /* @__PURE__ */ jsx("p", { className: "font-medium text-slate-900", children: SHIFT_LABEL[v.shiftAvailability] }),
                          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 mt-0.5", children: v.pricingEnabled ? `From ${formatCurrency(v.startingPrice)}` : "Custom Quote" }),
                          v.pricingEnabled && v.priceTable.length > 0 && /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                            v.priceTable.length,
                            " price rows"
                          ] })
                        ] }),
                        /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 whitespace-nowrap", children: v.approvalStatus === "approved" ? /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                          /* @__PURE__ */ jsx(
                            "span",
                            {
                              className: `inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${v.status === "active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-600 border border-slate-200"}`,
                              children: v.status === "active" ? "Live on Mobile App" : "Approved · Paused"
                            }
                          ),
                          v.featured && /* @__PURE__ */ jsx("p", { className: "text-[10px] font-semibold text-[#8C6A2B]", children: "Featured Listing" })
                        ] }) : v.approvalStatus === "rejected" ? /* @__PURE__ */ jsx("span", { className: "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200", children: "Rejected" }) : /* @__PURE__ */ jsx("span", { className: "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200", children: "Pending Review" }) }),
                        /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-right whitespace-nowrap", children: /* @__PURE__ */ jsxs("div", { className: "inline-flex items-center gap-1.5", children: [
                          /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              onClick: () => void handleInspectApproval(v.id),
                              className: `px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${isExpanded ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF]"}`,
                              children: isExpanded ? "Hide Details" : "Check Details"
                            }
                          ),
                          v.approvalStatus !== "approved" && /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              disabled: busyKey === `mod_${v.id}`,
                              onClick: () => handleModerate(v, "approved", false, "active"),
                              className: "px-3 py-1.5 rounded-lg bg-[#D5B477] text-[#14243A] text-[11px] font-bold hover:bg-[#C4A05D] disabled:opacity-50",
                              children: "Approve"
                            }
                          )
                        ] }) })
                      ]
                    }
                  ),
                  isExpanded && /* @__PURE__ */ jsx("tr", { className: "bg-[#FAF7F2]", children: /* @__PURE__ */ jsx("td", { colSpan: 7, className: "p-5 border-t border-[#E7DFD1]", children: /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
                    v.rejectionReason && /* @__PURE__ */ jsxs("div", { className: "px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800", children: [
                      /* @__PURE__ */ jsx("span", { className: "font-semibold", children: "Rejection note:" }),
                      " ",
                      v.rejectionReason
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-4", children: [
                      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "1. Basic & Contact Details" }),
                        /* @__PURE__ */ jsxs("dl", { className: "space-y-1 text-xs", children: [
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Banquet Desk" }),
                            /* @__PURE__ */ jsx("dd", { className: "font-mono text-slate-900", children: v.banquetPhone || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Alt Phone" }),
                            /* @__PURE__ */ jsx("dd", { className: "font-mono text-slate-900", children: v.altPhone || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Owner Name" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900 font-medium", children: v.ownerName || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Owner Mobile" }),
                            /* @__PURE__ */ jsx("dd", { className: "font-mono text-slate-900", children: priv === void 0 ? "Loading..." : priv?.ownerMobile || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Owner Email" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900 truncate max-w-[170px]", children: priv === void 0 ? "Loading..." : priv?.ownerEmail || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Manager Name" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900 font-medium", children: v.managerName || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Manager Mobile" }),
                            /* @__PURE__ */ jsx("dd", { className: "font-mono text-slate-900", children: priv === void 0 ? "Loading..." : priv?.managerMobile || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Est. Year" }),
                            /* @__PURE__ */ jsx("dd", { className: "font-mono text-slate-900", children: v.establishedYear > 0 ? v.establishedYear : "—" })
                          ] }),
                          (v.website || v.facebookUrl || v.instagramUrl) && /* @__PURE__ */ jsxs("div", { className: "pt-1.5 border-t border-slate-100 flex flex-wrap gap-2 text-[11px]", children: [
                            v.website && /* @__PURE__ */ jsx(
                              "a",
                              {
                                href: v.website,
                                target: "_blank",
                                rel: "noreferrer",
                                className: "text-[#8C6A2B] underline",
                                children: "Website"
                              }
                            ),
                            v.facebookUrl && /* @__PURE__ */ jsx(
                              "a",
                              {
                                href: v.facebookUrl,
                                target: "_blank",
                                rel: "noreferrer",
                                className: "text-[#8C6A2B] underline",
                                children: "Facebook"
                              }
                            ),
                            v.instagramUrl && /* @__PURE__ */ jsx(
                              "a",
                              {
                                href: v.instagramUrl,
                                target: "_blank",
                                rel: "noreferrer",
                                className: "text-[#8C6A2B] underline",
                                children: "Instagram"
                              }
                            )
                          ] })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "2. Location & Address" }),
                        /* @__PURE__ */ jsxs("dl", { className: "space-y-1 text-xs", children: [
                          /* @__PURE__ */ jsxs("div", { children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Full Address" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900 mt-0.5 leading-relaxed", children: v.address || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Area / Town" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900", children: v.area || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "City / Country" }),
                            /* @__PURE__ */ jsxs("dd", { className: "text-slate-900", children: [
                              v.city,
                              ", ",
                              v.country
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Landmark" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900", children: v.landmark || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Postal Code" }),
                            /* @__PURE__ */ jsx("dd", { className: "font-mono text-slate-900", children: v.postalCode || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Coordinates" }),
                            /* @__PURE__ */ jsxs("dd", { className: "font-mono text-slate-900 text-[11px]", children: [
                              v.mapLat.toFixed(4),
                              ", ",
                              v.mapLng.toFixed(4)
                            ] })
                          ] })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "3. Capacity, Halls & Size" }),
                        /* @__PURE__ */ jsxs("dl", { className: "space-y-1 text-xs", children: [
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Covered Area" }),
                            /* @__PURE__ */ jsxs("dd", { className: "font-mono text-slate-900", children: [
                              v.sizeSqFt.toLocaleString(),
                              " sq. ft."
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Guest Capacity" }),
                            /* @__PURE__ */ jsxs("dd", { className: "font-mono text-slate-900", children: [
                              v.minCapacity,
                              "–",
                              v.maxCapacity,
                              " guests"
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsxs("dt", { className: "text-slate-500", children: [
                              "Halls (",
                              v.hallCount,
                              ")"
                            ] }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900 text-right max-w-[170px]", children: v.hallNames.length > 0 ? v.hallNames.join(", ") : "Main Hall" })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Seating" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900", children: SEATING_LABEL[v.seatingArrangement] })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Parking" }),
                            /* @__PURE__ */ jsxs("dd", { className: "font-mono text-slate-900", children: [
                              v.parkingCapacity,
                              " cars"
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-2", children: [
                            /* @__PURE__ */ jsx("dt", { className: "text-slate-500", children: "Shifts" }),
                            /* @__PURE__ */ jsx("dd", { className: "text-slate-900", children: SHIFT_LABEL[v.shiftAvailability] })
                          ] })
                        ] }),
                        v.description && /* @__PURE__ */ jsx("p", { className: "pt-2 border-t border-slate-100 text-[11px] text-slate-600 leading-relaxed", children: v.description })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-12 gap-4", children: [
                      /* @__PURE__ */ jsxs("div", { className: "col-span-7 bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-3", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "4. Photos & Amenities" }),
                        v.gallery.length > 0 && /* @__PURE__ */ jsx("div", { className: "flex gap-2 overflow-x-auto pb-1", children: v.gallery.map((imgUrl, idx) => /* @__PURE__ */ jsx(
                          VenueImage,
                          {
                            src: imgUrl,
                            alt: `${v.name} photo ${idx + 1}`,
                            className: "w-24 h-16 rounded-lg object-cover shrink-0 border border-[#E7DFD1]"
                          },
                          `${v.id}_img_${idx}`
                        )) }),
                        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: v.amenities.length > 0 ? v.amenities.map((am) => /* @__PURE__ */ jsx(
                          "span",
                          {
                            className: "px-2.5 py-1 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[11px] text-[#14243A]",
                            children: am
                          },
                          am
                        )) : /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-500", children: "No amenities listed." }) })
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "col-span-5 bg-white border border-[#E7DFD1] rounded-xl p-4 space-y-2.5", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "Pricing Breakdown" }),
                        v.pricingEnabled ? /* @__PURE__ */ jsxs(Fragment, { children: [
                          /* @__PURE__ */ jsxs("p", { className: "text-xs font-semibold text-slate-900", children: [
                            "Starting from",
                            " ",
                            /* @__PURE__ */ jsx("span", { className: "font-mono text-[#8C6A2B]", children: formatCurrency(v.startingPrice) })
                          ] }),
                          v.priceTable.length > 0 && /* @__PURE__ */ jsx("table", { className: "w-full text-[11px]", children: /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: v.priceTable.map((row, idx) => /* @__PURE__ */ jsxs("tr", { children: [
                            /* @__PURE__ */ jsxs("td", { className: "py-1 text-slate-700 pr-2", children: [
                              row.label,
                              /* @__PURE__ */ jsxs("span", { className: "text-slate-400", children: [
                                " ",
                                "(",
                                row.unit,
                                ")"
                              ] })
                            ] }),
                            /* @__PURE__ */ jsx("td", { className: "py-1 text-right font-mono font-semibold text-slate-900 whitespace-nowrap", children: formatCurrency(row.amount) })
                          ] }, `${v.id}_pr_${idx}`)) }) })
                        ] }) : /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600", children: "Custom Quote Only" }),
                        v.pricingNote && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 leading-relaxed", children: v.pricingNote })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsx(
                      VenueMapPreview,
                      {
                        lat: v.mapLat,
                        lng: v.mapLng,
                        venueName: v.name,
                        address: `${v.address}, ${v.city}`
                      }
                    ),
                    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7DFD1]", children: [
                      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 flex-1 min-w-[260px]", children: [
                        /* @__PURE__ */ jsx(
                          "input",
                          {
                            type: "text",
                            value: rejectionReasons[v.id] || "",
                            onChange: (e) => setRejectionReasons((prev) => ({
                              ...prev,
                              [v.id]: e.target.value
                            })),
                            placeholder: "Optional rejection note (e.g., incomplete address or unclear photos)...",
                            className: "flex-1 h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            type: "button",
                            disabled: busyKey === `mod_${v.id}`,
                            onClick: () => handleModerate(
                              v,
                              "rejected",
                              false,
                              "paused",
                              rejectionReasons[v.id] || "Please update banquet details and resubmit."
                            ),
                            className: "px-3.5 h-9 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap",
                            children: "Reject Request"
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                        v.approvalStatus === "approved" && /* @__PURE__ */ jsx(
                          "button",
                          {
                            type: "button",
                            disabled: busyKey === `mod_${v.id}`,
                            onClick: () => handleModerate(
                              v,
                              "approved",
                              v.featured,
                              v.status === "active" ? "paused" : "active"
                            ),
                            className: "px-3.5 h-9 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] disabled:opacity-50 whitespace-nowrap",
                            children: v.status === "active" ? "Pause on Mobile App" : "Publish Live on App"
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            type: "button",
                            disabled: busyKey === `mod_${v.id}`,
                            onClick: () => handleModerate(v, "approved", false, "active"),
                            className: "px-4 h-9 rounded-xl bg-[#14243A] text-[#F8F5EF] text-xs font-semibold hover:bg-[#1E3454] disabled:opacity-50 whitespace-nowrap",
                            children: v.approvalStatus === "approved" ? "Keep Live" : "Approve & Publish to App"
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            type: "button",
                            disabled: busyKey === `mod_${v.id}`,
                            onClick: () => handleModerate(v, "approved", true, "active"),
                            className: "px-4 h-9 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] disabled:opacity-50 whitespace-nowrap",
                            children: "Approve & Feature"
                          }
                        )
                      ] })
                    ] })
                  ] }) }) })
                ] }, v.id);
              }) })
            ] }) }) });
          })()
        ] }) : section === "listings" ? /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-slate-900", children: "Manage All Banquets" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Review live listings, toggle Featured placement on the Customer Home Screen, pause listings, or remove entries. New banquets are registered via the mobile app." })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxs("div", { className: "relative flex-1 max-w-md", children: [
              /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: listingSearch,
                  onChange: (e) => setListingSearch(e.target.value),
                  placeholder: "Search by banquet name, city, area, or owner...",
                  className: "w-full h-10 pl-10 pr-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: listingStatusFilter,
                onChange: (e) => setListingStatusFilter(e.target.value),
                "aria-label": "Filter by approval status",
                className: "h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800",
                children: [
                  /* @__PURE__ */ jsxs("option", { value: "all", children: [
                    "All Statuses (",
                    allVenues.length,
                    ")"
                  ] }),
                  /* @__PURE__ */ jsxs("option", { value: "approved", children: [
                    "Approved (",
                    allVenues.filter((v) => v.approvalStatus === "approved").length,
                    ")"
                  ] }),
                  /* @__PURE__ */ jsxs("option", { value: "pending", children: [
                    "Pending (",
                    pendingVenues.length,
                    ")"
                  ] }),
                  /* @__PURE__ */ jsxs("option", { value: "rejected", children: [
                    "Rejected (",
                    rejectedVenues.length,
                    ")"
                  ] })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsx("div", { className: "bg-white border border-slate-200 rounded-2xl overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse", children: [
            /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600", children: [
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-5", children: "Banquet & Category" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Location" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Capacity & Size" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Approval & Visibility" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4 text-center", children: "Featured" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-5 text-right", children: "Actions" })
            ] }) }),
            /* @__PURE__ */ jsxs("tbody", { className: "divide-y divide-slate-100 text-sm", children: [
              filteredListings.map((v) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/60", children: [
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-5", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
                  /* @__PURE__ */ jsx(
                    VenueImage,
                    {
                      src: v.gallery[0],
                      alt: v.name,
                      className: "w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    }
                  ),
                  /* @__PURE__ */ jsxs("div", { children: [
                    /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: v.name }),
                    /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
                      CATEGORY_LABEL[v.category],
                      " · Owner: ",
                      v.ownerName
                    ] })
                  ] })
                ] }) }),
                /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 text-xs text-slate-700", children: [
                  /* @__PURE__ */ jsx("p", { className: "font-medium text-slate-900", children: v.area }),
                  /* @__PURE__ */ jsxs("p", { className: "text-slate-500", children: [
                    v.city,
                    ", ",
                    v.country
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 text-xs text-slate-700 font-mono tabular-nums", children: [
                  /* @__PURE__ */ jsxs("p", { children: [
                    v.minCapacity,
                    "–",
                    v.maxCapacity,
                    " guests"
                  ] }),
                  /* @__PURE__ */ jsxs("p", { className: "text-slate-500", children: [
                    v.sizeSqFt.toLocaleString(),
                    " sq. ft. · ",
                    v.hallCount,
                    " ",
                    v.hallCount === 1 ? "hall" : "halls"
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 text-xs", children: [
                  /* @__PURE__ */ jsx(
                    "p",
                    {
                      className: `font-semibold capitalize ${v.approvalStatus === "approved" ? "text-emerald-800" : v.approvalStatus === "pending" ? "text-amber-700" : "text-rose-700"}`,
                      children: v.approvalStatus
                    }
                  ),
                  /* @__PURE__ */ jsx("p", { className: "text-slate-500 capitalize", children: v.status === "active" ? "Live" : "Paused" })
                ] }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-center", children: /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    disabled: busyKey === `mod_${v.id}`,
                    onClick: () => handleModerate(v, v.approvalStatus, !v.featured, v.status),
                    title: v.featured ? "Remove from Featured" : "Feature on Home Screen",
                    className: `p-2 rounded-lg border transition-colors ${v.featured ? "border-amber-300 bg-amber-50 text-amber-600" : "border-slate-200 text-slate-400 hover:text-slate-700"}`,
                    children: /* @__PURE__ */ jsx(
                      Star,
                      {
                        className: `w-4 h-4 ${v.featured ? "fill-amber-500" : ""}`
                      }
                    )
                  }
                ) }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-5 text-right", children: /* @__PURE__ */ jsxs("div", { className: "inline-flex items-center gap-1.5", children: [
                  v.approvalStatus !== "approved" && /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      disabled: busyKey === `mod_${v.id}`,
                      onClick: () => handleModerate(v, "approved", v.featured, "active"),
                      className: "px-2.5 py-1.5 rounded-lg bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454]",
                      children: "Approve"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleModerate(
                        v,
                        v.approvalStatus,
                        v.featured,
                        v.status === "active" ? "paused" : "active"
                      ),
                      className: "px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50",
                      children: v.status === "active" ? "Pause" : "Activate"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => onPreviewVenue(v),
                      title: "Preview listing",
                      className: "p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50",
                      children: /* @__PURE__ */ jsx(Eye, { className: "w-4 h-4" })
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => void handleStartEdit(v),
                      title: "Edit banquet",
                      className: "p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50",
                      children: /* @__PURE__ */ jsx(Pencil, { className: "w-4 h-4" })
                    }
                  ),
                  confirmDeleteId === v.id ? /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      disabled: busyKey === `del_${v.id}`,
                      onClick: () => void handleDeleteVenue(v),
                      className: "px-2.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800",
                      children: "Confirm"
                    }
                  ) : /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setConfirmDeleteId(v.id),
                      title: "Delete banquet",
                      className: "p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50",
                      children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" })
                    }
                  )
                ] }) })
              ] }, v.id)),
              filteredListings.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "py-10 text-center text-sm text-slate-500", children: "No banquets match your current filter." }) })
            ] })
          ] }) }) })
        ] }) : section === "users" ? /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-end justify-between", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: "Users & Owners" }),
              /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "View signed-in customers and banquet owners and manage their account roles." })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => void loadUsers(),
                className: "min-h-[40px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50",
                children: loadingUsers ? "Refreshing..." : "Refresh Directory"
              }
            )
          ] }),
          /* @__PURE__ */ jsx("div", { className: "bg-white border border-slate-200 rounded-2xl overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse", children: [
            /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600", children: [
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-5", children: "User" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Business / Banquet" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Role" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Listed Halls" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-4", children: "Updated" }),
              /* @__PURE__ */ jsx("th", { className: "py-3.5 px-5 text-right", children: "Role Action" })
            ] }) }),
            /* @__PURE__ */ jsxs("tbody", { className: "divide-y divide-slate-100 text-sm", children: [
              usersList.map((u) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/60", children: [
                /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-5", children: [
                  /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: u.displayName }),
                  /* @__PURE__ */ jsxs("p", { className: "text-xs font-mono text-slate-400", children: [
                    u.id.slice(0, 12),
                    "…"
                  ] })
                ] }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-xs text-slate-700", children: u.businessName || "—" }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-xs font-semibold capitalize", children: /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: u.role === "owner" ? "text-[#8C6A2B]" : "text-slate-600",
                    children: u.role === "owner" ? "Banquet Owner" : "Customer"
                  }
                ) }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700", children: venueCountByOwner[u.id] || 0 }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-xs text-slate-500", children: new Date(u.updatedAtMs).toLocaleDateString() }),
                /* @__PURE__ */ jsx("td", { className: "py-3.5 px-5 text-right", children: /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    disabled: busyKey === `user_${u.id}`,
                    onClick: () => void handleRoleToggle(u),
                    className: "px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50",
                    children: [
                      "Switch to ",
                      u.role === "owner" ? "Customer" : "Banquet Owner"
                    ]
                  }
                ) })
              ] }, u.id)),
              usersList.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "py-10 text-center text-sm text-slate-500", children: "No user profiles recorded yet." }) })
            ] })
          ] }) })
        ] }) : section === "bookings" || section === "calendar" ? (
          /* Bookings Monitor OR Dedicated Availability Calendar Section */
          /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-semibold text-[#14243A]", children: section === "calendar" ? "Availability Calendar" : "Bookings" }),
              /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: section === "calendar" ? "View availability across all registered banquets for December 2026, January–December 2027, and future years — including Available, Booked, and Blocked dates." : "Monitor all booking requests forwarded from Customers to Banquets. Requests are handled directly by banquet owners on the mobile app." })
            ] }),
            section === "bookings" ? /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
              /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-4 gap-4", children: [
                /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Total Requests" }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-[#14243A]", children: bookingCounts.total }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500", children: "Forwarded to banquets" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Pending" }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-amber-700", children: bookingCounts.pending }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500", children: "Awaiting owner reply" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Confirmed" }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-emerald-700", children: bookingCounts.confirmed }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500", children: "Confirmed by owner" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-xs leading-tight text-slate-500", children: "Declined / Cancelled" }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-2xl leading-tight font-bold font-mono tabular-nums text-slate-600", children: bookingCounts.closed }),
                  /* @__PURE__ */ jsx("p", { className: "mt-0.5 text-[11px] leading-tight text-slate-500", children: "Closed requests" })
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
                /* @__PURE__ */ jsxs("div", { className: "relative flex-1 min-w-[240px] max-w-md", children: [
                  /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }),
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "text",
                      value: bookingSearch,
                      onChange: (e) => setBookingSearch(e.target.value),
                      placeholder: "Search customer, banquet, phone, or event type...",
                      className: "w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#DFD6C5] bg-white text-sm text-slate-900"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsx("div", { className: "inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1", children: [
                  { id: "all", label: "All" },
                  { id: "pending", label: "Pending" },
                  { id: "confirmed", label: "Confirmed" },
                  { id: "declined", label: "Declined" },
                  { id: "cancelled", label: "Cancelled" }
                ].map((tab) => /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setBookingStatusFilter(tab.id),
                    className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${bookingStatusFilter === tab.id ? "bg-[#14243A] text-[#D5B477]" : "text-slate-600 hover:text-[#14243A]"}`,
                    children: tab.label
                  },
                  tab.id
                )) })
              ] }),
              filteredBookings.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-1.5", children: [
                /* @__PURE__ */ jsx(Inbox, { className: "w-7 h-7 text-slate-300 mx-auto" }),
                /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No booking requests found" }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Booking requests forwarded from Customers to Banquets appear here for live monitoring." })
              ] }) : /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse", children: [
                /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600", children: [
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Customer" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Forwarded To Banquet" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Event Date & Shift" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Guests & Event" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Owner Quote" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Details" })
                ] }) }),
                /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 text-xs", children: filteredBookings.map((inq) => {
                  const isOpen = expandedBookingId === inq.id;
                  return /* @__PURE__ */ jsxs(React.Fragment, { children: [
                    /* @__PURE__ */ jsxs(
                      "tr",
                      {
                        className: `align-top transition-colors ${isOpen ? "bg-[#FAF7F2]/70" : "hover:bg-slate-50/70"}`,
                        children: [
                          /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 min-w-[180px]", children: [
                            /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: inq.customerName }),
                            /* @__PURE__ */ jsx("p", { className: "text-[11px] font-mono text-slate-600 mt-0.5", children: inq.customerPhone || "—" }),
                            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px]", children: inq.customerEmail || "—" })
                          ] }),
                          /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 min-w-[190px]", children: [
                            /* @__PURE__ */ jsx("p", { className: "font-semibold text-[#14243A]", children: inq.venueName }),
                            inq.servicesRequested.length > 0 && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]", children: inq.servicesRequested.join(" · ") })
                          ] }),
                          /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 whitespace-nowrap", children: [
                            /* @__PURE__ */ jsx("p", { className: "font-medium text-slate-900", children: formatShortDate(inq.eventDate) }),
                            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: inq.shift === "day" ? "Daytime Shift" : "Night Shift" })
                          ] }),
                          /* @__PURE__ */ jsxs("td", { className: "py-3.5 px-4 whitespace-nowrap", children: [
                            /* @__PURE__ */ jsxs("p", { className: "font-mono font-semibold text-slate-900 tabular-nums", children: [
                              inq.guestCount,
                              " guests"
                            ] }),
                            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: inq.eventType })
                          ] }),
                          /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 whitespace-nowrap", children: inq.quotedAmount > 0 ? /* @__PURE__ */ jsx("p", { className: "font-mono font-semibold text-emerald-700 tabular-nums", children: formatCurrency(inq.quotedAmount) }) : /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-400", children: "Awaiting quote" }) }),
                          /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 whitespace-nowrap", children: /* @__PURE__ */ jsx(
                            "span",
                            {
                              className: `inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${inq.status === "confirmed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : inq.status === "pending" ? "bg-amber-50 text-amber-800 border-amber-200" : inq.status === "declined" ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-slate-100 text-slate-600 border-slate-200"}`,
                              children: inq.status
                            }
                          ) }),
                          /* @__PURE__ */ jsx("td", { className: "py-3.5 px-4 text-right whitespace-nowrap", children: /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              onClick: () => setExpandedBookingId(isOpen ? null : inq.id),
                              className: `px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${isOpen ? "border-[#14243A] bg-[#14243A] text-[#D5B477]" : "border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF]"}`,
                              children: isOpen ? "Hide" : "View"
                            }
                          ) })
                        ]
                      }
                    ),
                    isOpen && /* @__PURE__ */ jsx("tr", { className: "bg-[#FAF7F2]", children: /* @__PURE__ */ jsx("td", { colSpan: 7, className: "px-5 py-4 border-t border-[#E7DFD1]", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-4 text-xs", children: [
                      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3.5 space-y-1.5", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "Customer Message" }),
                        /* @__PURE__ */ jsx("p", { className: "text-slate-700 leading-relaxed", children: inq.message || "No additional message provided." })
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3.5 space-y-1.5", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "Services Requested" }),
                        inq.servicesRequested.length > 0 ? /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: inq.servicesRequested.map((srv) => /* @__PURE__ */ jsx(
                          "span",
                          {
                            className: "px-2 py-0.5 rounded-md bg-[#F8F5EF] border border-[#E7DFD1] text-[11px] text-[#14243A]",
                            children: srv
                          },
                          srv
                        )) }) : /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: "Venue hall only (no add-ons listed)." })
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-xl p-3.5 space-y-1.5", children: [
                        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-bold uppercase tracking-wider text-[#8C6A2B]", children: "Banquet Owner Response" }),
                        /* @__PURE__ */ jsxs("p", { className: "text-slate-700", children: [
                          "Status:",
                          " ",
                          /* @__PURE__ */ jsx("span", { className: "font-semibold capitalize", children: inq.status })
                        ] }),
                        /* @__PURE__ */ jsxs("p", { className: "text-slate-700", children: [
                          "Quoted:",
                          " ",
                          /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold", children: inq.quotedAmount > 0 ? formatCurrency(inq.quotedAmount) : "Not quoted yet" })
                        ] }),
                        /* @__PURE__ */ jsx("p", { className: "text-slate-600 leading-relaxed", children: inq.ownerNotes || "No owner notes recorded yet." })
                      ] })
                    ] }) }) })
                  ] }, inq.id);
                }) })
              ] }) }) })
            ] }) : /* @__PURE__ */ jsx(
              AdminAvailabilityCalendar,
              {
                venues: allVenues,
                slots: allSlots,
                adminUser: {
                  uid: user.uid,
                  email: user.email || "",
                  displayName: user.displayName || "Administrator"
                },
                activityLogs,
                loadingLogs,
                onRefreshData,
                onActivityLogged: loadActivityLogs,
                onToast: showToast
              }
            )
          ] })
        ) : null,
        !editingVenue && section === "support" && /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl font-semibold text-[#14243A]", children: "User Support Messages" }),
              /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 mt-1", children: "Review problems reported via the Online Support popup and send replies back to users." })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              [
                { id: "all", label: `All (${supportMessages.length})` },
                {
                  id: "open",
                  label: `Open (${supportMessages.filter((m) => m.status === "open").length})`
                },
                {
                  id: "in_review",
                  label: `In Review (${supportMessages.filter((m) => m.status === "in_review").length})`
                },
                {
                  id: "resolved",
                  label: `Resolved (${supportMessages.filter((m) => m.status === "resolved").length})`
                }
              ].map((tab) => /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setSupportFilter(tab.id),
                  className: `h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors ${supportFilter === tab.id ? "bg-[#14243A] text-[#D5B477]" : "bg-white border border-[#E7DFD1] text-[#14243A] hover:bg-[#F8F5EF]"}`,
                  children: tab.label
                },
                tab.id
              )),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => void loadSupportMessages(),
                  className: "h-9 px-3.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A] hover:bg-[#F8F5EF]",
                  children: "Refresh"
                }
              )
            ] })
          ] }),
          loadingSupport ? /* @__PURE__ */ jsx("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-10 text-center text-sm text-slate-500", children: "Loading support messages..." }) : filteredSupportMessages.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2", children: [
            /* @__PURE__ */ jsx(Headphones, { className: "w-8 h-8 text-[#D5B477] mx-auto" }),
            /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-semibold text-[#14243A]", children: "No support messages in this view" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-500", children: "Messages submitted through the main page Support popup will appear here automatically." })
          ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-4", children: filteredSupportMessages.map((msg) => {
            const draft = supportDrafts[msg.id] ?? {
              status: msg.status,
              reply: msg.adminReply
            };
            return /* @__PURE__ */ jsxs(
              "div",
              {
                className: "bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-4 shadow-xs",
                children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [
                    /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
                      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                        /* @__PURE__ */ jsx(
                          "span",
                          {
                            className: `text-xs font-semibold px-2.5 py-0.5 rounded-lg ${msg.status === "open" ? "bg-[#F6EFE1] text-[#8C6A2B]" : msg.status === "in_review" ? "bg-sky-50 text-sky-800" : "bg-emerald-50 text-emerald-800"}`,
                            children: msg.status === "open" ? "Open" : msg.status === "in_review" ? "In Review" : "Resolved"
                          }
                        ),
                        /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-500", children: SUPPORT_CATEGORY_LABELS[msg.category] }),
                        /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-400", children: "·" }),
                        /* @__PURE__ */ jsx("span", { className: "text-xs font-mono text-slate-500", children: new Date(msg.createdAtMs).toLocaleString() })
                      ] }),
                      /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold text-[#14243A]", children: msg.subject }),
                      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-600", children: [
                        "From ",
                        /* @__PURE__ */ jsx("strong", { className: "text-[#14243A]", children: msg.userName }),
                        " (",
                        msg.userEmail,
                        msg.userPhone ? ` · ${msg.userPhone}` : "",
                        ")"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxs(
                      "button",
                      {
                        type: "button",
                        disabled: busyKey === `sup_del_${msg.id}`,
                        onClick: () => void handleDeleteSupport(msg),
                        className: "h-8 px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium inline-flex items-center gap-1 disabled:opacity-50",
                        children: [
                          /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }),
                          "Delete"
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsx("div", { className: "rounded-xl bg-[#F8F5EF] border border-[#EAE2D3] p-3.5 text-sm text-[#14243A] leading-relaxed whitespace-pre-wrap", children: msg.message }),
                  /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1", children: [
                    /* @__PURE__ */ jsxs("div", { className: "lg:col-span-8", children: [
                      /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-[#14243A] mb-1", children: "Admin Reply (visible to user in Online Support)" }),
                      /* @__PURE__ */ jsx(
                        "textarea",
                        {
                          rows: 2,
                          maxLength: 1e3,
                          value: draft.reply,
                          onChange: (e) => setSupportDrafts((prev) => ({
                            ...prev,
                            [msg.id]: { ...draft, reply: e.target.value }
                          })),
                          placeholder: "Write a helpful response to resolve the user's issue...",
                          className: "w-full p-2.5 rounded-xl border border-[#DFD6C5] bg-white text-sm text-[#14243A] focus:outline-none focus:border-[#A67C37]"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "lg:col-span-4 flex flex-col justify-between gap-2", children: [
                      /* @__PURE__ */ jsxs("div", { children: [
                        /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-[#14243A] mb-1", children: "Ticket Status" }),
                        /* @__PURE__ */ jsxs(
                          "select",
                          {
                            value: draft.status,
                            onChange: (e) => setSupportDrafts((prev) => ({
                              ...prev,
                              [msg.id]: {
                                ...draft,
                                status: e.target.value
                              }
                            })),
                            className: "w-full h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-sm text-[#14243A] focus:outline-none focus:border-[#A67C37]",
                            children: [
                              /* @__PURE__ */ jsx("option", { value: "open", children: "Open" }),
                              /* @__PURE__ */ jsx("option", { value: "in_review", children: "In Review" }),
                              /* @__PURE__ */ jsx("option", { value: "resolved", children: "Resolved" })
                            ]
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxs(
                        "button",
                        {
                          type: "button",
                          disabled: busyKey === `sup_${msg.id}`,
                          onClick: () => void handleSaveSupportReply(msg),
                          className: "w-full h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shadow-xs",
                          children: [
                            /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                            busyKey === `sup_${msg.id}` ? "Saving..." : "Save Reply & Status"
                          ]
                        }
                      )
                    ] })
                  ] })
                ]
              },
              msg.id
            );
          }) })
        ] }),
        !editingVenue && section === "funda" && /* @__PURE__ */ jsx(
          ManageFundaSection,
          {
            entries: fundEntries,
            venues: allVenues,
            loading: loadingFunda,
            onRefresh: loadFunda,
            onToast: showToast
          }
        ),
        !editingVenue && section === "banners" && /* @__PURE__ */ jsx(
          ManageBannersSection,
          {
            banners: bannersList,
            loading: loadingBanners,
            onRefresh: loadBanners,
            onToast: showToast
          }
        ),
        !editingVenue && section === "caterers" && /* @__PURE__ */ jsx(
          ManageCaterersSection,
          {
            user,
            caterers: caterersList,
            posts: catererPostsList,
            loading: loadingCaterers,
            onRefresh: async () => {
              await loadCaterers();
              await onRefreshData();
            },
            onToast: (msg) => showToast("success", msg)
          }
        ),
        !editingVenue && section === "payments" && /* @__PURE__ */ jsx(
          PaymentsSection,
          {
            entries: fundEntries,
            loading: loadingFunda,
            onRefresh: loadFunda,
            onOpenFunda: () => setSection("funda"),
            onToast: showToast
          }
        ),
        !editingVenue && section === "refunds" && /* @__PURE__ */ jsx(RefundsSection, { inquiries: allInquiries, entries: fundEntries }),
        !editingVenue && section === "revenue" && /* @__PURE__ */ jsx(
          RevenueReportsSection,
          {
            entries: fundEntries,
            venues: allVenues,
            inquiries: allInquiries
          }
        ),
        !editingVenue && section === "categories" && /* @__PURE__ */ jsx(
          CategoriesSection,
          {
            venues: allVenues,
            onViewListings: () => setSection("listings")
          }
        ),
        !editingVenue && section === "reviews" && /* @__PURE__ */ jsx(ReviewsSection, { venues: allVenues }),
        !editingVenue && section === "verification" && /* @__PURE__ */ jsx(
          VerificationSection,
          {
            venues: allVenues,
            onOpenRegistration: () => setSection("approvals")
          }
        ),
        !editingVenue && section === "notifications" && /* @__PURE__ */ jsx(
          NotificationsCenterSection,
          {
            pendingVenues,
            pendingInquiries,
            supportMessages,
            onNavigate: (target) => setSection(target),
            onRefresh: async () => {
              await onRefreshData();
              await loadSupportMessages();
            }
          }
        ),
        !editingVenue && section === "complaints" && /* @__PURE__ */ jsx(
          ComplaintsSection,
          {
            messages: supportMessages,
            onRefresh: loadSupportMessages,
            onToast: showToast
          }
        ),
        !editingVenue && section === "roles" && /* @__PURE__ */ jsx(RolesPermissionsSection, { adminEmail: user.email || "", users: usersList }),
        !editingVenue && section === "policies" && /* @__PURE__ */ jsx(TermsPoliciesSection, { onToast: showToast }),
        !editingVenue && section === "settings" && /* @__PURE__ */ jsx(GeneralSettingsSection, { onToast: showToast }),
        !editingVenue && section === "logs" && /* @__PURE__ */ jsx(
          ActivityLogsSection,
          {
            venues: allVenues,
            inquiries: allInquiries,
            supportMessages,
            fundEntries,
            banners: bannersList,
            activityLogs,
            loadingLogs,
            onRefreshLogs: loadActivityLogs
          }
        )
      ] })
    ] }) })
  ] });
}
export {
  AdminPanel
};
