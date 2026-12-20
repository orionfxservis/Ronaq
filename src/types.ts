export type VenueCategory =
  | 'wedding_banquet'
  | 'marriage_hall'
  | 'marquee'
  | 'event_hall'
  | 'conference_hall'
  | 'birthday_party_hall'
  | 'corporate_event_venue';

export type SeatingArrangement =
  | 'theatre_style'
  | 'round_table'
  | 'sofa_seating'
  | 'mixed_seating'
  | 'custom_arrangement';

export type ShiftAvailability = 'day_and_night' | 'night_only' | 'day_only';
export type EventShift = 'day' | 'night';
export type InquiryStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled';
export type SlotStatus = 'booked' | 'blocked';
export type VenueStatus = 'active' | 'paused';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface PriceItem {
  label: string;
  unit: string;
  amount: number;
  note: string;
}

export interface VenuePrivateContact {
  venueId: string;
  ownerId: string;
  ownerMobile: string;
  ownerEmail: string;
  managerMobile: string;
}

export interface Venue {
  id: string;
  ownerId: string;
  // Section A: Basic Banquet Information (public commercial fields)
  ownerName: string;
  managerName: string;
  name: string;
  category: VenueCategory;
  banquetPhone: string;
  altPhone: string;
  establishedYear: number;
  website: string;
  facebookUrl: string;
  instagramUrl: string;
  // Section B: Location & Address + Google Maps
  country: string;
  city: string;
  area: string;
  address: string;
  landmark: string;
  postalCode: string;
  mapLat: number;
  mapLng: number;
  mapPlaceId: string;
  // Section C: Capacity & Size
  description: string;
  sizeSqFt: number;
  minCapacity: number;
  maxCapacity: number;
  hallCount: number;
  hallNames: string[];
  seatingArrangement: SeatingArrangement;
  parkingCapacity: number;
  // Shifts, Amenities, Gallery & Optional Pricing
  shiftAvailability: ShiftAvailability;
  amenities: string[];
  gallery: string[];
  pricingEnabled: boolean;
  startingPrice: number;
  pricingNote: string;
  priceTable: PriceItem[];
  // Admin moderation & ratings
  featured: boolean;
  approvalStatus: ApprovalStatus;
  rejectionReason: string;
  ratingAvg: number;
  reviewCount: number;
  status: VenueStatus;
  createdAtMs: number;
  updatedAtMs: number;
  isShowcase?: boolean;
}

export interface UserProfile {
  id: string;
  displayName: string;
  role: 'customer' | 'owner';
  businessName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AvailabilitySlot {
  id: string;
  venueId: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  shift: EventShift;
  status: SlotStatus;
  eventType: string;
  inquiryId: string;
  isShowcase?: boolean;
}

export interface BookingInquiry {
  id: string;
  venueId: string;
  venueName: string;
  ownerId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  eventDate: string;
  month: string;
  shift: EventShift;
  guestCount: number;
  eventType: string;
  servicesRequested: string[];
  message: string;
  quotedAmount: number;
  ownerNotes: string;
  status: InquiryStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VenueReview {
  id: string;
  venueId: string;
  authorId: string;
  authorName: string;
  rating: number;
  eventType: string;
  comment: string;
  createdAtMs: number;
  isShowcase?: boolean;
}

export interface SearchFilters {
  query: string; // Search Banquet by Name or Location
  location: string; // Preferred Location / Landmark
  city: string; // Selected City
  area: string; // Selected Area / Town
  guestCapacity: string;
  date: string;
  shift: 'any' | 'day' | 'night';
  pricingFilter: 'all' | 'listed' | 'custom' | 'under_300k' | 'under_600k';
  category: 'all' | VenueCategory;
  amenities: string[];
}

export type SupportCategory =
  | 'booking_issue'
  | 'venue_listing'
  | 'account_help'
  | 'pricing_payment'
  | 'other';

export type SupportStatus = 'open' | 'in_review' | 'resolved';

export interface SupportMessage {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  category: SupportCategory;
  subject: string;
  message: string;
  status: SupportStatus;
  adminReply: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type BannerTargetType = 'category' | 'screen';

export interface PromoBanner {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl: string;
  targetType: BannerTargetType;
  targetValue: string;
  sortOrder: number;
  active: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type FundaCategory =
  | 'registration_fee'
  | 'commission'
  | 'subscription'
  | 'payout'
  | 'expense'
  | 'other';

export type FundaDirection = 'inflow' | 'outflow';
export type FundaStatus = 'paid' | 'pending' | 'refunded';
export type FundaPaymentMethod =
  | 'bank_transfer'
  | 'cash'
  | 'jazzcash'
  | 'easypaisa'
  | 'card'
  | 'other';

export interface FundaEntry {
  id: string;
  title: string;
  category: FundaCategory;
  direction: FundaDirection;
  amount: number;
  status: FundaStatus;
  venueName: string;
  ownerName: string;
  paymentMethod: FundaPaymentMethod;
  entryDate: string; // YYYY-MM-DD
  note: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ActivityLogModule =
  | 'availability'
  | 'venue'
  | 'booking'
  | 'funds'
  | 'banner'
  | 'support'
  | 'system';

export interface ActivityLogEntry {
  id: string;
  module: ActivityLogModule;
  action: string;
  actorId: string;
  actorEmail: string;
  actorName: string;
  venueId: string;
  venueName: string;
  targetDate: string; // YYYY-MM-DD or ''
  shift: 'day' | 'night' | 'none';
  previousStatus: string;
  newStatus: string;
  note: string;
  createdAtMs: number;
}

export type AppPanel = 'customer' | 'calendar' | 'owner' | 'admin';
