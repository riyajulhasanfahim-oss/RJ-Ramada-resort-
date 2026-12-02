import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  GALLERY_ITEMS,
  INITIAL_ROOMS,
  RESORT_SETTINGS,
  type GalleryItem,
  type RoomConfig,
  type ResortSettings,
} from '../config/resortConfig';
import { ADMIN_EMAIL, auth, googleProvider } from '../lib/firebase';
import {
  calculateNightsSafe,
  subscribeToRoomLocks,
} from '../services/bookingService';
import {
  calculateStayPricing,
  fetchActiveGalleryPublic,
  fetchActiveRoomsPublic,
  fetchActiveSeasonalPricing,
  fetchSiteSettingsPublic,
  seedDefaultGalleryAdmin,
  seedFullRoomsForAdmin,
  type SeasonalPricingRule,
  type StayPriceBreakdown,
} from '../services/adminService';

export type PageRoute =
  | 'home'
  | 'rooms'
  | 'about'
  | 'contact'
  | 'booking'
  | 'my-bookings'
  | 'policy'
  | 'admin';

export interface SearchCriteria {
  checkIn: string;
  checkOut: string;
  guests: number;
}

interface ResortContextValue {
  settings: ResortSettings;
  rooms: RoomConfig[];
  galleryItems: GalleryItem[];
  seasonalRules: SeasonalPricingRule[];
  refreshStorefrontData: () => Promise<void>;
  getStayPricing: (room: RoomConfig) => StayPriceBreakdown;
  activePage: PageRoute;
  navigateTo: (page: PageRoute, options?: { roomId?: string; scrollToId?: string }) => void;
  selectedRoomId: string;
  setSelectedRoomId: (roomId: string) => void;
  searchCriteria: SearchCriteria;
  setSearchCriteria: React.Dispatch<React.SetStateAction<SearchCriteria>>;
  getNightsCount: () => number;
  occupiedDatesByRoom: Record<string, string[]>;
  availabilityLoading: boolean;
  isRoomAvailable: (roomId: string) => boolean;
  currentUser: User | null;
  authReady: boolean;
  isAdminUser: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

function getDefaultDateString(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getInitialRouteFromHash(): PageRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (
    hash === 'rooms' ||
    hash === 'about' ||
    hash === 'contact' ||
    hash === 'booking' ||
    hash === 'my-bookings' ||
    hash === 'policy' ||
    hash === 'admin'
  ) {
    return hash;
  }
  return 'home';
}

const ResortContext = createContext<ResortContextValue | null>(null);

export function ResortProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<ResortSettings>(RESORT_SETTINGS);
  const [rooms, setRooms] = useState<RoomConfig[]>(INITIAL_ROOMS);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(GALLERY_ITEMS);
  const [seasonalRules, setSeasonalRules] = useState<SeasonalPricingRule[]>([]);

  const [activePage, setActivePage] = useState<PageRoute>(getInitialRouteFromHash);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(INITIAL_ROOMS[0].id);
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria>({
    checkIn: getDefaultDateString(1),
    checkOut: getDefaultDateString(3),
    guests: 2,
  });

