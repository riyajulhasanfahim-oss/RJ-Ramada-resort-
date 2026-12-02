export type RoomCategory =
  | 'Standard'
  | 'Deluxe'
  | 'Premium'
  | 'Family Room'
  | 'Sea View Suite';

export interface RoomConfig {
  id: string;
  slug: string;
  name: string;
  category: RoomCategory;
  tagline: string;
  description: string;
  /** Configurable nightly rate in BDT — managed via Firestore Admin Dashboard */
  pricePerNight: number;
  maxGuests: number;
  bedType: string;
  sizeSqFt: number;
  viewType: string;
  image: string;
  images?: string[];
  imageAlt: string;
  facilities: string[];
  highlights: string[];
  isFeatured?: boolean;
  isActive?: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Resort & Pool' | 'Rooms & Suites' | 'Beachfront';
  caption: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface GuestReview {
  id: string;
  guestName: string;
  fromCity: string;
  roomStayed: RoomCategory;
  stayContext: string;
  comment: string;
  initials: string;
}

export const PAY_AT_HOTEL_METHOD = 'Pay at Hotel' as const;
export const PAY_AT_HOTEL_BN_NOTE =
  'আপনি হোটেলে পৌঁছে আপনার বুকিংয়ের টাকা পরিশোধ করতে পারবেন।';

export interface ResortSettings {
  brandName: string;
  logoImage: string;
  tagline: string;
  heroSubtitle: string;
  heroBannerImage: string;
  aboutTitle: string;
  aboutDescription: string;
  location: string;
  currencySymbol: string;
  currencyCode: string;
  /** Contact fields synced with Firestore siteSettings/main */
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  email: string;
  checkInTime: string;
  checkOutTime: string;
  locationNote: string;
  cancellationPolicyNote: string;
  payAtHotelPolicyNote: string;
}

export const RESORT_MEDIA = {
  brandLogo: '/assets/aistudio/file_000000004b4482119e1e52a1cffa8c51_36261704.png',
  heroHotelNight: '/src/assets/images/hero_hotel_night_1796190106709.jpg',
  heroResortPool: '/src/assets/images/hero_resort_pool_1796185895705.jpg',
  roomStandard: '/src/assets/images/room_standard_1796185898271.jpg',
  roomDeluxe: '/src/assets/images/room_deluxe_1796185898601.jpg',
  roomPremium: '/src/assets/images/room_premium_1796185899196.jpg',
  roomFamily: '/src/assets/images/room_family_1796185900571.jpg',
  roomSeaViewSuite: '/src/assets/images/room_sea_view_suite_1796185902621.jpg',
} as const;

export const RESORT_SETTINGS: ResortSettings = {
  brandName: 'RJ Ramada Resort',
  logoImage: RESORT_MEDIA.brandLogo,
  tagline: 'Your Perfect Stay By The Sea',
  heroSubtitle:
    "Unwind at RJ Ramada Resort with sunlit coastal suites, an infinity pool facing the sea, and calm five-star hospitality in Cox's Bazar.",
  heroBannerImage: RESORT_MEDIA.heroResortPool,
  aboutTitle: "Serene Coastal Hospitality Along Cox's Bazar",
  aboutDescription:
    "Created as a quiet, refined retreat by the Bay of Bengal, RJ Ramada Resort brings together warm Bangladeshi hospitality, modern coastal architecture, and clear, guest-first service.",
  location: "Cox's Bazar, Bangladesh",
  currencySymbol: '৳',
  currencyCode: 'BDT',
  phoneDisplay: '01884-267928',
  phoneHref: 'tel:+8801884267928',
  whatsappNumber: '8801884267928',
  email: 'info@rjramadaresort.com',
  checkInTime: '2:00 PM',
  checkOutTime: '12:00 PM',
  locationNote:
    "Located in Cox's Bazar, Bangladesh. Exact arrival directions and pin location are shared directly upon booking confirmation.",
  cancellationPolicyNote:
    'Pending booking requests can be cancelled anytime online. Confirmed bookings may be cancelled online at least 48 hours prior to check-in; within 48 hours, please contact our front desk directly.',
  payAtHotelPolicyNote:
    'No online prepayment is required. আপনি হোটেলে পৌঁছে আপনার বুকিংয়ের টাকা পরিশোধ করতে পারবেন। All new reservations start as Pending until confirmed by our resort desk.',
};

export const ROOM_CATEGORIES: RoomCategory[] = [
  'Standard',
  'Deluxe',
  'Premium',
  'Family Room',
  'Sea View Suite',
];

export const INITIAL_ROOMS: RoomConfig[] = [
  {
    id: 'room-standard',
    slug: 'standard-room',
    name: 'Standard Room',
    category: 'Standard',
    tagline: 'Calm coastal retreat tailored for couples and solo travelers',
    description:
      'Thoughtfully designed with warm teak paneling, crisp cotton linens, and sunlit sheer drapes. The Standard Room delivers quiet comfort after a long day along the Cox’s Bazar shoreline.',
    pricePerNight: 2500,
    maxGuests: 2,
    bedType: '1 Queen Bed',
    sizeSqFt: 280,
    viewType: 'Coastal Breeze Balcony',
    image: RESORT_MEDIA.roomStandard,
    imageAlt: 'RJ Ramada Resort Standard Room with queen bed, navy runner, and warm teak wood accents',
    facilities: ['Air Conditioning', 'High-Speed Wi-Fi', 'Private Balcony', 'Smart TV', 'Hot & Cold Shower'],
    highlights: [
      'Complimentary morning tea & coffee setup',
      '24-hour front desk & housekeeping support',
      'Poolside deck access included',
    ],
    isFeatured: true,
  },
  {
    id: 'room-deluxe',
    slug: 'deluxe-room',
    name: 'Deluxe Room',
    category: 'Deluxe',
    tagline: 'Refined king suite opening onto swaying tropical palms',
    description:
      'Featuring a plush king bed with upholstered navy headboard, brass bedside lighting, and wide sliding glass doors that open to a furnished palm-view balcony for relaxing mornings.',
    pricePerNight: 3500,
    maxGuests: 3,
    bedType: '1 King Bed',
    sizeSqFt: 360,
    viewType: 'Tropical Palm Balcony',
    image: RESORT_MEDIA.roomDeluxe,
    imageAlt: 'RJ Ramada Resort Deluxe Room with navy upholstered headboard, brass lamps, and palm-view balcony',
    facilities: ['Air Conditioning', 'High-Speed Wi-Fi', 'Private Balcony', 'Lounge Armchair', 'Mini Fridge'],
    highlights: [
      'Spacious private balcony with outdoor seating',
      'Complimentary breakfast for two guests',
      'Direct access to the resort swimming pool',
    ],
    isFeatured: true,
  },
  {
    id: 'room-premium',
    slug: 'premium-room',
    name: 'Premium Room',
    category: 'Premium',
    tagline: 'Sunlit poolside terrace room with contemporary lounge space',
    description:
      'Step out from an elevated king bedroom and dedicated living nook straight onto a sunlit timber terrace overlooking the sparkling turquoise resort pool and lush gardens.',
    pricePerNight: 4500,
    maxGuests: 3,
    bedType: '1 King Bed + Sofa',
    sizeSqFt: 440,
    viewType: 'Poolside Terrace View',
    image: RESORT_MEDIA.roomPremium,
    imageAlt: 'RJ Ramada Resort Premium Room opening directly to a sunlit poolside terrace and palm trees',
    facilities: ['Poolside Terrace', 'Air Conditioning', 'High-Speed Wi-Fi', 'Sitting Lounge', 'Rain Shower'],
    highlights: [
      'Dedicated indoor lounge sofa and work desk',
      'Private terrace overlooking the main swimming pool',
      'Priority early check-in subject to availability',
    ],
  },
  {
    id: 'room-family',
    slug: 'family-room',
    name: 'Family Room',
    category: 'Family Room',
    tagline: 'Generous two-bed sanctuary built for unhurried family getaways',
    description:
      'Designed so families and small groups stay comfortably together under one roof. Two plush double beds pair with a sunlit living area and wide garden-view balcony.',
    pricePerNight: 6000,
    maxGuests: 5,
    bedType: '2 Double Beds',
    sizeSqFt: 560,
    viewType: 'Resort Garden View',
    image: RESORT_MEDIA.roomFamily,
    imageAlt: 'RJ Ramada Resort Family Room with two double beds, sunlit sofa area, and tropical garden balcony',
    facilities: ['2 Double Beds', 'Air Conditioning', 'High-Speed Wi-Fi', 'Family Living Area', 'Large Balcony'],
    highlights: [
      'Comfortably hosts up to 5 guests',
      'Separate lounge corner for family gatherings',
      'Complimentary pool access for adults and children',
    ],
  },
  {
    id: 'room-sea-view-suite',
    slug: 'sea-view-suite',
    name: 'Sea View Suite',
    category: 'Sea View Suite',
    tagline: 'Uninterrupted panoramic views of the Bay of Bengal and golden shore',
    description:
      'Our signature coastal suite places the wide sands and rolling waves of Cox’s Bazar directly outside your floor-to-ceiling balcony doors, complete with two private teak sun loungers.',
    pricePerNight: 5500,
    maxGuests: 4,
    bedType: '1 Grand King Bed',
    sizeSqFt: 620,
    viewType: 'Panoramic Sea View',
    image: RESORT_MEDIA.roomSeaViewSuite,
    imageAlt: 'RJ Ramada Resort Sea View Suite with floor-to-ceiling glass doors overlooking Coxs Bazar beach and turquoise sea',
    facilities: ['Panoramic Sea View', 'Private Sun Loungers', 'Air Conditioning', 'High-Speed Wi-Fi', 'Suite Lounge'],
    highlights: [
      'Front-row sunset views over the Bay of Bengal',
      'Private teak deck with coastal lounge chairs',
      'Complimentary welcome refreshments upon arrival',
    ],
    isFeatured: true,
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-beach-pool',
    title: 'Infinity Pool & Golden Shore',
    category: 'Resort & Pool',
    caption: 'Sunset light across the infinity swimming pool and wide Cox’s Bazar beach.',
    image: RESORT_MEDIA.heroResortPool,
    imageAlt: 'Beachfront infinity swimming pool lined with palm trees overlooking Coxs Bazar beach at sunset',
    imagePosition: 'object-[16%_62%]',
  },
  {
    id: 'gal-sea-suite',
    title: 'Sea View Suite Terrace',
    category: 'Beachfront',
    caption: 'Private oceanfront loungers facing the uninterrupted Bay of Bengal horizon.',
    image: RESORT_MEDIA.roomSeaViewSuite,
    imageAlt: 'Sea View Suite balcony with two sun loungers overlooking the ocean and sandy beach',
  },
  {
    id: 'gal-premium-pool',
    title: 'Poolside Terrace Living',
    category: 'Resort & Pool',
    caption: 'Open-air afternoon breeze right off the Premium Room poolside deck.',
    image: RESORT_MEDIA.roomPremium,
    imageAlt: 'Premium Resort Room terrace overlooking aquamarine swimming pool and tropical palms',
  },
  {
    id: 'gal-deluxe-suite',
    title: 'Deluxe Coastal Suite',
    category: 'Rooms & Suites',
    caption: 'Tailored navy and gold interiors with calm morning daylight.',
    image: RESORT_MEDIA.roomDeluxe,
    imageAlt: 'Deluxe Room interior with navy headboard, warm brass lighting, and balcony view',
  },
  {
    id: 'gal-family-retreat',
    title: 'Spacious Family Retreat',
    category: 'Rooms & Suites',
    caption: 'Two double beds and an open lounge corner overlooking resort palms.',
    image: RESORT_MEDIA.roomFamily,
    imageAlt: 'Family Room interior with two double beds, cozy sitting area, and wide garden balcony',
  },
  {
    id: 'gal-standard-calm',
    title: 'Standard Coastal Room',
    category: 'Rooms & Suites',
    caption: 'Warm teak craftsmanship and crisp linens for restful coastal nights.',
    image: RESORT_MEDIA.roomStandard,
    imageAlt: 'Standard Room with queen bed, white linens, navy throw, and sunlit balcony doors',
  },
];

export const GUEST_REVIEWS: GuestReview[] = [
  {
    id: 'rev-1',
    guestName: 'Hasan Ahmed',
    fromCity: 'Dhaka',
    roomStayed: 'Sea View Suite',
    stayContext: 'Weekend coastal getaway',
    comment:
      'Staying at RJ Ramada Resort was genuinely relaxing. Waking up to the sound of the waves from the Sea View Suite balcony made our Cox’s Bazar trip unforgettable, and the staff handled every request warmly.',
    initials: 'HA',
  },
  {
    id: 'rev-2',
    guestName: 'Nusrat Jahan',
    fromCity: 'Chattogram',
    roomStayed: 'Family Room',
    stayContext: 'Family holiday stay',
    comment:
      'Traveling with parents and kids can be hectic, yet the Family Room gave everyone plenty of space. Clean linens, quick room service, and an easy walk down to the pool kept the whole family smiling.',
    initials: 'NJ',
  },
  {
    id: 'rev-3',
    guestName: 'Tanvir Rahman',
    fromCity: 'Sylhet',
    roomStayed: 'Premium',
    stayContext: 'Couple retreat',
    comment:
      'We booked the Premium Room for the poolside terrace and loved spending our evenings right outside by the water. Pricing was clear from start to finish with zero surprises at check-in.',
    initials: 'TR',
  },
  {
    id: 'rev-4',
    guestName: 'Farhana Kabir',
    fromCity: 'Dhaka',
    roomStayed: 'Deluxe',
    stayContext: '3-night beach stay',
    comment:
      'Spotless rooms, calm lighting, and genuinely polite reception staff who helped arrange our local beach outings. The Deluxe Room balcony was our favorite spot for morning tea.',
    initials: 'FK',
  },
];

export function formatBDT(amount: number): string {
  return `${RESORT_SETTINGS.currencySymbol}${amount.toLocaleString('en-IN')}`;
}

export function buildWhatsAppLink(message: string, whatsappNumber?: string): string {
  const num = (whatsappNumber || RESORT_SETTINGS.whatsappNumber).replace(/\D/g, '');
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}
