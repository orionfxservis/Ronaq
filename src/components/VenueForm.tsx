import React, { useEffect, useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import {
  PriceItem,
  SeatingArrangement,
  ShiftAvailability,
  Venue,
  VenueCategory,
  VenuePrivateContact,
  VenueStatus,
} from '../types';
import {
  ALL_AMENITIES,
  PRESET_GALLERY_IMAGES,
  SEATING_ARRANGEMENTS,
  VENUE_CATEGORIES,
} from '../data/showcase';
import { VenueFormInput } from '../lib/firestoreService';
import { MapLocationPicker, PickedLocation } from './MapLocationPicker';
import { VenueImage } from './VenueImage';

interface VenueFormProps {
  initialVenue?: Venue | null;
  initialPrivateContact?: VenuePrivateContact | null;
  defaultOwnerName: string;
  defaultOwnerEmail: string;
  onSubmit: (data: VenueFormInput) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

export function VenueForm({
  initialVenue,
  initialPrivateContact,
  defaultOwnerName,
  defaultOwnerEmail,
  onSubmit,
  onCancel,
  submitLabel = 'Submit Banquet Registration',
}: VenueFormProps) {
  // Section A: Basic Banquet Information
  const [name, setName] = useState(initialVenue?.name || '');
  const [category, setCategory] = useState<VenueCategory>(
    initialVenue?.category || 'wedding_banquet',
  );
  const [banquetPhone, setBanquetPhone] = useState(initialVenue?.banquetPhone || '');
  const [altPhone, setAltPhone] = useState(initialVenue?.altPhone || '');
  const [ownerName, setOwnerName] = useState(
    initialVenue?.ownerName || defaultOwnerName || '',
  );
  const [ownerMobile, setOwnerMobile] = useState(
    initialPrivateContact?.ownerMobile || '',
  );
  const [ownerEmail, setOwnerEmail] = useState(
    initialPrivateContact?.ownerEmail || defaultOwnerEmail || '',
  );
  const [managerName, setManagerName] = useState(initialVenue?.managerName || '');
  const [managerMobile, setManagerMobile] = useState(
    initialPrivateContact?.managerMobile || '',
  );
  const [establishedYear, setEstablishedYear] = useState<string>(
    initialVenue?.establishedYear ? String(initialVenue.establishedYear) : '',
  );
  const [website, setWebsite] = useState(initialVenue?.website || '');
  const [facebookUrl, setFacebookUrl] = useState(initialVenue?.facebookUrl || '');
  const [instagramUrl, setInstagramUrl] = useState(initialVenue?.instagramUrl || '');

  // Section B: Location & Address + Google Maps
  const [country, setCountry] = useState(initialVenue?.country || 'Pakistan');
  const [city, setCity] = useState(initialVenue?.city || '');
  const [area, setArea] = useState(initialVenue?.area || '');
  const [address, setAddress] = useState(initialVenue?.address || '');
  const [landmark, setLandmark] = useState(initialVenue?.landmark || '');
  const [postalCode, setPostalCode] = useState(initialVenue?.postalCode || '');
  const [mapLat, setMapLat] = useState<number>(initialVenue?.mapLat ?? 24.8607);
  const [mapLng, setMapLng] = useState<number>(initialVenue?.mapLng ?? 67.0011);
  const [mapPlaceId, setMapPlaceId] = useState<string>(initialVenue?.mapPlaceId || '');

  // Section C: Capacity & Size
  const [sizeSqFt, setSizeSqFt] = useState<number>(initialVenue?.sizeSqFt || 12000);
  const [minCapacity, setMinCapacity] = useState<number>(initialVenue?.minCapacity || 150);
  const [maxCapacity, setMaxCapacity] = useState<number>(initialVenue?.maxCapacity || 600);
  const [hallCount, setHallCount] = useState<number>(initialVenue?.hallCount || 1);
  const [hallNames, setHallNames] = useState<string[]>(
    initialVenue?.hallNames?.length ? initialVenue.hallNames : ['Main Hall'],
  );
  const [seatingArrangement, setSeatingArrangement] = useState<SeatingArrangement>(
    initialVenue?.seatingArrangement || 'round_table',
  );
  const [parkingCapacity, setParkingCapacity] = useState<number>(
    initialVenue?.parkingCapacity ?? 120,
  );
  const [description, setDescription] = useState(initialVenue?.description || '');

  // Section D: Shifts, Amenities, Gallery & Optional Price Table
  const [shiftAvailability, setShiftAvailability] = useState<ShiftAvailability>(
    initialVenue?.shiftAvailability || 'day_and_night',
  );
  const [amenities, setAmenities] = useState<string[]>(
    initialVenue?.amenities || ['Central AC', 'Valet Parking', 'Shade Canopy', 'Power Backup'],
  );
  const [gallery, setGallery] = useState<string[]>(
    initialVenue?.gallery?.length
      ? initialVenue.gallery
      : [PRESET_GALLERY_IMAGES[0].url],
  );
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [pricingEnabled, setPricingEnabled] = useState<boolean>(
    initialVenue?.pricingEnabled ?? false,
  );
  const [startingPrice, setStartingPrice] = useState<number>(
    initialVenue?.startingPrice ?? 0,
  );
  const [pricingNote, setPricingNote] = useState(
    initialVenue?.pricingNote ||
      'Charges depend on Venue, Catering, Furniture & Fixtures. Request a custom quote for your date.',
  );
  const [priceTable, setPriceTable] = useState<PriceItem[]>(
    initialVenue?.priceTable?.length
      ? initialVenue.priceTable
      : [
          {
            label: 'Daytime Shift Rental',
            unit: 'per event',
            amount: 2500,
            note: 'Hall, shade canopy & basic seating',
          },
          {
            label: 'Night Shift Rental',
            unit: 'per event',
            amount: 3400,
            note: 'Evening lighting & hall access',
          },
          {
            label: 'Catering Service (Optional)',
            unit: 'per guest',
            amount: 30,
            note: 'Customizable buffet or plated menu',
          },
        ],
  );
  const [status, setStatus] = useState<VenueStatus>(initialVenue?.status || 'active');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPrivateContact) {
      setOwnerMobile((prev) => prev || initialPrivateContact.ownerMobile);
      setOwnerEmail((prev) => prev || initialPrivateContact.ownerEmail);
      setManagerMobile((prev) => prev || initialPrivateContact.managerMobile);
    }
  }, [initialPrivateContact]);

  // Keep hallNames array in sync with hallCount
  const handleHallCountChange = (count: number) => {
    const safe = Math.max(1, Math.min(20, count || 1));
    setHallCount(safe);
    setHallNames((prev) => {
      const next = [...prev];
      while (next.length < safe) {
        next.push(`Hall ${next.length + 1}`);
      }
      return next.slice(0, safe);
    });
  };

  const handleMapPick = (loc: PickedLocation) => {
    setMapLat(loc.lat);
    setMapLng(loc.lng);
    if (loc.placeId) setMapPlaceId(loc.placeId);
    if (loc.formattedAddress && !address.trim()) setAddress(loc.formattedAddress);
    if (loc.country) setCountry(loc.country);
    if (loc.city) setCity(loc.city);
    if (loc.area) setArea(loc.area);
    if (loc.postalCode) setPostalCode(loc.postalCode);
  };

  const toggleAmenity = (am: string) => {
    setAmenities((prev) =>
      prev.includes(am) ? prev.filter((item) => item !== am) : [...prev, am],
    );
  };

  const addGalleryUrl = (url: string) => {
    const clean = url.trim();
    if (!clean) return;
    if (gallery.length >= 8) {
      setError('Maximum 8 gallery photos allowed per banquet.');
      return;
    }
    if (!gallery.includes(clean)) {
      setGallery((prev) => [...prev, clean]);
    }
    setCustomImageUrl('');
    setError('');
  };

  const removeGalleryUrl = (idx: number) => {
    setGallery((prev) => prev.filter((_, i) => i !== idx));
  };

  const updatePriceRow = (idx: number, patch: Partial<PriceItem>) => {
    setPriceTable((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    );
  };

  const addPriceRow = () => {
    if (priceTable.length >= 10) return;
    setPriceTable((prev) => [...prev, { label: '', unit: 'per event', amount: 0, note: '' }]);
  };

  const removePriceRow = (idx: number) => {
    setPriceTable((prev) => prev.filter((_, i) => i !== idx));
  };

  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);

  const validateStep = (targetStep: 0 | 1 | 2 | 3): string | null => {
    if (targetStep === 0) {
      if (name.trim().length < 2) return 'Banquet Name is required.';
      if (banquetPhone.trim().length < 5) return 'Banquet Contact Number is required.';
      if (ownerName.trim().length < 2) return 'Owner Full Name is required.';
      if (ownerMobile.trim().length < 5) return 'Owner Mobile Number is required.';
      if (managerName.trim().length < 2) return 'Manager Name is required.';
      if (managerMobile.trim().length < 5) return 'Manager Mobile Number is required.';
      const parsedEstYear = establishedYear.trim() ? Number(establishedYear) : 0;
      if (parsedEstYear !== 0 && (parsedEstYear < 1900 || parsedEstYear > 2035)) {
        return 'Established Year must be between 1900 and 2035.';
      }
    }
    if (targetStep === 1) {
      if (country.trim().length < 2 || city.trim().length < 2 || area.trim().length < 2) {
        return 'Country, City, and Area / Town are required.';
      }
      if (address.trim().length < 5) return 'Complete Address is required.';
      if (!Number.isFinite(mapLat) || !Number.isFinite(mapLng)) {
        return 'Please pick your Google Maps Location on the map.';
      }
    }
    if (targetStep === 2) {
      if (maxCapacity < minCapacity) {
        return 'Maximum Guest Capacity must be greater than or equal to Minimum Capacity.';
      }
      if (hallCount > 1 && hallNames.some((h) => h.trim().length === 0)) {
        return 'Please enter a name for each hall when listing multiple halls.';
      }
      if (description.trim().length < 10) {
        return 'Please provide a short venue description (at least 10 characters).';
      }
    }
    if (targetStep === 3) {
      if (gallery.length === 0) {
        return 'Please include at least one venue photo in the gallery.';
      }
    }
    return null;
  };

  const handleNextStep = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((s) => (s < 3 ? ((s + 1) as 0 | 1 | 2 | 3) : s));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    for (const s of [0, 1, 2, 3] as const) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        return setError(err);
      }
    }

    const parsedEstYear = establishedYear.trim() ? Number(establishedYear) : 0;

    setSubmitting(true);
    try {
      await onSubmit({
        name,
        category,
        banquetPhone,
        altPhone,
        ownerName,
        ownerMobile,
        ownerEmail,
        managerName,
        managerMobile,
        establishedYear: parsedEstYear,
        website,
        facebookUrl,
        instagramUrl,
        country,
        city,
        area,
        address,
        landmark,
        postalCode,
        mapLat,
        mapLng,
        mapPlaceId,
        description,
        sizeSqFt,
        minCapacity,
        maxCapacity,
        hallCount,
        hallNames: hallCount > 1 ? hallNames : hallNames.slice(0, 1),
        seatingArrangement,
        parkingCapacity,
        shiftAvailability,
        amenities,
        gallery,
        pricingEnabled,
        startingPrice: pricingEnabled ? startingPrice : 0,
        pricingNote,
        priceTable: pricingEnabled ? priceTable : [],
        status,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save banquet registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepMeta = [
    { idx: 0 as const, short: '1. Basic', full: 'A. Basic Banquet Information' },
    { idx: 1 as const, short: '2. Map', full: 'B. Location & Map Pin' },
    { idx: 2 as const, short: '3. Size', full: 'C. Capacity & Seating' },
    { idx: 3 as const, short: '4. Pricing', full: 'D. Shifts, Photos & Pricing' },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate className="@container space-y-5">
      {/* Compact 4-Step Mobile Progress Bar */}
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#EAE3D5] rounded-xl">
          {stepMeta.map((item) => {
            const isCurrent = step === item.idx;
            const isDone = step > item.idx;
            return (
              <button
                key={item.idx}
                type="button"
                onClick={() => {
                  setError('');
                  setStep(item.idx);
                }}
                className={`min-h-[38px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${
                  isCurrent
                    ? 'bg-[#14243A] text-[#D5B477] shadow-xs'
                    : isDone
                      ? 'bg-[#F8F5EF] text-[#14243A]'
                      : 'text-[#5A677A] hover:text-[#14243A]'
                }`}
              >
                {item.short}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-medium text-slate-700">{stepMeta[step].full}</span>
          <span className="font-mono tabular-nums">Step {step + 1} of 4</span>
        </div>
      </div>

      {/* SECTION A: Basic Banquet Information */}
      <section className={step === 0 ? 'space-y-4' : 'hidden'}>
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            A. Basic Banquet Information
          </h3>
          <p className="text-xs text-slate-500">
            Owner and manager mobile numbers are stored privately for admin verification only.
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banquet Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., The Ivory Canopy Wedding Banquet"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banquet Category / Type *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as VenueCategory)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            >
              {VENUE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banquet Contact Number * (Public booking desk)
            </label>
            <input
              type="tel"
              required
              minLength={5}
              maxLength={30}
              value={banquetPhone}
              onChange={(e) => setBanquetPhone(e.target.value)}
              placeholder="+92 21 3555 0140"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alternative Contact Number (Optional)
            </label>
            <input
              type="tel"
              maxLength={30}
              value={altPhone}
              onChange={(e) => setAltPhone(e.target.value)}
              placeholder="Secondary phone or landline"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Owner Full Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Full legal or business owner name"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Owner Mobile Number * (Private — Admin & Owner only)
            </label>
            <input
              type="tel"
              required
              minLength={5}
              maxLength={30}
              value={ownerMobile}
              onChange={(e) => setOwnerMobile(e.target.value)}
              placeholder="+92 300 5550199"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Owner Email Address (Optional — Private)
            </label>
            <input
              type="email"
              maxLength={120}
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@banquet.com"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banquet Established Year (Optional)
            </label>
            <input
              type="number"
              min={1900}
              max={2035}
              value={establishedYear}
              onChange={(e) => setEstablishedYear(e.target.value)}
              placeholder="e.g., 2018"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Manager Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="On-site operations manager"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Manager Mobile Number * (Private)
            </label>
            <input
              type="tel"
              required
              minLength={5}
              maxLength={30}
              value={managerMobile}
              onChange={(e) => setManagerMobile(e.target.value)}
              placeholder="+92 321 5550144"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Website (Optional)
            </label>
            <input
              type="url"
              maxLength={200}
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://yourbanquet.com"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Facebook Page (Optional)
            </label>
            <input
              type="url"
              maxLength={200}
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Instagram Page (Optional)
            </label>
            <input
              type="url"
              maxLength={200}
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
        </div>
      </section>

      {/* SECTION B: Location & Address + Google Maps Location Picker */}
      <section className={step === 1 ? 'space-y-4' : 'hidden'}>
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            B. Location & Address
          </h3>
          <p className="text-xs text-slate-500">
            Search or tap on the interactive Google Map so customers can navigate directly to your
            banquet entrance.
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Country *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g., Pakistan"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">City *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Karachi"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Area / Town *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g., DHA Phase 6"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Complete Address *
          </label>
          <input
            type="text"
            required
            minLength={5}
            maxLength={240}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Plot number, street, sector/block, main avenue"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          />
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nearby Landmark (Optional)
            </label>
            <input
              type="text"
              maxLength={120}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g., Opposite Botanical Park"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Postal Code (Optional)
            </label>
            <input
              type="text"
              maxLength={20}
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="e.g., 75500"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
        </div>

        <div className="pt-1">
          <label className="block text-xs font-semibold text-slate-800 mb-2">
            Google Maps Location Picker *
          </label>
          <MapLocationPicker lat={mapLat} lng={mapLng} onChange={handleMapPick} />
        </div>
      </section>

      {/* SECTION C: Banquet Capacity & Size */}
      <section className={step === 2 ? 'space-y-4' : 'hidden'}>
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            C. Banquet Capacity & Size
          </h3>
          <p className="text-xs text-slate-500">
            Specify covered area, guest capacity, number of halls, seating layout, and parking.
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Total Covered Area (Sq. Ft.) *
            </label>
            <input
              type="number"
              required
              min={200}
              max={500000}
              value={sizeSqFt}
              onChange={(e) => setSizeSqFt(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Minimum Guest Capacity *
            </label>
            <input
              type="number"
              required
              min={10}
              max={50000}
              value={minCapacity}
              onChange={(e) => setMinCapacity(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Maximum Guest Capacity *
            </label>
            <input
              type="number"
              required
              min={10}
              max={50000}
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Number of Halls *
            </label>
            <input
              type="number"
              required
              min={1}
              max={20}
              value={hallCount}
              onChange={(e) => handleHallCountChange(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Seating Arrangement *
            </label>
            <select
              value={seatingArrangement}
              onChange={(e) => setSeatingArrangement(e.target.value as SeatingArrangement)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            >
              {SEATING_ARRANGEMENTS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Parking Capacity (Vehicles) *
            </label>
            <input
              type="number"
              required
              min={0}
              max={10000}
              value={parkingCapacity}
              onChange={(e) => setParkingCapacity(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
          </div>
        </div>

        {hallCount > 1 && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <label className="block text-xs font-semibold text-slate-800">
              Hall Names * ({hallCount} halls)
            </label>
            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2.5">
              {hallNames.map((hName, idx) => (
                <input
                  key={idx}
                  type="text"
                  required
                  maxLength={80}
                  value={hName}
                  onChange={(e) =>
                    setHallNames((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item)),
                    )
                  }
                  placeholder={`Hall ${idx + 1} name (e.g., Royal Lawn / Crystal Hall)`}
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
                />
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Banquet Overview & Highlights *
          </label>
          <textarea
            rows={3}
            required
            minLength={10}
            maxLength={1200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe ceiling height, shade canopy comfort, acoustic stage, catering setup, and entrance flow..."
            className="w-full p-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          />
        </div>
      </section>

      {/* SECTION D: Shifts, Amenities, Image Gallery & Optional Price Table */}
      <section className={step === 3 ? 'space-y-5' : 'hidden'}>
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            D. Shifts, Amenities, Gallery & Optional Pricing
          </h3>
          <p className="text-xs text-slate-500">
            Configure daytime/night operations, photos, and optional rate schedule.
          </p>
        </div>

        {/* Shifts */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">
            Daytime & Night Availability *
          </label>
          <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-2.5">
            {(
              [
                { value: 'day_and_night', title: 'Daytime & Night', desc: 'Both afternoon & evening slots' },
                { value: 'night_only', title: 'Night Only', desc: 'Evening & night events only' },
                { value: 'day_only', title: 'Daytime Only', desc: 'Morning & afternoon only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setShiftAvailability(opt.value)}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  shiftAvailability === opt.value
                    ? 'border-[#14243A] bg-[#F6EFE1] text-[#14243A]'
                    : 'border-[#E7DFD1] bg-white text-slate-700 hover:border-[#D5B477]'
                }`}
              >
                <div className="text-sm font-semibold">{opt.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Amenities */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">
            Facilities & Amenities
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_AMENITIES.map((am) => {
              const active = amenities.includes(am);
              return (
                <button
                  key={am}
                  type="button"
                  onClick={() => toggleAmenity(am)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#14243A] text-[#F8F5EF] border-[#14243A]'
                      : 'bg-white text-slate-700 border-[#E7DFD1] hover:border-[#D5B477]'
                  }`}
                >
                  {am}
                </button>
              );
            })}
          </div>
        </div>

        {/* Image Gallery */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-800">
            Image Gallery ({gallery.length}/8) *
          </label>
          {gallery.length > 0 && (
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3">
              {gallery.map((url, idx) => (
                <div
                  key={`${url}_${idx}`}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                >
                  <VenueImage
                    src={url}
                    alt={`Gallery photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeGalleryUrl(idx)}
                    aria-label="Remove photo"
                    className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-white/95 text-rose-700 flex items-center justify-center shadow-xs hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {idx === 0 && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-medium">
                      Cover Photo
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col @2xl:flex-row gap-2">
            <input
              type="url"
              value={customImageUrl}
              onChange={(e) => setCustomImageUrl(e.target.value)}
              placeholder="Paste photo URL (https://...)"
              className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
            />
            <button
              type="button"
              onClick={() => addGalleryUrl(customImageUrl)}
              className="h-11 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
              Add URL
            </button>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-2">Or select architectural gallery presets:</p>
            <div className="grid grid-cols-3 @2xl:grid-cols-6 gap-2">
              {PRESET_GALLERY_IMAGES.map((preset) => {
                const selected = gallery.includes(preset.url);
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => addGalleryUrl(preset.url)}
                    disabled={selected || gallery.length >= 8}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border transition-all ${
                      selected
                        ? 'border-[#D5B477] opacity-50'
                        : 'border-[#E7DFD1] hover:border-[#14243A]'
                    }`}
                    title={preset.label}
                  >
                    <VenueImage
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Price Table */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Price Table (Optional — Not Compulsory)
              </h4>
              <p className="text-xs text-slate-500">
                Leave off to show Custom Quote when charges depend on Venue, Catering, and Furniture.
              </p>
            </div>
            <div className="inline-flex p-1 bg-[#EAE3D5] rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setPricingEnabled(false)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  !pricingEnabled ? 'bg-white text-[#14243A] shadow-xs' : 'text-[#5A677A]'
                }`}
              >
                Custom Quote Only
              </button>
              <button
                type="button"
                onClick={() => setPricingEnabled(true)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  pricingEnabled ? 'bg-[#14243A] text-[#D5B477] shadow-xs' : 'text-[#5A677A]'
                }`}
              >
                Publish Price Table
              </button>
            </div>
          </div>

          <input
            type="text"
            maxLength={300}
            value={pricingNote}
            onChange={(e) => setPricingNote(e.target.value)}
            placeholder="Optional pricing note..."
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]/60"
          />

          {pricingEnabled && (
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Starting Package Price (Rs.)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000000}
                  value={startingPrice}
                  onChange={(e) => setStartingPrice(Number(e.target.value))}
                  className="w-full @2xl:w-64 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums"
                />
              </div>

              <div className="space-y-2">
                {priceTable.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 @2xl:grid-cols-12 gap-2 items-center bg-white p-3 rounded-lg border border-slate-200"
                  >
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => updatePriceRow(idx, { label: e.target.value })}
                      placeholder="Item (e.g., Daytime Rental)"
                      maxLength={80}
                      className="@2xl:col-span-4 h-10 px-2.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      value={row.unit}
                      onChange={(e) => updatePriceRow(idx, { unit: e.target.value })}
                      placeholder="per event"
                      maxLength={40}
                      className="@2xl:col-span-2 h-10 px-2.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.amount}
                      onChange={(e) => updatePriceRow(idx, { amount: Number(e.target.value) })}
                      placeholder="Amount"
                      className="@2xl:col-span-2 h-10 px-2.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums"
                    />
                    <input
                      type="text"
                      value={row.note}
                      onChange={(e) => updatePriceRow(idx, { note: e.target.value })}
                      placeholder="Optional note"
                      maxLength={160}
                      className="@2xl:col-span-3 h-10 px-2.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removePriceRow(idx)}
                      aria-label="Remove pricing row"
                      className="@2xl:col-span-1 h-10 flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addPriceRow}
                disabled={priceTable.length >= 10}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6A2B] hover:text-[#14243A] disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Charge Row
              </button>
            </div>
          )}
        </div>

        {initialVenue && (
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Listing Visibility</h4>
              <p className="text-xs text-slate-500">Pause temporarily without deleting data.</p>
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as VenueStatus)}
              className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        )}
      </section>

      {error && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-2.5 pt-4 border-t border-slate-200">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2 | 3) : s));
            }}
            className="h-12 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Back
          </button>
        ) : onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="h-12 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Cancel
          </button>
        ) : (
          <span />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="flex-1 @2xl:flex-initial h-12 px-6 rounded-xl bg-[#14243A] text-[#F8F5EF] text-sm font-semibold hover:bg-[#1E3454] transition-colors whitespace-nowrap"
          >
            Next: {stepMeta[step + 1].short.slice(3)} →
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 @2xl:flex-initial h-12 px-6 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] transition-colors disabled:opacity-50 whitespace-nowrap shadow-xs"
          >
            {submitting ? 'Saving...' : submitLabel}
          </button>
        )}
      </div>
    </form>
  );
}
