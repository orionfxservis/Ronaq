import { FormEvent, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { PromoBanner, SupportCategory, Venue, VenueCategory } from '../types';
import { CATEGORY_LABEL } from '../data/showcase';
import { formatCurrency } from '../lib/dateUtils';
import { createSupportMessage } from '../lib/firestoreService';
import { VenueImage } from './VenueImage';

export type AdminInitialSection =
  | 'overview'
  | 'approvals'
  | 'funda'
  | 'banners'
  | 'listings'
  | 'users'
  | 'bookings'
  | 'support';

interface HeroSlide {
  image: string;
  title: string;
  subtitle: string;
  location: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    image: '/src/assets/images/landing_hero_banquet_1_1797755534418.jpg',
    title: 'Grand Glass Pavilion',
    subtitle: 'Signature Wedding Banquets · Up to 1,200 Guests',
    location: 'Lahore & Karachi Collection',
  },
  {
    image: '/src/assets/images/landing_hero_marquee_2_1797755534608.jpg',
    title: 'Architectural Garden Marquee',
    subtitle: 'Open-Air Canopies · Day & Night Shifts',
    location: 'Islamabad & Rawalpindi',
  },
  {
    image: '/src/assets/images/landing_hero_ballroom_3_1797755535703.jpg',
    title: 'Crystal Grand Ballroom',
    subtitle: 'Formal Receptions · Central AC & Valet',
    location: 'Clifton & Gulberg',
  },
  {
    image: '/src/assets/images/landing_hero_courtyard_4_1797755534717.jpg',
    title: 'Sandstone Courtyard Terrace',
    subtitle: 'Corporate Dinners & Intimate Nikah Gatherings',
    location: 'DHA & Bahria Town',
  },
];

const CATEGORY_SHOWCASE: {
  category: VenueCategory;
  title: string;
  caption: string;
  image: string;
}[] = [
  {
    category: 'wedding_banquet',
    title: 'Wedding Banquets',
    caption: 'Grand indoor halls built for Barat, Walima, and formal receptions.',
    image: '/src/assets/images/hero_shade_pavilion_1797700079671.jpg',
  },
  {
    category: 'marquee',
    title: 'Garden Marquees',
    caption: 'High-peaked architectural canopies framed by lawns and lighting.',
    image: '/src/assets/images/venue_emerald_courtyard_1797700080907.jpg',
  },
  {
    category: 'marriage_hall',
    title: 'Marriage Halls',
    caption: 'Climate-controlled ballrooms with dedicated bridal suites and parking.',
    image: '/src/assets/images/venue_crystal_grand_ballroom_1797700082702.jpg',
  },
  {
    category: 'corporate_event_venue',
    title: 'Corporate Venues',
    caption: 'Configured for conferences, annual dinners, and executive summits.',
    image: '/src/assets/images/venue_terrace_veranda_1797700084984.jpg',
  },
];

const PROCESS_STEPS = [
  {
    num: '01.',
    title: 'Live Shift Calendars',
    desc: 'Every banquet maintains separate daytime and night booking slots so families verify open dates across 2026 and 2027 before calling.',
  },
  {
    num: '02.',
    title: 'Verified Capacity & Pricing',
    desc: 'Compare guest capacity, seating layouts, hall dimensions, parking space, and transparent optional pricing tables in one place.',
  },
  {
    num: '03.',
    title: 'Direct Owner Registration',
    desc: 'Venue owners list their halls from mobile with Google Maps pins, gallery photos, and instant booking lead notifications.',
  },
  {
    num: '04.',
    title: 'Unified Admin Control',
    desc: 'Platform administrators approve registrations, manage Funda fees and payouts, update mobile banners, and review analytics on laptop.',
  },
];

interface LandingPageProps {
  venues: Venue[];
  banners: PromoBanner[];
  user: User | null;
  onSignIn: () => Promise<void>;
  onOpenVenue: (venue: Venue) => void;
  onOpenAdmin: (section?: AdminInitialSection) => void;
}

