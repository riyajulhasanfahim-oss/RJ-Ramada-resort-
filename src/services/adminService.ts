import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  RESORT_MEDIA,
  type GalleryItem,
  type ResortSettings,
  type RoomCategory,
  type RoomConfig,
} from '../config/resortConfig';
import type {
  BookingRecord,
  BookingStatus,
  PaymentStatus,
} from './bookingService';

export interface SeasonalPricingRule {
  id: string;
  name: string;
  roomCategory: 'All' | RoomCategory;
  startDate: string;
  endDate: string;
  adjustmentType: 'fixed_price' | 'percentage';
  value: number;
  isActive: boolean;
  updatedAt?: Timestamp | null;
}

export interface CustomerProfileRecord {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RoomLockRecord {
  lockId: string;
  roomId: string;
  date: string;
  bookingId: string;
  userId: string;
  status: 'pending' | 'confirmed' | 'blocked';
}

export interface StayPriceBreakdown {
  nights: number;
  baseTotal: number;
  finalTotal: number;
  effectiveNightlyRate: number;
  appliedSeasonName: string;
  hasSeasonalAdjustment: boolean;
}

/**
 * Pure seasonal pricing calculator used consistently by storefront & transactions.
 */
export function calculateStayPricing(
  room: Pick<RoomConfig, 'pricePerNight' | 'category'>,
  checkIn: string,
  checkOut: string,
  seasonalRules: SeasonalPricingRule[]
): StayPriceBreakdown {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return {
      nights: 1,
      baseTotal: room.pricePerNight,
      finalTotal: room.pricePerNight,
      effectiveNightlyRate: room.pricePerNight,
      appliedSeasonName: '',
      hasSeasonalAdjustment: false,
    };
  }

