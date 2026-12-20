const CATERING_CATEGORIES = [
  { value: "wedding_catering", label: "Wedding Catering" },
  { value: "pakistani_cuisine", label: "Pakistani Cuisine" },
  { value: "continental_cuisine", label: "Continental Cuisine" },
  { value: "bbq_live_cooking", label: "BBQ & Live Cooking" },
  { value: "chinese_cuisine", label: "Chinese Cuisine" },
  { value: "hi_tea", label: "Hi-Tea & High Tea" },
  { value: "corporate_catering", label: "Corporate Catering" },
  { value: "birthday_private", label: "Birthday & Private Events" },
  { value: "dessert_sweet_counters", label: "Dessert & Sweet Counters" },
  { value: "custom_packages", label: "Custom Catering Packages" }
];

const CATERING_CATEGORY_LABEL = Object.fromEntries(
  CATERING_CATEGORIES.map((c) => [c.value, c.label])
);

const CUISINE_OPTIONS = [
  "Pakistani",
  "Mughlai & Desi",
  "BBQ & Live Grill",
  "Continental",
  "Chinese",
  "Pan-Asian",
  "Arabic & Mandi",
  "Hi-Tea & Bakery",
  "Desserts & Mithai",
  "Live Chaat & Gol Gappay",
  "Corporate Buffet"
];

const STAFF_AVAILABILITY_OPTIONS = [
  { value: "yes", label: "Yes — Uniformed Staff Included" },
  { value: "on_request", label: "Available on Request" },
  { value: "no", label: "No — Food Only" }
];

const STAFF_AVAILABILITY_LABEL = Object.fromEntries(
  STAFF_AVAILABILITY_OPTIONS.map((o) => [o.value, o.label])
);

const SERVICE_MODE_OPTIONS = [
  { value: "both", label: "Both Delivery & On-Site Setup" },
  { value: "on_site_setup", label: "On-Site Live Setup & Serving" },
  { value: "delivery_only", label: "Hot Delivery Only" }
];

const SERVICE_MODE_LABEL = Object.fromEntries(
  SERVICE_MODE_OPTIONS.map((o) => [o.value, o.label])
);

const CATERER_GALLERY_PRESETS = [
  {
    label: "Royal Banquet Dining",
    url: "./assets/images/landing_hero_banquet_1_1797755534418.jpg"
  },
  {
    label: "Grand Wedding Setup",
    url: "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg"
  },
  {
    label: "Garden Marquee Buffet",
    url: "./assets/images/venue_emerald_courtyard_1797700080907.jpg"
  },
  {
    label: "Ivory Pavilion Tables",
    url: "./assets/images/venue_ivory_canopy_1797700079614.jpg"
  },
  {
    label: "Courtyard Evening Dining",
    url: "./assets/images/venue_terrace_veranda_1797700084984.jpg"
  }
];

