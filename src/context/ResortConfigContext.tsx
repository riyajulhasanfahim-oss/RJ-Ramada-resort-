import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import {
  INITIAL_ROOMS,
  RESORT_SETTINGS,
  type RoomConfig,
  type ResortSettings,
} from '../config/resortConfig';

export type PageRoute = 'home' | 'rooms' | 'about' | 'contact' | 'booking' | 'policy';

export interface SearchCriteria {
  checkIn: string;
  checkOut: string;
  guests: number;
}

interface ResortContextValue {
  settings: ResortSettings;
  rooms: RoomConfig[];
  /** Exposed for future admin panel price/room management */
  updateRoomPrice: (roomId: string, newPrice: number) => void;
  activePage: PageRoute;
  navigateTo: (page: PageRoute, options?: { roomId?: string; scrollToId?: string }) => void;
  selectedRoomId: string;
  setSelectedRoomId: (roomId: string) => void;
  searchCriteria: SearchCriteria;
  setSearchCriteria: React.Dispatch<React.SetStateAction<SearchCriteria>>;
  getNightsCount: () => number;
}

function getDefaultDateString(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const ResortContext = createContext<ResortContextValue | null>(null);

export function ResortProvider({ children }: { children: React.ReactNode }) {
  const [rooms, setRooms] = useState<RoomConfig[]>(INITIAL_ROOMS);
  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [selectedRoomId, setSelectedRoomId] = useState<string>(INITIAL_ROOMS[0].id);
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria>({
    checkIn: getDefaultDateString(1),
    checkOut: getDefaultDateString(3),
    guests: 2,
  });

  const updateRoomPrice = useCallback((roomId: string, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice <= 0) return;
    setRooms((prev) =>
      prev.map((room) => (room.id === roomId ? { ...room, pricePerNight: Math.round(newPrice) } : room))
    );
  }, []);

  const navigateTo = useCallback(
    (page: PageRoute, options?: { roomId?: string; scrollToId?: string }) => {
      if (options?.roomId) {
        setSelectedRoomId(options.roomId);
      }
      setActivePage(page);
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
    const start = new Date(searchCriteria.checkIn);
    const end = new Date(searchCriteria.checkOut);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
    const diffMs = end.getTime() - start.getTime();
    const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
    return nights > 0 ? nights : 1;
  }, [searchCriteria.checkIn, searchCriteria.checkOut]);

  const value = useMemo<ResortContextValue>(
    () => ({
      settings: RESORT_SETTINGS,
      rooms,
      updateRoomPrice,
      activePage,
      navigateTo,
      selectedRoomId,
      setSelectedRoomId,
      searchCriteria,
      setSearchCriteria,
      getNightsCount,
    }),
    [rooms, updateRoomPrice, activePage, navigateTo, selectedRoomId, searchCriteria, getNightsCount]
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
