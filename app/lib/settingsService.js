import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase.js";

const SETTINGS_STORAGE_KEY = "ronaq_admin_settings_v1";

const DEFAULT_GENERAL_SETTINGS = {
  platformName: "Ronaq (رونق)",
  supportEmail: "orionfxservis@gmail.com",
  supportPhone: "+92 300 0000000",
  whatsappNumber: "+92 300 0000000",
  defaultCity: "Karachi",
  currencyCode: "PKR",
  requireApproval: true,
  maintenanceNotice: ""
};

function notifySettingsChanged() {
  try {
    window.dispatchEvent(new CustomEvent("ronaq-data-updated"));
  } catch {
    // Ignore
  }
}

function readLocalGeneralSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GENERAL_SETTINGS };
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_GENERAL_SETTINGS, ...parsed };
    if (!merged.whatsappNumber && merged.supportPhone) {
      merged.whatsappNumber = merged.supportPhone;
    }
    return merged;
  } catch {
    return { ...DEFAULT_GENERAL_SETTINGS };
  }
}

function writeLocalGeneralSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

async function loadGeneralSettings() {
  const local = readLocalGeneralSettings();
  try {
    const snap = await getDoc(doc(db, "settings", "general"));
    if (snap.exists()) {
      const data = snap.data() || {};
      const merged = {
        ...DEFAULT_GENERAL_SETTINGS,
        ...local,
        platformName: String(data.platformName ?? local.platformName ?? DEFAULT_GENERAL_SETTINGS.platformName),
        supportEmail: String(data.supportEmail ?? local.supportEmail ?? DEFAULT_GENERAL_SETTINGS.supportEmail),
        supportPhone: String(data.supportPhone ?? local.supportPhone ?? DEFAULT_GENERAL_SETTINGS.supportPhone),
        whatsappNumber: String(
          data.whatsappNumber ?? data.supportPhone ?? local.whatsappNumber ?? DEFAULT_GENERAL_SETTINGS.whatsappNumber
        ),
        defaultCity: String(data.defaultCity ?? local.defaultCity ?? DEFAULT_GENERAL_SETTINGS.defaultCity),
        currencyCode: String(data.currencyCode ?? local.currencyCode ?? DEFAULT_GENERAL_SETTINGS.currencyCode),
        requireApproval: Boolean(data.requireApproval ?? local.requireApproval ?? true),
        maintenanceNotice: String(data.maintenanceNotice ?? local.maintenanceNotice ?? "")
      };
      writeLocalGeneralSettings(merged);
      return merged;
    }
  } catch {
    // Fallback silently to local settings when offline or rules not yet updated
  }
  return local;
}

async function saveGeneralSettings(nextSettings) {
  const clean = {
    platformName: String(nextSettings.platformName ?? DEFAULT_GENERAL_SETTINGS.platformName).trim().slice(0, 120),
    supportEmail: String(nextSettings.supportEmail ?? "").trim().slice(0, 120),
    supportPhone: String(nextSettings.supportPhone ?? "").trim().slice(0, 30),
    whatsappNumber: String(nextSettings.whatsappNumber ?? "").trim().slice(0, 30),
    defaultCity: String(nextSettings.defaultCity ?? "Karachi").trim().slice(0, 60),
    currencyCode: String(nextSettings.currencyCode ?? "PKR").trim().slice(0, 10).toUpperCase(),
    requireApproval: Boolean(nextSettings.requireApproval),
    maintenanceNotice: String(nextSettings.maintenanceNotice ?? "").trim().slice(0, 500)
  };
  writeLocalGeneralSettings(clean);
  let syncedToCloud = false;
  try {
    await setDoc(
      doc(db, "settings", "general"),
      {
        ...clean,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    syncedToCloud = true;
  } catch {
    syncedToCloud = false;
  }
  notifySettingsChanged();
  return { syncedToCloud, settings: clean };
}

function normalizeWhatsAppNumber(raw) {
  let digits = String(raw || "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith("3")) {
    digits = `92${digits}`;
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : "";
}

function buildWhatsAppSupportUrl(rawNumber, details) {
  const digits = normalizeWhatsAppNumber(rawNumber);
  if (!digits) return "";
  const lines = [
    "Ronaq (رونق) - Support Alert",
    details.ticketId ? `Ref: ${details.ticketId}` : "",
    `Name: ${details.name || "—"}`,
    `Mobile: ${details.phone || "—"}`,
    `Issue: ${details.issue || "Support Request"}`,
    `Message: ${details.message || "—"}`,
    `Time: ${new Date().toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}`
  ].filter(Boolean);
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export {
  DEFAULT_GENERAL_SETTINGS,
  SETTINGS_STORAGE_KEY,
  buildWhatsAppSupportUrl,
  loadGeneralSettings,
  normalizeWhatsAppNumber,
  readLocalGeneralSettings,
  saveGeneralSettings
};
