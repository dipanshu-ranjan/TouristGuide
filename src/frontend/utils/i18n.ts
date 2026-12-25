export type SupportedLocale = "en" | "hi";

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: "English",
  hi: "हिन्दी",
};

export const UI_TRANSLATIONS: Record<
  SupportedLocale,
  {
    nav: {
      home: string;
      explore: string;
      states: string;
      places: string;
      hotels: string;
      transport: string;
      experiences: string;
      planner: string;
      about: string;
      wishlist: string;
      account: string;
      search: string;
      admin: string;
    };
    hero: {
      badge: string;
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      exploreBtn: string;
      travelersLabel: string;
      dateLabel: string;
    };
    sections: {
      popularDestinations: string;
      exploreByState: string;
      featuredAttractions: string;
      recommendedHotels: string;
      experiences: string;
      interactiveMap: string;
      inspiration: string;
      circuits: string;
      statistics: string;
      testimonials: string;
      newsletter: string;
    };
  }
> = {
  en: {
    nav: {
      home: "Home",
      explore: "Explore India",
      states: "States",
      places: "Tourist Places",
      hotels: "Hotels",
      transport: "Transport",
      experiences: "Experiences",
      planner: "Trip Planner",
      about: "About Us",
      wishlist: "Wishlist",
      account: "Account",
      search: "Search",
      admin: "Admin",
    },
    hero: {
      badge: "Verified Travel Discovery Across India",
      title: "Discover the Incredible India",
      subtitle:
        "Explore destinations, experience cultures, and plan unforgettable journeys.",
      searchPlaceholder: "Where do you want to explore? (e.g., Varanasi, Munnar, Spiti)",
      exploreBtn: "Explore Now",
      travelersLabel: "Travelers",
      dateLabel: "Travel Date",
    },
    sections: {
      popularDestinations: "Popular Destinations",
      exploreByState: "Explore India by State & UT",
      featuredAttractions: "Featured Tourist Attractions",
      recommendedHotels: "Verified Stays & Heritage Properties",
      experiences: "Adventure & Cultural Experiences",
      interactiveMap: "Interactive Map Explorer",
      inspiration: "Travel Inspiration & Cultural Guides",
      circuits: "Iconic Travel Circuits",
      statistics: "India Tourism Statistics",
      testimonials: "Verified Traveler Experiences",
      newsletter: "Receive Curated Travel Advisories & Guides",
    },
  },
  hi: {
    nav: {
      home: "होम",
      explore: "भारत देखें",
      states: "राज्य",
      places: "पर्यटन स्थल",
      hotels: "होटल",
      transport: "परिवहन",
      experiences: "अनुभव",
      planner: "यात्रा योजना",
      about: "हमारे बारे में",
      wishlist: "पसंदीदा",
      account: "खाता",
      search: "खोजें",
      admin: "एडमिन",
    },
    hero: {
      badge: "सत्यापित भारतीय पर्यटन मार्गदर्शिका",
      title: "अतुल्य भारत की खोज करें",
      subtitle:
        "ऐतिहासिक धरोहरों, समृद्ध संस्कृति और अविस्मरणीय यात्राओं की योजना बनाएं।",
      searchPlaceholder: "कहाँ घूमना चाहते हैं? (जैसे वाराणसी, मुन्नार, बोधगया)",
      exploreBtn: "अभी खोजें",
      travelersLabel: "यात्री",
      dateLabel: "यात्रा तिथि",
    },
    sections: {
      popularDestinations: "लोकप्रिय गंतव्य",
      exploreByState: "राज्यों और केंद्र शासित प्रदेशों के अनुसार भारत",
      featuredAttractions: "प्रमुख पर्यटन आकर्षण",
      recommendedHotels: "सत्यापित आवास एवं हेरिटेज होटल",
      experiences: "रोमांच और सांस्कृतिक अनुभव",
      interactiveMap: "इंटरैक्टिव भारत मानचित्र",
      inspiration: "यात्रा प्रेरणा एवं सांस्कृतिक मार्गदर्शिका",
      circuits: "प्रसिद्ध पर्यटन सर्किट",
      statistics: "भारत पर्यटन सांख्यिकी",
      testimonials: "सत्यापित यात्री अनुभव",
      newsletter: "नए यात्रा मार्गदर्शन और अपडेट प्राप्त करें",
    },
  },
};
