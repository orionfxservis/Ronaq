const SESSION_CITY_KEY = "ronaq_detected_city_v1";

function cleanCityName(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/\b(Division|District|Metropolitan|Capital Territory|City|Tehsil|Cantonment)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchCityToCatalog(rawCity, availableCities) {
  const cleaned = cleanCityName(rawCity);
  if (!cleaned) return { rawCity: "", matchedCity: "" };
  const lower = cleaned.toLowerCase();
  const list = Array.isArray(availableCities) ? availableCities : [];

  // Exact match
  for (const c of list) {
    if (c.toLowerCase() === lower) {
      return { rawCity: cleaned, matchedCity: c };
    }
  }
  // Substring match (e.g. "Karachi South" -> "Karachi", "Rawalpindi" / "Islamabad")
  for (const c of list) {
    const cl = c.toLowerCase();
    if (lower.includes(cl) || cl.includes(lower)) {
      return { rawCity: cleaned, matchedCity: c };
    }
  }
  return { rawCity: cleaned, matchedCity: "" };
}

function getBrowserCoords(timeoutMs = 5000) {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs + 500);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      },
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 600000 }
    );
  });
}

async function fetchBigDataCloudCity(coords) {
  const base = "https://api.bigdatacloud.net/data/reverse-geocode-client";
  const url = coords
    ? `${base}?latitude=${encodeURIComponent(coords.lat)}&longitude=${encodeURIComponent(coords.lng)}&localityLanguage=en`
    : `${base}?localityLanguage=en`;
  const res = await fetch(url);
  if (!res.ok) return "";
  const data = await res.json();
  return data.city || data.locality || data.principalSubdivision || "";
}

async function fetchIpWhoCity() {
  const res = await fetch("https://ipwho.is/");
  if (!res.ok) return "";
  const data = await res.json();
  return data?.success ? data.city || data.region || "" : "";
}

async function detectUserCity(availableCities = [], forceRefresh = false) {
  if (!forceRefresh) {
    try {
      const cached = window.sessionStorage.getItem(SESSION_CITY_KEY);
      if (cached) {
        return matchCityToCatalog(cached, availableCities);
      }
    } catch {
      // Ignore storage errors
    }
  }

  let raw = "";
  try {
    const coords = await getBrowserCoords(4500);
    if (coords) {
      raw = await fetchBigDataCloudCity(coords).catch(() => "");
    }
    if (!raw) {
      raw = await fetchBigDataCloudCity(null).catch(() => "");
    }
    if (!raw) {
      raw = await fetchIpWhoCity().catch(() => "");
    }
  } catch {
    raw = "";
  }

  const result = matchCityToCatalog(raw, availableCities);
  if (result.rawCity) {
    try {
      window.sessionStorage.setItem(SESSION_CITY_KEY, result.matchedCity || result.rawCity);
    } catch {
      // Ignore storage errors
    }
  }
  return result;
}

export {
  detectUserCity,
  matchCityToCatalog
};
