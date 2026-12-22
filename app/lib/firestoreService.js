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
  writeBatch
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase.js";
import { SHOWCASE_SLOTS, SHOWCASE_VENUES } from "../data/showcase.js";
function tsToMs(val) {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === "number") return val;
  return Date.now();
}
function makeSafeId(prefix) {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}
function makeSlotId(venueId, date, shift) {
  return `${venueId}_${date}_${shift}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
}
function docToVenue(id, data) {
  return {
    id,
    ownerId: String(data.ownerId ?? ""),
    ownerName: String(data.ownerName ?? ""),
    managerName: String(data.managerName ?? ""),
    name: String(data.name ?? ""),
    category: data.category ?? "wedding_banquet",
    banquetPhone: String(data.banquetPhone ?? ""),
    altPhone: String(data.altPhone ?? ""),
    establishedYear: Number(data.establishedYear ?? 0),
    website: String(data.website ?? ""),
    facebookUrl: String(data.facebookUrl ?? ""),
    instagramUrl: String(data.instagramUrl ?? ""),
    country: String(data.country ?? ""),
    city: String(data.city ?? ""),
    area: String(data.area ?? ""),
    address: String(data.address ?? ""),
    landmark: String(data.landmark ?? ""),
    postalCode: String(data.postalCode ?? ""),
    mapLat: Number(data.mapLat ?? 24.8607),
    mapLng: Number(data.mapLng ?? 67.0011),
    mapPlaceId: String(data.mapPlaceId ?? ""),
    description: String(data.description ?? ""),
    sizeSqFt: Number(data.sizeSqFt ?? 0),
    minCapacity: Number(data.minCapacity ?? 50),
    maxCapacity: Number(data.maxCapacity ?? 300),
    hallCount: Number(data.hallCount ?? 1),
    hallNames: Array.isArray(data.hallNames) ? data.hallNames.map(String) : [],
    seatingArrangement: data.seatingArrangement ?? "round_table",
    parkingCapacity: Number(data.parkingCapacity ?? 0),
    shiftAvailability: data.shiftAvailability ?? "day_and_night",
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    pricingEnabled: Boolean(data.pricingEnabled),
    startingPrice: Number(data.startingPrice ?? 0),
    pricingNote: String(data.pricingNote ?? ""),
    priceTable: Array.isArray(data.priceTable) ? data.priceTable.map((p) => ({
      label: String(p.label ?? ""),
      unit: String(p.unit ?? ""),
      amount: Number(p.amount ?? 0),
      note: String(p.note ?? "")
    })) : [],
    featured: Boolean(data.featured),
    approvalStatus: data.approvalStatus ?? "approved",
    rejectionReason: String(data.rejectionReason ?? ""),
    ratingAvg: Number(data.ratingAvg ?? 0),
    reviewCount: Number(data.reviewCount ?? 0),
    status: data.status ?? "active",
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt)
  };
}
function docToSlot(id, data) {
  return {
    id,
    venueId: String(data.venueId ?? ""),
    ownerId: String(data.ownerId ?? ""),
    date: String(data.date ?? ""),
    month: String(data.month ?? ""),
    shift: data.shift ?? "night",
    status: data.status ?? "booked",
    eventType: String(data.eventType ?? ""),
    inquiryId: String(data.inquiryId ?? "")
  };
}
function docToInquiry(id, data) {
  return {
    id,
    venueId: String(data.venueId ?? ""),
    venueName: String(data.venueName ?? ""),
    ownerId: String(data.ownerId ?? ""),
    customerId: String(data.customerId ?? ""),
    customerName: String(data.customerName ?? ""),
    customerPhone: String(data.customerPhone ?? ""),
    customerEmail: String(data.customerEmail ?? ""),
    eventDate: String(data.eventDate ?? ""),
    month: String(data.month ?? ""),
    shift: data.shift ?? "night",
    guestCount: Number(data.guestCount ?? 100),
    eventType: String(data.eventType ?? ""),
    servicesRequested: Array.isArray(data.servicesRequested) ? data.servicesRequested.map(String) : [],
    message: String(data.message ?? ""),
    quotedAmount: Number(data.quotedAmount ?? 0),
    ownerNotes: String(data.ownerNotes ?? ""),
    status: data.status ?? "pending",
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt)
  };
}
function docToReview(id, data) {
  return {
    id,
    venueId: String(data.venueId ?? ""),
    authorId: String(data.authorId ?? ""),
    authorName: String(data.authorName ?? ""),
    rating: Number(data.rating ?? 5),
    eventType: String(data.eventType ?? ""),
    comment: String(data.comment ?? ""),
    createdAtMs: tsToMs(data.createdAt)
  };
}
function docToUserProfile(id, data) {
  return {
    id,
    displayName: String(data.displayName ?? ""),
    role: data.role === "owner" ? "owner" : "customer",
    businessName: String(data.businessName ?? ""),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt)
  };
}
async function ensureUserProfile(uid, displayName, preferredRole, businessName) {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        displayName: (displayName || "Ronaq User").trim().slice(0, 100),
        role: preferredRole || "customer",
        businessName: (businessName || "").trim().slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else if (preferredRole === "owner" || businessName) {
      const existing = snap.data();
      await updateDoc(ref, {
        displayName: (displayName || String(existing.displayName || "User")).trim().slice(0, 100),
        role: preferredRole || (existing.role === "owner" ? "owner" : "customer"),
        businessName: (businessName ?? String(existing.businessName || "")).trim().slice(0, 120),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
async function fetchAllUsers() {
  const path = "users";
  try {
    const q = query(collection(db, path), where("role", "in", ["customer", "owner"]), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToUserProfile(d.id, d.data())).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function updateUserRole(userId, role, displayName, businessName) {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, "users", userId), {
      displayName: displayName.trim().slice(0, 100),
      role,
      businessName: businessName.trim().slice(0, 120),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function fetchActiveVenues() {
  const path = "venues";
  try {
    const q = query(
      collection(db, path),
      where("status", "==", "active"),
      where("approvalStatus", "==", "approved"),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToVenue(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchOwnerVenues(ownerId, isAdmin) {
  const path = "venues";
  try {
    const q = isAdmin ? query(collection(db, path), limit(120)) : query(collection(db, path), where("ownerId", "==", ownerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToVenue(d.id, d.data())).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchVenuePrivateContact(venueId) {
  const path = `venues/${venueId}/privateContact/info`;
  try {
    const snap = await getDoc(doc(db, "venues", venueId, "privateContact", "info"));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      venueId,
      ownerId: String(data.ownerId ?? ""),
      ownerMobile: String(data.ownerMobile ?? ""),
      ownerEmail: String(data.ownerEmail ?? ""),
      managerMobile: String(data.managerMobile ?? "")
    };
  } catch {
    return null;
  }
}
async function fetchAllAvailabilitySlots() {
  const path = "availabilitySlots";
  try {
    const q = query(
      collection(db, path),
      where("status", "in", ["booked", "blocked"]),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToSlot(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchVenueReviews(venueId) {
  const path = `venues/${venueId}/reviews`;
  try {
    const q = query(collection(db, path), where("venueId", "==", venueId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToReview(d.id, d.data())).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchOwnerInquiries(ownerId, isAdmin) {
  const path = "inquiries";
  try {
    const q = isAdmin ? query(collection(db, path), limit(150)) : query(collection(db, path), where("ownerId", "==", ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToInquiry(d.id, d.data())).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchCustomerInquiries(customerId) {
  const path = "inquiries";
  try {
    const q = query(collection(db, path), where("customerId", "==", customerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToInquiry(d.id, d.data())).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
function sanitizeVenuePayload(input) {
  const minCap = Math.max(10, Math.min(5e4, Math.round(input.minCapacity)));
  const maxCap = Math.max(minCap, Math.min(5e4, Math.round(input.maxCapacity)));
  const hallCount = Math.max(1, Math.min(20, Math.round(input.hallCount || 1)));
  const hallNames = input.hallNames.map((h) => h.trim().slice(0, 80)).filter((h) => h.length > 0).slice(0, 20);
  const estYear = input.establishedYear >= 1900 && input.establishedYear <= 2035 ? Math.round(input.establishedYear) : 0;
  const cleanPriceTable = input.pricingEnabled ? input.priceTable.filter((item) => item.label.trim().length > 0).slice(0, 10).map((item) => ({
    label: item.label.trim().slice(0, 80),
    unit: (item.unit.trim() || "per event").slice(0, 40),
    amount: Math.max(0, Math.min(1e8, Number(item.amount) || 0)),
    note: item.note.trim().slice(0, 160)
  })) : [];
  const computedStart = input.pricingEnabled ? input.startingPrice > 0 ? Math.min(1e8, Number(input.startingPrice)) : cleanPriceTable.length > 0 ? Math.min(...cleanPriceTable.map((p) => p.amount)) : 0 : 0;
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
    sizeSqFt: Math.max(200, Math.min(5e5, Math.round(input.sizeSqFt))),
    minCapacity: minCap,
    maxCapacity: maxCap,
    hallCount,
    hallNames,
    seatingArrangement: input.seatingArrangement,
    parkingCapacity: Math.max(0, Math.min(1e4, Math.round(input.parkingCapacity || 0))),
    shiftAvailability: input.shiftAvailability,
    amenities: input.amenities.slice(0, 15).map((a) => a.trim().slice(0, 60)),
    gallery: input.gallery.filter((g) => g.trim().length > 0).slice(0, 8),
    pricingEnabled: input.pricingEnabled,
    startingPrice: computedStart,
    pricingNote: input.pricingNote.trim().slice(0, 300),
    priceTable: cleanPriceTable,
    status: input.status
  };
}
async function createVenue(ownerId, input, isAdmin) {
  const venueId = makeSafeId("venue");
  const path = `venues/${venueId}`;
  const clean = sanitizeVenuePayload(input);
  try {
    await setDoc(doc(db, "venues", venueId), {
      ownerId,
      ...clean,
      featured: false,
      approvalStatus: isAdmin ? "approved" : "pending",
      rejectionReason: "",
      ratingAvg: 0,
      reviewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    await setDoc(doc(db, "venues", venueId, "privateContact", "info"), {
      venueId,
      ownerId,
      ownerMobile: input.ownerMobile.trim().slice(0, 30),
      ownerEmail: input.ownerEmail.trim().slice(0, 120),
      managerMobile: input.managerMobile.trim().slice(0, 30),
      updatedAt: serverTimestamp()
    });
    await ensureUserProfile(ownerId, input.ownerName, "owner", input.name);
    return venueId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
async function updateVenue(venueId, ownerId, input) {
  const path = `venues/${venueId}`;
  const clean = sanitizeVenuePayload(input);
  try {
    await updateDoc(doc(db, "venues", venueId), {
      ...clean,
      updatedAt: serverTimestamp()
    });
    if (input.ownerMobile.trim().length >= 5 && input.managerMobile.trim().length >= 5) {
      await setDoc(doc(db, "venues", venueId, "privateContact", "info"), {
        venueId,
        ownerId,
        ownerMobile: input.ownerMobile.trim().slice(0, 30),
        ownerEmail: input.ownerEmail.trim().slice(0, 120),
        managerMobile: input.managerMobile.trim().slice(0, 30),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function adminModerateVenue(params) {
  const path = `venues/${params.venueId}`;
  try {
    await updateDoc(doc(db, "venues", params.venueId), {
      approvalStatus: params.approvalStatus,
      featured: params.featured,
      status: params.status,
      rejectionReason: (params.rejectionReason ?? "").trim().slice(0, 300),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function deleteVenue(venueId) {
  const path = `venues/${venueId}`;
  try {
    await deleteDoc(doc(db, "venues", venueId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
async function upsertAvailabilitySlot(params) {
  const slotId = makeSlotId(params.venueId, params.date, params.shift);
  const path = `availabilitySlots/${slotId}`;
  try {
    const ref = doc(db, "availabilitySlots", slotId);
    const snap = await getDoc(ref);
    const cleanEventType = params.eventType.trim().slice(0, 60);
    const cleanInquiryId = (params.inquiryId ?? "").slice(0, 128);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: params.status,
        eventType: cleanEventType,
        inquiryId: cleanInquiryId,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        venueId: params.venueId,
        ownerId: params.ownerId,
        date: params.date,
        month: params.date.slice(0, 7),
        shift: params.shift,
        status: params.status,
        eventType: cleanEventType,
        inquiryId: cleanInquiryId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return slotId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
async function removeAvailabilitySlot(venueId, date, shift) {
  const slotId = makeSlotId(venueId, date, shift);
  const path = `availabilitySlots/${slotId}`;
  try {
    await deleteDoc(doc(db, "availabilitySlots", slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
async function submitBookingInquiry(input) {
  const inquiryId = makeSafeId("inq");
  const path = `inquiries/${inquiryId}`;
  try {
    await setDoc(doc(db, "inquiries", inquiryId), {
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
      guestCount: Math.max(10, Math.min(5e4, Math.round(input.guestCount))),
      eventType: input.eventType.trim().slice(0, 60),
      servicesRequested: input.servicesRequested.slice(0, 8),
      message: input.message.trim().slice(0, 1e3),
      quotedAmount: 0,
      ownerNotes: "",
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
async function updateInquiryDecision(params) {
  const path = `inquiries/${params.inquiry.id}`;
  try {
    await updateDoc(doc(db, "inquiries", params.inquiry.id), {
      status: params.status,
      quotedAmount: Math.max(0, Math.min(1e8, Number(params.quotedAmount) || 0)),
      ownerNotes: params.ownerNotes.trim().slice(0, 500),
      updatedAt: serverTimestamp()
    });
    if (params.status === "confirmed") {
      await upsertAvailabilitySlot({
        venueId: params.inquiry.venueId,
        ownerId: params.inquiry.ownerId,
        date: params.inquiry.eventDate,
        shift: params.inquiry.shift,
        status: "booked",
        eventType: params.inquiry.eventType,
        inquiryId: params.inquiry.id
      });
    } else if (params.status === "declined" && params.inquiry.status === "confirmed") {
      await removeAvailabilitySlot(
        params.inquiry.venueId,
        params.inquiry.eventDate,
        params.inquiry.shift
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function cancelCustomerInquiry(inquiryId) {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, "inquiries", inquiryId), {
      status: "cancelled",
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function submitVenueReview(params) {
  const reviewRef = doc(db, "venues", params.venue.id, "reviews", params.authorId);
  const venueRef = doc(db, "venues", params.venue.id);
  const hasExisting = params.existingReviews.some((r) => r.authorId === params.authorId);
  const cleanRating = Math.max(1, Math.min(5, Math.round(params.rating)));
  try {
    if (hasExisting) {
      await updateDoc(reviewRef, {
        rating: cleanRating,
        eventType: params.eventType.trim().slice(0, 60),
        comment: params.comment.trim().slice(0, 1e3),
        updatedAt: serverTimestamp()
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
      comment: params.comment.trim().slice(0, 1e3),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    const newCount = params.venue.reviewCount + 1;
    const newAvg = Number(
      ((params.venue.ratingAvg * params.venue.reviewCount + cleanRating) / newCount).toFixed(2)
    );
    batch.update(venueRef, {
      ratingAvg: newAvg,
      reviewCount: newCount,
      updatedAt: serverTimestamp()
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `venues/${params.venue.id}/reviews/${params.authorId}`
    );
  }
}
async function seedSampleVenuesToFirestore(ownerId, ownerDisplayName, isAdmin) {
  const path = "venues";
  try {
    let createdCount = 0;
    for (const sample of SHOWCASE_VENUES) {
      const venueId = sample.id.replace("showcase_", "pavilion_");
      const venueRef = doc(db, "venues", venueId);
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
        approvalStatus: isAdmin ? "approved" : "pending",
        rejectionReason: "",
        ratingAvg: 0,
        reviewCount: 0,
        status: "active",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      await setDoc(doc(db, "venues", venueId, "privateContact", "info"), {
        venueId,
        ownerId,
        ownerMobile: "+92 300 5550199",
        ownerEmail: "owner@pavilion.example.com",
        managerMobile: "+92 321 5550144",
        updatedAt: serverTimestamp()
      });
      createdCount += 1;
      const sampleSlots = SHOWCASE_SLOTS.filter((s) => s.venueId === sample.id);
      for (const s of sampleSlots) {
        const slotId = makeSlotId(venueId, s.date, s.shift);
        await setDoc(doc(db, "availabilitySlots", slotId), {
          venueId,
          ownerId,
          date: s.date,
          month: s.date.slice(0, 7),
          shift: s.shift,
          status: s.status,
          eventType: s.eventType,
          inquiryId: "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    }
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
const LOCAL_SUPPORT_KEY = "ronaq_local_support_messages_v1";
function readLocalSupportMessages() {
  try {
    const raw = window.localStorage.getItem(LOCAL_SUPPORT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function writeLocalSupportMessages(list) {
  try {
    window.localStorage.setItem(LOCAL_SUPPORT_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore storage errors
  }
}
function notifySupportUpdated() {
  try {
    window.dispatchEvent(new CustomEvent("ronaq-data-updated"));
  } catch {
    // Ignore
  }
}
function docToSupportMessage(id, data) {
  return {
    id,
    userId: String(data.userId ?? ""),
    userName: String(data.userName ?? ""),
    userEmail: String(data.userEmail ?? ""),
    userPhone: String(data.userPhone ?? ""),
    category: data.category ?? "other",
    subject: String(data.subject ?? ""),
    message: String(data.message ?? ""),
    status: data.status ?? "open",
    adminReply: String(data.adminReply ?? ""),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt)
  };
}
async function createSupportMessage(params) {
  const messageId = makeSafeId("sup");
  const cleanName = String(params.userName ?? "").trim().slice(0, 100);
  const cleanPhone = String(params.userPhone ?? "").trim().slice(0, 30);
  const rawEmail = String(params.userEmail ?? "").trim().slice(0, 120);
  const cleanEmail = rawEmail.length >= 5 ? rawEmail : "guest@ronaq.app";
  const cleanSubject = String(params.subject ?? "").trim().slice(0, 120);
  const cleanMessage = String(params.message ?? "").trim().slice(0, 1200);
  const cleanUserId = String(params.userId ?? "").trim() || "guest";
  if (cleanName.length < 2) throw new Error("Please enter your full name (at least 2 characters).");
  if (cleanSubject.length < 3) throw new Error("Please select an error message or subject.");
  if (cleanMessage.length < 10) throw new Error("Please describe your problem in at least 10 characters.");
  const nowMs = Date.now();
  const localRecord = {
    id: messageId,
    userId: cleanUserId,
    userName: cleanName,
    userEmail: cleanEmail,
    userPhone: cleanPhone,
    category: params.category || "other",
    subject: cleanSubject,
    message: cleanMessage,
    status: "open",
    adminReply: "",
    createdAtMs: nowMs,
    updatedAtMs: nowMs
  };
  let savedToCloud = false;
  try {
    await setDoc(doc(db, "supportMessages", messageId), {
      userId: cleanUserId,
      userName: cleanName,
      userEmail: cleanEmail,
      userPhone: cleanPhone,
      category: params.category || "other",
      subject: cleanSubject,
      message: cleanMessage,
      status: "open",
      adminReply: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    savedToCloud = true;
  } catch {
    savedToCloud = false;
  }
  if (!savedToCloud) {
    const existingLocal = readLocalSupportMessages();
    writeLocalSupportMessages([localRecord, ...existingLocal.filter((m) => m.id !== messageId)]);
  }
  notifySupportUpdated();
  return messageId;
}
async function fetchMySupportMessages(userId) {
  const path = "supportMessages";
  const localMine = readLocalSupportMessages().filter((m) => m.userId === userId);
  try {
    const q = query(
      collection(db, "supportMessages"),
      where("userId", "==", userId),
      limit(50)
    );
    const snap = await getDocs(q);
    const remote = snap.docs.map((d) => docToSupportMessage(d.id, d.data()));
    const map = new Map();
    for (const item of [...localMine, ...remote]) map.set(item.id, item);
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    if (localMine.length > 0) {
      return localMine.sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchAllSupportMessages() {
  const localAll = readLocalSupportMessages();
  try {
    const q = query(collection(db, "supportMessages"), limit(200));
    const snap = await getDocs(q);
    const remote = snap.docs.map((d) => docToSupportMessage(d.id, d.data()));
    const map = new Map();
    for (const item of [...localAll, ...remote]) map.set(item.id, item);
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return localAll.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }
}
async function updateSupportMessageAdmin(messageId, status, adminReply) {
  const path = `supportMessages/${messageId}`;
  const cleanReply = adminReply.trim().slice(0, 1e3);
  const localList = readLocalSupportMessages();
  const hasLocal = localList.some((m) => m.id === messageId);
  if (hasLocal) {
    writeLocalSupportMessages(
      localList.map((m) => m.id === messageId ? { ...m, status, adminReply: cleanReply, updatedAtMs: Date.now() } : m)
    );
    notifySupportUpdated();
    try {
      await updateDoc(doc(db, "supportMessages", messageId), {
        status,
        adminReply: cleanReply,
        updatedAt: serverTimestamp()
      });
    } catch {
      // Local-only record already updated
    }
    return;
  }
  try {
    await updateDoc(doc(db, "supportMessages", messageId), {
      status,
      adminReply: cleanReply,
      updatedAt: serverTimestamp()
    });
    notifySupportUpdated();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function deleteSupportMessage(messageId) {
  const path = `supportMessages/${messageId}`;
  const localList = readLocalSupportMessages();
  const hasLocal = localList.some((m) => m.id === messageId);
  if (hasLocal) {
    writeLocalSupportMessages(localList.filter((m) => m.id !== messageId));
    notifySupportUpdated();
    try {
      await deleteDoc(doc(db, "supportMessages", messageId));
    } catch {
      // Local-only record already removed
    }
    return;
  }
  try {
    await deleteDoc(doc(db, "supportMessages", messageId));
    notifySupportUpdated();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
function docToPromoBanner(id, data) {
  return {
    id,
    kicker: String(data.kicker ?? ""),
    title: String(data.title ?? ""),
    subtitle: String(data.subtitle ?? ""),
    ctaLabel: String(data.ctaLabel ?? "Explore"),
    imageUrl: String(data.imageUrl ?? ""),
    targetType: data.targetType === "screen" ? "screen" : "category",
    targetValue: String(data.targetValue ?? "wedding_banquet"),
    sortOrder: Number(data.sortOrder ?? 0),
    active: Boolean(data.active),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt)
  };
}
async function fetchActiveBanners() {
  const path = "banners";
  try {
    const q = query(collection(db, "banners"), where("active", "==", true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToPromoBanner(d.id, d.data())).sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function fetchAllBanners() {
  const path = "banners";
  try {
    const q = query(collection(db, "banners"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToPromoBanner(d.id, d.data())).sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function saveBanner(input, bannerId) {
  const id = bannerId || makeSafeId("bnr");
  const path = `banners/${id}`;
  const cleanTitle = input.title.trim().slice(0, 90);
  const cleanCta = input.ctaLabel.trim().slice(0, 40);
  const cleanImg = input.imageUrl.trim().slice(0, 500);
  const cleanTargetVal = input.targetValue.trim().slice(0, 60);
  const payload = {
    kicker: input.kicker.trim().slice(0, 50),
    title: cleanTitle,
    subtitle: input.subtitle.trim().slice(0, 120),
    ctaLabel: cleanCta,
    imageUrl: cleanImg,
    targetType: input.targetType,
    targetValue: cleanTargetVal,
    sortOrder: Math.max(0, Math.min(999, Math.round(Number(input.sortOrder) || 0))),
    active: Boolean(input.active)
  };
  try {
    if (cleanTitle.length < 2) throw new Error("Banner title must be at least 2 characters.");
    if (cleanCta.length < 2) throw new Error("Button label must be at least 2 characters.");
    if (cleanImg.length < 5) throw new Error("Please choose or enter a valid banner image URL.");
    if (bannerId) {
      await updateDoc(doc(db, "banners", id), {
        ...payload,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(doc(db, "banners", id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, bannerId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
async function toggleBannerActive(bannerId, active) {
  const path = `banners/${bannerId}`;
  try {
    await updateDoc(doc(db, "banners", bannerId), {
      active,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function deleteBanner(bannerId) {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, "banners", bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
async function seedDefaultBanners(defaults) {
  const path = "banners";
  try {
    const batch = writeBatch(db);
    defaults.slice(0, 10).forEach((b, idx) => {
      const ref = doc(db, "banners", `default_banner_${idx + 1}`);
      batch.set(ref, {
        kicker: b.kicker.trim().slice(0, 50),
        title: b.title.trim().slice(0, 90),
        subtitle: b.subtitle.trim().slice(0, 120),
        ctaLabel: b.ctaLabel.trim().slice(0, 40),
        imageUrl: b.imageUrl.trim().slice(0, 500),
        targetType: b.targetType,
        targetValue: b.targetValue.trim().slice(0, 60),
        sortOrder: idx,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
function docToFundaEntry(id, data) {
  return {
    id,
    title: String(data.title ?? ""),
    category: data.category ?? "other",
    direction: data.direction === "outflow" ? "outflow" : "inflow",
    amount: Number(data.amount ?? 0),
    status: data.status ?? "pending",
    venueName: String(data.venueName ?? ""),
    ownerName: String(data.ownerName ?? ""),
    paymentMethod: data.paymentMethod ?? "bank_transfer",
    entryDate: String(data.entryDate ?? ""),
    note: String(data.note ?? ""),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt)
  };
}
async function fetchAllFundEntries() {
  const path = "fundEntries";
  try {
    const q = query(
      collection(db, "fundEntries"),
      where("direction", "in", ["inflow", "outflow"]),
      limit(250)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToFundaEntry(d.id, d.data())).sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
async function saveFundEntry(input, entryId) {
  const id = entryId || makeSafeId("fnd");
  const path = `fundEntries/${id}`;
  const cleanTitle = input.title.trim().slice(0, 120);
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(input.entryDate) ? input.entryDate : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const payload = {
    title: cleanTitle,
    category: input.category,
    direction: input.direction,
    amount: Math.max(0, Math.min(1e8, Number(input.amount) || 0)),
    status: input.status,
    venueName: input.venueName.trim().slice(0, 120),
    ownerName: input.ownerName.trim().slice(0, 100),
    paymentMethod: input.paymentMethod,
    entryDate: cleanDate,
    note: input.note.trim().slice(0, 500)
  };
  try {
    if (cleanTitle.length < 2) throw new Error("Entry title must be at least 2 characters.");
    if (entryId) {
      await updateDoc(doc(db, "fundEntries", id), {
        ...payload,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(doc(db, "fundEntries", id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, entryId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
async function updateFundEntryStatus(entryId, status) {
  const path = `fundEntries/${entryId}`;
  try {
    await updateDoc(doc(db, "fundEntries", entryId), {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
async function deleteFundEntry(entryId) {
  const path = `fundEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, "fundEntries", entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
const ALL_ACTIVITY_MODULES = [
  "availability",
  "venue",
  "booking",
  "funds",
  "banner",
  "support",
  "system"
];
function docToActivityLog(id, data) {
  const rawModule = String(data.module ?? "system");
  const shiftVal = data.shift === "day" || data.shift === "night" || data.shift === "none" ? data.shift : "none";
  return {
    id,
    module: ALL_ACTIVITY_MODULES.includes(rawModule) ? rawModule : "system",
    action: String(data.action ?? ""),
    actorId: String(data.actorId ?? ""),
    actorEmail: String(data.actorEmail ?? ""),
    actorName: String(data.actorName ?? ""),
    venueId: String(data.venueId ?? ""),
    venueName: String(data.venueName ?? ""),
    targetDate: String(data.targetDate ?? ""),
    shift: shiftVal,
    previousStatus: String(data.previousStatus ?? ""),
    newStatus: String(data.newStatus ?? ""),
    note: String(data.note ?? ""),
    createdAtMs: tsToMs(data.createdAt)
  };
}
async function recordActivityLog(input) {
  const logId = makeSafeId("log");
  const path = `activityLogs/${logId}`;
  const cleanDate = input.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(input.targetDate) ? input.targetDate : "";
  const cleanVenueId = (input.venueId ?? "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
  const cleanAction = input.action.trim().slice(0, 80) || "admin_action";
  const safeShift = input.shift === "day" || input.shift === "night" ? input.shift : "none";
  try {
    await setDoc(doc(db, "activityLogs", logId), {
      module: ALL_ACTIVITY_MODULES.includes(input.module) ? input.module : "system",
      action: cleanAction.length >= 2 ? cleanAction : "admin_action",
      actorId: input.actorId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128),
      actorEmail: input.actorEmail.trim().slice(0, 120),
      actorName: input.actorName.trim().slice(0, 100),
      venueId: cleanVenueId,
      venueName: (input.venueName ?? "").trim().slice(0, 120),
      targetDate: cleanDate,
      shift: safeShift,
      previousStatus: (input.previousStatus ?? "").trim().slice(0, 40),
      newStatus: (input.newStatus ?? "").trim().slice(0, 40),
      note: (input.note ?? "").trim().slice(0, 500),
      createdAt: serverTimestamp()
    });
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
async function fetchActivityLogs(maxItems = 150) {
  const path = "activityLogs";
  try {
    const q = query(
      collection(db, path),
      where("module", "in", ALL_ACTIVITY_MODULES),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToActivityLog(d.id, d.data())).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
export {
  adminModerateVenue,
  cancelCustomerInquiry,
  createSupportMessage,
  createVenue,
  deleteBanner,
  deleteFundEntry,
  deleteSupportMessage,
  deleteVenue,
  ensureUserProfile,
  fetchActiveBanners,
  fetchActiveVenues,
  fetchActivityLogs,
  fetchAllAvailabilitySlots,
  fetchAllBanners,
  fetchAllFundEntries,
  fetchAllSupportMessages,
  fetchAllUsers,
  fetchCustomerInquiries,
  fetchMySupportMessages,
  fetchOwnerInquiries,
  fetchOwnerVenues,
  fetchVenuePrivateContact,
  fetchVenueReviews,
  makeSafeId,
  makeSlotId,
  recordActivityLog,
  removeAvailabilitySlot,
  saveBanner,
  saveFundEntry,
  seedDefaultBanners,
  seedSampleVenuesToFirestore,
  submitBookingInquiry,
  submitVenueReview,
  toggleBannerActive,
  updateFundEntryStatus,
  updateInquiryDecision,
  updateSupportMessageAdmin,
  updateUserRole,
  updateVenue,
  upsertAvailabilitySlot
};
