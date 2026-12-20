import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ApprovalStatus,
  AvailabilitySlot,
  BookingInquiry,
  EventShift,
  InquiryStatus,
  PriceItem,
  SeatingArrangement,
  ShiftAvailability,
  SlotStatus,
  SupportCategory,
  SupportMessage,
  SupportStatus,
  UserProfile,
  Venue,
  VenueCategory,
  VenuePrivateContact,
  VenueReview,
  VenueStatus,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { SHOWCASE_SLOTS, SHOWCASE_VENUES } from '../data/showcase';

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function makeSlotId(venueId: string, date: string, shift: EventShift): string {
  return `${venueId}_${date}_${shift}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function docToVenue(id: string, data: Record<string, unknown>): Venue {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    ownerName: String(data.ownerName ?? ''),
    managerName: String(data.managerName ?? ''),
    name: String(data.name ?? ''),
    category: (data.category as VenueCategory) ?? 'wedding_banquet',
    banquetPhone: String(data.banquetPhone ?? ''),
    altPhone: String(data.altPhone ?? ''),
    establishedYear: Number(data.establishedYear ?? 0),
    website: String(data.website ?? ''),
    facebookUrl: String(data.facebookUrl ?? ''),
    instagramUrl: String(data.instagramUrl ?? ''),
    country: String(data.country ?? ''),
    city: String(data.city ?? ''),
    area: String(data.area ?? ''),
    address: String(data.address ?? ''),
    landmark: String(data.landmark ?? ''),
    postalCode: String(data.postalCode ?? ''),
    mapLat: Number(data.mapLat ?? 24.8607),
    mapLng: Number(data.mapLng ?? 67.0011),
    mapPlaceId: String(data.mapPlaceId ?? ''),
    description: String(data.description ?? ''),
    sizeSqFt: Number(data.sizeSqFt ?? 0),
    minCapacity: Number(data.minCapacity ?? 50),
    maxCapacity: Number(data.maxCapacity ?? 300),
    hallCount: Number(data.hallCount ?? 1),
    hallNames: Array.isArray(data.hallNames) ? data.hallNames.map(String) : [],
    seatingArrangement: (data.seatingArrangement as SeatingArrangement) ?? 'round_table',
    parkingCapacity: Number(data.parkingCapacity ?? 0),
    shiftAvailability: (data.shiftAvailability as ShiftAvailability) ?? 'day_and_night',
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    pricingEnabled: Boolean(data.pricingEnabled),
    startingPrice: Number(data.startingPrice ?? 0),
    pricingNote: String(data.pricingNote ?? ''),
    priceTable: Array.isArray(data.priceTable)
      ? (data.priceTable as PriceItem[]).map((p) => ({
          label: String(p.label ?? ''),
          unit: String(p.unit ?? ''),
          amount: Number(p.amount ?? 0),
          note: String(p.note ?? ''),
        }))
      : [],
    featured: Boolean(data.featured),
    approvalStatus: (data.approvalStatus as ApprovalStatus) ?? 'approved',
    rejectionReason: String(data.rejectionReason ?? ''),
    ratingAvg: Number(data.ratingAvg ?? 0),
    reviewCount: Number(data.reviewCount ?? 0),
    status: (data.status as VenueStatus) ?? 'active',
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function docToSlot(id: string, data: Record<string, unknown>): AvailabilitySlot {
  return {
    id,
    venueId: String(data.venueId ?? ''),
    ownerId: String(data.ownerId ?? ''),
    date: String(data.date ?? ''),
    month: String(data.month ?? ''),
    shift: (data.shift as EventShift) ?? 'night',
    status: (data.status as SlotStatus) ?? 'booked',
    eventType: String(data.eventType ?? ''),
    inquiryId: String(data.inquiryId ?? ''),
  };
}

function docToInquiry(id: string, data: Record<string, unknown>): BookingInquiry {
  return {
    id,
    venueId: String(data.venueId ?? ''),
    venueName: String(data.venueName ?? ''),
    ownerId: String(data.ownerId ?? ''),
    customerId: String(data.customerId ?? ''),
    customerName: String(data.customerName ?? ''),
    customerPhone: String(data.customerPhone ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    eventDate: String(data.eventDate ?? ''),
    month: String(data.month ?? ''),
    shift: (data.shift as EventShift) ?? 'night',
    guestCount: Number(data.guestCount ?? 100),
    eventType: String(data.eventType ?? ''),
    servicesRequested: Array.isArray(data.servicesRequested)
      ? data.servicesRequested.map(String)
      : [],
    message: String(data.message ?? ''),
    quotedAmount: Number(data.quotedAmount ?? 0),
    ownerNotes: String(data.ownerNotes ?? ''),
    status: (data.status as InquiryStatus) ?? 'pending',
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function docToReview(id: string, data: Record<string, unknown>): VenueReview {
  return {
    id,
    venueId: String(data.venueId ?? ''),
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? ''),
    rating: Number(data.rating ?? 5),
    eventType: String(data.eventType ?? ''),
    comment: String(data.comment ?? ''),
    createdAtMs: tsToMs(data.createdAt),
  };
}

function docToUserProfile(id: string, data: Record<string, unknown>): UserProfile {
  return {
    id,
    displayName: String(data.displayName ?? ''),
    role: data.role === 'owner' ? 'owner' : 'customer',
    businessName: String(data.businessName ?? ''),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  preferredRole?: 'customer' | 'owner',
  businessName?: string,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        displayName: (displayName || 'Ronaq User').trim().slice(0, 100),
        role: preferredRole || 'customer',
        businessName: (businessName || '').trim().slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (preferredRole === 'owner' || businessName) {
      const existing = snap.data();
      await updateDoc(ref, {
        displayName: (displayName || String(existing.displayName || 'User')).trim().slice(0, 100),
        role: preferredRole || (existing.role === 'owner' ? 'owner' : 'customer'),
        businessName: (businessName ?? String(existing.businessName || '')).trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), where('role', 'in', ['customer', 'owner']), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToUserProfile(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRole(
  userId: string,
  role: 'customer' | 'owner',
  displayName: string,
  businessName: string,
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: displayName.trim().slice(0, 100),
      role,
      businessName: businessName.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchActiveVenues(): Promise<Venue[]> {
  const path = 'venues';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'active'),
      where('approvalStatus', '==', 'approved'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToVenue(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerVenues(ownerId: string, isAdmin: boolean): Promise<Venue[]> {
  const path = 'venues';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(120))
      : query(collection(db, path), where('ownerId', '==', ownerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToVenue(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchVenuePrivateContact(
  venueId: string,
): Promise<VenuePrivateContact | null> {
  const path = `venues/${venueId}/privateContact/info`;
  try {
    const snap = await getDoc(doc(db, 'venues', venueId, 'privateContact', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      venueId,
      ownerId: String(data.ownerId ?? ''),
      ownerMobile: String(data.ownerMobile ?? ''),
      ownerEmail: String(data.ownerEmail ?? ''),
      managerMobile: String(data.managerMobile ?? ''),
    };
  } catch {
    return null;
  }
}

export async function fetchAllAvailabilitySlots(): Promise<AvailabilitySlot[]> {
  const path = 'availabilitySlots';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['booked', 'blocked']),
      limit(300),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToSlot(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchVenueReviews(venueId: string): Promise<VenueReview[]> {
  const path = `venues/${venueId}/reviews`;
  try {
    const q = query(collection(db, path), where('venueId', '==', venueId), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToReview(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerInquiries(
  ownerId: string,
  isAdmin: boolean,
): Promise<BookingInquiry[]> {
  const path = 'inquiries';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(150))
      : query(collection(db, path), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToInquiry(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCustomerInquiries(customerId: string): Promise<BookingInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), where('customerId', '==', customerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToInquiry(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface VenueFormInput {
  // Section A
  name: string;
  category: VenueCategory;
  banquetPhone: string;
  altPhone: string;
  ownerName: string;
  ownerMobile: string;
  ownerEmail: string;
  managerName: string;
  managerMobile: string;
  establishedYear: number;
  website: string;
  facebookUrl: string;
  instagramUrl: string;
  // Section B
  country: string;
  city: string;
  area: string;
  address: string;
  landmark: string;
  postalCode: string;
  mapLat: number;
  mapLng: number;
  mapPlaceId: string;
  // Section C
  description: string;
  sizeSqFt: number;
  minCapacity: number;
  maxCapacity: number;
  hallCount: number;
  hallNames: string[];
  seatingArrangement: SeatingArrangement;
  parkingCapacity: number;
  // Shifts, Amenities, Gallery, Optional Pricing
  shiftAvailability: ShiftAvailability;
  amenities: string[];
  gallery: string[];
  pricingEnabled: boolean;
  startingPrice: number;
  pricingNote: string;
  priceTable: PriceItem[];
  status: VenueStatus;
}

function sanitizeVenuePayload(input: VenueFormInput) {
  const minCap = Math.max(10, Math.min(50000, Math.round(input.minCapacity)));
  const maxCap = Math.max(minCap, Math.min(50000, Math.round(input.maxCapacity)));
  const hallCount = Math.max(1, Math.min(20, Math.round(input.hallCount || 1)));
  const hallNames = input.hallNames
    .map((h) => h.trim().slice(0, 80))
    .filter((h) => h.length > 0)
    .slice(0, 20);

  const estYear =
    input.establishedYear >= 1900 && input.establishedYear <= 2035
      ? Math.round(input.establishedYear)
      : 0;

  const cleanPriceTable = input.pricingEnabled
    ? input.priceTable
        .filter((item) => item.label.trim().length > 0)
        .slice(0, 10)
        .map((item) => ({
          label: item.label.trim().slice(0, 80),
          unit: (item.unit.trim() || 'per event').slice(0, 40),
          amount: Math.max(0, Math.min(100000000, Number(item.amount) || 0)),
          note: item.note.trim().slice(0, 160),
        }))
    : [];

  const computedStart = input.pricingEnabled
    ? input.startingPrice > 0
      ? Math.min(100000000, Number(input.startingPrice))
      : cleanPriceTable.length > 0
        ? Math.min(...cleanPriceTable.map((p) => p.amount))
        : 0
    : 0;

  return {
    ownerName: input.ownerName.trim().slice(0, 100),
    managerName: input.managerName.trim().slice(0, 100),
    name: input.name.trim().slice(0, 120),
    category: input.category,
    banquetPhone: input.banquetPhone.trim().slice(0, 30),
    altPhone: input.altPhone.trim().slice(0, 30),
    establishedYear: estYear,
    website: input.website.trim().slice(0, 200),
    facebookUrl: input.facebookUrl.trim().slice(0, 200),
    instagramUrl: input.instagramUrl.trim().slice(0, 200),
    country: input.country.trim().slice(0, 60),
    city: input.city.trim().slice(0, 60),
    area: input.area.trim().slice(0, 80),
    address: input.address.trim().slice(0, 240),
    landmark: input.landmark.trim().slice(0, 120),
    postalCode: input.postalCode.trim().slice(0, 20),
    mapLat: Math.max(-90, Math.min(90, Number(input.mapLat) || 24.8607)),
    mapLng: Math.max(-180, Math.min(180, Number(input.mapLng) || 67.0011)),
    mapPlaceId: input.mapPlaceId.trim().slice(0, 200),
    description: input.description.trim().slice(0, 1200),
    sizeSqFt: Math.max(200, Math.min(500000, Math.round(input.sizeSqFt))),
    minCapacity: minCap,
    maxCapacity: maxCap,
    hallCount,
    hallNames,
    seatingArrangement: input.seatingArrangement,
    parkingCapacity: Math.max(0, Math.min(10000, Math.round(input.parkingCapacity || 0))),
    shiftAvailability: input.shiftAvailability,
    amenities: input.amenities.slice(0, 15).map((a) => a.trim().slice(0, 60)),
    gallery: input.gallery.filter((g) => g.trim().length > 0).slice(0, 8),
    pricingEnabled: input.pricingEnabled,
    startingPrice: computedStart,
    pricingNote: input.pricingNote.trim().slice(0, 300),
    priceTable: cleanPriceTable,
    status: input.status,
  };
}

export async function createVenue(
  ownerId: string,
  input: VenueFormInput,
  isAdmin: boolean,
): Promise<string> {
  const venueId = makeSafeId('venue');
  const path = `venues/${venueId}`;
  const clean = sanitizeVenuePayload(input);
  try {
    await setDoc(doc(db, 'venues', venueId), {
      ownerId,
      ...clean,
      featured: false,
      approvalStatus: isAdmin ? 'approved' : 'pending',
      rejectionReason: '',
      ratingAvg: 0,
      reviewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'venues', venueId, 'privateContact', 'info'), {
      venueId,
      ownerId,
      ownerMobile: input.ownerMobile.trim().slice(0, 30),
      ownerEmail: input.ownerEmail.trim().slice(0, 120),
      managerMobile: input.managerMobile.trim().slice(0, 30),
      updatedAt: serverTimestamp(),
    });

    await ensureUserProfile(ownerId, input.ownerName, 'owner', input.name);
    return venueId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVenue(
  venueId: string,
  ownerId: string,
  input: VenueFormInput,
): Promise<void> {
  const path = `venues/${venueId}`;
  const clean = sanitizeVenuePayload(input);
  try {
    await updateDoc(doc(db, 'venues', venueId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });

    if (input.ownerMobile.trim().length >= 5 && input.managerMobile.trim().length >= 5) {
      await setDoc(doc(db, 'venues', venueId, 'privateContact', 'info'), {
        venueId,
        ownerId,
        ownerMobile: input.ownerMobile.trim().slice(0, 30),
        ownerEmail: input.ownerEmail.trim().slice(0, 120),
        managerMobile: input.managerMobile.trim().slice(0, 30),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminModerateVenue(params: {
  venueId: string;
  approvalStatus: ApprovalStatus;
  featured: boolean;
  status: VenueStatus;
  rejectionReason?: string;
}): Promise<void> {
  const path = `venues/${params.venueId}`;
  try {
    await updateDoc(doc(db, 'venues', params.venueId), {
      approvalStatus: params.approvalStatus,
      featured: params.featured,
      status: params.status,
      rejectionReason: (params.rejectionReason ?? '').trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVenue(venueId: string): Promise<void> {
  const path = `venues/${venueId}`;
  try {
    await deleteDoc(doc(db, 'venues', venueId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertAvailabilitySlot(params: {
  venueId: string;
  ownerId: string;
  date: string;
  shift: EventShift;
  status: SlotStatus;
  eventType: string;
  inquiryId?: string;
}): Promise<string> {
  const slotId = makeSlotId(params.venueId, params.date, params.shift);
  const path = `availabilitySlots/${slotId}`;
  try {
    await setDoc(doc(db, 'availabilitySlots', slotId), {
      venueId: params.venueId,
      ownerId: params.ownerId,
      date: params.date,
      month: params.date.slice(0, 7),
      shift: params.shift,
      status: params.status,
      eventType: params.eventType.trim().slice(0, 60),
      inquiryId: (params.inquiryId ?? '').slice(0, 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return slotId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAvailabilitySlot(
  venueId: string,
  date: string,
  shift: EventShift,
): Promise<void> {
  const slotId = makeSlotId(venueId, date, shift);
  const path = `availabilitySlots/${slotId}`;
  try {
    await deleteDoc(doc(db, 'availabilitySlots', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CreateInquiryInput {
  venue: Venue;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  eventDate: string;
  shift: EventShift;
  guestCount: number;
  eventType: string;
  servicesRequested: string[];
  message: string;
}

export async function submitBookingInquiry(input: CreateInquiryInput): Promise<string> {
  const inquiryId = makeSafeId('inq');
  const path = `inquiries/${inquiryId}`;
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      venueId: input.venue.id,
      venueName: input.venue.name.slice(0, 120),
      ownerId: input.venue.ownerId,
      customerId: input.customerId,
      customerName: input.customerName.trim().slice(0, 100),
      customerPhone: input.customerPhone.trim().slice(0, 30),
      customerEmail: input.customerEmail.trim().slice(0, 120),
      eventDate: input.eventDate,
      month: input.eventDate.slice(0, 7),
      shift: input.shift,
      guestCount: Math.max(10, Math.min(50000, Math.round(input.guestCount))),
      eventType: input.eventType.trim().slice(0, 60),
      servicesRequested: input.servicesRequested.slice(0, 8),
      message: input.message.trim().slice(0, 1000),
      quotedAmount: 0,
      ownerNotes: '',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInquiryDecision(params: {
  inquiry: BookingInquiry;
  status: InquiryStatus;
  quotedAmount: number;
  ownerNotes: string;
}): Promise<void> {
  const path = `inquiries/${params.inquiry.id}`;
  try {
    await updateDoc(doc(db, 'inquiries', params.inquiry.id), {
      status: params.status,
      quotedAmount: Math.max(0, Math.min(100000000, Number(params.quotedAmount) || 0)),
      ownerNotes: params.ownerNotes.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });

    if (params.status === 'confirmed') {
      await upsertAvailabilitySlot({
        venueId: params.inquiry.venueId,
        ownerId: params.inquiry.ownerId,
        date: params.inquiry.eventDate,
        shift: params.inquiry.shift,
        status: 'booked',
        eventType: params.inquiry.eventType,
        inquiryId: params.inquiry.id,
      });
    } else if (params.status === 'declined' && params.inquiry.status === 'confirmed') {
      await removeAvailabilitySlot(
        params.inquiry.venueId,
        params.inquiry.eventDate,
        params.inquiry.shift,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelCustomerInquiry(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitVenueReview(params: {
  venue: Venue;
  authorId: string;
  authorName: string;
  rating: number;
  eventType: string;
  comment: string;
  existingReviews: VenueReview[];
}): Promise<void> {
  const reviewRef = doc(db, 'venues', params.venue.id, 'reviews', params.authorId);
  const venueRef = doc(db, 'venues', params.venue.id);
  const hasExisting = params.existingReviews.some((r) => r.authorId === params.authorId);
  const cleanRating = Math.max(1, Math.min(5, Math.round(params.rating)));

  try {
    if (hasExisting) {
      await updateDoc(reviewRef, {
        rating: cleanRating,
        eventType: params.eventType.trim().slice(0, 60),
        comment: params.comment.trim().slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const batch = writeBatch(db);
    batch.set(reviewRef, {
      venueId: params.venue.id,
      authorId: params.authorId,
      authorName: params.authorName.trim().slice(0, 80),
      rating: cleanRating,
      eventType: params.eventType.trim().slice(0, 60),
      comment: params.comment.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const newCount = params.venue.reviewCount + 1;
    const newAvg = Number(
      ((params.venue.ratingAvg * params.venue.reviewCount + cleanRating) / newCount).toFixed(2),
    );
    batch.update(venueRef, {
      ratingAvg: newAvg,
      reviewCount: newCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `venues/${params.venue.id}/reviews/${params.authorId}`,
    );
  }
}

export async function seedSampleVenuesToFirestore(
  ownerId: string,
  ownerDisplayName: string,
  isAdmin: boolean,
): Promise<number> {
  const path = 'venues';
  try {
    let createdCount = 0;
    for (const sample of SHOWCASE_VENUES) {
      const venueId = sample.id.replace('showcase_', 'pavilion_');
      const venueRef = doc(db, 'venues', venueId);
      await setDoc(venueRef, {
        ownerId,
        ownerName: sample.ownerName || ownerDisplayName,
        managerName: sample.managerName,
        name: sample.name,
        category: sample.category,
        banquetPhone: sample.banquetPhone,
        altPhone: sample.altPhone,
        establishedYear: sample.establishedYear,
        website: sample.website,
        facebookUrl: sample.facebookUrl,
        instagramUrl: sample.instagramUrl,
        country: sample.country,
        city: sample.city,
        area: sample.area,
        address: sample.address,
        landmark: sample.landmark,
        postalCode: sample.postalCode,
        mapLat: sample.mapLat,
        mapLng: sample.mapLng,
        mapPlaceId: sample.mapPlaceId,
        description: sample.description,
        sizeSqFt: sample.sizeSqFt,
        minCapacity: sample.minCapacity,
        maxCapacity: sample.maxCapacity,
        hallCount: sample.hallCount,
        hallNames: sample.hallNames,
        seatingArrangement: sample.seatingArrangement,
        parkingCapacity: sample.parkingCapacity,
        shiftAvailability: sample.shiftAvailability,
        amenities: sample.amenities,
        gallery: sample.gallery,
        pricingEnabled: sample.pricingEnabled,
        startingPrice: sample.startingPrice,
        pricingNote: sample.pricingNote,
        priceTable: sample.priceTable,
        featured: isAdmin ? sample.featured : false,
        approvalStatus: isAdmin ? 'approved' : 'pending',
        rejectionReason: '',
        ratingAvg: 0,
        reviewCount: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'venues', venueId, 'privateContact', 'info'), {
        venueId,
        ownerId,
        ownerMobile: '+92 300 5550199',
        ownerEmail: 'owner@pavilion.example.com',
        managerMobile: '+92 321 5550144',
        updatedAt: serverTimestamp(),
      });

      createdCount += 1;

      const sampleSlots = SHOWCASE_SLOTS.filter((s) => s.venueId === sample.id);
      for (const s of sampleSlots) {
        const slotId = makeSlotId(venueId, s.date, s.shift);
        await setDoc(doc(db, 'availabilitySlots', slotId), {
          venueId,
          ownerId,
          date: s.date,
          month: s.date.slice(0, 7),
          shift: s.shift,
          status: s.status,
          eventType: s.eventType,
          inquiryId: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function docToSupportMessage(id: string, data: Record<string, unknown>): SupportMessage {
  return {
    id,
    userId: String(data.userId ?? ''),
    userName: String(data.userName ?? ''),
    userEmail: String(data.userEmail ?? ''),
    userPhone: String(data.userPhone ?? ''),
    category: (data.category as SupportCategory) ?? 'other',
    subject: String(data.subject ?? ''),
    message: String(data.message ?? ''),
    status: (data.status as SupportStatus) ?? 'open',
    adminReply: String(data.adminReply ?? ''),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function createSupportMessage(params: {
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  category: SupportCategory;
  subject: string;
  message: string;
}): Promise<string> {
  const messageId = makeSafeId('sup');
  const path = `supportMessages/${messageId}`;
  try {
    const cleanName = params.userName.trim().slice(0, 100);
    const cleanEmail = params.userEmail.trim().slice(0, 120);
    const cleanPhone = params.userPhone.trim().slice(0, 30);
    const cleanSubject = params.subject.trim().slice(0, 120);
    const cleanMessage = params.message.trim().slice(0, 1200);

    if (cleanName.length < 2) throw new Error('Please enter your full name (at least 2 characters).');
    if (cleanEmail.length < 5) throw new Error('A valid account email is required.');
    if (cleanSubject.length < 3) throw new Error('Please enter a short subject (at least 3 characters).');
    if (cleanMessage.length < 10) throw new Error('Please describe your problem in at least 10 characters.');

    await setDoc(doc(db, 'supportMessages', messageId), {
      userId: params.userId,
      userName: cleanName,
      userEmail: cleanEmail,
      userPhone: cleanPhone,
      category: params.category,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'open',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMySupportMessages(userId: string): Promise<SupportMessage[]> {
  const path = 'supportMessages';
  try {
    const q = query(
      collection(db, 'supportMessages'),
      where('userId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToSupportMessage(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSupportMessages(): Promise<SupportMessage[]> {
  const path = 'supportMessages';
  try {
    const q = query(collection(db, 'supportMessages'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToSupportMessage(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSupportMessageAdmin(
  messageId: string,
  status: SupportStatus,
  adminReply: string,
): Promise<void> {
  const path = `supportMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'supportMessages', messageId), {
      status,
      adminReply: adminReply.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupportMessage(messageId: string): Promise<void> {
  const path = `supportMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'supportMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
