import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc
} from "firebase/firestore";
import { db } from "./firebase.js";
import { SHOWCASE_CATERER_POSTS, SHOWCASE_CATERERS } from "../data/caterers.js";
import { notifyLocalDataChanged } from "./liveSyncService.js";

const LOCAL_CATERERS_KEY = "ronaq_caterers_store_v1";
const LOCAL_POSTS_KEY = "ronaq_caterer_posts_store_v1";
const LOCAL_DELETED_CATERERS_KEY = "ronaq_deleted_caterers_v1";
const LOCAL_DELETED_POSTS_KEY = "ronaq_deleted_posts_v1";

function readLocalList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList(key, items) {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
    notifyLocalDataChanged();
  } catch {
    // Storage quota exceeded — ignore gracefully
  }
}

function toMillis(ts) {
  if (typeof ts === "number" && Number.isFinite(ts)) return ts;
  if (ts && typeof ts === "object" && typeof ts.toMillis === "function") {
    return ts.toMillis();
  }
  return Date.now();
}

function mapCatererDoc(id, data) {
  return {
    id,
    ownerId: String(data.ownerId || ""),
    businessName: String(data.businessName || ""),
    ownerName: String(data.ownerName || ""),
    businessPhone: String(data.businessPhone || ""),
    ownerMobile: String(data.ownerMobile || ""),
    managerName: String(data.managerName || ""),
    managerMobile: String(data.managerMobile || ""),
    businessAddress: String(data.businessAddress || ""),
    serviceAreas: String(data.serviceAreas || ""),
    cateringType: String(data.cateringType || "wedding_catering"),
    cuisineTypes: Array.isArray(data.cuisineTypes) ? data.cuisineTypes.map(String) : [],
    minGuests: Number(data.minGuests || 50),
    perPersonPrice: data.perPersonPrice !== "" && data.perPersonPrice !== null && data.perPersonPrice !== void 0
      ? Number(data.perPersonPrice)
      : null,
    menuPackages: Array.isArray(data.menuPackages) ? data.menuPackages : [],
    menuPdfName: String(data.menuPdfName || ""),
    menuPdfDataUrl: String(data.menuPdfDataUrl || ""),
    gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    staffAvailable: String(data.staffAvailable || "yes"),
    serviceMode: String(data.serviceMode || "both"),
    approvalStatus: String(data.approvalStatus || "pending"),
    rejectionReason: String(data.rejectionReason || ""),
    createdAtMs: toMillis(data.createdAt ?? data.createdAtMs),
    updatedAtMs: toMillis(data.updatedAt ?? data.updatedAtMs),
    isShowcase: Boolean(data.isShowcase)
  };
}

function mapPostDoc(id, data) {
  return {
    id,
    catererId: String(data.catererId || ""),
    catererName: String(data.catererName || ""),
    ownerId: String(data.ownerId || ""),
    title: String(data.title || ""),
    category: String(data.category || "wedding_catering"),
    priceLabel: String(data.priceLabel || ""),
    description: String(data.description || ""),
    imageUrl: String(data.imageUrl || ""),
    menuPdfName: String(data.menuPdfName || ""),
    menuPdfDataUrl: String(data.menuPdfDataUrl || ""),
    approvalStatus: String(data.approvalStatus || "pending"),
    rejectionReason: String(data.rejectionReason || ""),
    createdAtMs: toMillis(data.createdAt ?? data.createdAtMs),
    updatedAtMs: toMillis(data.updatedAt ?? data.updatedAtMs),
    isShowcase: Boolean(data.isShowcase)
  };
}

