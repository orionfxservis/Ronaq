import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./firebase.js";

function notifyLocalDataChanged() {
  try {
    window.dispatchEvent(new CustomEvent("ronaq-data-updated"));
  } catch {
    // Ignore
  }
}

function subscribeLiveSync(onChange) {
  let timer = null;
  const trigger = () => {
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      void onChange();
    }, 250);
  };

  const unsubs = [];
  const safeWatch = (q) => {
    let first = true;
    try {
      const unsub = onSnapshot(
        q,
        () => {
          if (first) {
            first = false;
            return;
          }
          trigger();
        },
        () => {
          // Silently ignore permission/offline errors on optional collections
        }
      );
      unsubs.push(unsub);
    } catch {
      // Ignore setup errors
    }
  };

  safeWatch(
    query(
      collection(db, "venues"),
      where("approvalStatus", "==", "approved"),
      where("status", "==", "active")
    )
  );
  safeWatch(collection(db, "availabilitySlots"));
  safeWatch(query(collection(db, "banners"), where("active", "==", true)));
  safeWatch(query(collection(db, "caterers"), where("approvalStatus", "==", "approved")));
  safeWatch(query(collection(db, "caterer_posts"), where("approvalStatus", "==", "approved")));
  safeWatch(collection(db, "supportMessages"));
  safeWatch(collection(db, "settings"));

  const onStorage = (ev) => {
    if (!ev.key || ev.key.startsWith("ronaq_")) {
      trigger();
    }
  };
  const onLocalEvent = () => trigger();
  const onVisibility = () => {
    if (document.visibilityState === "visible") trigger();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener("ronaq-data-updated", onLocalEvent);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    if (timer) window.clearTimeout(timer);
    for (const u of unsubs) {
      try {
        u();
      } catch {
      }
    }
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("ronaq-data-updated", onLocalEvent);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export {
  notifyLocalDataChanged,
  subscribeLiveSync
};
