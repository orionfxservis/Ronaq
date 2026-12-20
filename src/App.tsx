import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Filter,
  Headphones,
  Heart,
  Inbox,
  Laptop,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Star,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import {
  AppPanel,
  AvailabilitySlot,
  BookingInquiry,
  PromoBanner,
  SearchFilters,
  SupportMessage,
  Venue,
  VenueCategory,
} from './types';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  FIREBASE_PROJECT_ID,
  googleProvider,
} from './lib/firebase';
import {
  ensureUserProfile,
  fetchActiveBanners,
  fetchActiveVenues,
  fetchAllAvailabilitySlots,
  fetchAllSupportMessages,
  fetchCustomerInquiries,
  fetchOwnerInquiries,
  fetchOwnerVenues,
} from './lib/firestoreService';
import {
  ALL_AMENITIES,
  CATEGORY_LABEL,
  SHIFT_LABEL,
  SHOWCASE_SLOTS,
  SHOWCASE_VENUES,
  VENUE_CATEGORIES,
} from './data/showcase';
import {
  formatCurrency,
  formatShortDate,
  getAllDatesInMonth,
  getNextAvailableDate,
  getVenueDaySlots,
  isVenueAvailableForSearch,
  venueSupportsShift,
} from './lib/dateUtils';
import { AvailabilityOverview } from './components/AvailabilityOverview';
import { OwnerPanel } from './components/OwnerPanel';
import { AdminPanel, AdminSection } from './components/AdminPanel';
import { LandingPage } from './components/LandingPage';
import { VenueDetailModal } from './components/VenueDetailModal';
import { SupportModal } from './components/SupportModal';
import { FloatingActions } from './components/FloatingActions';
import { VenueImage } from './components/VenueImage';

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  location: '',
  city: '',
  area: '',
  guestCapacity: '',
  date: '',
  shift: 'any',
  pricingFilter: 'all',
  category: 'all',
  amenities: [],
};

interface PromoBannerItem {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  cta: string;
  image: string;
  action:
    | { type: 'category'; category: VenueCategory }
    | { type: 'screen'; screen: 'calendar' | 'register' };
}

const PROMO_BANNERS: PromoBannerItem[] = [
  {
    id: 'banner_wedding',
    kicker: 'Signature Collection',
    title: 'Grand Wedding Banquets',
    subtitle: 'Day & Night Halls · Up to 1,200 Guests',
    cta: 'Explore Halls',
    image: '/src/assets/images/hero_shade_pavilion_1797700079671.jpg',
    action: { type: 'category', category: 'wedding_banquet' },
  },
  {
    id: 'banner_schedule',
    kicker: '2026 – 2027 Calendar',
    title: 'Book Peak Season Dates Early',
    subtitle: 'Live availability across Dec 2026 & all 2027',
    cta: 'View Schedule',
    image: '/src/assets/images/venue_ivory_canopy_1797700079614.jpg',
    action: { type: 'screen', screen: 'calendar' },
  },
  {
    id: 'banner_marquee',
    kicker: 'Outdoor Shade Venues',
    title: 'Garden Marquees & Lawns',
    subtitle: 'Architectural canopies & bespoke catering',
    cta: 'Browse Marquees',
    image: '/src/assets/images/venue_emerald_courtyard_1797700080907.jpg',
    action: { type: 'category', category: 'marquee' },
  },
  {
    id: 'banner_ballroom',
    kicker: 'Luxury Receptions',
    title: 'Crystal Marriage Halls',
    subtitle: 'Central AC · Valet Parking · Bridal Suites',
    cta: 'View Venues',
    image: '/src/assets/images/venue_crystal_grand_ballroom_1797700082702.jpg',
    action: { type: 'category', category: 'marriage_hall' },
  },
  {
    id: 'banner_register',
    kicker: 'For Venue Owners',
    title: 'List Your Banquet on Ronaq (رونق)',
    subtitle: 'Receive verified inquiries & manage shifts',
    cta: 'Register Free',
    image: '/src/assets/images/venue_royal_marquee_1797700083910.jpg',
    action: { type: 'screen', screen: 'register' },
  },
];