function mergeById(remoteList, localList, showcaseList, deletedIds) {
  const deletedSet = new Set(deletedIds || []);
  const byId = new Map();
  for (const item of showcaseList) {
    if (!deletedSet.has(item.id)) byId.set(item.id, item);
  }
  for (const item of localList) {
    if (!deletedSet.has(item.id)) byId.set(item.id, item);
  }
  for (const item of remoteList) {
    if (!deletedSet.has(item.id)) {
      const existing = byId.get(item.id);
      if (!existing || item.updatedAtMs >= existing.updatedAtMs) {
        byId.set(item.id, item);
      }
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

async function fetchAllCaterers() {
  const local = readLocalList(LOCAL_CATERERS_KEY).map((c) => mapCatererDoc(c.id, c));
  const deleted = readLocalList(LOCAL_DELETED_CATERERS_KEY);
  let remote = [];
  try {
    const snap = await getDocs(collection(db, "caterers"));
    remote = snap.docs.map((d) => mapCatererDoc(d.id, d.data()));
  } catch {
    // Firestore collection rules may not be deployed yet — gracefully fall back to local + showcase
  }
  return mergeById(remote, local, SHOWCASE_CATERERS, deleted);
}

async function fetchApprovedCaterers() {
  const all = await fetchAllCaterers();
  return all.filter((c) => c.approvalStatus === "approved");
}

async function fetchAllCatererPosts() {
  const local = readLocalList(LOCAL_POSTS_KEY).map((p) => mapPostDoc(p.id, p));
  const deleted = readLocalList(LOCAL_DELETED_POSTS_KEY);
  let remote = [];
  try {
    const snap = await getDocs(collection(db, "caterer_posts"));
    remote = snap.docs.map((d) => mapPostDoc(d.id, d.data()));
  } catch {
    // Fall back gracefully
  }
  return mergeById(remote, local, SHOWCASE_CATERER_POSTS, deleted);
}

async function fetchApprovedCatererPosts(approvedCaterersList) {
  const [posts, caterers] = await Promise.all([
    fetchAllCatererPosts(),
    approvedCaterersList ? Promise.resolve(approvedCaterersList) : fetchApprovedCaterers()
  ]);
  const approvedIds = new Set(caterers.map((c) => c.id));
  return posts.filter(
    (p) => p.approvalStatus === "approved" && approvedIds.has(p.catererId)
  );
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function createCatererRegistration(ownerId, input, isAdminCreated = false) {
  const cleanOwnerId = String(ownerId || "").trim();
  if (!cleanOwnerId || cleanOwnerId === "guest_caterer") {
    throw new Error("Please sign in with Google before registering a catering business.");
  }
  const now = Date.now();
  const id = makeId("cat");
  const record = mapCatererDoc(id, {
    ...input,
    ownerId: cleanOwnerId,
    approvalStatus: isAdminCreated ? "approved" : "pending",
    rejectionReason: "",
    createdAtMs: now,
    updatedAtMs: now,
    isShowcase: false
  });

  // Persist locally immediately so user & admin on same device see it right away
  const local = readLocalList(LOCAL_CATERERS_KEY).filter((x) => x.id !== id);
  local.unshift(record);
  writeLocalList(LOCAL_CATERERS_KEY, local);

  // Best-effort sync to Firestore (avoid exceeding Firestore 1MB doc limit if huge PDF)
  try {
    const firestorePayload = {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (firestorePayload.menuPdfDataUrl && firestorePayload.menuPdfDataUrl.length > 750000) {
      firestorePayload.menuPdfDataUrl = "";
    }
    await setDoc(doc(db, "caterers", id), firestorePayload);
  } catch {
    // Local fallback already saved cleanly
  }
  return record;
}

async function updateCatererProfile(catererId, updates) {
  const now = Date.now();
  const local = readLocalList(LOCAL_CATERERS_KEY);
  const idx = local.findIndex((c) => c.id === catererId);
  let merged = null;
  if (idx >= 0) {
    merged = mapCatererDoc(catererId, { ...local[idx], ...updates, updatedAtMs: now });
    local[idx] = merged;
    writeLocalList(LOCAL_CATERERS_KEY, local);
  } else {
    const showcase = SHOWCASE_CATERERS.find((c) => c.id === catererId);
    if (showcase) {
      merged = mapCatererDoc(catererId, { ...showcase, ...updates, updatedAtMs: now });
      local.unshift(merged);
      writeLocalList(LOCAL_CATERERS_KEY, local);
    }
  }

  try {
    const firestorePatch = { ...updates, updatedAt: serverTimestamp() };
    if (firestorePatch.menuPdfDataUrl && firestorePatch.menuPdfDataUrl.length > 750000) {
      firestorePatch.menuPdfDataUrl = "";
    }
    await updateDoc(doc(db, "caterers", catererId), firestorePatch);
  } catch {
    // Local update already applied
  }
  return merged;
}

async function moderateCaterer(catererId, approvalStatus, rejectionReason = "") {
  const cleanReason = approvalStatus === "rejected" ? String(rejectionReason || "").trim() : "";
  return updateCatererProfile(catererId, {
    approvalStatus,
    rejectionReason: cleanReason
  });
}

async function deleteCatererRecord(catererId) {
  const local = readLocalList(LOCAL_CATERERS_KEY).filter((c) => c.id !== catererId);
  writeLocalList(LOCAL_CATERERS_KEY, local);

  const deleted = readLocalList(LOCAL_DELETED_CATERERS_KEY);
  if (!deleted.includes(catererId)) {
    deleted.push(catererId);
    writeLocalList(LOCAL_DELETED_CATERERS_KEY, deleted);
  }

  // Also remove local posts for this caterer
  const posts = readLocalList(LOCAL_POSTS_KEY).filter((p) => p.catererId !== catererId);
  writeLocalList(LOCAL_POSTS_KEY, posts);

  try {
    await deleteDoc(doc(db, "caterers", catererId));
  } catch {
    // Local deletion already applied
  }
}

async function createCatererPost(ownerId, caterer, postInput, isAdminCreated = false) {
  const cleanOwnerId = String(ownerId || "").trim();
  if (!cleanOwnerId || cleanOwnerId === "guest_caterer") {
    throw new Error("Please sign in with Google before publishing a menu post.");
  }
  const now = Date.now();
  const id = makeId("cpost");
  const record = mapPostDoc(id, {
    ...postInput,
    catererId: caterer.id,
    catererName: caterer.businessName,
    ownerId: cleanOwnerId,
    approvalStatus: isAdminCreated ? "approved" : "pending",
    rejectionReason: "",
    createdAtMs: now,
    updatedAtMs: now,
    isShowcase: false
  });

  const local = readLocalList(LOCAL_POSTS_KEY).filter((p) => p.id !== id);
  local.unshift(record);
  writeLocalList(LOCAL_POSTS_KEY, local);

  try {
    const payload = {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (payload.menuPdfDataUrl && payload.menuPdfDataUrl.length > 750000) {
      payload.menuPdfDataUrl = "";
    }
    await setDoc(doc(db, "caterer_posts", id), payload);
  } catch {
    // Local fallback already saved cleanly
  }
  return record;
}

async function moderateCatererPost(postId, approvalStatus, rejectionReason = "") {
  const now = Date.now();
  const cleanReason = approvalStatus === "rejected" ? String(rejectionReason || "").trim() : "";
  const local = readLocalList(LOCAL_POSTS_KEY);
  const idx = local.findIndex((p) => p.id === postId);
  if (idx >= 0) {
    local[idx] = mapPostDoc(postId, {
      ...local[idx],
      approvalStatus,
      rejectionReason: cleanReason,
      updatedAtMs: now
    });
    writeLocalList(LOCAL_POSTS_KEY, local);
  } else {
    const showcase = SHOWCASE_CATERER_POSTS.find((p) => p.id === postId);
    if (showcase) {
      local.unshift(
        mapPostDoc(postId, {
          ...showcase,
          approvalStatus,
          rejectionReason: cleanReason,
          updatedAtMs: now
        })
      );
      writeLocalList(LOCAL_POSTS_KEY, local);
    }
  }

  try {
    await updateDoc(doc(db, "caterer_posts", postId), {
      approvalStatus,
      rejectionReason: cleanReason,
      updatedAt: serverTimestamp()
    });
  } catch {
    // Local update applied
  }
}

async function deleteCatererPost(postId) {
  const local = readLocalList(LOCAL_POSTS_KEY).filter((p) => p.id !== postId);
  writeLocalList(LOCAL_POSTS_KEY, local);

  const deleted = readLocalList(LOCAL_DELETED_POSTS_KEY);
  if (!deleted.includes(postId)) {
    deleted.push(postId);
    writeLocalList(LOCAL_DELETED_POSTS_KEY, deleted);
  }

  try {
    await deleteDoc(doc(db, "caterer_posts", postId));
  } catch {
    // Local deletion applied
  }
}

export {
  createCatererPost,
  createCatererRegistration,
  deleteCatererPost,
  deleteCatererRecord,
  fetchAllCatererPosts,
  fetchAllCaterers,
  fetchApprovedCatererPosts,
  fetchApprovedCaterers,
  moderateCaterer,
  moderateCatererPost,
  updateCatererProfile
};