  const activeRules = seasonalRules.filter((r) => r.isActive);
  const nightsDates: string[] = [];
  const cursor = new Date(start);
  while (cursor < end && nightsDates.length < 30) {
    nightsDates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const nights = Math.max(1, nightsDates.length);
  const baseTotal = room.pricePerNight * nights;
  let finalTotal = 0;
  const appliedNames = new Set<string>();

  for (const dateStr of nightsDates) {
    const matchingRules = activeRules.filter(
      (r) =>
        dateStr >= r.startDate &&
        dateStr <= r.endDate &&
        (r.roomCategory === room.category || r.roomCategory === 'All')
    );

    const chosenRule =
      matchingRules.find((r) => r.roomCategory === room.category) ??
      matchingRules[0];

    if (!chosenRule) {
      finalTotal += room.pricePerNight;
    } else {
      appliedNames.add(chosenRule.name);
      if (chosenRule.adjustmentType === 'fixed_price') {
        finalTotal += Math.max(500, Math.round(chosenRule.value));
      } else {
        const computed = Math.round(
          room.pricePerNight * (1 + chosenRule.value / 100)
        );
        finalTotal += Math.max(500, computed);
      }
    }
  }

  const appliedSeasonName = Array.from(appliedNames).join(', ').slice(0, 80);
  return {
    nights,
    baseTotal,
    finalTotal,
    effectiveNightlyRate: Math.round(finalTotal / nights),
    appliedSeasonName,
    hasSeasonalAdjustment: finalTotal !== baseTotal || appliedNames.size > 0,
  };
}

// ============================================================================
// Rooms CRUD & Direct Availability Management
// ============================================================================
function normalizeRoomDoc(data: Record<string, unknown>, fallback?: RoomConfig): RoomConfig {
  const imagesArr = Array.isArray(data.images)
    ? data.images.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
  const primaryImage =
    (typeof data.image === 'string' && data.image) ||
    imagesArr[0] ||
    fallback?.image ||
    RESORT_MEDIA.roomStandard;

  return {
    id: String(data.id ?? fallback?.id ?? ''),
    slug: String(data.slug ?? fallback?.slug ?? 'room'),
    name: String(data.name ?? fallback?.name ?? 'Resort Room'),
    category: (data.category as RoomCategory) ?? fallback?.category ?? 'Standard',
    tagline:
      typeof data.tagline === 'string' && data.tagline
        ? data.tagline
        : fallback?.tagline ?? 'Comfortable coastal stay in Cox’s Bazar',
    description:
      typeof data.description === 'string' && data.description
        ? data.description
        : fallback?.description ?? '',
    pricePerNight:
      typeof data.pricePerNight === 'number'
        ? data.pricePerNight
        : fallback?.pricePerNight ?? 2500,
    maxGuests:
      typeof data.maxGuests === 'number' ? data.maxGuests : fallback?.maxGuests ?? 2,
    bedType:
      typeof data.bedType === 'string' && data.bedType
        ? data.bedType
        : fallback?.bedType ?? '1 Queen Bed',
    sizeSqFt:
      typeof data.sizeSqFt === 'number' ? data.sizeSqFt : fallback?.sizeSqFt ?? 300,
    viewType:
      typeof data.viewType === 'string' && data.viewType
        ? data.viewType
        : fallback?.viewType ?? 'Resort View',
    image: primaryImage,
    images: imagesArr.length > 0 ? imagesArr : [primaryImage],
    imageAlt:
      typeof data.imageAlt === 'string' && data.imageAlt
        ? data.imageAlt
        : fallback?.imageAlt ?? `${String(data.name ?? 'Resort Room')} at RJ Ramada Resort`,
    facilities: Array.isArray(data.facilities)
      ? data.facilities.filter((f): f is string => typeof f === 'string')
      : fallback?.facilities ?? ['Air Conditioning', 'High-Speed Wi-Fi'],
    highlights: Array.isArray(data.highlights)
      ? data.highlights.filter((h): h is string => typeof h === 'string')
      : fallback?.highlights ?? ['Direct resort pool access'],
    isFeatured: fallback?.isFeatured,
    isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
  };
}

export async function fetchActiveRoomsPublic(defaults: RoomConfig[]): Promise<RoomConfig[]> {
  try {
    const q = query(collection(db, 'rooms'), where('isActive', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return defaults;

    const defaultsById = new Map(defaults.map((r) => [r.id, r]));
    const loaded: RoomConfig[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      loaded.push(normalizeRoomDoc(d, defaultsById.get(String(d.id))));
    });
    return loaded.sort((a, b) => a.pricePerNight - b.pricePerNight);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function fetchAllRoomsAdmin(defaults: RoomConfig[]): Promise<RoomConfig[]> {
  try {
    const snap = await getDocs(collection(db, 'rooms'));
    if (snap.empty) return [];
    const defaultsById = new Map(defaults.map((r) => [r.id, r]));
    const loaded: RoomConfig[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      loaded.push(normalizeRoomDoc(d, defaultsById.get(String(d.id))));
    });
    return loaded.sort((a, b) => a.pricePerNight - b.pricePerNight);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function saveRoomAdmin(room: RoomConfig): Promise<void> {
  const cleanId = room.id.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  const cleanSlug =
    (room.slug || cleanId)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64) || 'resort-room';

  const cleanImages = (room.images && room.images.length > 0 ? room.images : [room.image])
    .filter((img) => typeof img === 'string' && img.trim().length > 0)
    .slice(0, 5);
  const primaryImage = cleanImages[0] || RESORT_MEDIA.roomStandard;

  const payload = {
    id: cleanId,
    slug: cleanSlug,
    name: room.name.trim().slice(0, 80),
    category: room.category,
    tagline: room.tagline.trim().slice(0, 180),
    description: room.description.trim().slice(0, 1000),
    pricePerNight: Math.min(500000, Math.max(500, Math.round(room.pricePerNight))),
    maxGuests: Math.min(12, Math.max(1, Math.round(room.maxGuests))),
    bedType: room.bedType.trim().slice(0, 60) || '1 Queen Bed',
    sizeSqFt: Math.min(5000, Math.max(100, Math.round(room.sizeSqFt))),
    viewType: room.viewType.trim().slice(0, 80) || 'Coastal View',
    image: primaryImage,
    images: cleanImages.length > 0 ? cleanImages : [primaryImage],
    imageAlt: (room.imageAlt || `${room.name} at RJ Ramada Resort`).trim().slice(0, 200),
    facilities: room.facilities
      .map((f) => f.trim())
      .filter(Boolean)
      .slice(0, 15),
    highlights: room.highlights
      .map((h) => h.trim())
      .filter(Boolean)
      .slice(0, 8),
    isActive: room.isActive !== false,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', cleanId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${cleanId}`);
  }
}

export async function deleteRoomAdmin(roomId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
  }
}

export async function seedFullRoomsForAdmin(rooms: RoomConfig[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    let count = 0;
    for (const room of rooms) {
      const ref = doc(db, 'rooms', room.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          id: room.id,
          slug: room.slug,
          name: room.name,
          category: room.category,
          tagline: room.tagline,
          description: room.description,
          pricePerNight: room.pricePerNight,
          maxGuests: room.maxGuests,
          bedType: room.bedType,
          sizeSqFt: room.sizeSqFt,
          viewType: room.viewType,
          image: room.image,
          images: room.images && room.images.length > 0 ? room.images : [room.image],
          imageAlt: room.imageAlt,
          facilities: room.facilities,
          highlights: room.highlights,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }
    if (count > 0) {
      await batch.commit();
    }
  } catch (error) {
    console.warn('Room seeding skipped:', error);
  }
}

export async function fetchUpcomingRoomLocksAdmin(fromDate: string): Promise<RoomLockRecord[]> {
  try {
    const q = query(collection(db, 'roomLocks'), where('date', '>=', fromDate));
    const snap = await getDocs(q);
    const list: RoomLockRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        lockId: docSnap.id,
        roomId: String(d.roomId ?? ''),
        date: String(d.date ?? ''),
        bookingId: String(d.bookingId ?? ''),
        userId: String(d.userId ?? ''),
        status:
          d.status === 'confirmed' || d.status === 'blocked' ? d.status : 'pending',
      });
    });
    return list.sort((a, b) => a.date.localeCompare(b.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roomLocks');
  }
}

/**
 * Admin manually blocks or releases a specific night for walk-ins or maintenance.
 */
export async function adminToggleRoomDateBlock(
  roomId: string,
  dateStr: string,
  action: 'block' | 'release'
): Promise<void> {
  const lockId = `${roomId}_${dateStr}`;
  const lockRef = doc(db, 'roomLocks', lockId);
  const adminUid = auth.currentUser?.uid || 'admin';

  try {
    if (action === 'release') {
      await deleteDoc(lockRef);
      return;
    }
    const snap = await getDoc(lockRef);
    if (snap.exists()) {
      throw new Error(`Date ${dateStr} is already locked by ${String(snap.data().bookingId)}.`);
    }
    await setDoc(lockRef, {
      roomId,
      date: dateStr,
      bookingId: 'ADMIN-BLOCK',
      userId: adminUid,
      status: 'blocked',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Date ')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `roomLocks/${lockId}`);
  }
}

// ============================================================================
// Overlap-Safe Admin Booking & Pay-at-Hotel Ledger Transaction
// ============================================================================
export async function adminUpdateBookingTransaction(
  booking: BookingRecord,
  updates: {
    status: BookingStatus;
    paymentStatus: PaymentStatus;
    amountReceived?: number;
    paymentDate?: string;
    paymentNote: string;
  }
): Promise<void> {
  const bookingRef = doc(db, 'bookings', booking.bookingId);
  const lookupRef = doc(db, 'bookingLookups', booking.lookupKey);

  const totalAmount = Math.max(0, Math.round(booking.totalAmount));
  let safeAmountReceived: number;

  if (typeof updates.amountReceived === 'number' && Number.isFinite(updates.amountReceived)) {
    safeAmountReceived = Math.min(totalAmount, Math.max(0, Math.round(updates.amountReceived)));
  } else if (updates.paymentStatus === 'paid') {
    safeAmountReceived = totalAmount;
  } else if (updates.paymentStatus === 'unpaid') {
    safeAmountReceived = 0;
  } else {
    safeAmountReceived = Math.min(totalAmount, Math.max(0, Math.round(booking.amountReceived || 0)));
  }

  let effectivePaymentStatus: PaymentStatus = updates.paymentStatus;
  if (safeAmountReceived >= totalAmount && totalAmount > 0 && effectivePaymentStatus !== 'unpaid') {
    effectivePaymentStatus = 'paid';
    safeAmountReceived = totalAmount;
  } else if (safeAmountReceived <= 0) {
    effectivePaymentStatus = 'unpaid';
    safeAmountReceived = 0;
  } else if (safeAmountReceived > 0 && safeAmountReceived < totalAmount) {
    effectivePaymentStatus = 'partially_paid';
  }

  const remainingBalance = Math.max(0, totalAmount - safeAmountReceived);
  const safePaymentDate =
    effectivePaymentStatus === 'unpaid'
      ? ''
      : (updates.paymentDate || booking.paymentDate || new Date().toISOString().slice(0, 10)).slice(
          0,
          10
        );

  const nightDates: string[] = [];
  const cursor = new Date(`${booking.checkIn}T00:00:00Z`);
  const end = new Date(`${booking.checkOut}T00:00:00Z`);
  while (cursor < end && nightDates.length < 30) {
    nightDates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  try {
    await runTransaction(db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      const lookupSnap = await tx.get(lookupRef);
      if (!bookingSnap.exists()) {
        throw new Error('Booking record could not be found.');
      }

      const lockSnaps = await Promise.all(
        nightDates.map((dateStr) => tx.get(doc(db, 'roomLocks', `${booking.roomId}_${dateStr}`)))
      );

      // Ensure NO overlapping reservation holds any night before confirming/restoring
      if (updates.status === 'confirmed' || updates.status === 'pending') {
        const conflicts: string[] = [];
        lockSnaps.forEach((snap, idx) => {
          if (snap.exists() && snap.data().bookingId !== booking.bookingId) {
            conflicts.push(`${nightDates[idx]} (${String(snap.data().bookingId)})`);
          }
        });
        if (conflicts.length > 0) {
          throw new Error(
            `Cannot ${updates.status === 'confirmed' ? 'confirm' : 'restore'} booking: overlapping reservation holds ${conflicts.join(', ')}.`
          );
        }
      }

      const nowServer = serverTimestamp();

      tx.update(bookingRef, {
        status: updates.status,
        paymentStatus: effectivePaymentStatus,
        amountReceived: safeAmountReceived,
        remainingBalance,
        paymentDate: safePaymentDate,
        paymentNote: updates.paymentNote.trim().slice(0, 300),
        updatedAt: nowServer,
      });

      if (lookupSnap.exists()) {
        tx.update(lookupRef, {
          status: updates.status,
          paymentStatus: effectivePaymentStatus,
          amountReceived: safeAmountReceived,
          remainingBalance,
          paymentDate: safePaymentDate,
          updatedAt: nowServer,
        });
      }

      lockSnaps.forEach((snap, idx) => {
        const lockRef = doc(db, 'roomLocks', `${booking.roomId}_${nightDates[idx]}`);
        if (updates.status === 'cancelled') {
          if (snap.exists() && snap.data().bookingId === booking.bookingId) {
            tx.delete(lockRef);
          }
        } else {
          const lockStatus = updates.status === 'confirmed' ? 'confirmed' : 'pending';
          if (snap.exists()) {
            tx.update(lockRef, { status: lockStatus });
          } else {
            tx.set(lockRef, {
              roomId: booking.roomId,
              date: nightDates[idx],
              bookingId: booking.bookingId,
              userId: booking.userId,
              status: lockStatus,
              createdAt: nowServer,
            });
          }
        }
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Cannot ')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.bookingId}`);
  }
}

// ============================================================================
// Seasonal Pricing CRUD
// ============================================================================
export async function fetchActiveSeasonalPricing(): Promise<SeasonalPricingRule[]> {
  try {
    const q = query(collection(db, 'seasonalPricing'), where('isActive', '==', true));
    const snap = await getDocs(q);
    const list: SeasonalPricingRule[] = [];
    snap.forEach((docSnap) => list.push(docSnap.data() as SeasonalPricingRule));
    return list.sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'seasonalPricing');
  }
}

export async function fetchAllSeasonalPricingAdmin(): Promise<SeasonalPricingRule[]> {
  try {
    const snap = await getDocs(collection(db, 'seasonalPricing'));
    const list: SeasonalPricingRule[] = [];
    snap.forEach((docSnap) => list.push(docSnap.data() as SeasonalPricingRule));
    return list.sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'seasonalPricing');
  }
}

export async function saveSeasonalPricingAdmin(rule: SeasonalPricingRule): Promise<void> {
  const cleanId = rule.id.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  try {
    await setDoc(doc(db, 'seasonalPricing', cleanId), {
      id: cleanId,
      name: rule.name.trim().slice(0, 80),
      roomCategory: rule.roomCategory,
      startDate: rule.startDate,
      endDate: rule.endDate,
      adjustmentType: rule.adjustmentType,
      value: Math.round(rule.value),
      isActive: Boolean(rule.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seasonalPricing/${cleanId}`);
  }
}

export async function deleteSeasonalPricingAdmin(ruleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'seasonalPricing', ruleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `seasonalPricing/${ruleId}`);
  }
}

// ============================================================================
// Site Settings & Gallery Management
// ============================================================================
export async function fetchSiteSettingsPublic(
  defaults: ResortSettings
): Promise<ResortSettings> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'main'));
    if (!snap.exists()) return defaults;
    const d = snap.data();
    const phoneDisplay =
      typeof d.phoneDisplay === 'string' && d.phoneDisplay ? d.phoneDisplay : defaults.phoneDisplay;
    const digitsOnly = phoneDisplay.replace(/\D/g, '');
    const phoneHref = digitsOnly.startsWith('88')
      ? `tel:+${digitsOnly}`
      : digitsOnly.startsWith('0')
      ? `tel:+88${digitsOnly}`
      : `tel:+${digitsOnly}`;

    return {
      ...defaults,
      brandName: typeof d.brandName === 'string' && d.brandName ? d.brandName : defaults.brandName,
      logoImage: typeof d.logoImage === 'string' && d.logoImage ? d.logoImage : defaults.logoImage,
      tagline: typeof d.tagline === 'string' && d.tagline ? d.tagline : defaults.tagline,
      heroSubtitle:
        typeof d.heroSubtitle === 'string' ? d.heroSubtitle : defaults.heroSubtitle,
      heroBannerImage:
        typeof d.heroBannerImage === 'string' && d.heroBannerImage
          ? d.heroBannerImage
          : defaults.heroBannerImage,
      aboutTitle:
        typeof d.aboutTitle === 'string' && d.aboutTitle ? d.aboutTitle : defaults.aboutTitle,
      aboutDescription:
        typeof d.aboutDescription === 'string' && d.aboutDescription
          ? d.aboutDescription
          : defaults.aboutDescription,
      location: typeof d.location === 'string' && d.location ? d.location : defaults.location,
      locationNote:
        typeof d.locationNote === 'string' ? d.locationNote : defaults.locationNote,
      phoneDisplay,
      phoneHref,
      whatsappNumber:
        typeof d.whatsappNumber === 'string' && d.whatsappNumber
          ? d.whatsappNumber
          : defaults.whatsappNumber,
      email: typeof d.email === 'string' && d.email ? d.email : defaults.email,
      checkInTime:
        typeof d.checkInTime === 'string' && d.checkInTime ? d.checkInTime : defaults.checkInTime,
      checkOutTime:
        typeof d.checkOutTime === 'string' && d.checkOutTime
          ? d.checkOutTime
          : defaults.checkOutTime,
      cancellationPolicyNote:
        typeof d.cancellationPolicyNote === 'string' && d.cancellationPolicyNote
          ? d.cancellationPolicyNote
          : defaults.cancellationPolicyNote,
      payAtHotelPolicyNote:
        typeof d.payAtHotelPolicyNote === 'string' && d.payAtHotelPolicyNote
          ? d.payAtHotelPolicyNote
          : defaults.payAtHotelPolicyNote,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteSettings/main');
  }
}

export async function saveSiteSettingsAdmin(settings: ResortSettings): Promise<void> {
  const cleanWhatsapp = settings.whatsappNumber.replace(/\D/g, '').slice(0, 20);
  try {
    await setDoc(doc(db, 'siteSettings', 'main'), {
      brandName: settings.brandName.trim().slice(0, 80),
      logoImage: (settings.logoImage || '').trim().slice(0, 250000),
      tagline: settings.tagline.trim().slice(0, 120),
      heroSubtitle: settings.heroSubtitle.trim().slice(0, 300),
      heroBannerImage: settings.heroBannerImage.trim().slice(0, 250000),
      aboutTitle: settings.aboutTitle.trim().slice(0, 140),
      aboutDescription: settings.aboutDescription.trim().slice(0, 1200),
      location: settings.location.trim().slice(0, 120),
      locationNote: settings.locationNote.trim().slice(0, 300),
      phoneDisplay: settings.phoneDisplay.trim().slice(0, 24),
      whatsappNumber: cleanWhatsapp || '8801884267928',
      email: settings.email.trim().slice(0, 160),
      checkInTime: settings.checkInTime.trim().slice(0, 30),
      checkOutTime: settings.checkOutTime.trim().slice(0, 30),
      cancellationPolicyNote: (settings.cancellationPolicyNote || '').trim().slice(0, 600),
      payAtHotelPolicyNote: (settings.payAtHotelPolicyNote || '').trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function fetchActiveGalleryPublic(defaults: GalleryItem[]): Promise<GalleryItem[]> {
  try {
    const q = query(collection(db, 'gallery'), where('isActive', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return defaults;
    const list: GalleryItem[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: String(d.id),
        title: String(d.title),
        category: d.category as GalleryItem['category'],
        caption: String(d.caption ?? ''),
        image: String(d.image),
        imageAlt: String(d.imageAlt ?? d.title),
        sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 0,
        isActive: Boolean(d.isActive),
      });
    });
    return list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }
}

export async function fetchAllGalleryAdmin(): Promise<GalleryItem[]> {
  try {
    const snap = await getDocs(collection(db, 'gallery'));
    const list: GalleryItem[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: String(d.id),
        title: String(d.title),
        category: d.category as GalleryItem['category'],
        caption: String(d.caption ?? ''),
        image: String(d.image),
        imageAlt: String(d.imageAlt ?? d.title),
        sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 0,
        isActive: typeof d.isActive === 'boolean' ? d.isActive : true,
      });
    });
    return list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }
}

export async function saveGalleryPhotoAdmin(item: GalleryItem): Promise<void> {
  const cleanId = item.id.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  try {
    await setDoc(doc(db, 'gallery', cleanId), {
      id: cleanId,
      title: item.title.trim().slice(0, 80),
      category: item.category,
      caption: item.caption.trim().slice(0, 200),
      image: item.image.trim().slice(0, 250000),
      imageAlt: (item.imageAlt || item.title).trim().slice(0, 200),
      sortOrder: Math.max(0, Math.min(1000, Math.round(item.sortOrder ?? 10))),
      isActive: item.isActive !== false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${cleanId}`);
  }
}

export async function deleteGalleryPhotoAdmin(photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${photoId}`);
  }
}

export async function seedDefaultGalleryAdmin(items: GalleryItem[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    let count = 0;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const ref = doc(db, 'gallery', item.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          id: item.id,
          title: item.title,
          category: item.category,
          caption: item.caption,
          image: item.image,
          imageAlt: item.imageAlt,
          sortOrder: i + 1,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }
    if (count > 0) {
      await batch.commit();
    }
  } catch (error) {
    console.warn('Gallery seeding skipped:', error);
  }
}

// ============================================================================
// Customer Directory (Admin)
// ============================================================================
export async function fetchAllCustomersAdmin(): Promise<CustomerProfileRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    const list: CustomerProfileRecord[] = [];
    snap.forEach((docSnap) => list.push(docSnap.data() as CustomerProfileRecord));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}
