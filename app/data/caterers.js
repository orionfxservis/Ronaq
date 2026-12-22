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
    label: "Wedding Banquet Feast",
    url: "./assets/images/caterer_wedding_banquet_feast.jpg"
  },
  {
    label: "Copper Handi Wedding Menu",
    url: "./assets/images/caterer_wedding_copper_handi.jpg"
  },
  {
    label: "Shade Gold Dome Buffet",
    url: "./assets/images/caterer_shade_gold_buffet.jpg"
  },
  {
    label: "Live BBQ Kabab Platter",
    url: "./assets/images/caterer_shade_bbq_platter.jpg"
  },
  {
    label: "Marriage Hall Buffet Line",
    url: "./assets/images/caterer_marriage_hall_buffet.jpg"
  },
  {
    label: "Hi-Tea Grazing Spread",
    url: "./assets/images/caterer_marriage_hall_grazing.jpg"
  },
  {
    label: "Pakistani Royal Feast",
    url: "./assets/images/caterer_pakistani_feast.jpg"
  },
  {
    label: "Desi Karahi & Biryani Spread",
    url: "./assets/images/caterer_pakistani_dastarkhwan.jpg"
  },
  {
    label: "Traditional Nihari & Naan",
    url: "./assets/images/caterer_pakistani_nihari.jpg"
  },
  {
    label: "Live Gol Gappay Counter",
    url: "./assets/images/caterer_pakistani_golgappay.jpg"
  },
  {
    label: "Pakistani BBQ & Pulao Buffet",
    url: "./assets/images/caterer_pakistani_buffet.jpg"
  },
  {
    label: "Continental Grazing Platter",
    url: "./assets/images/caterer_continental_platter.jpg"
  },
  {
    label: "Roasted Beef Ribs Board",
    url: "./assets/images/caterer_continental_ribs.jpg"
  },
  {
    label: "Herb Chicken & Mushroom Sauce",
    url: "./assets/images/caterer_continental_mushroom_chicken.jpg"
  },
  {
    label: "Continental Breakfast Omelette",
    url: "./assets/images/caterer_continental_omelette.jpg"
  },
  {
    label: "Grilled Jumbo Prawns",
    url: "./assets/images/caterer_continental_prawns.jpg"
  },
  {
    label: "Live BBQ Grill Spread",
    url: "./assets/images/caterer_bbq_grill_spread.jpg"
  },
  {
    label: "Smoky Charcoal Ribs",
    url: "./assets/images/caterer_bbq_charcoal_ribs.jpg"
  },
  {
    label: "Mixed Tikka Skewers",
    url: "./assets/images/caterer_bbq_mixed_skewers.jpg"
  },
  {
    label: "Charcoal Grilled Chicken",
    url: "./assets/images/caterer_bbq_grilled_chicken.jpg"
  },
  {
    label: "Chicken Tikka Skewers Grill",
    url: "./assets/images/caterer_bbq_tikka_skewers.jpg"
  },
  {
    label: "Live Flame BBQ Station",
    url: "./assets/images/caterer_bbq_live_flames.jpg"
  },
  {
    label: "Chinese Feast Spread",
    url: "./assets/images/caterer_chinese_feast_spread.jpg"
  },
  {
    label: "Chinese Wonton Soup",
    url: "./assets/images/caterer_chinese_wonton_soup.jpg"
  },
  {
    label: "Chicken Manchurian & Fried Rice",
    url: "./assets/images/caterer_chinese_manchurian_rice.jpg"
  },
  {
    label: "Traditional Chinese Banquet Table",
    url: "./assets/images/caterer_chinese_banquet_table.jpg"
  },
  {
    label: "Sizzling Manchurian & Rice",
    url: "./assets/images/caterer_chinese_sizzler_fried_rice.jpg"
  },
  {
    label: "Chinese Wok Stir-Fry",
    url: "./assets/images/caterer_chinese_stir_fry.jpg"
  },
  {
    label: "Spicy Chili Wok Platter",
    url: "./assets/images/caterer_chinese_chili_wok.jpg"
  },
  {
    label: "Executive Canape Buffet",
    url: "./assets/images/caterer_corporate_canape_buffet.jpg"
  },
  {
    label: "Boardroom Catering Spread",
    url: "./assets/images/caterer_corporate_boardroom_spread.jpg"
  },
  {
    label: "Corporate Breakfast & Pastry Bar",
    url: "./assets/images/caterer_corporate_breakfast_bar.jpg"
  },
  {
    label: "Conference Chafing Buffet Line",
    url: "./assets/images/caterer_corporate_chafing_line.jpg"
  },
  {
    label: "Tiered Canape Reception Stand",
    url: "./assets/images/caterer_corporate_tiered_canapes.jpg"
  },
  {
    label: "Corporate Sandwich & Coffee Table",
    url: "./assets/images/caterer_corporate_lunch_table.jpg"
  },
  {
    label: "Corporate Sliders & Bruschetta",
    url: "./assets/images/caterer_corporate_sliders_platter.jpg"
  },
  {
    label: "Private Birthday Banquet Setup",
    url: "./assets/images/caterer_birthday_private_banquet.jpg"
  },
  {
    label: "Jungle Theme Birthday Hall",
    url: "./assets/images/caterer_birthday_jungle_hall.jpg"
  },
  {
    label: "Princess Birthday Party Setup",
    url: "./assets/images/caterer_birthday_princess_party.jpg"
  },
  {
    label: "Themed Birthday Party Hall",
    url: "./assets/images/caterer_birthday_themed_hall.jpg"
  },
  {
    label: "Black & Gold Private Party Decor",
    url: "./assets/images/caterer_birthday_gold_decor.jpg"
  },
  {
    label: "Royal Mithai & Kheer Counter",
    url: "./assets/images/caterer_dessert_mithai_counter.jpg"
  },
  {
    label: "Tiered Cupcakes & Berry Pastries",
    url: "./assets/images/caterer_dessert_tiered_pastries.jpg"
  },
  {
    label: "Macaron & Fruit Tart Table",
    url: "./assets/images/caterer_dessert_macaron_table.jpg"
  },
  {
    label: "Wedding Cakes & Cupcake Spread",
    url: "./assets/images/caterer_dessert_wedding_cakes.jpg"
  },
  {
    label: "Patisserie Glass Showcase",
    url: "./assets/images/caterer_dessert_showcase_display.jpg"
  },
  {
    label: "Event Dessert Buffet Line",
    url: "./assets/images/caterer_dessert_sweet_buffet.jpg"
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
      "./assets/images/caterer_wedding_banquet_feast.jpg",
      "./assets/images/caterer_wedding_copper_handi.jpg"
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
      "./assets/images/caterer_bbq_grill_spread.jpg",
      "./assets/images/caterer_bbq_charcoal_ribs.jpg",
      "./assets/images/caterer_bbq_mixed_skewers.jpg",
      "./assets/images/caterer_bbq_grilled_chicken.jpg",
      "./assets/images/caterer_bbq_tikka_skewers.jpg",
      "./assets/images/caterer_bbq_live_flames.jpg"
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
      "./assets/images/caterer_marriage_hall_buffet.jpg",
      "./assets/images/caterer_marriage_hall_grazing.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765200000000,
    updatedAtMs: 1765200000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_pakistani",
    ownerId: "showcase_caterer_owner_4",
    businessName: "Dastarkhwan-e-Pakistan Traditional Caterers",
    ownerName: "Mian Tariq Mahmood",
    businessPhone: "+92 42 35874210",
    ownerMobile: "+92 300 4128955",
    managerName: "Salman Butt",
    managerMobile: "+92 322 6640190",
    businessAddress: "27-A, Liberty Commercial Market, Gulberg III, Lahore",
    serviceAreas: "Lahore, Karachi, Islamabad & Rawalpindi",
    cateringType: "pakistani_cuisine",
    cuisineTypes: ["Pakistani", "Mughlai & Desi", "BBQ & Live Grill", "Live Chaat & Gol Gappay"],
    minGuests: 100,
    perPersonPrice: 2350,
    menuPackages: [
      {
        name: "Traditional Desi Mehndi & Barat Feast",
        pricePerPerson: 2350,
        items: "Mutton Karahi, Chicken Qorma, Sindhi Biryani, Beef Nihari, Seekh Kabab, Palak Paneer, Roghni Naan, Live Gol Gappay & Kheer"
      },
      {
        name: "Royal Pakistani Heritage Buffet",
        pricePerPerson: 2790,
        items: "Special Beef Nihari, Mutton Kunna, Afghani Pulao, Chicken Tikka, Chana Masala, Saag, Shahi Tukray & Kashmiri Chai"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/caterer_pakistani_feast.jpg",
      "./assets/images/caterer_pakistani_dastarkhwan.jpg",
      "./assets/images/caterer_pakistani_nihari.jpg",
      "./assets/images/caterer_pakistani_golgappay.jpg",
      "./assets/images/caterer_pakistani_buffet.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765250000000,
    updatedAtMs: 1765250000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_continental",
    ownerId: "showcase_caterer_owner_5",
    businessName: "Maison Continental & Gourmet Catering",
    ownerName: "Chef Danish Kamal",
    businessPhone: "+92 21 35831140",
    ownerMobile: "+92 321 2149080",
    managerName: "Nadia Farooq",
    managerMobile: "+92 300 8821430",
    businessAddress: "Plot 12-C, Bukhari Commercial, DHA Phase 6, Karachi",
    serviceAreas: "Karachi, Lahore & Islamabad",
    cateringType: "continental_cuisine",
    cuisineTypes: ["Continental", "Pan-Asian", "Hi-Tea & Bakery", "Corporate Buffet"],
    minGuests: 50,
    perPersonPrice: 3250,
    menuPackages: [
      {
        name: "Signature Continental Gala Buffet",
        pricePerPerson: 3250,
        items: "Stuffed Mushroom Chicken with Herb Rice, Baked Lasagna & Alfredo Pasta, Crispy Strips, Grilled Jumbo Prawns, Roasted Vegetables & Garlic Bread"
      },
      {
        name: "Artisan Grill & Roast Experience",
        pricePerPerson: 3950,
        items: "Slow-Roasted Short Ribs Board, Herb-Crusted Chicken, Gourmet Omelette & Brunch Station, Caesar Salad & Assorted Patisserie"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/caterer_continental_platter.jpg",
      "./assets/images/caterer_continental_ribs.jpg",
      "./assets/images/caterer_continental_mushroom_chicken.jpg",
      "./assets/images/caterer_continental_omelette.jpg",
      "./assets/images/caterer_continental_prawns.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765280000000,
    updatedAtMs: 1765280000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_chinese",
    ownerId: "showcase_caterer_owner_6",
    businessName: "Jade Wok Chinese & Pan-Asian Caterers",
    ownerName: "Zainab Chen",
    businessPhone: "+92 21 35390440",
    ownerMobile: "+92 300 5512890",
    managerName: "Haris Siddiqui",
    managerMobile: "+92 321 7740912",
    businessAddress: "Shop 6, Tipu Sultan Road, Block 7/8, Karachi",
    serviceAreas: "Karachi, Lahore & Islamabad",
    cateringType: "chinese_cuisine",
    cuisineTypes: ["Chinese", "Pan-Asian", "Corporate Buffet"],
    minGuests: 50,
    perPersonPrice: 2450,
    menuPackages: [
      {
        name: "Signature Chinese Wok Buffet",
        pricePerPerson: 2450,
        items: "Chicken Wonton Soup, Chicken Manchurian, Kung Pao Chicken, Egg Fried Rice, Vegetable Chow Mein, Crispy Dumplings & Chili Garlic Prawns"
      },
      {
        name: "Imperial Pan-Asian Banquet",
        pricePerPerson: 2990,
        items: "Steamed Whole Fish in Soy Ginger Sauce, Sizzling Beef Chili Dry, Garlic Prawn Stir-Fry, Special Fried Rice, Spring Rolls, Dumpling Platter & Hot Wonton Broth"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/caterer_chinese_feast_spread.jpg",
      "./assets/images/caterer_chinese_wonton_soup.jpg",
      "./assets/images/caterer_chinese_manchurian_rice.jpg",
      "./assets/images/caterer_chinese_banquet_table.jpg",
      "./assets/images/caterer_chinese_sizzler_fried_rice.jpg",
      "./assets/images/caterer_chinese_stir_fry.jpg",
      "./assets/images/caterer_chinese_chili_wok.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765290000000,
    updatedAtMs: 1765290000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_corporate",
    ownerId: "showcase_caterer_owner_7",
    businessName: "Boardroom Table Corporate Catering",
    ownerName: "Adeel Hassan",
    businessPhone: "+92 51 2894510",
    ownerMobile: "+92 300 9504120",
    managerName: "Sadia Kamran",
    managerMobile: "+92 333 5128890",
    businessAddress: "Office 402, Executive Tower, Blue Area, Islamabad",
    serviceAreas: "Islamabad, Rawalpindi, Lahore & Karachi",
    cateringType: "corporate_catering",
    cuisineTypes: ["Corporate Buffet", "Continental", "Hi-Tea & Bakery", "Pakistani"],
    minGuests: 30,
    perPersonPrice: 2250,
    menuPackages: [
      {
        name: "Executive Conference & Seminar Buffet",
        pricePerPerson: 2250,
        items: "Gourmet Canapes, Club Sandwiches, Mini Chicken Sliders, Tortilla Wraps, Caesar Salad, Hot Chafing Entrees, Fresh Juices & Brewed Coffee"
      },
      {
        name: "Full-Day Corporate Summit Package",
        pricePerPerson: 3450,
        items: "Morning Croissant & Fruit Parfait Bar, Mid-Day Boardroom Hot Lunch Buffet, Afternoon Tiered Canapes & Tea/Coffee Station with Uniformed Staff"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/caterer_corporate_canape_buffet.jpg",
      "./assets/images/caterer_corporate_boardroom_spread.jpg",
      "./assets/images/caterer_corporate_breakfast_bar.jpg",
      "./assets/images/caterer_corporate_chafing_line.jpg",
      "./assets/images/caterer_corporate_tiered_canapes.jpg",
      "./assets/images/caterer_corporate_lunch_table.jpg",
      "./assets/images/caterer_corporate_sliders_platter.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765295000000,
    updatedAtMs: 1765295000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_birthday",
    ownerId: "showcase_caterer_owner_8",
    businessName: "Confetti & Table Birthday & Private Events",
    ownerName: "Hina Shahid",
    businessPhone: "+92 21 34538820",
    ownerMobile: "+92 321 2904411",
    managerName: "Omar Farooq",
    managerMobile: "+92 333 6120988",
    businessAddress: "Plot 8-C, Khalid Commercial, DHA Phase 7 Ext, Karachi",
    serviceAreas: "Karachi, Lahore & Islamabad",
    cateringType: "birthday_private",
    cuisineTypes: ["Hi-Tea & Bakery", "Continental", "Desserts & Mithai", "BBQ & Live Grill"],
    minGuests: 25,
    perPersonPrice: 1850,
    menuPackages: [
      {
        name: "Kids Themed Birthday Party Package",
        pricePerPerson: 1850,
        items: "Mini Burgers, Chicken Nuggets, Loaded Fries, Club Sandwiches, Cupcakes, Custom Theme Cake Table, Balloon Arch Decor & Fresh Juice Bar"
      },
      {
        name: "Private Dinner & Milestone Celebration",
        pricePerPerson: 2750,
        items: "Full Chafing Buffet Dinner, Live Mocktail & Coffee Bar, Custom Balloon & Table Styling, Dessert Station & Uniformed Serving Staff"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/caterer_birthday_private_banquet.jpg",
      "./assets/images/caterer_birthday_jungle_hall.jpg",
      "./assets/images/caterer_birthday_princess_party.jpg",
      "./assets/images/caterer_birthday_themed_hall.jpg",
      "./assets/images/caterer_birthday_gold_decor.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "both",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765298000000,
    updatedAtMs: 1765298000000,
    isShowcase: true
  },
  {
    id: "showcase_caterer_desserts",
    ownerId: "showcase_caterer_owner_9",
    businessName: "Mithai & Patisserie Dessert Counters",
    ownerName: "Mariam Raza",
    businessPhone: "+92 42 35761180",
    ownerMobile: "+92 300 4882190",
    managerName: "Kamran Ali",
    managerMobile: "+92 321 9034410",
    businessAddress: "Shop 14, Main Boulevard, Gulberg II, Lahore",
    serviceAreas: "Lahore, Karachi & Islamabad",
    cateringType: "dessert_sweet_counters",
    cuisineTypes: ["Desserts & Mithai", "Hi-Tea & Bakery", "Pakistani"],
    minGuests: 50,
    perPersonPrice: 950,
    menuPackages: [
      {
        name: "Royal Desi Mithai & Live Halwa Counter",
        pricePerPerson: 950,
        items: "Warm Gulab Jamun, Live Jalebi, Matka Kheer, Pistachio Barfi, Gajar Halwa, Shahi Tukray, Rabri & Kashmiri Chai"
      },
      {
        name: "Luxury Patisserie & Wedding Cake Bar",
        pricePerPerson: 1650,
        items: "Tiered Wedding Cake Display, Chocolate Drip Cake, Assorted Macarons, Berry Tarts, Gourmet Cupcakes, Truffles & Mousse Cups"
      }
    ],
    menuPdfName: "",
    menuPdfDataUrl: "",
    gallery: [
      "./assets/images/caterer_dessert_mithai_counter.jpg",
      "./assets/images/caterer_dessert_tiered_pastries.jpg",
      "./assets/images/caterer_dessert_macaron_table.jpg",
      "./assets/images/caterer_dessert_wedding_cakes.jpg",
      "./assets/images/caterer_dessert_showcase_display.jpg",
      "./assets/images/caterer_dessert_sweet_buffet.jpg"
    ],
    staffAvailable: "yes",
    serviceMode: "on_site_setup",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765299000000,
    updatedAtMs: 1765299000000,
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
    imageUrl: "./assets/images/caterer_wedding_banquet_feast.jpg",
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
    imageUrl: "./assets/images/caterer_bbq_grill_spread.jpg",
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
    imageUrl: "./assets/images/caterer_marriage_hall_grazing.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765400000000,
    updatedAtMs: 1765400000000,
    isShowcase: true
  },
  {
    id: "showcase_post_pakistani_cuisine",
    catererId: "showcase_caterer_pakistani",
    catererName: "Dastarkhwan-e-Pakistan Traditional Caterers",
    ownerId: "showcase_caterer_owner_4",
    title: "Signature Pakistani Dastarkhwan — Karahi, Nihari, Biryani & Live Gol Gappay",
    category: "pakistani_cuisine",
    priceLabel: "PKR 2,350 / head",
    description: "Complete authentic Pakistani wedding & family dinner spread featuring Mutton Karahi, Beef Nihari, Chicken Biryani, Seekh Kabab, Roghni Naan, and a live Gol Gappay chaat counter.",
    imageUrl: "./assets/images/caterer_pakistani_feast.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765450000000,
    updatedAtMs: 1765450000000,
    isShowcase: true
  },
  {
    id: "showcase_post_continental_cuisine",
    catererId: "showcase_caterer_continental",
    catererName: "Maison Continental & Gourmet Catering",
    ownerId: "showcase_caterer_owner_5",
    title: "Continental Gourmet Menu — Baked Pasta, Roast Ribs & Grilled Prawns",
    category: "continental_cuisine",
    priceLabel: "PKR 3,250 / head",
    description: "Curated European & Continental buffet featuring stuffed mushroom chicken, baked pasta platters, slow-roasted ribs, grilled jumbo prawns, and artisan brunch stations.",
    imageUrl: "./assets/images/caterer_continental_platter.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765480000000,
    updatedAtMs: 1765480000000,
    isShowcase: true
  },
  {
    id: "showcase_post_chinese_cuisine",
    catererId: "showcase_caterer_chinese",
    catererName: "Jade Wok Chinese & Pan-Asian Caterers",
    ownerId: "showcase_caterer_owner_6",
    title: "Authentic Chinese Banquet — Wonton Soup, Manchurian, Dumplings & Sizzlers",
    category: "chinese_cuisine",
    priceLabel: "PKR 2,450 / head",
    description: "Live wok-prepared Chinese & Pan-Asian event spread featuring steaming wonton soup, sizzling chicken Manchurian, egg fried rice, crispy dumplings, and stir-fried prawns.",
    imageUrl: "./assets/images/caterer_chinese_feast_spread.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765500000000,
    updatedAtMs: 1765500000000,
    isShowcase: true
  },
  {
    id: "showcase_post_corporate_catering",
    catererId: "showcase_caterer_corporate",
    catererName: "Boardroom Table Corporate Catering",
    ownerId: "showcase_caterer_owner_7",
    title: "Corporate Summit & Boardroom Lunch — Canapes, Wraps & Hot Buffet",
    category: "corporate_catering",
    priceLabel: "PKR 2,250 / head",
    description: "Punctual, polished catering for AGMs, conferences, and office launches featuring executive canapes, croissant breakfast bars, gourmet sliders, wraps, hot chafing dishes, and coffee stations.",
    imageUrl: "./assets/images/caterer_corporate_canape_buffet.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765520000000,
    updatedAtMs: 1765520000000,
    isShowcase: true
  },
  {
    id: "showcase_post_birthday_private",
    catererId: "showcase_caterer_birthday",
    catererName: "Confetti & Table Birthday & Private Events",
    ownerId: "showcase_caterer_owner_8",
    title: "Themed Birthdays & Private Celebrations — Catering + Custom Decor",
    category: "birthday_private",
    priceLabel: "PKR 1,850 / head",
    description: "End-to-end catering and party setup for kids birthdays, milestone dinners, anniversaries, and home gatherings with balloon styling, live snacks, buffet counters, and dessert tables.",
    imageUrl: "./assets/images/caterer_birthday_private_banquet.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765540000000,
    updatedAtMs: 1765540000000,
    isShowcase: true
  },
  {
    id: "showcase_post_dessert_counters",
    catererId: "showcase_caterer_desserts",
    catererName: "Mithai & Patisserie Dessert Counters",
    ownerId: "showcase_caterer_owner_9",
    title: "Wedding Mithai, Live Jalebi & Artisan Patisserie Dessert Bars",
    category: "dessert_sweet_counters",
    priceLabel: "PKR 950 / head",
    description: "Curated gold-tiered sweet displays blending classic Pakistani mithai (gulab jamun, jalebi, kheer, barfi) with French macarons, berry tarts, drip cakes, and cupcakes.",
    imageUrl: "./assets/images/caterer_dessert_mithai_counter.jpg",
    menuPdfName: "",
    menuPdfDataUrl: "",
    approvalStatus: "approved",
    rejectionReason: "",
    createdAtMs: 1765560000000,
    updatedAtMs: 1765560000000,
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
