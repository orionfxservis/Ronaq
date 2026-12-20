import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Crosshair, ExternalLink, MapPin, Navigation, Search } from 'lucide-react';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };

function notifyIfQuotaError(err: unknown) {
  const msg = String(err instanceof Error ? err.message : err);
  if (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('Quota') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export interface PickedLocation {
  lat: number;
  lng: number;
  placeId?: string;
  formattedAddress?: string;
  country?: string;
  city?: string;
  area?: string;
  postalCode?: string;
}

function MapCameraSync({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
}

interface GmpAddressComponent {
  types?: string[];
  longText?: string | null;
}

interface GmpPlace {
  id?: string | null;
  displayName?: string | null;
  formattedAddress?: string | null;
  location?: { lat: () => number; lng: () => number } | null;
  addressComponents?: GmpAddressComponent[];
  fetchFields: (opts: { fields: string[] }) => Promise<unknown>;
}

interface GmpSuggestion {
  placePrediction?: {
    placeId?: string;
    text: { text: string };
    toPlace: () => GmpPlace;
  };
}

interface GmpPlacesLibrary {
  AutocompleteSessionToken: new () => unknown;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (req: {
      input: string;
      sessionToken?: unknown;
    }) => Promise<{ suggestions?: GmpSuggestion[] }>;
  };
}

function PlacesSearchBar({
  onSelectPlace,
}: {
  onSelectPlace: (loc: PickedLocation) => void;
}) {
  const placesLib = useMapsLibrary('places') as GmpPlacesLibrary | null;
  const [queryText, setQueryText] = useState('');
  const [suggestions, setSuggestions] = useState<GmpSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchErr, setSearchErr] = useState('');

  const sessionTokenRef = useRef<unknown>(null);
  const lastKeyRef = useRef<string | null>(null);
  const trimmed = queryText.trim();

  useEffect(() => {
    if (!placesLib) return;
    if (trimmed.length < 3) {
      lastKeyRef.current = null;
      setSuggestions([]);
      setSearchErr('');
      setLoading(false);
      return;
    }

    if (lastKeyRef.current === trimmed) return;
    let cancelled = false;
    let completed = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = trimmed;
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }
      setLoading(true);
      setSearchErr('');

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      })
        .then((res: { suggestions?: GmpSuggestion[] }) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions ?? []);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setLoading(false);
          notifyIfQuotaError(err);
          setSearchErr('Unable to search addresses right now. You can click directly on the map to pin your banquet.');
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (!completed && lastKeyRef.current === trimmed) {
        lastKeyRef.current = null;
        setLoading(false);
      }
    };
  }, [placesLib, trimmed]);

  const handleChoose = useCallback(
    async (suggestion: GmpSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'addressComponents', 'id'],
        });
        const loc = place.location;
        if (!loc) return;

        let country = '';
        let city = '';
        let area = '';
        let postalCode = '';

        for (const comp of place.addressComponents ?? []) {
          const types = comp.types ?? [];
          if (types.includes('country')) country = comp.longText ?? '';
          if (types.includes('locality')) city = comp.longText ?? '';
          if (!city && types.includes('administrative_area_level_2')) {
            city = comp.longText ?? '';
          }
          if (
            types.includes('sublocality_level_1') ||
            types.includes('sublocality') ||
            types.includes('neighborhood')
          ) {
            area = area || comp.longText || '';
          }
          if (types.includes('postal_code')) postalCode = comp.longText ?? '';
        }

        onSelectPlace({
          lat: loc.lat(),
          lng: loc.lng(),
          placeId: place.id ?? '',
          formattedAddress: place.formattedAddress ?? '',
          country,
          city,
          area,
          postalCode,
        });
        setQueryText(place.formattedAddress ?? place.displayName ?? '');
        setSuggestions([]);
        sessionTokenRef.current = null;
        lastKeyRef.current = null;
      } catch (err: unknown) {
        notifyIfQuotaError(err);
        setSearchErr('Could not load details for that location. Click directly on the map instead.');
      }
    },
    [placesLib, onSelectPlace],
  );

  return (
    <div className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search street, area, or banquet landmark on Google Maps..."
          className="w-full h-11 pl-9 pr-3 rounded-xl border border-[#E7DFD1] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60 focus:border-[#14243A]"
        />
      </div>
      {loading && (
        <p className="text-[11px] text-slate-500 mt-1">Searching places...</p>
      )}
      {searchErr && (
        <p className="text-[11px] text-amber-800 mt-1">{searchErr}</p>
      )}
      {suggestions.length > 0 && (
        <ul className="absolute z-30 left-0 right-0 mt-1 bg-white border border-[#E7DFD1] rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-[#F0EAE0]">
          {suggestions.map((s) => {
            const pred = s.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => void handleChoose(s)}
                  className="w-full text-left px-3.5 py-2.5 text-xs text-[#14243A] hover:bg-[#F8F5EF] flex items-start gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#8C6A2B] shrink-0 mt-0.5" />
                  <span>{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface MapLocationPickerProps {
  lat: number;
  lng: number;
  onChange: (loc: PickedLocation) => void;
}

export function MapLocationPicker({ lat, lng, onChange }: MapLocationPickerProps) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  const validCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  const center = validCoords ? { lat, lng } : DEFAULT_CENTER;

  const handleMapClick = (e: MapMouseEvent) => {
    const clicked = e.detail.latLng;
    if (!clicked) return;
    onChange({
      lat: Number(clicked.lat.toFixed(6)),
      lng: Number(clicked.lng.toFixed(6)),
    });
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Location services are unavailable in this browser. Click on the map to pin.');
      return;
    }
    setLocating(true);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      () => {
        setGeoMessage('Location permission denied. Search or tap the map to place the banquet pin.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  if (!MAPS_API_KEY) {
    return (
      <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
        <p className="text-xs font-medium text-slate-700">
          Enter coordinates directly or configure Google Maps API key to use the visual map picker.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Latitude *</label>
            <input
              type="number"
              step="any"
              required
              value={lat}
              onChange={(e) => onChange({ lat: Number(e.target.value), lng })}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Longitude *</label>
            <input
              type="number"
              step="any"
              required
              value={lng}
              onChange={(e) => onChange({ lat, lng: Number(e.target.value) })}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places', 'marker']}>
      <div className="@container space-y-3">
        <div className="flex flex-col @lg:flex-row gap-2">
          <div className="flex-1">
            <PlacesSearchBar onSelectPlace={onChange} />
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={handleUseCurrentLocation}
            className="h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-4 h-4 text-[#8C6A2B]" />
            {locating ? 'Locating...' : 'Use My Location'}
          </button>
        </div>

        {geoMessage && <p className="text-xs text-amber-800">{geoMessage}</p>}

        <div className="h-[240px] @lg:h-[300px] w-full rounded-xl overflow-hidden border border-[#E7DFD1] relative">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultZoom={14}
            defaultCenter={center}
            gestureHandling="greedy"
            streetViewControl={false}
            mapTypeControl={false}
            onClick={handleMapClick}
            internalUsageAttributionIds={ATTRIBUTION_IDS}
            style={{ width: '100%', height: '100%' }}
          >
            <MapCameraSync lat={center.lat} lng={center.lng} />
            <AdvancedMarker
              position={center}
              draggable={true}
              onDragEnd={(e) => {
                if (!e.latLng) return;
                onChange({
                  lat: Number(e.latLng.lat().toFixed(6)),
                  lng: Number(e.latLng.lng().toFixed(6)),
                });
              }}
              title="Drag or tap map to set exact banquet entrance"
            >
              <Pin
                background="#14243A"
                borderColor="#D5B477"
                glyphColor="#D5B477"
              />
            </AdvancedMarker>
          </GoogleMap>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Tap anywhere on the map or drag the pin to mark the exact banquet entrance.
          </span>
          <span className="font-mono tabular-nums text-slate-800 font-medium">
            Pinned: {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
          </span>
        </div>
      </div>
    </APIProvider>
  );
}

interface VenueMapPreviewProps {
  venueName: string;
  address: string;
  lat: number;
  lng: number;
}

export function VenueMapPreview({ venueName, address, lat, lng }: VenueMapPreviewProps) {
  const validCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  const center = validCoords ? { lat, lng } : DEFAULT_CENTER;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${center.lat},${center.lng}`;

  return (
    <div className="@container space-y-3">
      <div className="flex flex-col @lg:flex-row @lg:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg @lg:text-xl font-semibold text-slate-900">
            Location & Directions
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{address}</p>
        </div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-10 px-4 rounded-xl bg-[#14243A] text-[#F8F5EF] text-xs font-semibold hover:bg-[#1E3454] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap self-start @lg:self-auto"
        >
          <Navigation className="w-3.5 h-3.5 text-[#D5B477]" />
          Navigate with Google Maps
          <ExternalLink className="w-3 h-3 opacity-80" />
        </a>
      </div>

      {MAPS_API_KEY ? (
        <div className="h-[210px] @lg:h-[260px] w-full rounded-xl overflow-hidden border border-[#E7DFD1]">
          <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultZoom={15}
              defaultCenter={center}
              gestureHandling="cooperative"
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={ATTRIBUTION_IDS}
              style={{ width: '100%', height: '100%' }}
            >
              <AdvancedMarker position={center} title={venueName}>
                <Pin background="#14243A" borderColor="#D5B477" glyphColor="#D5B477" />
              </AdvancedMarker>
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-[#F8F5EF] border border-[#E7DFD1] text-xs text-slate-600 flex items-center justify-between">
          <span className="font-mono tabular-nums">
            Coordinates: {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
          </span>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#14243A] underline"
          >
            Open Directions
          </a>
        </div>
      )}
    </div>
  );
}