  const [occupiedDatesByRoom, setOccupiedDatesByRoom] = useState<Record<string, string[]>>({});
  const [availabilityLoading, setAvailabilityLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const isAdminUser = Boolean(
    currentUser?.emailVerified && currentUser?.email?.toLowerCase() === ADMIN_EMAIL
  );

  const refreshStorefrontData = useCallback(async () => {
    try {
      const [liveRooms, liveSettings, liveGallery, liveSeason] = await Promise.all([
        fetchActiveRoomsPublic(INITIAL_ROOMS).catch(() => INITIAL_ROOMS),
        fetchSiteSettingsPublic(RESORT_SETTINGS).catch(() => RESORT_SETTINGS),
        fetchActiveGalleryPublic(GALLERY_ITEMS).catch(() => GALLERY_ITEMS),
        fetchActiveSeasonalPricing().catch(() => []),
      ]);
      setRooms(liveRooms.length > 0 ? liveRooms : INITIAL_ROOMS);
      setSettings(liveSettings);
      setGalleryItems(liveGallery.length > 0 ? liveGallery : GALLERY_ITEMS);
      setSeasonalRules(liveSeason);
    } catch (err) {
      console.warn('Storefront refresh fallback:', err);
    }
  }, []);

  // Load live Firestore rooms, seasonal pricing, site settings, and gallery on boot
  useEffect(() => {
    void refreshStorefrontData();
  }, [refreshStorefrontData]);

  // Listen for browser hash changes (e.g. #admin)
  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getInitialRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Seed default rooms & gallery into Firestore once when verified admin signs in
  useEffect(() => {
    if (authReady && isAdminUser) {
      void Promise.all([
        seedFullRoomsForAdmin(INITIAL_ROOMS),
        seedDefaultGalleryAdmin(GALLERY_ITEMS),
      ]).then(() => refreshStorefrontData());
    }
  }, [authReady, isAdminUser, refreshStorefrontData]);

  // Ensure selectedRoomId stays valid if admin disables/deletes a room
  useEffect(() => {
    if (rooms.length > 0 && !rooms.some((r) => r.id === selectedRoomId)) {
      setSelectedRoomId(rooms[0].id);
    }
  }, [rooms, selectedRoomId]);

  // Real-time subscription to non-PII roomLocks for currently selected date range
  useEffect(() => {
    setAvailabilityLoading(true);
    const unsubscribe = subscribeToRoomLocks(
      searchCriteria.checkIn,
      searchCriteria.checkOut,
      ({ occupiedDatesByRoom: nextMap }) => {
        setOccupiedDatesByRoom(nextMap);
        setAvailabilityLoading(false);
      },
      (err) => {
        console.error('Room availability listener error:', err);
        setAvailabilityLoading(false);
      }
    );
    return () => unsubscribe();
  }, [searchCriteria.checkIn, searchCriteria.checkOut]);

  const navigateTo = useCallback(
    (page: PageRoute, options?: { roomId?: string; scrollToId?: string }) => {
      if (options?.roomId) {
        setSelectedRoomId(options.roomId);
      }
      setActivePage(page);
      const nextHash = page === 'home' ? '' : `#${page}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash || window.location.pathname);
      }
      if (options?.scrollToId) {
        window.setTimeout(() => {
          const target = document.getElementById(options.scrollToId!);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const getNightsCount = useCallback(() => {
    const nights = calculateNightsSafe(searchCriteria.checkIn, searchCriteria.checkOut);
    return nights > 0 ? nights : 1;
  }, [searchCriteria.checkIn, searchCriteria.checkOut]);

  const getStayPricing = useCallback(
    (room: RoomConfig): StayPriceBreakdown =>
      calculateStayPricing(room, searchCriteria.checkIn, searchCriteria.checkOut, seasonalRules),
    [searchCriteria.checkIn, searchCriteria.checkOut, seasonalRules]
  );

  const isRoomAvailable = useCallback(
    (roomId: string) => {
      const occupied = occupiedDatesByRoom[roomId];
      return !occupied || occupied.length === 0;
    },
    [occupiedDatesByRoom]
  );

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value = useMemo<ResortContextValue>(
    () => ({
      settings,
      rooms,
      galleryItems,
      seasonalRules,
      refreshStorefrontData,
      getStayPricing,
      activePage,
      navigateTo,
      selectedRoomId,
      setSelectedRoomId,
      searchCriteria,
      setSearchCriteria,
      getNightsCount,
      occupiedDatesByRoom,
      availabilityLoading,
      isRoomAvailable,
      currentUser,
      authReady,
      isAdminUser,
      signInWithGoogle,
      signOutUser,
    }),
    [
      settings,
      rooms,
      galleryItems,
      seasonalRules,
      refreshStorefrontData,
      getStayPricing,
      activePage,
      navigateTo,
      selectedRoomId,
      searchCriteria,
      getNightsCount,
      occupiedDatesByRoom,
      availabilityLoading,
      isRoomAvailable,
      currentUser,
      authReady,
      isAdminUser,
      signInWithGoogle,
      signOutUser,
    ]
  );

  return <ResortContext.Provider value={value}>{children}</ResortContext.Provider>;
}

export function useResort(): ResortContextValue {
  const ctx = useContext(ResortContext);
  if (!ctx) {
    throw new Error('useResort must be used within ResortProvider');
  }
  return ctx;
}