function PromoBannerStrip({
  banners,
  onSelectBanner,
  compact = false,
}: {
  banners: PromoBannerItem[];
  onSelectBanner: (banner: PromoBannerItem) => void;
  compact?: boolean;
}) {
  if (banners.length === 0) return null;
  return (
    <section aria-label="Featured promotions" className="w-full overflow-hidden shrink-0">
      <div className="pavilion-banner-track">
        {[0, 1].map((copyIdx) => (
          <div
            key={copyIdx}
            aria-hidden={copyIdx === 1}
            className="flex shrink-0 gap-2.5 pr-2.5"
          >
            {banners.map((banner) => (
              <button
                key={`${banner.id}_${copyIdx}`}
                type="button"
                tabIndex={copyIdx === 1 ? -1 : 0}
                onClick={() => onSelectBanner(banner)}
                className={`relative ${
                  compact ? 'w-[264px] h-[106px]' : 'w-[276px] h-[116px]'
                } rounded-2xl overflow-hidden border border-[#D5B477]/50 bg-[#14243A] text-left shrink-0 shadow-[0_4px_14px_rgba(20,36,58,0.16)] active:scale-[0.98] transition-transform`}
              >
                <VenueImage
                  src={banner.image}
                  alt={banner.title}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#14243A]/95 via-[#14243A]/75 to-[#14243A]/20" />
                <div
                  className={`relative h-full ${
                    compact ? 'p-3' : 'p-3.5'
                  } flex flex-col justify-between`}
                >
                  <div className="space-y-0.5 max-w-[84%]">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-[#D5B477]">
                      {banner.kicker}
                    </p>
                    <h3 className="font-display text-sm font-semibold text-[#F8F5EF] leading-tight truncate">
                      {banner.title}
                    </h3>
                    <p className="text-[10px] text-[#F8F5EF]/85 truncate">
                      {banner.subtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-[#D5B477] text-[#14243A] text-[10px] font-bold shadow-xs">
                    {banner.cta}
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

const CURRENT_MONTH = '2026-12';

function PavilionLogoMark({
  size = 'md',
  inverted = false,
}: {
  size?: 'sm' | 'md';
  inverted?: boolean;
}) {
  const box = size === 'sm' ? 'w-8 h-8 rounded-xl' : 'w-10 h-10 rounded-xl';
  const icon = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <span
      className={`${box} ${
        inverted
          ? 'bg-[#F8F5EF] text-[#14243A] border border-[#D5B477]/40 shadow-xs'
          : 'bg-[#14243A] text-[#D5B477]'
      } flex items-center justify-center shrink-0`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={icon}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 10.5C6.5 6.5 9.5 5 12 4c2.5 1 5.5 2.5 9 6.5" />
        <path d="M5 10.5v8.5h14v-8.5" />
        <path d="M9.5 19v-5.5a2.5 2.5 0 0 1 5 0V19" />
      </svg>
    </span>
  );
}

function formatCompactNextDate(dateStr: string | null): string {
  if (!dateStr) return 'Check schedule';
  const formatted = formatShortDate(dateStr);
  if (dateStr.startsWith('2026-')) {
    return `Next: ${formatted.replace(', 2026', '')}`;
  }
  return `Next: ${formatted.replace(', 2027', ' ’27')}`;
}

interface MobileVenueCardProps {
  venue: Venue;
  nextAvailableDate: string | null;
  saved: boolean;
  compact?: boolean;
  onToggleSave: (venueId: string) => void;
  onSelect: (venue: Venue) => void;
}

function MobileVenueCard({
  venue,
  nextAvailableDate,
  saved,
  compact = false,
  onToggleSave,
  onSelect,
}: MobileVenueCardProps) {
  return (
    <article
      onClick={() => onSelect(venue)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(venue);
        }
      }}
      role="button"
      tabIndex={0}
      className={`${
        compact ? 'w-[216px] shrink-0 snap-start' : 'w-full mx-auto'
      } bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden text-left shadow-[0_2px_10px_rgba(20,36,58,0.05)] active:scale-[0.99] transition-transform focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60 cursor-pointer flex flex-col`}
    >
      <div
        className={`relative w-full overflow-hidden bg-[#F8F5EF] flex items-center justify-center ${
          compact ? 'h-[112px]' : 'aspect-[16/9]'
        }`}
      >
        <VenueImage
          src={venue.gallery[0]}
          alt={venue.name}
          className="w-full h-full object-cover object-center"
        />
        {venue.featured && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#14243A]/92 border border-[#D5B477]/50 backdrop-blur-xs text-[9px] font-semibold text-[#D5B477] shadow-xs">
            Featured
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(venue.id);
          }}
          aria-label={saved ? `Remove ${venue.name} from saved` : `Save ${venue.name}`}
          className={`absolute top-1.5 right-1.5 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center shadow-xs active:scale-90 transition-transform ${
            compact ? 'w-7 h-7' : 'w-8 h-8'
          }`}
        >
          <Heart
            className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${
              saved ? 'fill-rose-600 text-rose-600' : 'text-[#14243A]'
            }`}
          />
        </button>
      </div>

      <div
        className={`flex-1 flex flex-col justify-between ${
          compact ? 'p-2.5 gap-1.5' : 'p-3 gap-2'
        }`}
      >
        <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-500">
            <span className="truncate font-semibold text-[#8C6A2B]">
              {CATEGORY_LABEL[venue.category]}
            </span>
            {venue.reviewCount > 0 && (
              <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#14243A] tabular-nums shrink-0">
                <Star className="w-2.5 h-2.5 text-[#C4A05D] fill-[#D5B477]" />
                {venue.ratingAvg.toFixed(1)}
              </span>
            )}
          </div>

          <h3
            className={`font-display font-semibold text-[#14243A] leading-snug truncate ${
              compact ? 'text-[13px]' : 'text-[15px]'
            }`}
          >
            {venue.name}
          </h3>

          <p className="text-[11px] text-slate-600 flex items-center gap-1 min-w-0">
            <MapPin className="w-3 h-3 text-[#8C6A2B] shrink-0" />
            <span className="truncate">
              {venue.area}, {venue.city}
            </span>
          </p>

          <p className="text-[10px] text-slate-600 flex items-center gap-1 tabular-nums min-w-0">
            <Users className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">
              {venue.minCapacity}–{venue.maxCapacity} guests
              {!compact ? ` · ${SHIFT_LABEL[venue.shiftAvailability]}` : ''}
            </span>
          </p>
        </div>

        <div
          className={`border-t border-[#F0EAE0] flex items-center justify-between gap-1.5 ${
            compact ? 'pt-1.5 text-[10px]' : 'pt-2 text-[11px]'
          }`}
        >
          {venue.pricingEnabled && venue.startingPrice > 0 ? (
            <span className="font-mono font-semibold text-[#14243A] tabular-nums truncate">
              From {formatCurrency(venue.startingPrice)}
            </span>
          ) : (
            <span className="font-medium text-slate-600 truncate">Custom quote</span>
          )}
          <span className="inline-flex items-center gap-0.5 font-mono text-[#14243A] font-semibold tabular-nums shrink-0">
            <CalendarDays className="w-2.5 h-2.5 text-[#8C6A2B] shrink-0" />
            {formatCompactNextDate(nextAvailableDate)}
          </span>
        </div>
      </div>
    </article>
  );
}

interface HorizontalCarouselSectionProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  venues: Venue[];
  keyPrefix: string;
  savedIds: string[];
  nextAvailableMap: Record<string, string | null>;
  onToggleSave: (venueId: string) => void;
  onSelectVenue: (venue: Venue) => void;
}

function HorizontalCarouselSection({
  title,
  subtitle,
  actionLabel,
  onAction,
  venues,
  keyPrefix,
  savedIds,
  nextAvailableMap,
  onToggleSave,
  onSelectVenue,
}: HorizontalCarouselSectionProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollTrack = (direction: -1 | 1) => {
    trackRef.current?.scrollBy({ left: direction * 230, behavior: 'smooth' });
  };

  return (
    <section className="space-y-2 min-w-0">
      <div className="px-4 flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-baseline gap-2">
          <h2 className="font-display text-base font-semibold text-[#14243A] truncate">{title}</h2>
          {subtitle && (
            <span className="text-[11px] font-medium text-[#8C6A2B] shrink-0">{subtitle}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="text-[11px] font-semibold text-[#8C6A2B] hover:text-[#14243A] mr-0.5"
            >
              {actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Scroll ${title} left`}
            className="w-6 h-6 rounded-full border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F6EFE1] flex items-center justify-center active:scale-90 transition-transform"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Scroll ${title} right`}
            className="w-6 h-6 rounded-full border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F6EFE1] flex items-center justify-center active:scale-90 transition-transform"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x snap-x snap-mandatory scroll-px-4 px-4 pb-2.5 flex flex-nowrap items-stretch gap-2.5 pavilion-scrollbar-x"
      >
        {venues.map((venue) => (
          <MobileVenueCard
            key={`${keyPrefix}_${venue.id}`}
            venue={venue}
            compact
            saved={savedIds.includes(venue.id)}
            onToggleSave={onToggleSave}
            nextAvailableDate={nextAvailableMap[venue.id] ?? null}
            onSelect={onSelectVenue}
          />
        ))}
        <span className="w-1.5 shrink-0" aria-hidden="true" />
      </div>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [desktopView, setDesktopView] = useState<'landing' | 'admin'>(() => {
    if (typeof window === 'undefined') return 'landing';
    const hash = window.location.hash.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    return hash === '#admin' || params.get('page') === 'admin' ? 'admin' : 'landing';
  });
  const [adminInitialSection, setAdminInitialSection] = useState<AdminSection>('overview');

  const openAdminConsole = (targetSection: AdminSection = 'overview') => {
    setAdminInitialSection(targetSection);
    setDesktopView('admin');
    try {
      window.history.pushState(null, '', '#admin');
    } catch {
      // ignore restricted history
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLandingPage = () => {
    setDesktopView('landing');
    try {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    } catch {
      // ignore restricted history
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashOrPop = () => {
      const hash = window.location.hash.toLowerCase();
      setDesktopView(hash === '#admin' ? 'admin' : 'landing');
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const [panel, setPanel] = useState<AppPanel>('customer');
  const [ownerInitialTab, setOwnerInitialTab] = useState<
    'register' | 'venues' | 'calendar' | 'bookings'
  >('venues');

  const [liveVenues, setLiveVenues] = useState<Venue[]>([]);
  const [liveBanners, setLiveBanners] = useState<PromoBanner[]>([]);
  const [managedVenues, setManagedVenues] = useState<Venue[]>([]);
  const [liveSlots, setLiveSlots] = useState<AvailabilitySlot[]>([]);
  const [ownerInquiries, setOwnerInquiries] = useState<BookingInquiry[]>([]);
  const [customerInquiries, setCustomerInquiries] = useState<BookingInquiry[]>([]);
  const [adminSupportMessages, setAdminSupportMessages] = useState<SupportMessage[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('pavilion_saved_venues');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const toggleSaveVenue = (venueId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(venueId)
        ? prev.filter((id) => id !== venueId)
        : [...prev, venueId];
      try {
        window.localStorage.setItem('pavilion_saved_venues', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [selectedInitialDate, setSelectedInitialDate] = useState<string | undefined>(undefined);
  const [authError, setAuthError] = useState<{
    message: string;
    unauthorizedDomain?: string;
    code?: string;
  } | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const mobileScrollRef = useRef<HTMLDivElement | null>(null);

  // Google Maps Demo Key Quota Listener (Tier 1 & Tier 2)
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Firebase Auth listener + Admin check + User profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      let adminFlag =
        Boolean(nextUser.emailVerified) &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (!adminFlag && nextUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          if (adminSnap.exists() && adminSnap.data()?.active === true) {
            adminFlag = true;
          }
        } catch {
          // non-admin read denied or missing doc
        }
      }

      setIsAdmin(adminFlag);
      setAuthReady(true);

      try {
        await ensureUserProfile(nextUser.uid, nextUser.displayName || 'Ronaq User');
      } catch {
        // non-blocking
      }
    });
    return () => unsub();
  }, []);

  const refreshData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [activeVenues, slots, activeBanners] = await Promise.all([
        fetchActiveVenues(),
        fetchAllAvailabilitySlots(),
        fetchActiveBanners().catch(() => [] as PromoBanner[]),
      ]);
      setLiveVenues(activeVenues);
      setLiveSlots(slots);
      setLiveBanners(activeBanners);

      if (user) {
        const [ownedOrAll, ownInq, custInq, supMsgs] = await Promise.all([
          fetchOwnerVenues(user.uid, isAdmin),
          fetchOwnerInquiries(user.uid, isAdmin),
          fetchCustomerInquiries(user.uid),
          isAdmin
            ? fetchAllSupportMessages().catch(() => [] as SupportMessage[])
            : Promise.resolve([] as SupportMessage[]),
        ]);
        setManagedVenues(ownedOrAll);
        setOwnerInquiries(ownInq);
        setCustomerInquiries(custInq);
        setAdminSupportMessages(supMsgs);
      } else {
        setManagedVenues([]);
        setOwnerInquiries([]);
        setCustomerInquiries([]);
        setAdminSupportMessages([]);
      }
    } catch (err) {
      console.error('Data sync error:', err);
    } finally {
      setLoadingData(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady) {
      void refreshData();
    }
  }, [authReady, refreshData]);

  const scrollMobileTop = () => {
    if (mobileScrollRef.current) {
      mobileScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    setCopiedDomain(false);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';

      if (code === 'auth/unauthorized-domain') {
        const hostname = window.location.hostname;
        setAuthError({
          code,
          unauthorizedDomain: hostname,
          message: `This domain (${hostname}) is not authorized in Firebase Authentication for project "${FIREBASE_PROJECT_ID}".`,
        });
      } else if (code === 'auth/popup-blocked') {
        setAuthError({
          code,
          message: 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.',
        });
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError({
          code,
          message: 'Sign-in was cancelled before finishing. Please try again.',
        });
      } else if (code === 'auth/network-request-failed') {
        setAuthError({
          code,
          message: 'Network error during sign-in. Please check your connection and try again.',
        });
      } else {
        setAuthError({
          code,
          message: err instanceof Error ? err.message : 'Sign-in could not be completed.',
        });
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopyDomain = async (domain: string) => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // clipboard unavailable in restricted iframe contexts
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    if (panel === 'admin') {
      setPanel('customer');
    }
  };

  const openMobileScreen = (target: 'customer' | 'calendar' | 'register' | 'owner') => {
    if (target === 'register') {
      setOwnerInitialTab('register');
      setPanel('owner');
    } else if (target === 'owner') {
      setOwnerInitialTab('venues');
      setPanel('owner');
    } else {
      setPanel(target);
    }
    scrollMobileTop();
  };

  const usingShowcase = liveVenues.length === 0;
  const catalogVenues = useMemo(
    () => (usingShowcase ? SHOWCASE_VENUES : liveVenues),
    [usingShowcase, liveVenues],
  );
  const catalogSlots = useMemo(
    () => (usingShowcase ? SHOWCASE_SLOTS : liveSlots),
    [usingShowcase, liveSlots],
  );

  const myOwnedVenues = useMemo(
    () => (user ? managedVenues.filter((v) => v.ownerId === user.uid) : []),
    [managedVenues, user],
  );
  const myOwnedInquiries = useMemo(
    () => (user ? ownerInquiries.filter((i) => i.ownerId === user.uid) : []),
    [ownerInquiries, user],
  );

  const locationOptions = useMemo(() => {
    const set = new Set<string>();
    for (const v of catalogVenues) {
      if (v.city) set.add(v.city);
      if (v.area && v.city) set.add(`${v.area}, ${v.city}`);
    }
    return Array.from(set).sort();
  }, [catalogVenues]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const v of catalogVenues) {
      if (v.city) set.add(v.city);
    }
    return Array.from(set).sort();
  }, [catalogVenues]);

  const areaOptions = useMemo(() => {
    const set = new Set<string>();
    const targetCity = filters.city.trim().toLowerCase();
    for (const v of catalogVenues) {
      if (targetCity && v.city.toLowerCase() !== targetCity) continue;
      if (v.area) set.add(v.area);
    }
    return Array.from(set).sort();
  }, [catalogVenues, filters.city]);

  const openDaysMap = useMemo(() => {
    const dates = getAllDatesInMonth(CURRENT_MONTH);
    const map: Record<string, number> = {};
    for (const v of catalogVenues) {
      let count = 0;
      for (const d of dates) {
        const info = getVenueDaySlots(v, d, catalogSlots);
        if (info.state === 'available' || info.state === 'partial') count += 1;
      }
      map[v.id] = count;
    }
    return map;
  }, [catalogVenues, catalogSlots]);

  const nextAvailableMap = useMemo(() => {
    const map: Record<string, string | null> = {};
    for (const v of catalogVenues) {
      map[v.id] = getNextAvailableDate(v, catalogSlots, '2026-12-19');
    }
    return map;
  }, [catalogVenues, catalogSlots]);

  const totalOpenDays = useMemo(
    () => Object.values(openDaysMap).reduce((sum, c) => sum + c, 0),
    [openDaysMap],
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.location.trim()) n += 1;
    if (filters.city) n += 1;
    if (filters.area) n += 1;
    if (filters.guestCapacity) n += 1;
    if (filters.date) n += 1;
    if (filters.shift !== 'any') n += 1;
    if (filters.pricingFilter !== 'all') n += 1;
    if (filters.amenities.length > 0) n += filters.amenities.length;
    return n;
  }, [filters]);

  const hasActiveFilters = useMemo(() => {
    return (
      savedOnly ||
      filters.query.trim() !== '' ||
      filters.category !== 'all' ||
      activeFilterCount > 0
    );
  }, [savedOnly, filters, activeFilterCount]);

  const filteredVenues = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minGuests = Number(filters.guestCapacity) || 0;

    return catalogVenues.filter((v) => {
      if (savedOnly && !savedIds.includes(v.id)) return false;
      if (q) {
        const hay = `${v.name} ${v.area} ${v.city} ${v.country} ${v.address} ${CATEGORY_LABEL[v.category]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.location.trim()) {
        const loc = filters.location.trim().toLowerCase();
        const combined = `${v.area}, ${v.city} ${v.address} ${v.landmark}`.toLowerCase();
        if (v.city.toLowerCase() !== loc && !combined.includes(loc)) return false;
      }
      if (filters.city && v.city.toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      if (filters.area && v.area.toLowerCase() !== filters.area.toLowerCase()) {
        return false;
      }
      if (minGuests > 0 && v.maxCapacity < minGuests) return false;
      if (filters.category !== 'all' && v.category !== filters.category) return false;
      if (filters.shift !== 'any' && !venueSupportsShift(v, filters.shift)) return false;
      if (filters.date && !isVenueAvailableForSearch(v, filters.date, filters.shift, catalogSlots)) {
        return false;
      }
      if (filters.pricingFilter === 'listed' && !v.pricingEnabled) return false;
      if (filters.pricingFilter === 'custom' && v.pricingEnabled) return false;
      if (
        filters.pricingFilter === 'under_300k' &&
        (!v.pricingEnabled || v.startingPrice <= 0 || v.startingPrice > 300000)
      ) {
        return false;
      }
      if (
        filters.pricingFilter === 'under_600k' &&
        (!v.pricingEnabled || v.startingPrice <= 0 || v.startingPrice > 600000)
      ) {
        return false;
      }
      if (filters.amenities.length > 0) {
        for (const am of filters.amenities) {
          if (!v.amenities.includes(am)) return false;
        }
      }
      return true;
    });
  }, [catalogVenues, catalogSlots, filters, savedOnly, savedIds]);

  const featuredVenues = useMemo(
    () => catalogVenues.filter((v) => v.featured),
    [catalogVenues],
  );
  const availableThisMonthVenues = useMemo(
    () =>
      [...catalogVenues]
        .filter((v) => (openDaysMap[v.id] || 0) > 0)
        .sort((a, b) => (openDaysMap[b.id] || 0) - (openDaysMap[a.id] || 0)),
    [catalogVenues, openDaysMap],
  );
  const popularVenues = useMemo(
    () =>
      [...catalogVenues].sort(
        (a, b) => b.ratingAvg * 10 + b.reviewCount - (a.ratingAvg * 10 + a.reviewCount),
      ),
    [catalogVenues],
  );
  const recentlyAddedVenues = useMemo(
    () => [...catalogVenues].sort((a, b) => b.createdAtMs - a.createdAtMs),
    [catalogVenues],
  );

  const toggleAmenityFilter = (amenity: string) => {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const pendingRegistrations = useMemo(
    () => managedVenues.filter((v) => v.approvalStatus === 'pending'),
    [managedVenues],
  );
  const pendingApprovalsCount = pendingRegistrations.length;
  const pendingBookingRequests = useMemo(
    () => ownerInquiries.filter((i) => i.status === 'pending'),
    [ownerInquiries],
  );
  const openSupportAlerts = useMemo(
    () => adminSupportMessages.filter((m) => m.status !== 'resolved'),
    [adminSupportMessages],
  );
  const totalAdminAlerts =
    pendingRegistrations.length + pendingBookingRequests.length + openSupportAlerts.length;

  const recentAdminAlerts = useMemo(() => {
    const items: {
      id: string;
      kind: 'registration' | 'booking' | 'support';
      section: AdminSection;
      title: string;
      subtitle: string;
      createdAtMs: number;
    }[] = [
      ...pendingRegistrations.map((v) => ({
        id: `reg_${v.id}`,
        kind: 'registration' as const,
        section: 'approvals' as AdminSection,
        title: `Registration: ${v.name}`,
        subtitle: `${v.city} · Owner: ${v.ownerName || 'New submission'}`,
        createdAtMs: v.createdAtMs,
      })),
      ...pendingBookingRequests.map((i) => ({
        id: `bkg_${i.id}`,
        kind: 'booking' as const,
        section: 'bookings' as AdminSection,
        title: `Booking Request: ${i.venueName}`,
        subtitle: `${i.customerName} · ${formatShortDate(i.eventDate)} (${i.shift})`,
        createdAtMs: i.createdAtMs,
      })),
      ...openSupportAlerts.map((m) => ({
        id: `sup_${m.id}`,
        kind: 'support' as const,
        section: 'support' as AdminSection,
        title: `Support: ${m.subject}`,
        subtitle: `${m.userName} · ${m.category.replace('_', ' ')}`,
        createdAtMs: m.createdAtMs,
      })),
    ];
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 6);
  }, [pendingRegistrations, pendingBookingRequests, openSupportAlerts]);

  useEffect(() => {
    if (!notifOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

  const activeBanners = useMemo<PromoBannerItem[]>(() => {
    if (liveBanners.length === 0) return PROMO_BANNERS;
    return liveBanners.map((b) => ({
      id: b.id,
      kicker: b.kicker,
      title: b.title,
      subtitle: b.subtitle,
      cta: b.ctaLabel,
      image: b.imageUrl,
      action:
        b.targetType === 'screen'
          ? {
              type: 'screen',
              screen: b.targetValue === 'register' ? 'register' : 'calendar',
            }
          : {
              type: 'category',
              category: (VENUE_CATEGORIES.some((c) => c.value === b.targetValue)
                ? b.targetValue
                : 'wedding_banquet') as VenueCategory,
            },
    }));
  }, [liveBanners]);

  // Strict separation: Mobile (< 1024px) runs ONLY the App; Laptop (>= 1024px) runs ONLY the Admin Panel
  const isMobileAppActive = !isDesktop;

  // Dedicated Mobile App Surface (Full-screen 100dvh, mobile only)
  const mobileAppView = (
    <div className="flex flex-col items-center w-full">
      <div className="relative flex flex-col w-full min-h-[100dvh] bg-[#F8F5EF] overflow-hidden">
        {/* Compact Navy Top Bar for Secondary Mobile Screens (Schedule / Register / Owner) */}
        {panel !== 'customer' && (
          <header className="shrink-0 mx-2 mt-2 bg-gradient-to-b from-[#14243A] to-[#1B2F4B] text-white rounded-[20px] border-2 border-[#A67C37] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs">
            <button
              type="button"
              onClick={() => openMobileScreen('customer')}
              className="flex items-center gap-2.5 text-left min-w-0"
            >
              <PavilionLogoMark size="sm" inverted />
              <div className="min-w-0">
                <p className="font-display text-base font-bold tracking-tight text-[#F8F5EF] leading-tight truncate">
                  Ronaq{' '}
                  <span className="font-urdu text-[0.9em] font-semibold text-[#D5B477]">
                    (<bdi lang="ur" dir="rtl">رونق</bdi>)
                  </span>
                </p>
                <p className="text-[11px] text-[#D5B477] leading-tight truncate">
                  {panel === 'calendar'
                    ? 'Monthly Schedule'
                    : ownerInitialTab === 'register'
                      ? 'Register Your Banquet'
                      : 'Banquet Owner Panel'}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign out"
                  title={user.displayName || user.email || 'Account'}
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 border border-[#D5B477]/30 flex items-center justify-center text-[#F8F5EF] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  aria-label="Sign in"
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 border border-[#D5B477]/30 flex items-center justify-center text-[#F8F5EF] transition-colors"
                >
                  <UserCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </header>
        )}

        {/* Scrollable Mobile Viewport Body */}
        <div
          ref={mobileScrollRef}
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pb-20 lg:pb-4 min-w-0"
        >

          {panel === 'customer' ? (
            <main className="space-y-4 pb-6 min-w-0 overflow-x-hidden">
              {/* Signature Navy Blue Top Header with 2px Golden-Brown Outline */}
              <header className="mx-2 mt-2 bg-gradient-to-b from-[#14243A] to-[#1B2F4B] text-white rounded-[22px] border-2 border-[#A67C37] px-3.5 pt-3 pb-3.5 space-y-2 shadow-[0_6px_18px_rgba(20,36,58,0.16)]">
                {/* Brand Lockup + Gold Register Banquet CTA + Account */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openMobileScreen('customer')}
                    className="flex items-center gap-2 text-left min-w-0"
                  >
                    <PavilionLogoMark size="sm" inverted />
                    <div className="min-w-0">
                      <h1 className="font-display text-[15px] font-bold tracking-tight text-[#F8F5EF] leading-tight whitespace-nowrap">
                        Ronaq{' '}
                        <span className="font-urdu text-[0.92em] font-semibold text-[#D5B477]">
                          (<bdi lang="ur" dir="rtl">رونق</bdi>)
                        </span>
                      </h1>
                      <p className="text-[10px] text-[#D5B477] font-medium leading-tight truncate">
                        Elegant Venues · Grand Events
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openMobileScreen('register')}
                      className="h-8 px-3 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-[11px] font-bold shadow-xs whitespace-nowrap active:scale-95 transition-transform"
                    >
                      Register Banquet
                    </button>
                    {user ? (
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        aria-label="Sign out"
                        title={user.displayName || user.email || 'Account'}
                        className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D5B477]/40 flex items-center justify-center text-[#F8F5EF] shrink-0 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleSignIn()}
                        aria-label="Sign in"
                        className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D5B477]/40 flex items-center justify-center text-[#F8F5EF] shrink-0 transition-colors"
                      >
                        <UserCircle2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Compact Location Selector + Advanced Search Filter Button (Matches Category Card Height) */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 h-9 rounded-xl bg-white text-[#14243A] px-2.5 flex items-center gap-1.5 border border-[#E7DFD1] shadow-xs">
                    <MapPin className="w-3.5 h-3.5 text-[#8C6A2B] shrink-0" />
                    <label htmlFor="mobile-location-select" className="sr-only">
                      Select location
                    </label>
                    <select
                      id="mobile-location-select"
                      value={filters.location}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, location: e.target.value }))
                      }
                      className="w-full bg-transparent text-xs font-semibold text-[#14243A] focus:outline-none truncate cursor-pointer"
                    >
                      <option value="">All Locations</option>
                      {locationOptions.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFilterSheetOpen(true)}
                    aria-label="Open advanced search options"
                    title="Advanced Search"
                    className="relative w-9 h-9 rounded-xl bg-white text-[#14243A] border border-[#D5B477]/70 flex items-center justify-center shadow-xs shrink-0 active:scale-95 transition-transform"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    {activeFilterCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D5B477] text-[#14243A] text-[9px] font-mono font-bold tabular-nums flex items-center justify-center shadow-xs">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Compact White Search Input (Matches Category Card Standard) */}
                <div className="relative">
                  <label htmlFor="mobile-banquet-search" className="sr-only">
                    Search banquet or location
                  </label>
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="mobile-banquet-search"
                    type="text"
                    value={filters.query}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, query: e.target.value }))
                    }
                    placeholder="Search banquet or location"
                    className="w-full h-9 pl-8 pr-8 rounded-xl bg-white text-xs text-[#14243A] placeholder:text-slate-500 border border-[#E7DFD1] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  />
                  {filters.query && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#14243A]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </header>

              {/* Balanced 4-Item Quick-Tap Filter Row (No Scrollbar Needed) */}
              <section aria-label="Quick filters" className="px-4 min-w-0">
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={() => setFilterSheetOpen(true)}
                    className={`flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors ${
                      filters.date
                        ? 'border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold'
                        : 'border-[#E7DFD1] bg-white text-[#14243A]'
                    }`}
                  >
                    <CalendarDays className="w-3 h-3 text-[#8C6A2B] shrink-0" />
                    <span className="truncate">{filters.date || 'Event Date'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterSheetOpen(true)}
                    className={`flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors ${
                      filters.guestCapacity
                        ? 'border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold'
                        : 'border-[#E7DFD1] bg-white text-[#14243A]'
                    }`}
                  >
                    <Users className="w-3 h-3 text-[#8C6A2B] shrink-0" />
                    <span className="truncate">
                      {filters.guestCapacity ? `${filters.guestCapacity}+` : 'Guests'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterSheetOpen(true)}
                    className={`flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center transition-colors ${
                      filters.shift !== 'any'
                        ? 'border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold'
                        : 'border-[#E7DFD1] bg-white text-[#14243A]'
                    }`}
                  >
                    <span className="truncate">
                      {filters.shift === 'any'
                        ? 'Day / Night'
                        : filters.shift === 'day'
                          ? 'Daytime'
                          : 'Night'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavedOnly((s) => !s)}
                    className={`flex-auto min-w-0 h-9 px-2 rounded-full border text-[11px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-colors ${
                      savedOnly
                        ? 'border-rose-700 bg-rose-50 text-rose-800 font-semibold'
                        : 'border-[#E7DFD1] bg-white text-[#14243A]'
                    }`}
                  >
                    <Heart
                      className={`w-3 h-3 shrink-0 ${
                        savedOnly ? 'fill-rose-600 text-rose-600' : 'text-slate-500'
                      }`}
                    />
                    <span className="truncate">
                      Saved{savedIds.length > 0 ? ` (${savedIds.length})` : ''}
                    </span>
                  </button>
                </div>
              </section>

              {/* Banquet Categories — Compact Cards with Visible Horizontal Scrollbar */}
              <section aria-label="Banquet categories" className="space-y-2 min-w-0">
                <div className="px-4 flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#14243A]">
                    Banquet categories
                  </h2>
                  <span className="text-[11px] font-semibold text-[#8C6A2B] tabular-nums">
                    {VENUE_CATEGORIES.length} groups
                  </span>
                </div>
                <div className="w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x scroll-px-4 px-4 pb-2 flex flex-nowrap items-center gap-1.5 pavilion-scrollbar-x">
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, category: 'all' }))}
                    className={`min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap border shrink-0 transition-colors ${
                      filters.category === 'all'
                        ? 'border-[#14243A] bg-[#14243A] text-[#F8F5EF] shadow-xs'
                        : 'border-[#E7DFD1] bg-white text-[#14243A]'
                    }`}
                  >
                    All Banquets
                  </button>
                  {VENUE_CATEGORIES.map((cat, idx) => {
                    const active = filters.category === cat.value;
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            category:
                              prev.category === cat.value ? 'all' : (cat.value as VenueCategory),
                          }))
                        }
                        className={`min-h-[36px] pl-1.5 pr-2.5 rounded-xl text-[11px] font-semibold whitespace-nowrap border shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                          active
                            ? 'border-[#14243A] bg-[#14243A] text-[#F8F5EF] shadow-xs'
                            : 'border-[#E7DFD1] bg-white text-[#14243A]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md text-[10px] font-mono font-bold tabular-nums flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#D5B477] text-[#14243A]'
                              : 'bg-[#F6EFE1] text-[#8C6A2B]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                  <span className="w-1.5 shrink-0" aria-hidden="true" />
                </div>
              </section>

              {/* Main Mobile Feed Content */}
              {loadingData ? (
                <div className="px-4 space-y-4">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[16/10] bg-slate-200" />
                      <div className="p-3.5 space-y-2">
                        <div className="h-3 w-1/2 bg-slate-200 rounded" />
                        <div className="h-4 w-3/4 bg-slate-200 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : hasActiveFilters ? (
                /* Mobile Filtered Search Results */
                <section className="px-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Results ({filteredVenues.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setFilters(DEFAULT_FILTERS);
                        setSavedOnly(false);
                      }}
                      className="min-h-[36px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>

                  {filteredVenues.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
                      <Filter className="w-6 h-6 text-slate-400 mx-auto" />
                      <p className="font-display text-base font-semibold text-slate-900">
                        {savedOnly ? 'No saved banquets yet' : 'No matching banquets found'}
                      </p>
                      <p className="text-xs text-slate-600">
                        {savedOnly
                          ? 'Tap the heart icon on any banquet hall to build your shortlist.'
                          : 'Try clearing your date, guest count, or amenity filter to see all open halls.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFilters(DEFAULT_FILTERS);
                          setSavedOnly(false);
                        }}
                        className="h-11 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold"
                      >
                        Show All Banquets
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {filteredVenues.map((venue) => (
                        <MobileVenueCard
                          key={venue.id}
                          venue={venue}
                          saved={savedIds.includes(venue.id)}
                          onToggleSave={toggleSaveVenue}
                          nextAvailableDate={nextAvailableMap[venue.id] ?? null}
                          onSelect={(v) => {
                            setSelectedInitialDate(filters.date || undefined);
                            setSelectedVenue(v);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </section>
              ) : (
                /* Mobile Home Discovery Feeds — Compact Horizontal Scrollable Carousels */
                <div className="space-y-5 min-w-0">
                  {/* 1. Featured Banquets — Compact Horizontal Scroll */}
                  {featuredVenues.length > 0 && (
                    <HorizontalCarouselSection
                      title="Featured Banquets"
                      subtitle={`${featuredVenues.length} halls`}
                      venues={featuredVenues}
                      keyPrefix="feat"
                      savedIds={savedIds}
                      nextAvailableMap={nextAvailableMap}
                      onToggleSave={toggleSaveVenue}
                      onSelectVenue={(v) => {
                        setSelectedInitialDate(undefined);
                        setSelectedVenue(v);
                      }}
                    />
                  )}

                  {/* 2. Available This Month — Compact Horizontal Scroll */}
                  <HorizontalCarouselSection
                    title="Available This Month"
                    actionLabel="Schedule →"
                    onAction={() => openMobileScreen('calendar')}
                    venues={availableThisMonthVenues}
                    keyPrefix="avail"
                    savedIds={savedIds}
                    nextAvailableMap={nextAvailableMap}
                    onToggleSave={toggleSaveVenue}
                    onSelectVenue={(v) => {
                      setSelectedInitialDate(undefined);
                      setSelectedVenue(v);
                    }}
                  />

                  {/* 3. Popular Banquets — Compact Horizontal Scroll */}
                  <HorizontalCarouselSection
                    title="Popular Banquets"
                    subtitle="Top rated"
                    venues={popularVenues}
                    keyPrefix="pop"
                    savedIds={savedIds}
                    nextAvailableMap={nextAvailableMap}
                    onToggleSave={toggleSaveVenue}
                    onSelectVenue={(v) => {
                      setSelectedInitialDate(undefined);
                      setSelectedVenue(v);
                    }}
                  />

                  {/* 4. Recently Added — Native Mobile Tap List Rows */}
                  <section className="px-4 space-y-2.5">
                    <h2 className="font-display text-lg font-semibold text-[#14243A]">
                      Recently Added
                    </h2>
                    <div className="bg-white border border-[#E7DFD1] rounded-2xl divide-y divide-[#F0EAE0] overflow-hidden shadow-[0_2px_10px_rgba(20,36,58,0.04)]">
                      {recentlyAddedVenues.slice(0, 4).map((venue) => (
                        <button
                          key={`rec_${venue.id}`}
                          type="button"
                          onClick={() => {
                            setSelectedInitialDate(undefined);
                            setSelectedVenue(venue);
                          }}
                          className="w-full p-3 flex items-center gap-3 text-left active:bg-[#F8F5EF] transition-colors"
                        >
                          <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#E7DFD1] bg-[#F8F5EF] flex items-center justify-center">
                            <VenueImage
                              src={venue.gallery[0]}
                              alt={venue.name}
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="font-display text-sm font-semibold text-[#14243A] truncate">
                              {venue.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {venue.area}, {venue.city} · {venue.minCapacity}–{venue.maxCapacity}{' '}
                              guests
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                              <span className="font-mono font-semibold text-[#14243A] tabular-nums truncate">
                                {venue.pricingEnabled && venue.startingPrice > 0
                                  ? `From ${formatCurrency(venue.startingPrice)}`
                                  : 'Custom quote'}
                              </span>
                              <span className="font-mono text-[#8C6A2B] font-semibold tabular-nums shrink-0">
                                {formatCompactNextDate(nextAvailableMap[venue.id] ?? null)}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#8C6A2B]/70 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* 5. All Banquets — Compact Horizontal Scroll */}
                  <HorizontalCarouselSection
                    title={`All Banquets (${catalogVenues.length})`}
                    venues={catalogVenues}
                    keyPrefix="all"
                    savedIds={savedIds}
                    nextAvailableMap={nextAvailableMap}
                    onToggleSave={toggleSaveVenue}
                    onSelectVenue={(v) => {
                      setSelectedInitialDate(undefined);
                      setSelectedVenue(v);
                    }}
                  />

                  {/* Smoothly Scrolling Right-to-Left Promotional Banners (managed from Laptop Admin Panel) */}
                  <PromoBannerStrip
                    banners={activeBanners}
                    onSelectBanner={(banner) => {
                      if (banner.action.type === 'category') {
                        const targetCat = banner.action.category;
                        setFilters((prev) => ({ ...prev, category: targetCat }));
                      } else {
                        openMobileScreen(banner.action.screen);
                      }
                    }}
                  />
                </div>
              )}

              {/* Main Page Footer with Online Support CTA */}
              <footer className="mx-3 mt-2 rounded-2xl bg-[#14243A] border border-[#A67C37]/80 px-4 py-3.5 text-white flex items-center justify-between gap-3 shadow-xs">
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#F8F5EF] leading-tight">
                    Ronaq{' '}
                    <span className="font-urdu text-[0.92em] font-semibold text-[#D5B477]">
                      (<bdi lang="ur" dir="rtl">رونق</bdi>)
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    Facing any issue? Reach our admin team anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSupportModalOpen(true)}
                  className="h-9 px-3.5 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 transition-transform"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  Support
                </button>
              </footer>
            </main>
        ) : panel === 'calendar' ? (
          <AvailabilityOverview
            venues={catalogVenues}
            slots={catalogSlots}
            onSelectVenueDate={(venue, date) => {
              setSelectedInitialDate(date);
              setSelectedVenue(venue);
            }}
          />
        ) : (
          <OwnerPanel
            user={user}
            isAdmin={isAdmin}
            initialTab={ownerInitialTab}
            myVenues={myOwnedVenues}
            allSlots={liveSlots}
            ownerInquiries={myOwnedInquiries}
            customerInquiries={customerInquiries}
            onSignIn={handleSignIn}
            onRefreshData={refreshData}
            onPreviewVenue={(venue) => {
              setSelectedInitialDate(undefined);
              setSelectedVenue(venue);
            }}
          />
        )}
      </div>

      {/* Mobile Fixed Bottom Thumb-Zone Footer Bar (NO Admin Tab) */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed lg:sticky bottom-0 inset-x-0 z-30 shrink-0 bg-white/95 backdrop-blur-md border-t border-[#E7DFD1] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {(
            [
              {
                id: 'customer',
                label: 'Explore',
                icon: Compass,
                active: panel === 'customer' && !supportModalOpen,
              },
              {
                id: 'calendar',
                label: 'Schedule',
                icon: CalendarDays,
                active: panel === 'calendar' && !supportModalOpen,
              },
              {
                id: 'register',
                label: 'Register',
                icon: Plus,
                active: panel === 'owner' && ownerInitialTab === 'register' && !supportModalOpen,
              },
              {
                id: 'owner',
                label: 'Owner',
                icon: Building2,
                active: panel === 'owner' && ownerInitialTab !== 'register' && !supportModalOpen,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSupportModalOpen(false);
                  openMobileScreen(tab.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                  tab.active ? 'text-[#14243A] font-semibold' : 'text-slate-500'
                }`}
              >
                {tab.active && (
                  <span
                    className="absolute top-0 inset-x-3 h-[2.5px] rounded-full bg-[#D5B477]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              supportModalOpen ? 'text-[#14243A] font-semibold' : 'text-[#8C6A2B]'
            }`}
          >
            {supportModalOpen && (
              <span
                className="absolute top-0 inset-x-3 h-[2.5px] rounded-full bg-[#D5B477]"
                aria-hidden="true"
              />
            )}
            <Headphones className="w-5 h-5" />
            <span>Support</span>
          </button>
        </div>
      </nav>

      {/* Mobile Elevated Sheet: Advanced Search Panel + 5 Scrolling Banners Underneath */}
      {filterSheetOpen && (
        <div
          className="fixed lg:absolute inset-0 z-50 bg-[#0D192B]/65 backdrop-blur-xs flex flex-col justify-start pt-3 pb-3 gap-3 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Advanced Search"
        >
          <div className="mx-2.5 bg-white rounded-3xl max-h-[calc(100%-122px)] flex flex-col overflow-hidden shadow-2xl border border-[#E7DFD1]">
            <div className="pt-2 pb-0.5 flex justify-center">
              <span className="w-9 h-1 rounded-full bg-[#DFD6C5]" aria-hidden="true" />
            </div>
            <div className="px-4 py-1.5 border-b border-[#F0EAE0] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#14243A]">
                Advanced Search
              </h2>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                aria-label="Close advanced search"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-[#14243A] hover:bg-[#F8F5EF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-2.5 overflow-y-auto flex-1 min-h-0">
              {/* Row 1: City - Area */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                    City
                  </label>
                  <select
                    value={filters.city}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setFilters((prev) => ({
                        ...prev,
                        city: nextCity,
                        area: '',
                      }));
                    }}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                  >
                    <option value="">All Cities</option>
                    {cityOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                    Area
                  </label>
                  <select
                    value={filters.area}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, area: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                  >
                    <option value="">
                      {filters.city ? `All in ${filters.city}` : 'All Areas'}
                    </option>
                    {areaOptions.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Event Date - Guests */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                    Event Date
                  </label>
                  <input
                    type="date"
                    value={filters.date}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-mono tabular-nums text-[#14243A] focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                    Guests
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={20000}
                    step={50}
                    value={filters.guestCapacity}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, guestCapacity: e.target.value }))
                    }
                    placeholder="e.g. 400"
                    className="w-full h-9 px-2.5 rounded-xl border border-[#DFD6C5] bg-white text-xs font-mono tabular-nums text-[#14243A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                  Event Time / Shift
                </label>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#EFE8DA] rounded-xl">
                  {(
                    [
                      ['any', 'Any Shift'],
                      ['day', 'Daytime'],
                      ['night', 'Night'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, shift: val }))}
                      className={`h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                        filters.shift === val
                          ? 'bg-[#14243A] text-[#D5B477] shadow-xs'
                          : 'text-[#5A677A] hover:text-[#14243A]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                  Pricing Preference (Rs.)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'All Venues'],
                      ['listed', 'Price Listed'],
                      ['custom', 'Custom Quote'],
                      ['under_300k', 'Under Rs. 300,000'],
                      ['under_600k', 'Under Rs. 600,000'],
                    ] as [SearchFilters['pricingFilter'], string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, pricingFilter: val }))
                      }
                      className={`h-8 px-2.5 rounded-xl text-[11px] font-medium border transition-colors ${
                        filters.pricingFilter === val
                          ? 'border-[#14243A] bg-[#14243A] text-[#F8F5EF]'
                          : 'border-[#E7DFD1] bg-white text-[#14243A]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#14243A] mb-1">
                  Amenities
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_AMENITIES.map((am) => {
                    const selected = filters.amenities.includes(am);
                    return (
                      <button
                        key={am}
                        type="button"
                        onClick={() => toggleAmenityFilter(am)}
                        className={`h-8 px-2.5 rounded-xl text-[11px] font-medium border transition-colors ${
                          selected
                            ? 'border-[#14243A] bg-[#F6EFE1] text-[#14243A] font-semibold'
                            : 'border-[#E7DFD1] bg-white text-slate-700'
                        }`}
                      >
                        {am}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-3.5 py-2.5 border-t border-[#E7DFD1] bg-white flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="h-10 px-3.5 rounded-xl border border-[#DFD6C5] text-xs font-semibold text-[#14243A]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="flex-1 h-10 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold transition-colors"
              >
                Show Available Banquets
              </button>
            </div>
          </div>

          {/* Smoothly Scrolling Right-to-Left Banners directly under Advanced Search */}
          <PromoBannerStrip
            compact
            banners={activeBanners}
            onSelectBanner={(banner) => {
              setFilterSheetOpen(false);
              if (banner.action.type === 'category') {
                const targetCat = banner.action.category;
                setFilters((prev) => ({ ...prev, category: targetCat }));
              } else {
                openMobileScreen(banner.action.screen);
              }
            }}
          />
        </div>
      )}

      {/* Mobile Venue Detail Sheet (contained inside mobile app viewport) */}
      {selectedVenue && isMobileAppActive && (
        <VenueDetailModal
          venue={selectedVenue}
          slots={catalogSlots}
          user={user}
          mobileSheet
          onSignIn={handleSignIn}
          onClose={() => {
            setSelectedVenue(null);
            setSelectedInitialDate(undefined);
          }}
          onInquiryCreated={() => {
            void refreshData();
          }}
          onReviewCreated={() => {
            void refreshData();
          }}
          initialDate={selectedInitialDate}
        />
      )}

      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#F2EDE3] text-[#14243A] flex flex-col overflow-x-hidden">
      {/* Mandatory Google Maps Demo Key Quota Banner */}
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2.5 text-sm text-center"
        >
          This app uses a free demo Google Maps key that has reached its daily quota. To restore map
          functionality, switch to your own Google Cloud project with billing enabled and update
          VITE_GOOGLE_MAPS_API_KEY.
        </div>
      )}

      {/* Global Firebase Auth Error Banner (visible across Mobile, Desktop, Admin Panel & Modals) */}
      {authError && (
        <div
          role="alert"
          className="sticky top-0 z-[60] bg-rose-50 border-b border-rose-200 text-rose-950 px-4 py-3 shadow-sm"
        >
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-start gap-2.5 justify-between">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed space-y-1.5 min-w-0">
                <p className="font-semibold text-rose-900">Sign-in failed</p>
                <p className="text-rose-800 break-words">{authError.message}</p>
                {authError.unauthorizedDomain && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-rose-800">
                      Add this domain under Firebase Console → Authentication → Settings → Authorized domains:
                    </span>
                    <code className="px-2 py-0.5 rounded bg-white border border-rose-200 font-mono text-[11px] text-rose-950 break-all">
                      {authError.unauthorizedDomain}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyDomain(authError.unauthorizedDomain!)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-rose-300 text-[11px] font-semibold text-rose-900 hover:bg-rose-100 transition-colors"
                    >
                      {copiedDomain ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy domain
                        </>
                      )}
                    </button>
                    <a
                      href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#14243A] text-[#F8F5EF] text-[11px] font-semibold hover:bg-[#1E3454] transition-colors"
                    >
                      Open Firebase Auth Settings
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="self-end sm:self-start text-xs font-semibold text-rose-800 hover:text-rose-950 underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Dedicated Laptop Admin Console Header (shown ONLY on Laptop Admin view) */}
      {!isMobileAppActive && desktopView === 'admin' && (
        <header className="sticky top-0 z-40 bg-[#14243A] text-white border-b border-[#D5B477]/25">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-4 whitespace-nowrap shrink-0">
              <button
                type="button"
                onClick={openLandingPage}
                className="flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity"
              >
                <PavilionLogoMark size="sm" inverted />
                <span className="font-display text-xl font-semibold tracking-tight text-[#F8F5EF]">
                  Ronaq{' '}
                  <span className="font-urdu text-[0.92em] font-semibold text-[#D5B477]">
                    (<bdi lang="ur" dir="rtl">رونق</bdi>)
                  </span>
                </span>
              </button>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D5B477]/90 border-l border-[#D5B477]/30 pl-3 inline-flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5" />
                Admin Panel
                {isAdmin && pendingApprovalsCount > 0 && (
                  <span className="font-mono tabular-nums text-[#F8F5EF]">
                    ({pendingApprovalsCount})
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {user && isAdmin && (
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    aria-label={
                      totalAdminAlerts > 0
                        ? `Notifications (${totalAdminAlerts} pending)`
                        : 'Notifications'
                    }
                    aria-expanded={notifOpen}
                    onClick={() => {
                      const next = !notifOpen;
                      setNotifOpen(next);
                      if (next) void refreshData();
                    }}
                    className="relative h-9 w-9 rounded-lg border border-[#D5B477]/35 bg-white/10 text-[#F8F5EF] hover:bg-white/20 hover:text-[#D5B477] flex items-center justify-center transition-colors"
                  >
                    <Bell className="w-4 h-4" />
                    {totalAdminAlerts > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center leading-none shadow-sm border border-[#14243A]">
                        {totalAdminAlerts > 99 ? '99+' : totalAdminAlerts}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2.5 w-[360px] max-w-[92vw] rounded-2xl bg-white border border-[#E7DFD1] shadow-2xl overflow-hidden z-50 text-slate-900">
                      <div className="px-4 py-3 border-b border-[#F0EAE0] bg-[#FAF7F2] flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#14243A]">Notifications</p>
                          <p className="text-[11px] text-slate-500">
                            {totalAdminAlerts > 0
                              ? `${totalAdminAlerts} item${totalAdminAlerts === 1 ? '' : 's'} waiting for review`
                              : 'All queues are caught up'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void refreshData()}
                          disabled={loadingData}
                          title="Refresh notifications"
                          className="h-8 w-8 rounded-lg border border-[#DFD6C5] bg-white text-[#14243A] hover:bg-[#F8F5EF] flex items-center justify-center disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`}
                          />
                        </button>
                      </div>

                      {/* Category Summary */}
                      <div className="grid grid-cols-3 divide-x divide-[#F0EAE0] border-b border-[#F0EAE0] text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setAdminInitialSection('approvals');
                            setNotifOpen(false);
                          }}
                          className="py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors"
                        >
                          <p className="text-base font-bold font-mono tabular-nums text-[#8C6A2B] leading-tight">
                            {pendingRegistrations.length}
                          </p>
                          <p className="text-[10px] font-medium text-slate-600 mt-0.5 leading-tight">
                            Registration
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAdminInitialSection('bookings');
                            setNotifOpen(false);
                          }}
                          className="py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors"
                        >
                          <p className="text-base font-bold font-mono tabular-nums text-[#14243A] leading-tight">
                            {pendingBookingRequests.length}
                          </p>
                          <p className="text-[10px] font-medium text-slate-600 mt-0.5 leading-tight">
                            Bookings
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAdminInitialSection('support');
                            setNotifOpen(false);
                          }}
                          className="py-2.5 px-2 hover:bg-[#FAF7F2] transition-colors"
                        >
                          <p className="text-base font-bold font-mono tabular-nums text-rose-600 leading-tight">
                            {openSupportAlerts.length}
                          </p>
                          <p className="text-[10px] font-medium text-slate-600 mt-0.5 leading-tight">
                            Support
                          </p>
                        </button>
                      </div>

                      {/* Recent Alerts Feed */}
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {recentAdminAlerts.length === 0 ? (
                          <div className="px-4 py-8 text-center space-y-1">
                            <Bell className="w-6 h-6 text-slate-300 mx-auto" />
                            <p className="text-xs font-medium text-slate-700">
                              No new notifications
                            </p>
                            <p className="text-[11px] text-slate-500">
                              New Banquet Registrations, Booking Requests, and Support Messages will
                              appear here.
                            </p>
                          </div>
                        ) : (
                          recentAdminAlerts.map((alert) => {
                            const IconComp =
                              alert.kind === 'registration'
                                ? Clock
                                : alert.kind === 'booking'
                                  ? Inbox
                                  : Headphones;
                            const badgeClasses =
                              alert.kind === 'registration'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : alert.kind === 'booking'
                                  ? 'bg-[#F0F4FA] text-[#14243A] border-[#D7E0EE]'
                                  : 'bg-rose-50 text-rose-700 border-rose-200';
                            return (
                              <button
                                key={alert.id}
                                type="button"
                                onClick={() => {
                                  setAdminInitialSection(alert.section);
                                  setNotifOpen(false);
                                }}
                                className="w-full px-4 py-3 text-left hover:bg-[#FAF7F2] transition-colors flex items-start gap-3"
                              >
                                <span
                                  className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${badgeClasses}`}
                                >
                                  <IconComp className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-slate-900 truncate">
                                    {alert.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                    {alert.subtitle}
                                  </p>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={openLandingPage}
                className="text-xs font-medium text-[#F8F5EF]/80 hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                Back to Website
              </button>
              {user ? (
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-slate-200 max-w-[200px] truncate">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="h-9 px-3 rounded-lg border border-[#D5B477]/40 bg-white/10 text-xs font-medium text-[#F8F5EF] hover:bg-white/20 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors whitespace-nowrap"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Mobile (<1024px): Mobile App only | Laptop (>=1024px): Landing Page connected to Admin Panel */}
      {isMobileAppActive ? (
        <div className="flex-1 w-full">{mobileAppView}</div>
      ) : desktopView === 'landing' ? (
        <div className="flex-1">
          <LandingPage
            venues={catalogVenues}
            banners={liveBanners}
            user={user}
            onSignIn={handleSignIn}
            onOpenVenue={(venue) => {
              setSelectedInitialDate(undefined);
              setSelectedVenue(venue);
            }}
            onOpenAdmin={openAdminConsole}
          />

          {selectedVenue && (
            <VenueDetailModal
              venue={selectedVenue}
              slots={catalogSlots}
              user={user}
              onSignIn={handleSignIn}
              onClose={() => {
                setSelectedVenue(null);
                setSelectedInitialDate(undefined);
              }}
              onInquiryCreated={() => {
                void refreshData();
              }}
              onReviewCreated={() => {
                void refreshData();
              }}
              initialDate={selectedInitialDate}
            />
          )}
        </div>
      ) : (
        <div className="flex-1">
          <AdminPanel
            user={user}
            isAdmin={isAdmin}
            allVenues={managedVenues}
            allSlots={liveSlots}
            allInquiries={ownerInquiries}
            initialSection={adminInitialSection}
            activeSection={adminInitialSection}
            onSectionChange={setAdminInitialSection}
            onSupportMessagesChange={setAdminSupportMessages}
            onSignIn={handleSignIn}
            onRefreshData={refreshData}
            onPreviewVenue={(venue) => {
              setSelectedInitialDate(undefined);
              setSelectedVenue(venue);
            }}
          />

          {/* Full-screen venue preview modal when invoked from Laptop Admin Panel */}
          {selectedVenue && (
            <VenueDetailModal
              venue={selectedVenue}
              slots={catalogSlots}
              user={user}
              onSignIn={handleSignIn}
              onClose={() => {
                setSelectedVenue(null);
                setSelectedInitialDate(undefined);
              }}
              onInquiryCreated={() => {
                void refreshData();
              }}
              onReviewCreated={() => {
                void refreshData();
              }}
              initialDate={selectedInitialDate}
            />
          )}
        </div>
      )}
      {/* Global Floating Go to Top & Online Support Buttons */}
      <FloatingActions
        scrollContainerRef={isMobileAppActive ? mobileScrollRef : undefined}
        offsetBottomForNav={isMobileAppActive}
        onOpenSupport={
          isMobileAppActive || desktopView === 'landing'
            ? () => setSupportModalOpen(true)
            : undefined
        }
      />

      {/* Global Online Support Modal (works on both Mobile App and Desktop Landing Page) */}
      {supportModalOpen && (
        <SupportModal
          user={user}
          onSignIn={handleSignIn}
          onClose={() => setSupportModalOpen(false)}
        />
      )}
    </div>
  );
}