const SHOWCASE_CATERERS = [
  {
    id: "showcase_caterer_dastarkhwan",
    ownerId: "showcase_caterer_owner_1",
    businessName: "Shahi Dastarkhwan Royal Caterers",
    ownerName: "Haji Kamran Siddiqui",
    businessPhone: "+92 21 35340812",
    ownerMobile: "+92 300 2281490",
    managerName: "Bilal Ahmed",
    managerMobile: "+92 321 8845120",
    businessAddress: "Plot 18-C, Zamzama Commercial Lane 4, DHA Phase 5, Karachi",
    serviceAreas: "Karachi (DHA, Clifton, PECHS, Gulshan, Bahadurabad)",
    cateringType: "wedding_catering",
    cuisineTypes: ["Pakistani", "Mughlai & Desi", "BBQ & Live Grill", "Desserts & Mithai"],
    minGuests: 150,
    perPersonPrice: 2650,
    menuPackages: [
      {
        name: "Royal Barat Dastarkhwan",
        pricePerPerson: 2650,
        items: "Mutton Qorma, Chicken Biryani, Malai Boti, Seekh Kabab, Roghni Naan, Shahi Tukray, Live Kulfi & Kashmiri Chai"
      },
      {
        name: "Walima Elegance Buffet",
        pricePerPerson: 3100,
        items: "Mutton Kunna, Afghani Pulao, Reshmi Kabab, Roasted Lamb Leg, Alfredo Pasta, Live Jalebi & Dessert Bar"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/landing_hero_banquet_1_1797755534418.jpg",
      "./assets/images/venue_crystal_grand_ballroom_1797700082702.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765000000000,
    updatedAtMs: 1765000000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_angara",
    ownerId: "showcase_caterer_owner_2",
    businessName: "Angara Live BBQ & Charcoal Kitchen",
    ownerName: "Usman Tariq Qureshi",
    businessPhone: "+92 42 35781920",
    ownerMobile: "+92 333 4190822",
    managerName: "Faisal Raza",
    managerMobile: "+92 301 9920144",
    businessAddress: "44-B, MM Alam Road, Gulberg III, Lahore",
    serviceAreas: "Lahore (Gulberg, DHA, Model Town, Johar Town, Bahria Town)",
    cateringType: "bbq_live_cooking",
    cuisineTypes: ["BBQ & Live Grill", "Pakistani", "Live Chaat & Gol Gappay"],
    minGuests: 80,
    perPersonPrice: 2150,
    menuPackages: [
      {
        name: "Live Mehndi BBQ Counter",
        pricePerPerson: 2150,
        items: "Live Beef Bihari Boti, Chicken Malai Tikka, Gola Kabab, Puri Paratha, Live Gol Gappay, Doodh Patti & Rabri"
      },
      {
        name: "Grand Charcoal Feast",
        pricePerPerson: 2850,
        items: "Full Sajji Live, Mutton Chops, Chapli Kabab, Peshawari Pulao, Garlic Naan, Kheer & Halwa Counter"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/venue_emerald_courtyard_1797700080907.jpg",
      "./assets/images/venue_terrace_veranda_1797700084984.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "on_site_setup",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765100000000,
    updatedAtMs: 1765100000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_velvet",
    ownerId: "showcase_caterer_owner_3",
    businessName: "Velvet Table Continental & Hi-Tea",
    ownerName: "Sana Mehmood",
    businessPhone: "+92 51 2654190",
    ownerMobile: "+92 345 5012980",
    managerName: "",
    managerMobile: "",
    businessAddress: "Suite 9, F-7 Markaz, Jinnah Super, Islamabad",
    serviceAreas: "Islamabad & Rawalpindi (F-6, F-7, F-8, E-7, DHA, Bahria)",
    cateringType: "hi_tea",
    cuisineTypes: ["Continental", "Hi-Tea & Bakery", "Chinese", "Desserts & Mithai"],
    minGuests: 40,
    perPersonPrice: 1950,
    menuPackages: [
      {
        name: "Signature Executive Hi-Tea",
        pricePerPerson: 1950,
        items: "Club Sandwiches, Mini Sliders, Chicken Tempura, Dynamite Prawns, Quiche, Macarons, Tiramisu & Fresh Brewed Tea/Coffee"
      },
      {
        name: "Continental & Pan-Asian Gala",
        pricePerPerson: 3400,
        items: "Tarragon Chicken, Beef Stroganoff, Kung Pao Chicken, Egg Fried Rice, Caesar Salad & Assorted Patisserie"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/venue_ivory_canopy_1797700079614.jpg",
      "./assets/images/hero_shade_pavilion_1797700079671.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765200000000,
    updatedAtMs: 1765200000000,
    isShowcase: true
  }
];

const SHOWCASE_CATERER_POSTS = [
  {
    id: "showcase_post_winter_wedding",
    catererId: "showcase_caterer_dastarkhwan",
    catererName: "Shahi Dastarkhwan Royal Caterers",
    ownerId: "showcase_caterer_owner_1",
    title: "2026–2027 Winter Wedding Menu — Complimentary Live Kashmiri Chai",
    category: "wedding_catering",
    priceLabel: "PKR 2,650 / head",
    description: "Book any Barat or Walima catering for 300+ guests this season and get a complimentary live Kashmiri Chai & Gajar Halwa counter with uniformed waiters.",
    imageUrl: "./assets/images/landing_hero_banquet_1_1797755534418.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765300000000,
    updatedAtMs: 1765300000000,
    isShowcase: true
  },
  {
    id: "showcase_post_live_bbq",
    catererId: "showcase_caterer_angara",
    catererName: "Angara Live BBQ & Charcoal Kitchen",
    ownerId: "showcase_caterer_owner_2",
    title: "Mehndi & Dholki Live BBQ Station Package",
    category: "bbq_live_cooking",
    priceLabel: "PKR 2,150 / head",
    description: "Full live charcoal pit setup at your marquee or lawn with Bihari Boti, Malai Tikka, Seekh Kabab, live Puri Paratha, and Gol Gappay bar.",
    imageUrl: "./assets/images/venue_emerald_courtyard_1797700080907.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765350000000,
    updatedAtMs: 1765350000000,
    isShowcase: true
  },
  {
    id: "showcase_post_corporate_hitea",
    catererId: "showcase_caterer_velvet",
    catererName: "Velvet Table Continental & Hi-Tea",
    ownerId: "showcase_caterer_owner_3",
    title: "Corporate Seminar & Bridal Shower Luxury Hi-Tea",
    category: "hi_tea",
    priceLabel: "PKR 1,950 / head",
    description: "18-item artisan savory & dessert hi-tea with full ceramic chinaware, white linens, and professional serving staff for 40 to 500 guests.",
    imageUrl: "./assets/images/venue_ivory_canopy_1797700079614.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765400000000,
    updatedAtMs: 1765400000000,
    isShowcase: true
  }
];

export {
  CATERER_GALLERY_PRESETS,
  CATERING_CATEGORIES,
  CATERING_CATEGORY_LABEL,
  CUISINE_OPTIONS,
  SERVICE_MODE_LABEL,
  SERVICE_MODE_OPTIONS,
  SHOWCASE_CATERER_POSTS,
  SHOWCASE_CATERERS,
  STAFF_AVAILABILITY_LABEL,
  STAFF_AVAILABILITY_OPTIONS
};
