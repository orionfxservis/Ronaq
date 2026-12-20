const HERO_IMAGE = "./assets/images/hero_shade_pavilion_1797700079671.jpg";
const PRESET_GALLERY_IMAGES = [
  {
    label: "Ivory Tensile Shade Hall",
    url: "./assets/images/venue_ivory_canopy_1797700079614.jpg"
  },
  {
    label: "Emerald Courtyard Pavilion",
    url: "./assets/images/venue_emerald_courtyard_1797700080907.jpg"
  },
  {
    label: "Crystal Grand Ballroom",
    url: "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg"
  },
  {
    label: "Skyline Terrace Veranda",
    url: "./assets/images/venue_terrace_veranda_1797700084984.jpg"
  },
  {
    label: "Royal Pleated Marquee",
    url: "./assets/images/venue_royal_marquee_1797700083910.jpg"
  },
  {
    label: "Sunlit Shade Terrace",
    url: "./assets/images/hero_shade_pavilion_1797700079671.jpg"
  }
];
const VENUE_CATEGORIES = [
  { value: "wedding_banquet", label: "Wedding Banquet" },
  { value: "marriage_hall", label: "Marriage Hall" },
  { value: "marquee", label: "Marquee" },
  { value: "event_hall", label: "Event Hall" },
  { value: "conference_hall", label: "Conference Hall" },
  { value: "birthday_party_hall", label: "Birthday & Party Hall" },
  { value: "corporate_event_venue", label: "Corporate Event Venue" }
];
const SEATING_ARRANGEMENTS = [
  { value: "theatre_style", label: "Theatre Style" },
  { value: "round_table", label: "Round Table" },
  { value: "sofa_seating", label: "Sofa Seating" },
  { value: "mixed_seating", label: "Mixed Seating" },
  { value: "custom_arrangement", label: "Custom Arrangement" }
];
const CATEGORY_LABEL = {
  wedding_banquet: "Wedding Banquet",
  marriage_hall: "Marriage Hall",
  marquee: "Marquee",
  event_hall: "Event Hall",
  conference_hall: "Conference Hall",
  birthday_party_hall: "Birthday & Party Hall",
  corporate_event_venue: "Corporate Event Venue"
};
const SEATING_LABEL = {
  theatre_style: "Theatre Style",
  round_table: "Round Table",
  sofa_seating: "Sofa Seating",
  mixed_seating: "Mixed Seating",
  custom_arrangement: "Custom Arrangement"
};
const ALL_AMENITIES = [
  "Central AC",
  "Valet Parking",
  "In-House Catering",
  "Shade Canopy",
  "Stage & Audio",
  "Bridal Suite",
  "Power Backup",
  "Furniture & Fixtures",
  "Separate Dining Area",
  "Wheelchair Access",
  "Floral & Decor Team",
  "Outdoor Garden Lawn"
];
const EVENT_TYPES = [
  "Wedding Ceremony",
  "Reception / Walima",
  "Engagement Gala",
  "Corporate Conference",
  "Birthday & Private Party",
  "Family Celebration"
];
const SERVICE_OPTIONS = [
  "Venue Hall Only",
  "Full Catering & Menu",
  "Furniture & Fixtures",
  "Stage & Floral Decor",
  "Sound & Lighting",
  "Valet & Hospitality Staff"
];
const SHIFT_LABEL = {
  day_and_night: "Daytime & Night",
  night_only: "Night Only",
  day_only: "Daytime Only"
};
const SHOWCASE_VENUES = [
  {
    id: "showcase_ivory_canopy",
    ownerId: "showcase_owner_1",
    ownerName: "Veranda Estates",
    managerName: "Tariq Hassan",
    name: "The Ivory Canopy Wedding Banquet",
    category: "wedding_banquet",
    banquetPhone: "+92 21 3555 0140",
    altPhone: "+92 21 3555 0141",
    establishedYear: 2019,
    website: "https://ivorycanopy.example.com",
    facebookUrl: "https://facebook.com/ivorycanopy",
    instagramUrl: "https://instagram.com/ivorycanopy",
    country: "Pakistan",
    city: "Karachi",
    area: "DHA Phase 6",
    address: "Plot 42-C, Shahbaz Commercial Avenue, DHA Phase 6",
    landmark: "Near Botanical Promenade",
    postalCode: "75500",
    mapLat: 24.8018,
    mapLng: 67.0642,
    mapPlaceId: "",
    description: "A sunlit architectural shade hall and wedding banquet featuring UV-filtered vaulted tensile canopies, travertine stone floors, and full-height glass doors opening into landscaped courtyards.",
    sizeSqFt: 14500,
    minCapacity: 150,
    maxCapacity: 650,
    hallCount: 2,
    hallNames: ["Ivory Main Pavilion", "Garden Conservatory Hall"],
    seatingArrangement: "round_table",
    parkingCapacity: 180,
    shiftAvailability: "day_and_night",
    amenities: [
      "Central AC",
      "Shade Canopy",
      "Valet Parking",
      "In-House Catering",
      "Stage & Audio",
      "Bridal Suite",
      "Power Backup",
      "Furniture & Fixtures"
    ],
    gallery: [
      "./assets/images/venue_ivory_canopy_1797700079614.jpg",
      "./assets/images/hero_shade_pavilion_1797700079671.jpg",
      "./assets/images/venue_emerald_courtyard_1797700080907.jpg"
    ],
    pricingEnabled: true,
    startingPrice: 28e4,
    pricingNote: "Optional indicative rates shown below. Final quote adapts to menu selection, seating furniture, and floral staging.",
    priceTable: [
      { label: "Daytime Hall Rental (10 AM – 4 PM)", unit: "per event", amount: 28e4, note: "Includes shade canopy, climate control & round tables" },
      { label: "Evening Banquet Rental (6 PM – 12 AM)", unit: "per event", amount: 36e4, note: "Includes architectural uplighting & bridal suite" },
      { label: "Curated Catering Menu", unit: "per guest", amount: 3200, note: "Optional in-house 3-course buffet or plated service" },
      { label: "Premium Furniture & Fixture Upgrade", unit: "package", amount: 85e3, note: "Chiavari chairs, linen overlays & lounge vignettes" }
    ],
    featured: true,
    approvalStatus: "approved",
    rejectionReason: "",
    ratingAvg: 4.9,
    reviewCount: 28,
    status: "active",
    createdAtMs: 17971e8,
    updatedAtMs: 17971e8,
    isShowcase: true
  },
  {
    id: "showcase_emerald_courtyard",
    ownerId: "showcase_owner_2",
    ownerName: "Botanica Venues Group",
    managerName: "Sadia Karim",
    name: "Emerald Courtyard Marquee & Lawn",
    category: "marquee",
    banquetPhone: "+92 21 3555 0210",
    altPhone: "",
    establishedYear: 2021,
    website: "",
    facebookUrl: "https://facebook.com/emeraldcourtyard",
    instagramUrl: "https://instagram.com/emeraldcourtyard",
    country: "Pakistan",
    city: "Karachi",
    area: "Clifton Block 4",
    address: "118 Conservatory Road, Clifton Block 4",
    landmark: "Opposite Coastal Park",
    postalCode: "75600",
    mapLat: 24.8138,
    mapLng: 67.0301,
    mapPlaceId: "",
    description: "Expansive manicured lawns paired with a climate-controlled glass marquee pavilion. Ideal for grand daytime weddings, garden lunches, and starlit evening banquets.",
    sizeSqFt: 24e3,
    minCapacity: 250,
    maxCapacity: 1100,
    hallCount: 2,
    hallNames: ["Emerald Glass Marquee", "Botanical Courtyard Lawn"],
    seatingArrangement: "mixed_seating",
    parkingCapacity: 300,
    shiftAvailability: "day_and_night",
    amenities: [
      "Outdoor Garden Lawn",
      "Shade Canopy",
      "Valet Parking",
      "Power Backup",
      "Separate Dining Area",
      "Floral & Decor Team",
      "Wheelchair Access"
    ],
    gallery: [
      "./assets/images/venue_emerald_courtyard_1797700080907.jpg",
      "./assets/images/hero_shade_pavilion_1797700079671.jpg",
      "./assets/images/venue_ivory_canopy_1797700079614.jpg"
    ],
    pricingEnabled: false,
    startingPrice: 0,
    pricingNote: "Custom quote only — charges depend on lawn vs. glass marquee usage, catering headcount, custom furniture, and stage fixtures.",
    priceTable: [],
    featured: true,
    approvalStatus: "approved",
    rejectionReason: "",
    ratingAvg: 4.8,
    reviewCount: 19,
    status: "active",
    createdAtMs: 17974e8,
    updatedAtMs: 17974e8,
    isShowcase: true
  },
  {
    id: "showcase_crystal_ballroom",
    ownerId: "showcase_owner_3",
    ownerName: "Sovereign Hospitality",
    managerName: "Bilal Sheikh",
    name: "Crystal Grand Marriage & Conference Hall",
    category: "marriage_hall",
    banquetPhone: "+92 42 3555 0880",
    altPhone: "+92 42 3555 0881",
    establishedYear: 2016,
    website: "https://crystalgrand.example.com",
    facebookUrl: "",
    instagramUrl: "https://instagram.com/crystalgrandhall",
    country: "Pakistan",
    city: "Lahore",
    area: "Gulberg III",
    address: "800 Main Boulevard Concourse, Gulberg III",
    landmark: "Next to Liberty Roundabout",
    postalCode: "54660",
    mapLat: 31.5105,
    mapLng: 74.3487,
    mapPlaceId: "",
    description: "Pillar-free grand marriage hall with 28-foot coffered ceilings, tiered ring chandeliers, polished ivory marble floors, and acoustic staging built for large receptions and conferences.",
    sizeSqFt: 19200,
    minCapacity: 300,
    maxCapacity: 1200,
    hallCount: 3,
    hallNames: ["Crystal Ballroom A", "Crystal Ballroom B", "Executive Foyer"],
    seatingArrangement: "theatre_style",
    parkingCapacity: 260,
    shiftAvailability: "day_and_night",
    amenities: [
      "Central AC",
      "Valet Parking",
      "In-House Catering",
      "Stage & Audio",
      "Bridal Suite",
      "Power Backup",
      "Separate Dining Area",
      "Wheelchair Access"
    ],
    gallery: [
      "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg",
      "./assets/images/venue_royal_marquee_1797700083910.jpg"
    ],
    pricingEnabled: true,
    startingPrice: 49e4,
    pricingNote: "Base hall rates listed; catering menus, stage carpentry, and custom lighting rigs are quoted to specification.",
    priceTable: [
      { label: "Daytime Grand Hall (11 AM – 4 PM)", unit: "per event", amount: 49e4, note: "Full ballroom access, acoustic PA & valet team" },
      { label: "Night Grand Reception (7 PM – 1 AM)", unit: "per event", amount: 64e4, note: "Includes chandelier dimming suite & VIP lounge" },
      { label: "Banquet Furniture & Crockery", unit: "package", amount: 12e4, note: "Round tables, upholstered seating & porcelain service" }
    ],
    featured: true,
    approvalStatus: "approved",
    rejectionReason: "",
    ratingAvg: 4.9,
    reviewCount: 41,
    status: "active",
    createdAtMs: 17969e8,
    updatedAtMs: 17969e8,
    isShowcase: true
  },
  {
    id: "showcase_terrace_veranda",
    ownerId: "showcase_owner_4",
    ownerName: "Skyline Veranda Co.",
    managerName: "Nadia Qureshi",
    name: "Marina Veranda Birthday & Corporate Deck",
    category: "corporate_event_venue",
    banquetPhone: "+92 51 3555 0412",
    altPhone: "",
    establishedYear: 2023,
    website: "https://marinaveranda.example.com",
    facebookUrl: "",
    instagramUrl: "https://instagram.com/marinaveranda",
    country: "Pakistan",
    city: "Islamabad",
    area: "F-7 Markaz",
    address: "Penthouse Level, 19 Margalla Vista Tower, F-7",
    landmark: "Overlooking Margalla Boulevard",
    postalCode: "44000",
    mapLat: 33.7215,
    mapLng: 73.0561,
    mapPlaceId: "",
    description: "Open-air architectural rooftop shade veranda with motorized louvered pergola, warm LED cove lighting, and panoramic dusk views. Strictly curated for intimate evening dinners and corporate mixers.",
    sizeSqFt: 7400,
    minCapacity: 80,
    maxCapacity: 280,
    hallCount: 1,
    hallNames: ["Skyline Pergola Deck"],
    seatingArrangement: "sofa_seating",
    parkingCapacity: 90,
    shiftAvailability: "night_only",
    amenities: [
      "Shade Canopy",
      "Valet Parking",
      "Stage & Audio",
      "Furniture & Fixtures",
      "Power Backup",
      "In-House Catering"
    ],
    gallery: [
      "./assets/images/venue_terrace_veranda_1797700084984.jpg",
      "./assets/images/hero_shade_pavilion_1797700079671.jpg"
    ],
    pricingEnabled: true,
    startingPrice: 22e4,
    pricingNote: "Night-only venue. Indicative venue rental shown; catering and custom floral styling priced on consultation.",
    priceTable: [
      { label: "Evening Veranda Exclusive (6 PM – 11:30 PM)", unit: "per event", amount: 22e4, note: "Motorized pergola, ambient audio & lounge furniture" },
      { label: "Seated Dinner Catering", unit: "per guest", amount: 4e3, note: "Chef-curated live grill & plated dessert bar" }
    ],
    featured: false,
    approvalStatus: "approved",
    rejectionReason: "",
    ratingAvg: 4.7,
    reviewCount: 14,
    status: "active",
    createdAtMs: 17976e8,
    updatedAtMs: 17976e8,
    isShowcase: true
  },
  {
    id: "showcase_royal_marquee",
    ownerId: "showcase_owner_5",
    ownerName: "Crescent Marquees",
    managerName: "Kamran Raza",
    name: "Royal Crescent Event Hall & Marquee",
    category: "event_hall",
    banquetPhone: "+92 42 3555 0930",
    altPhone: "+92 42 3555 0931",
    establishedYear: 2018,
    website: "",
    facebookUrl: "https://facebook.com/royalcrescentmarquee",
    instagramUrl: "",
    country: "Pakistan",
    city: "Lahore",
    area: "DHA Phase 5",
    address: "77 Crescent Parkway, Sector K, DHA Phase 5",
    landmark: "Near Ring Road Interchange",
    postalCode: "54792",
    mapLat: 31.4676,
    mapLng: 74.4092,
    mapPlaceId: "",
    description: "A high-ceiling draped event hall and banquet marquee offering flexible partition layouts, crystal chandeliers, heavy-duty central cooling, and independent catering docks.",
    sizeSqFt: 16800,
    minCapacity: 200,
    maxCapacity: 900,
    hallCount: 2,
    hallNames: ["Crescent Grand Hall", "Royal Side Wing"],
    seatingArrangement: "custom_arrangement",
    parkingCapacity: 220,
    shiftAvailability: "night_only",
    amenities: [
      "Central AC",
      "Shade Canopy",
      "Valet Parking",
      "Power Backup",
      "Separate Dining Area",
      "Stage & Audio",
      "Bridal Suite"
    ],
    gallery: [
      "./assets/images/venue_royal_marquee_1797700083910.jpg",
      "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg"
    ],
    pricingEnabled: false,
    startingPrice: 0,
    pricingNote: "Pricing tailored per booking based on guest count, catering menu, draped decor fixtures, and generator hours.",
    priceTable: [],
    featured: false,
    approvalStatus: "approved",
    rejectionReason: "",
    ratingAvg: 4.6,
    reviewCount: 22,
    status: "active",
    createdAtMs: 17975e8,
    updatedAtMs: 17975e8,
    isShowcase: true
  }
];
const SHOWCASE_SLOTS = [
  { id: "sh_1", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2026-12-20", month: "2026-12", shift: "day", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_2", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2026-12-20", month: "2026-12", shift: "night", status: "booked", eventType: "Reception / Walima", inquiryId: "", isShowcase: true },
  { id: "sh_3", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2026-12-24", month: "2026-12", shift: "night", status: "booked", eventType: "Engagement Gala", inquiryId: "", isShowcase: true },
  { id: "sh_4", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2026-12-27", month: "2026-12", shift: "day", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_5", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2026-12-21", month: "2026-12", shift: "day", status: "booked", eventType: "Garden Wedding", inquiryId: "", isShowcase: true },
  { id: "sh_6", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2026-12-26", month: "2026-12", shift: "night", status: "booked", eventType: "Reception / Walima", inquiryId: "", isShowcase: true },
  { id: "sh_7", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2026-12-28", month: "2026-12", shift: "night", status: "booked", eventType: "Corporate Conference", inquiryId: "", isShowcase: true },
  { id: "sh_8", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2026-12-22", month: "2026-12", shift: "night", status: "booked", eventType: "Grand Reception", inquiryId: "", isShowcase: true },
  { id: "sh_9", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2026-12-25", month: "2026-12", shift: "day", status: "booked", eventType: "Family Celebration", inquiryId: "", isShowcase: true },
  { id: "sh_10", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2026-12-25", month: "2026-12", shift: "night", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_11", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2026-12-31", month: "2026-12", shift: "night", status: "booked", eventType: "Birthday & Private Party", inquiryId: "", isShowcase: true },
  { id: "sh_12", venueId: "showcase_terrace_veranda", ownerId: "showcase_owner_4", date: "2026-12-23", month: "2026-12", shift: "night", status: "booked", eventType: "Engagement Gala", inquiryId: "", isShowcase: true },
  { id: "sh_13", venueId: "showcase_terrace_veranda", ownerId: "showcase_owner_4", date: "2026-12-29", month: "2026-12", shift: "night", status: "booked", eventType: "Corporate Dinner", inquiryId: "", isShowcase: true },
  { id: "sh_14", venueId: "showcase_royal_marquee", ownerId: "showcase_owner_5", date: "2026-12-20", month: "2026-12", shift: "night", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_15", venueId: "showcase_royal_marquee", ownerId: "showcase_owner_5", date: "2026-12-26", month: "2026-12", shift: "night", status: "booked", eventType: "Reception / Walima", inquiryId: "", isShowcase: true },
  { id: "sh_16", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-01-03", month: "2027-01", shift: "day", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_17", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-01-09", month: "2027-01", shift: "night", status: "booked", eventType: "Reception / Walima", inquiryId: "", isShowcase: true },
  { id: "sh_18", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2027-01-10", month: "2027-01", shift: "day", status: "booked", eventType: "Garden Wedding", inquiryId: "", isShowcase: true },
  { id: "sh_19", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2027-01-15", month: "2027-01", shift: "night", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_20", venueId: "showcase_terrace_veranda", ownerId: "showcase_owner_4", date: "2027-01-14", month: "2027-01", shift: "night", status: "booked", eventType: "Corporate Mixer", inquiryId: "", isShowcase: true },
  { id: "sh_21", venueId: "showcase_royal_marquee", ownerId: "showcase_owner_5", date: "2027-01-18", month: "2027-01", shift: "night", status: "booked", eventType: "Grand Reception", inquiryId: "", isShowcase: true },
  { id: "sh_22", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-02-06", month: "2027-02", shift: "day", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_23", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2027-02-14", month: "2027-02", shift: "night", status: "booked", eventType: "Engagement Gala", inquiryId: "", isShowcase: true },
  { id: "sh_24", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2027-03-21", month: "2027-03", shift: "day", status: "booked", eventType: "Family Celebration", inquiryId: "", isShowcase: true },
  // Blocked maintenance / private hold dates + remaining 2027 months
  { id: "sh_25", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2026-12-22", month: "2026-12", shift: "day", status: "blocked", eventType: "Canopy Maintenance", inquiryId: "", isShowcase: true },
  { id: "sh_26", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2026-12-22", month: "2026-12", shift: "night", status: "blocked", eventType: "Canopy Maintenance", inquiryId: "", isShowcase: true },
  { id: "sh_27", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2026-12-23", month: "2026-12", shift: "day", status: "blocked", eventType: "Lawn Resurfacing", inquiryId: "", isShowcase: true },
  { id: "sh_28", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2026-12-28", month: "2026-12", shift: "night", status: "blocked", eventType: "Chandelier Servicing", inquiryId: "", isShowcase: true },
  { id: "sh_29", venueId: "showcase_royal_marquee", ownerId: "showcase_owner_5", date: "2026-12-24", month: "2026-12", shift: "night", status: "blocked", eventType: "Owner Reserved", inquiryId: "", isShowcase: true },
  { id: "sh_30", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-01-12", month: "2027-01", shift: "day", status: "blocked", eventType: "Private Hold", inquiryId: "", isShowcase: true },
  { id: "sh_31", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-04-10", month: "2027-04", shift: "night", status: "booked", eventType: "Spring Wedding", inquiryId: "", isShowcase: true },
  { id: "sh_32", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2027-05-15", month: "2027-05", shift: "day", status: "booked", eventType: "Garden Nikah", inquiryId: "", isShowcase: true },
  { id: "sh_33", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2027-06-19", month: "2027-06", shift: "night", status: "booked", eventType: "Annual Summit Gala", inquiryId: "", isShowcase: true },
  { id: "sh_34", venueId: "showcase_terrace_veranda", ownerId: "showcase_owner_4", date: "2027-07-08", month: "2027-07", shift: "night", status: "blocked", eventType: "Monsoon Canopy Check", inquiryId: "", isShowcase: true },
  { id: "sh_35", venueId: "showcase_royal_marquee", ownerId: "showcase_owner_5", date: "2027-08-14", month: "2027-08", shift: "night", status: "booked", eventType: "Independence Banquet", inquiryId: "", isShowcase: true },
  { id: "sh_36", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-09-18", month: "2027-09", shift: "day", status: "booked", eventType: "Wedding Ceremony", inquiryId: "", isShowcase: true },
  { id: "sh_37", venueId: "showcase_emerald_courtyard", ownerId: "showcase_owner_2", date: "2027-10-23", month: "2027-10", shift: "night", status: "booked", eventType: "Reception / Walima", inquiryId: "", isShowcase: true },
  { id: "sh_38", venueId: "showcase_crystal_ballroom", ownerId: "showcase_owner_3", date: "2027-11-13", month: "2027-11", shift: "night", status: "booked", eventType: "Wedding Reception", inquiryId: "", isShowcase: true },
  { id: "sh_39", venueId: "showcase_ivory_canopy", ownerId: "showcase_owner_1", date: "2027-12-18", month: "2027-12", shift: "night", status: "booked", eventType: "Winter Wedding Gala", inquiryId: "", isShowcase: true },
  { id: "sh_40", venueId: "showcase_royal_marquee", ownerId: "showcase_owner_5", date: "2027-12-25", month: "2027-12", shift: "night", status: "blocked", eventType: "Holiday Hold", inquiryId: "", isShowcase: true }
];
const SHOWCASE_REVIEWS = {
  showcase_ivory_canopy: [
    {
      id: "rev_1",
      venueId: "showcase_ivory_canopy",
      authorId: "guest_1",
      authorName: "Amina Farooq",
      rating: 5,
      eventType: "Wedding Ceremony",
      comment: "Booked the daytime shift for 480 guests. The tensile canopy filtered the afternoon sun beautifully and the round-table layout felt generous.",
      createdAtMs: 17966e8,
      isShowcase: true
    },
    {
      id: "rev_2",
      venueId: "showcase_ivory_canopy",
      authorId: "guest_2",
      authorName: "Tariq Mahmood",
      rating: 5,
      eventType: "Reception / Walima",
      comment: "Valet parking easily handled 160+ vehicles and the Google Maps pin guided out-of-town relatives right to the main entrance.",
      createdAtMs: 17968e8,
      isShowcase: true
    }
  ],
  showcase_emerald_courtyard: [
    {
      id: "rev_3",
      venueId: "showcase_emerald_courtyard",
      authorId: "guest_3",
      authorName: "Nadia Siddiqui",
      rating: 5,
      eventType: "Wedding Ceremony",
      comment: "Having both the glass marquee and open lawn allowed elderly family members to stay cool indoors while guests enjoyed the courtyard.",
      createdAtMs: 17965e8,
      isShowcase: true
    }
  ],
  showcase_crystal_ballroom: [
    {
      id: "rev_4",
      venueId: "showcase_crystal_ballroom",
      authorId: "guest_4",
      authorName: "Salman Qureshi",
      rating: 5,
      eventType: "Corporate Conference",
      comment: "Hosted 850 attendees in theatre style with clear sightlines and dedicated dining wing for lunch.",
      createdAtMs: 17967e8,
      isShowcase: true
    }
  ],
  showcase_terrace_veranda: [
    {
      id: "rev_5",
      venueId: "showcase_terrace_veranda",
      authorId: "guest_5",
      authorName: "Hina Rashid",
      rating: 5,
      eventType: "Engagement Gala",
      comment: "Sofa seating under the twilight pergola felt refined and intimate for our 180-guest evening celebration.",
      createdAtMs: 17969e8,
      isShowcase: true
    }
  ],
  showcase_royal_marquee: [
    {
      id: "rev_6",
      venueId: "showcase_royal_marquee",
      authorId: "guest_6",
      authorName: "Kamran Malik",
      rating: 5,
      eventType: "Reception / Walima",
      comment: "Spacious night marquee with custom seating partitioning and reliable generator backup.",
      createdAtMs: 17964e8,
      isShowcase: true
    }
  ]
};
export {
  ALL_AMENITIES,
  CATEGORY_LABEL,
  EVENT_TYPES,
  HERO_IMAGE,
  PRESET_GALLERY_IMAGES,
  SEATING_ARRANGEMENTS,
  SEATING_LABEL,
  SERVICE_OPTIONS,
  SHIFT_LABEL,
  SHOWCASE_REVIEWS,
  SHOWCASE_SLOTS,
  SHOWCASE_VENUES,
  VENUE_CATEGORIES
};