export function LandingPage({
  venues,
  banners,
  user,
  onSignIn,
  onOpenVenue,
  onOpenAdmin,
}: LandingPageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | VenueCategory>('all');

  // Contact form state
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState('');
  const [contactCategory, setContactCategory] = useState<SupportCategory>('booking_issue');
  const [contactMessage, setContactMessage] = useState('');
  const [contactBusy, setContactBusy] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      if (!contactName && user.displayName) setContactName(user.displayName);
      if (!contactEmail && user.email) setContactEmail(user.email);
    }
  }, [user, contactName, contactEmail]);

  // Smooth auto-sliding banquet images in header hero
  useEffect(() => {
    if (paused) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [paused]);

  const totalCities = useMemo(() => {
    const s = new Set<string>();
    for (const v of venues) {
      if (v.city.trim()) s.add(v.city.trim().toLowerCase());
    }
    return Math.max(s.size, 1);
  }, [venues]);

  const filteredVenues = useMemo(() => {
    if (activeCategory === 'all') return venues.slice(0, 5);
    return venues.filter((v) => v.category === activeCategory).slice(0, 5);
  }, [venues, activeCategory]);

  const liveActiveBanners = useMemo(
    () => banners.filter((b) => b.active).slice(0, 4),
    [banners],
  );

  const handleCategoryJump = (category: VenueCategory) => {
    setActiveCategory(category);
    const el = document.getElementById('venues');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSuccess(false);

    const name = contactName.trim();
    const email = contactEmail.trim();
    const msg = contactMessage.trim();

    if (name.length < 2) {
      setContactError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (msg.length < 10) {
      setContactError('Please include a short message (at least 10 characters).');
      return;
    }

    if (!user) {
      setContactError('Please sign in with Google first to submit a direct message to the Ronaq team.');
      return;
    }

    setContactBusy(true);
    try {
      await createSupportMessage({
        userId: user.uid,
        userName: name,
        userEmail: user.email || email,
        userPhone: contactPhone.trim(),
        category: contactCategory,
        subject: `Website Inquiry from ${name}`.slice(0, 120),
        message: msg,
      });
      setContactSuccess(true);
      setContactMessage('');
      setContactPhone('');
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Could not send your message. Please try again.');
    } finally {
      setContactBusy(false);
    }
  };

  const currentSlide = HERO_SLIDES[slideIndex];

  return (
    <div id="home" className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#14243A]">
      {/* Top Navigation Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#14243A]/95 backdrop-blur-md text-[#F8F5EF] border-b border-[#D5B477]/20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#home"
            className="font-display text-2xl font-semibold tracking-tight text-[#F8F5EF] whitespace-nowrap shrink-0"
          >
            Ronaq{' '}
            <span className="font-urdu text-[0.9em] font-semibold text-[#D5B477]">
              (<bdi lang="ur" dir="rtl">رونق</bdi>)
            </span>
          </a>

          {/* Zone 2: 5 Concise Navigation Links connected to sections */}
          <nav className="flex items-center gap-6 text-sm font-medium text-[#F8F5EF]/80" aria-label="Main navigation">
            <a
              href="#venues"
              className="hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Venues
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#categories"
              className="hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#for-owners"
              className="hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              For Owners
            </a>
            <a
              href="#contact"
              className="hover:text-[#D5B477] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action connecting directly to Admin Panel */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAdmin('overview')}
              className="h-10 px-5 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-semibold hover:bg-[#C4A05D] transition-colors whitespace-nowrap shrink-0"
            >
              Admin Panel
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Split Hero Header: Left Heading & Tagline | Right HQ Sliding Banquet Images */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Column: Heading, Tagline & Actions */}
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6 py-4">
              <p className="text-sm font-medium text-[#8C6A2B]">
                Shade Halls · Marriage Halls · Marquees
              </p>

              <h1
                className="font-display font-semibold tracking-tight text-[#14243A] leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2.45rem, 4.1vw, 3.75rem)' }}
              >
                Book grand banquet halls with live date clarity.
              </h1>

              <p className="text-base leading-relaxed text-[#14243A]/75 max-w-[54ch]">
                Ronaq (رونق) brings verified wedding banquets, architectural marquees, and
                corporate event spaces together with real-time daytime and night shift calendars,
                clear guest capacities, and direct owner inquiries.
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <a
                  href="#venues"
                  className="h-12 px-7 rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  Explore Venues
                  <ArrowRight className="w-4 h-4 text-[#D5B477]" />
                </a>
                <a
                  href="#for-owners"
                  className="text-sm font-semibold text-[#14243A] hover:text-[#8C6A2B] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  List Your Banquet
                </a>
              </div>

              <div className="pt-4 border-t border-[#E5DDD0] flex items-center gap-6 text-xs text-[#14243A]/70">
                <span>Day &amp; Night Shifts</span>
                <span aria-hidden="true">·</span>
                <span>2026–2027 Calendars</span>
                <span aria-hidden="true">·</span>
                <span>Direct Owner Contact</span>
              </div>
            </div>

            {/* Right Column: HQ Auto-Sliding Banquet Photography */}
            <div
              className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#14243A] min-h-[420px] lg:min-h-[520px] lg:h-full shadow-lg"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              {HERO_SLIDES.map((slide, idx) => (
                <div
                  key={slide.image}
                  aria-hidden={idx !== slideIndex}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                    idx === slideIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <VenueImage
                    src={slide.image}
                    alt={slide.title}
                    className={`w-full h-full object-cover object-center transition-transform duration-[4800ms] ease-out ${
                      idx === slideIndex ? 'scale-105' : 'scale-100'
                    }`}
                  />
                </div>
              ))}

              {/* Measured Contrast Scrim for Crisp Caption Legibility */}
              <div className="absolute inset-0 z-20 bg-gradient-to-t from-[#0D192B]/90 via-[#0D192B]/20 to-transparent pointer-events-none" />

              {/* Bottom Slide Info & Controls */}
              <div className="absolute inset-x-0 bottom-0 z-30 p-6 flex items-end justify-between gap-4">
                <div className="space-y-1 text-[#F8F5EF] min-w-0">
                  <p className="text-xs font-medium text-[#D5B477]">{currentSlide.location}</p>
                  <h2 className="font-display text-2xl font-semibold leading-tight truncate">
                    {currentSlide.title}
                  </h2>
                  <p className="text-sm text-[#F8F5EF]/85 truncate">{currentSlide.subtitle}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous banquet image"
                    onClick={() =>
                      setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                    }
                    className="w-10 h-10 rounded-xl bg-[#0D192B]/70 hover:bg-[#D5B477] text-[#F8F5EF] hover:text-[#14243A] border border-[#F8F5EF]/25 flex items-center justify-center transition-colors backdrop-blur-xs"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next banquet image"
                    onClick={() => setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
                    className="w-10 h-10 rounded-xl bg-[#0D192B]/70 hover:bg-[#D5B477] text-[#F8F5EF] hover:text-[#14243A] border border-[#F8F5EF]/25 flex items-center justify-center transition-colors backdrop-blur-xs"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Slide Progress Bars */}
              <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.title}
                    type="button"
                    aria-label={`View slide ${idx + 1}: ${slide.title}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIndex ? 'w-7 bg-[#D5B477]' : 'w-2.5 bg-[#F8F5EF]/50 hover:bg-[#F8F5EF]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Full-Width Proof Strip below the Hero Split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5DDD0] rounded-2xl divide-x divide-[#EFE8DC]">
            <div className="p-5">
              <p className="text-xs text-[#14243A]/60">Active Banquets</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#14243A]">
                {venues.length}
              </p>
              <p className="mt-0.5 text-xs text-[#14243A]/60">Approved venues on Ronaq</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#14243A]/60">Cities Covered</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#14243A]">
                {totalCities}
              </p>
              <p className="mt-0.5 text-xs text-[#14243A]/60">Major urban wedding hubs</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#14243A]/60">Shift Availability</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#8C6A2B]">
                Day &amp; Night
              </p>
              <p className="mt-0.5 text-xs text-[#14243A]/60">Separate calendar tracking</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#14243A]/60">Booking Horizon</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#14243A]">
                2026–2027
              </p>
              <p className="mt-0.5 text-xs text-[#14243A]/60">13 months live schedule</p>
            </div>
          </div>
        </section>

        {/* Featured Venues Section (Live Firestore Data) */}
        <section id="venues" className="max-w-7xl mx-auto px-6 py-16 scroll-mt-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-medium text-[#8C6A2B]">Featured Collection</p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance">
                Curated banquets ready for your next occasion
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EFE8DC] rounded-xl flex-wrap">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'wedding_banquet', label: 'Wedding' },
                  { id: 'marriage_hall', label: 'Marriage Hall' },
                  { id: 'marquee', label: 'Marquee' },
                  { id: 'corporate_event_venue', label: 'Corporate' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeCategory === tab.id
                      ? 'bg-[#14243A] text-[#D5B477]'
                      : 'text-[#14243A]/75 hover:text-[#14243A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredVenues.length === 0 ? (
            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#14243A]">
                No venues found in this category yet.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="text-sm font-semibold text-[#8C6A2B] underline underline-offset-4"
              >
                Show all featured banquets
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVenues.map((venue, idx) => (
                <button
                  key={venue.id}
                  type="button"
                  onClick={() => onOpenVenue(venue)}
                  className={`group text-left bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden hover:border-[#C4A05D] transition-colors flex flex-col ${
                    idx === 0 && filteredVenues.length >= 4 ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#14243A] ${
                      idx === 0 && filteredVenues.length >= 4 ? 'aspect-[16/9] lg:aspect-[21/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <VenueImage
                      src={venue.gallery[0] || '/src/assets/images/hero_shade_pavilion_1797700079671.jpg'}
                      alt={venue.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#8C6A2B] font-medium">
                        {CATEGORY_LABEL[venue.category]} · {venue.area}, {venue.city}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#14243A] group-hover:text-[#8C6A2B] transition-colors">
                        {venue.name}
                      </h3>
                      <p className="text-sm text-[#14243A]/70 line-clamp-2">{venue.description}</p>
                    </div>
                    <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-between text-xs text-[#14243A]/75">
                      <span className="inline-flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-[#8C6A2B]" />
                          {venue.minCapacity}–{venue.maxCapacity} guests
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Star className="w-3.5 h-3.5 text-[#C4A05D] fill-[#C4A05D]" />
                          {venue.ratingAvg > 0 ? venue.ratingAvg.toFixed(1) : 'New'}
                        </span>
                      </span>
                      <span className="font-semibold text-[#14243A] tabular-nums">
                        {venue.pricingEnabled && venue.startingPrice > 0
                          ? `From ${formatCurrency(venue.startingPrice)}`
                          : 'Custom Quote'}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* How It Works & Platform Architecture — Deep Navy Rhythm Band */}
        <section id="how-it-works" className="bg-[#14243A] text-[#F8F5EF] py-20 scroll-mt-16">
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-[#D5B477]">How It Works</p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-balance">
                Built for families, banquet owners, and platform admins
              </h2>
              <p className="text-base text-[#F8F5EF]/75 leading-relaxed">
                Mobile devices run the fast customer and owner experience, while this desktop
                website connects directly to the full-screen Ronaq Admin Panel.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {PROCESS_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="pt-6 border-t border-[#D5B477]/30 space-y-2"
                >
                  <p className="font-mono text-sm font-semibold text-[#D5B477]">{step.num}</p>
                  <h3 className="font-display text-2xl font-semibold text-[#F8F5EF]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#F8F5EF]/75 leading-relaxed max-w-[56ch]">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Venue Categories Section */}
        <section id="categories" className="max-w-7xl mx-auto px-6 py-20 scroll-mt-16 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-medium text-[#8C6A2B]">Venue Categories</p>
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance">
              Spaces shaped for every celebration
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CATEGORY_SHOWCASE.map((cat) => (
              <button
                key={cat.category}
                type="button"
                onClick={() => handleCategoryJump(cat.category)}
                className="group text-left bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden hover:border-[#C4A05D] transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#14243A]">
                  <VenueImage
                    src={cat.image}
                    alt={cat.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 space-y-1.5 flex-1">
                  <h3 className="font-display text-lg font-semibold text-[#14243A] group-hover:text-[#8C6A2B] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#14243A]/70 leading-relaxed">{cat.caption}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Live Admin-Managed Promotional Banners (when published in Manage Banners) */}
          {liveActiveBanners.length > 0 && (
            <div className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold text-[#14243A]">
                  Featured Seasonal Campaigns
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('banners')}
                  className="text-xs font-semibold text-[#8C6A2B] hover:text-[#14243A] underline underline-offset-4"
                >
                  Manage in Admin Panel
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {liveActiveBanners.map((b) => (
                  <div
                    key={b.id}
                    className="relative h-40 rounded-2xl overflow-hidden bg-[#14243A] flex items-end"
                  >
                    <VenueImage
                      src={b.imageUrl}
                      alt={b.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0D192B]/90 via-[#0D192B]/65 to-transparent" />
                    <div className="relative p-6 space-y-1 text-[#F8F5EF] max-w-md">
                      <p className="text-xs font-medium text-[#D5B477]">{b.kicker}</p>
                      <h4 className="font-display text-xl font-semibold leading-tight">{b.title}</h4>
                      <p className="text-xs text-[#F8F5EF]/80">{b.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* For Venue Owners & Connected Laptop Admin Panel Section */}
        <section id="for-owners" className="bg-[#EFE8DC] py-20 scroll-mt-16 border-y border-[#E2D8C7]">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-medium text-[#8C6A2B]">For Owners &amp; Administrators</p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance">
                Separate mobile operations and full-screen laptop control
              </h2>
              <p className="text-base text-[#14243A]/75 leading-relaxed max-w-[56ch]">
                Banquet owners register their halls, pin locations, and confirm inquiries from any
                mobile browser. Administrators run approvals, Funda ledger accounting, promotional
                banners, and platform reporting from the dedicated laptop console.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenAdmin('overview')}
                  className="h-12 px-7 rounded-xl bg-[#14243A] text-[#D5B477] text-sm font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Open Admin Panel
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('approvals')}
                  className="text-sm font-semibold text-[#14243A] hover:text-[#8C6A2B] underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Review Banquet Registration
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  {
                    section: 'overview' as AdminInitialSection,
                    title: 'Dashboard',
                    desc: 'Live KPIs across registrations, Funda net balance, banners, and shift bookings.',
                  },
                  {
                    section: 'approvals' as AdminInitialSection,
                    title: 'Banquet Registration',
                    desc: 'Verify owner and manager contacts, map pins, and publish approved banquets.',
                  },
                  {
                    section: 'funda' as AdminInitialSection,
                    title: 'Manage Funda',
                    desc: 'Record registration fees, booking commissions, payouts, and platform expenses.',
                  },
                  {
                    section: 'banners' as AdminInitialSection,
                    title: 'Manage Banners',
                    desc: 'Publish, edit, reorder, and hide promotional banners synced to the app.',
                  },
                ]
              ).map((card) => (
                <button
                  key={card.section}
                  type="button"
                  onClick={() => onOpenAdmin(card.section)}
                  className="text-left bg-white border border-[#E2D8C7] hover:border-[#C4A05D] rounded-2xl p-6 space-y-2 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#14243A] group-hover:text-[#8C6A2B] transition-colors">
                      {card.title}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                  </div>
                  <p className="text-xs text-[#14243A]/70 leading-relaxed">{card.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Lead Capture Section */}
        <section id="contact" className="max-w-7xl mx-auto px-6 py-20 scroll-mt-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-medium text-[#8C6A2B]">Contact &amp; Support</p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#14243A] text-balance">
                Speak directly with the Ronaq team
              </h2>
              <p className="text-base text-[#14243A]/75 leading-relaxed">
                Questions about listing your shade hall, verifying a booking, or managing your
                account? Send a message directly to the platform admin inbox.
              </p>
              <div className="pt-4 space-y-2 text-sm text-[#14243A]/75">
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                  Karachi · Lahore · Islamabad · Rawalpindi
                </p>
                <p>Hours: Monday – Sunday, 9:00 AM – 10:00 PM PKT</p>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 bg-white border border-[#E5DDD0] rounded-2xl p-8 space-y-5"
            >
              {contactSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Thank you. Your message has been sent to the Ronaq Admin Panel.</span>
                </div>
              )}

              {contactError && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex flex-wrap items-center justify-between gap-2">
                  <span>{contactError}</span>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="font-semibold underline shrink-0"
                    >
                      Sign in with Google
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#14243A]">Full Name *</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#14243A]">Email Address *</span>
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#14243A]">Phone Number</span>
                  <input
                    type="tel"
                    maxLength={30}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#14243A]">Topic</span>
                  <select
                    value={contactCategory}
                    onChange={(e) => setContactCategory(e.target.value as SupportCategory)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
                  >
                    <option value="booking_issue">Booking Inquiry</option>
                    <option value="venue_listing">Banquet Registration</option>
                    <option value="pricing_payment">Pricing &amp; Funda</option>
                    <option value="account_help">Account Help</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold text-[#14243A]">Message *</span>
                  <textarea
                    required
                    rows={4}
                    maxLength={1200}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Tell us about your event date, guest count, or banquet hall..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477] resize-y"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <p className="text-xs text-[#14243A]/60">
                  {user
                    ? `Signed in as ${user.email}`
                    : 'Sign in with Google to submit directly to the support queue.'}
                </p>
                <button
                  type="submit"
                  disabled={contactBusy}
                  className="h-11 px-7 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {contactBusy ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Connected Footer Mirroring Every Navbar & Admin Link */}
      <footer className="bg-[#0D192B] text-[#F8F5EF] border-t border-[#D5B477]/20">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <a
              href="#home"
              className="font-display text-2xl font-semibold tracking-tight text-[#F8F5EF] inline-block"
            >
              Ronaq{' '}
              <span className="font-urdu text-[0.9em] font-semibold text-[#D5B477]">
                (<bdi lang="ur" dir="rtl">رونق</bdi>)
              </span>
            </a>
            <p className="text-sm text-[#F8F5EF]/70 leading-relaxed max-w-sm">
              Discover and book shade halls, marriage halls, and marquees with live availability
              calendars, verified capacities, and dedicated owner and admin tools.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-[#D5B477]">Navigation</h3>
            <ul className="space-y-2 text-sm text-[#F8F5EF]/75">
              <li>
                <a href="#home" className="hover:text-[#D5B477] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="#venues" className="hover:text-[#D5B477] transition-colors">
                  Venues
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#D5B477] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#categories" className="hover:text-[#D5B477] transition-colors">
                  Categories
                </a>
              </li>
              <li>
                <a href="#for-owners" className="hover:text-[#D5B477] transition-colors">
                  For Owners
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#D5B477] transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#D5B477]">Admin Panel</h3>
            <ul className="space-y-2 text-sm text-[#F8F5EF]/75">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('overview')}
                  className="hover:text-[#D5B477] transition-colors"
                >
                  Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('approvals')}
                  className="hover:text-[#D5B477] transition-colors"
                >
                  Banquet Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('funda')}
                  className="hover:text-[#D5B477] transition-colors"
                >
                  Manage Funda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('banners')}
                  className="hover:text-[#D5B477] transition-colors"
                >
                  Manage Banners
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAdmin('support')}
                  className="hover:text-[#D5B477] transition-colors"
                >
                  Support Messages
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#F8F5EF]/10">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#F8F5EF]/55">
            <p>© 2026 Ronaq (رونق). All rights reserved.</p>
            <p>Mobile App for Guests &amp; Owners · Laptop Console for Administrators</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
