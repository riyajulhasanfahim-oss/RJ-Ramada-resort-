import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  PAY_AT_HOTEL_METHOD,
  type RoomCategory,
  type RoomConfig,
} from '../config/resortConfig';
import { calculateStayPricing, type SeasonalPricingRule } from './adminService';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';
export type PaymentMethod = 'Pay at Hotel';

export interface BookingRecord {
  bookingId: string;
  userId: string;
  roomId: string;
  roomName: string;
  roomCategory: RoomCategory;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  guests: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  pricePerNight: number;
  totalAmount: number;
  appliedSeasonName?: string;
  specialRequests: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amountReceived: number;
  remainingBalance: number;
  paymentDate: string;
  paymentNote: string;
  lookupKey: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingLookupRecord {
  bookingId: string;
  userId: string;
  roomId: string;
  roomName: string;
  roomCategory: RoomCategory;
  guestFirstName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalAmount: number;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amountReceived: number;
  remainingBalance: number;
  paymentDate: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CreateBookingInput {
  room: RoomConfig;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  guests: number;
  checkIn: string;
  checkOut: string;
  specialRequests: string;
  seasonalRules?: SeasonalPricingRule[];
}

export class BookingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BookingValidationError';
  }
}

export class BookingConflictError extends Error {
  conflictingDates: string[];
  constructor(message: string, conflictingDates: string[]) {
    super(message);
    this.name = 'BookingConflictError';
    this.conflictingDates = conflictingDates;
  }
}

export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const PHONE_PATTERN = /^[0-9+\-\s]{7,20}$/;
export const BOOKING_ID_PATTERN = /^RJR-[A-Z0-9]{6,12}$/;

export function normalizePaymentStatus(raw: unknown): PaymentStatus {
  if (raw === 'paid') return 'paid';
  if (raw === 'partially_paid') return 'partially_paid';
  return 'unpaid';
}

export function normalizeBookingDoc(raw: Record<string, unknown>): BookingRecord {
  const totalAmount = typeof raw.totalAmount === 'number' ? raw.totalAmount : 0;
  const paymentStatus = normalizePaymentStatus(raw.paymentStatus);
  const amountReceived =
    typeof raw.amountReceived === 'number'
      ? Math.min(totalAmount, Math.max(0, raw.amountReceived))
      : paymentStatus === 'paid'
      ? totalAmount
      : 0;
  const remainingBalance =
    typeof raw.remainingBalance === 'number'
      ? Math.max(0, raw.remainingBalance)
      : Math.max(0, totalAmount - amountReceived);

  return {
    bookingId: String(raw.bookingId ?? ''),
    userId: String(raw.userId ?? ''),
    roomId: String(raw.roomId ?? ''),
    roomName: String(raw.roomName ?? ''),
    roomCategory: (raw.roomCategory as RoomCategory) ?? 'Standard',
    customerName: String(raw.customerName ?? ''),
    customerPhone: String(raw.customerPhone ?? ''),
    customerEmail: String(raw.customerEmail ?? ''),
    guests: typeof raw.guests === 'number' ? raw.guests : 1,
    checkIn: String(raw.checkIn ?? ''),
    checkOut: String(raw.checkOut ?? ''),
    nights: typeof raw.nights === 'number' ? raw.nights : 1,
    pricePerNight: typeof raw.pricePerNight === 'number' ? raw.pricePerNight : 0,
    totalAmount,
    appliedSeasonName: typeof raw.appliedSeasonName === 'string' ? raw.appliedSeasonName : '',
    specialRequests: typeof raw.specialRequests === 'string' ? raw.specialRequests : '',
    status:
      raw.status === 'confirmed' || raw.status === 'cancelled' ? raw.status : 'pending',
    paymentMethod: PAY_AT_HOTEL_METHOD,
    paymentStatus,
    amountReceived,
    remainingBalance,
    paymentDate: typeof raw.paymentDate === 'string' ? raw.paymentDate : '',
    paymentNote: typeof raw.paymentNote === 'string' ? raw.paymentNote : '',
    lookupKey: String(raw.lookupKey ?? ''),
    createdAt: (raw.createdAt as Timestamp | null) ?? null,
    updatedAt: (raw.updatedAt as Timestamp | null) ?? null,
  };
}

export function normalizeLookupDoc(raw: Record<string, unknown>): BookingLookupRecord {
  const totalAmount = typeof raw.totalAmount === 'number' ? raw.totalAmount : 0;
  const paymentStatus = normalizePaymentStatus(raw.paymentStatus);
  const amountReceived =
    typeof raw.amountReceived === 'number'
      ? Math.min(totalAmount, Math.max(0, raw.amountReceived))
      : paymentStatus === 'paid'
      ? totalAmount
      : 0;
  const remainingBalance =
    typeof raw.remainingBalance === 'number'
      ? Math.max(0, raw.remainingBalance)
      : Math.max(0, totalAmount - amountReceived);

  return {
    bookingId: String(raw.bookingId ?? ''),
    userId: String(raw.userId ?? ''),
    roomId: String(raw.roomId ?? ''),
    roomName: String(raw.roomName ?? ''),
    roomCategory: (raw.roomCategory as RoomCategory) ?? 'Standard',
    guestFirstName: String(raw.guestFirstName ?? 'Guest'),
    checkIn: String(raw.checkIn ?? ''),
    checkOut: String(raw.checkOut ?? ''),
    nights: typeof raw.nights === 'number' ? raw.nights : 1,
    guests: typeof raw.guests === 'number' ? raw.guests : 1,
    totalAmount,
    status:
      raw.status === 'confirmed' || raw.status === 'cancelled' ? raw.status : 'pending',
    paymentMethod: PAY_AT_HOTEL_METHOD,
    paymentStatus,
    amountReceived,
    remainingBalance,
    paymentDate: typeof raw.paymentDate === 'string' ? raw.paymentDate : '',
    createdAt: (raw.createdAt as Timestamp | null) ?? null,
    updatedAt: (raw.updatedAt as Timestamp | null) ?? null,
  };
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizePhoneForLookup(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) {
    return digits.slice(2);
  }
  return digits;
}

export function validatePhoneInput(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) return 'Please enter a mobile phone number.';
  if (!PHONE_PATTERN.test(trimmed)) {
    return 'Phone number may only contain digits, spaces, + or -.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid mobile number (e.g., 017XX-XXXXXX).';
  }
  return null;
}

export function getNightDates(checkIn: string, checkOut: string): string[] {
  if (!DATE_PATTERN.test(checkIn) || !DATE_PATTERN.test(checkOut)) {
    throw new BookingValidationError('Please select valid check-in and check-out dates.');
  }
  const today = getTodayDateString();
  if (checkIn < today) {
    throw new BookingValidationError('Check-in date cannot be in the past.');
  }
  if (checkOut <= checkIn) {
    throw new BookingValidationError('Check-out date must be at least one night after check-in.');
  }

  const dates: string[] = [];
  const cursor = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);

  while (cursor < end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (dates.length > 30) {
      throw new BookingValidationError(
        'Online bookings support up to 30 consecutive nights. Contact our desk for extended stays.'
      );
    }
  }

  if (dates.length === 0) {
    throw new BookingValidationError('Stay must be at least 1 night.');
  }
  return dates;
}

export function calculateNightsSafe(checkIn: string, checkOut: string): number {
  if (!DATE_PATTERN.test(checkIn) || !DATE_PATTERN.test(checkOut) || checkOut <= checkIn) {
    return 0;
  }
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? Math.min(diff, 30) : 0;
}

export function canCustomerCancelByPolicy(booking: BookingRecord): {
  allowed: boolean;
  reason: string;
} {
  if (booking.status === 'cancelled') {
    return { allowed: false, reason: 'Already cancelled.' };
  }
  if (booking.status === 'pending') {
    return {
      allowed: true,
      reason: 'Pending booking requests can be cancelled anytime before confirmation.',
    };
  }
  const today = new Date(`${getTodayDateString()}T00:00:00Z`);
  const checkIn = new Date(`${booking.checkIn}T00:00:00Z`);
  const daysUntil = Math.round((checkIn.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil >= 2) {
    return {
      allowed: true,
      reason: `Free cancellation eligible (${daysUntil} days before check-in).`,
    };
  }
  return {
    allowed: false,
    reason:
      'Confirmed stays within 48 hours of check-in must be cancelled via our Cox’s Bazar front desk.',
  };
}

export function generateUniqueBookingId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `RJR-${suffix}`;
}

export async function computeLookupKey(bookingId: string, phone: string): Promise<string> {
  const normalizedId = bookingId.trim().toUpperCase();
  const normalizedPhone = normalizePhoneForLookup(phone);
  const raw = `${normalizedId}_${normalizedPhone}`;
  const encoded = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface RoomAvailabilityMap {
  occupiedDatesByRoom: Record<string, string[]>;
}

/**
 * Subscribe in real time to non-PII roomLocks for [checkIn, checkOut).
 */
export function subscribeToRoomLocks(
  checkIn: string,
  checkOut: string,
  onChange: (availability: RoomAvailabilityMap) => void,
  onError?: (err: Error) => void
): () => void {
  if (!DATE_PATTERN.test(checkIn) || !DATE_PATTERN.test(checkOut) || checkOut <= checkIn) {
    onChange({ occupiedDatesByRoom: {} });
    return () => {};
  }

  const locksQuery = query(
    collection(db, 'roomLocks'),
    where('date', '>=', checkIn),
    where('date', '<', checkOut)
  );

  return onSnapshot(
    locksQuery,
    (snapshot) => {
      const occupiedDatesByRoom: Record<string, string[]> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const roomId = typeof data.roomId === 'string' ? data.roomId : '';
        const date = typeof data.date === 'string' ? data.date : '';
        if (roomId && date) {
          if (!occupiedDatesByRoom[roomId]) {
            occupiedDatesByRoom[roomId] = [];
          }
          occupiedDatesByRoom[roomId].push(date);
        }
      });
      Object.values(occupiedDatesByRoom).forEach((arr) => arr.sort());
      onChange({ occupiedDatesByRoom });
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, 'roomLocks');
      }
    }
  );
}

async function upsertCustomerProfile(fullName: string, email: string, phone: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const userRef = doc(db, 'users', user.uid);
  try {
    const existing = await getDoc(userRef);
    const safeName = fullName.trim().slice(0, 100);
    const safeEmail = email.trim().slice(0, 160);
    const safePhone = phone.trim().slice(0, 20);
    if (existing.exists()) {
      await setDoc(
        userRef,
        {
          uid: user.uid,
          fullName: safeName,
          email: safeEmail,
          phone: safePhone,
          createdAt: existing.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        fullName: safeName,
        email: safeEmail,
        phone: safePhone,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.warn('Customer profile sync warning:', error);
  }
}

/**
 * Calls our trusted Express server endpoint for authoritative BST server-clock
 * date validation, guest capacity validation, and Pay-at-Hotel price verification.
 */
async function validateBookingOnServer(
  idToken: string,
  payload: {
    roomId: string;
    roomCategory: RoomCategory;
    basePricePerNight: number;
    maxGuests: number;
    guests: number;
    checkIn: string;
    checkOut: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    specialRequests: string;
    seasonalRules: SeasonalPricingRule[];
  }
): Promise<void> {
  let response: Response;
  try {
    response = await fetch('/api/bookings/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Allow fallback to Firestore Rules + transaction validation if backend is temporarily unreachable
    return;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return;

  const data = (await response.json()) as { valid?: boolean; error?: string };
  if (!response.ok || data.valid === false) {
    throw new BookingValidationError(
      data.error || 'Booking information could not be validated on the server.'
    );
  }
}

/**
 * Atomically creates a Pay-at-Hotel reservation across all selected nights.
 * - Validated on the server (/api/bookings/validate) AND in Firestore Security Rules.
 * - Initial status is ALWAYS 'pending'.
 * - Payment method is ALWAYS 'Pay at Hotel'.
 * - Initial paymentStatus is ALWAYS 'unpaid' (amountReceived = 0, remainingBalance = totalAmount).
 */
export async function createBookingAtomic(input: CreateBookingInput): Promise<BookingRecord> {
  const user = auth.currentUser;
  if (!user) {
    throw new BookingValidationError('Please sign in with Google to complete your room booking.');
  }
  if (!user.emailVerified) {
    throw new BookingValidationError('A verified email account is required to place a booking.');
  }

  const trimmedName = input.customerName.trim();
  const trimmedPhone = input.customerPhone.trim();
  const trimmedEmail = input.customerEmail.trim();
  const trimmedRequests = input.specialRequests.trim().slice(0, 500);

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    throw new BookingValidationError('Please enter your full name (2–100 characters).');
  }
  const phoneErr = validatePhoneInput(trimmedPhone);
  if (phoneErr) {
    throw new BookingValidationError(phoneErr);
  }
  if (trimmedEmail && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 160)) {
    throw new BookingValidationError('Please enter a valid email address or leave it blank.');
  }
  if (input.guests < 1 || input.guests > input.room.maxGuests) {
    throw new BookingValidationError(
      `${input.room.name} accommodates up to ${input.room.maxGuests} guests. Please select an appropriate room or guest count.`
    );
  }

  const nightDates = getNightDates(input.checkIn, input.checkOut);
  const nights = nightDates.length;

  // Authoritative server-side validation before touching Firestore
  const idToken = await user.getIdToken();
  await validateBookingOnServer(idToken, {
    roomId: input.room.id,
    roomCategory: input.room.category,
    basePricePerNight: input.room.pricePerNight,
    maxGuests: input.room.maxGuests,
    guests: input.guests,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    customerName: trimmedName,
    customerPhone: trimmedPhone,
    customerEmail: trimmedEmail,
    specialRequests: trimmedRequests,
    seasonalRules: input.seasonalRules ?? [],
  });

  const bookingId = generateUniqueBookingId();
  const lookupKey = await computeLookupKey(bookingId, trimmedPhone);
  const guestFirstName = trimmedName.split(/\s+/)[0].slice(0, 60) || 'Guest';

  let finalizedRecord: BookingRecord | null = null;

  try {
    await runTransaction(db, async (tx) => {
      // 1. Read authoritative room doc & all night lock docs FIRST
      const roomRef = doc(db, 'rooms', input.room.id);
      const roomSnap = await tx.get(roomRef);
      if (roomSnap.exists() && roomSnap.data().isActive === false) {
        throw new BookingValidationError(
          `${input.room.name} is currently unavailable for booking. Please choose another room.`
        );
      }
      if (
        roomSnap.exists() &&
        typeof roomSnap.data().maxGuests === 'number' &&
        input.guests > roomSnap.data().maxGuests
      ) {
        throw new BookingValidationError(
          `${input.room.name} accommodates up to ${roomSnap.data().maxGuests} guests.`
        );
      }

      const authoritativeBasePrice =
        roomSnap.exists() && typeof roomSnap.data().pricePerNight === 'number'
          ? roomSnap.data().pricePerNight
          : input.room.pricePerNight;

      const bookingRef = doc(db, 'bookings', bookingId);
      const existingBookingSnap = await tx.get(bookingRef);
      if (existingBookingSnap.exists()) {
        throw new BookingValidationError('Please try again to generate a fresh booking reference.');
      }

      const conflictingDates: string[] = [];
      for (const dateStr of nightDates) {
        const lockRef = doc(db, 'roomLocks', `${input.room.id}_${dateStr}`);
        const lockSnap = await tx.get(lockRef);
        if (lockSnap.exists()) {
          conflictingDates.push(dateStr);
        }
      }

      if (conflictingDates.length > 0) {
        throw new BookingConflictError(
          `${input.room.name} is already reserved on ${conflictingDates.join(', ')}. Please choose different dates or another available room.`,
          conflictingDates
        );
      }

      const pricing = calculateStayPricing(
        { pricePerNight: authoritativeBasePrice, category: input.room.category },
        input.checkIn,
        input.checkOut,
        input.seasonalRules ?? []
      );
      const totalAmount = pricing.finalTotal;
      const nowServer = serverTimestamp();

      const bookingPayload = {
        bookingId,
        userId: user.uid,
        roomId: input.room.id,
        roomName: input.room.name,
        roomCategory: input.room.category,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        customerEmail: trimmedEmail,
        guests: input.guests,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights,
        pricePerNight: pricing.effectiveNightlyRate,
        totalAmount,
        appliedSeasonName: pricing.appliedSeasonName,
        specialRequests: trimmedRequests,
        status: 'pending' as BookingStatus,
        paymentMethod: PAY_AT_HOTEL_METHOD,
        paymentStatus: 'unpaid' as PaymentStatus,
        amountReceived: 0,
        remainingBalance: totalAmount,
        paymentDate: '',
        paymentNote: '',
        lookupKey,
        createdAt: nowServer,
        updatedAt: nowServer,
      };

      const lookupRef = doc(db, 'bookingLookups', lookupKey);
      const lookupPayload = {
        bookingId,
        userId: user.uid,
        roomId: input.room.id,
        roomName: input.room.name,
        roomCategory: input.room.category,
        guestFirstName,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights,
        guests: input.guests,
        totalAmount,
        status: 'pending' as BookingStatus,
        paymentMethod: PAY_AT_HOTEL_METHOD,
        paymentStatus: 'unpaid' as PaymentStatus,
        amountReceived: 0,
        remainingBalance: totalAmount,
        paymentDate: '',
        createdAt: nowServer,
        updatedAt: nowServer,
      };

      // 2. Write booking, lookup record, and ALL night locks atomically
      tx.set(bookingRef, bookingPayload);
      tx.set(lookupRef, lookupPayload);

      for (const dateStr of nightDates) {
        const lockRef = doc(db, 'roomLocks', `${input.room.id}_${dateStr}`);
        tx.set(lockRef, {
          roomId: input.room.id,
          date: dateStr,
          bookingId,
          userId: user.uid,
          status: 'pending',
          createdAt: nowServer,
        });
      }

      finalizedRecord = {
        ...bookingPayload,
        createdAt: null,
        updatedAt: null,
      };
    });
  } catch (error) {
    if (error instanceof BookingValidationError || error instanceof BookingConflictError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
  }

  void upsertCustomerProfile(trimmedName, trimmedEmail || user.email || '', trimmedPhone);

  if (!finalizedRecord) {
    throw new BookingValidationError('Unable to finalize booking. Please try again.');
  }
  return finalizedRecord;
}

/**
 * Customer self-service booking cancellation according to RJ Ramada Resort Booking Policy.
 * Validates policy eligibility on the server, marks booking cancelled, and releases roomLocks atomically.
 */
export async function cancelBookingByCustomerAtomic(
  booking: BookingRecord,
  reason = 'Cancelled by guest according to booking policy.'
): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== booking.userId) {
    throw new BookingValidationError('Please sign in with the account that placed this booking.');
  }

  const localPolicy = canCustomerCancelByPolicy(booking);
  if (!localPolicy.allowed) {
    throw new BookingValidationError(localPolicy.reason);
  }

  // Server-side policy verification against authoritative BST clock
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/bookings/validate-cancellation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        status: booking.status,
        checkIn: booking.checkIn,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await res.json()) as { allowed?: boolean; error?: string };
      if (!res.ok || data.allowed === false) {
        throw new BookingValidationError(
          data.error || 'Cancellation is not eligible online under our Booking Policy.'
        );
      }
    }
  } catch (err) {
    if (err instanceof BookingValidationError) throw err;
  }

  const bookingRef = doc(db, 'bookings', booking.bookingId);
  const lookupRef = doc(db, 'bookingLookups', booking.lookupKey);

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
        throw new BookingValidationError('Booking record not found.');
      }

      const lockSnaps = await Promise.all(
        nightDates.map((dateStr) =>
          tx.get(doc(db, 'roomLocks', `${booking.roomId}_${dateStr}`))
        )
      );

      const nowServer = serverTimestamp();

      tx.update(bookingRef, {
        status: 'cancelled',
        paymentNote: reason.trim().slice(0, 300),
        updatedAt: nowServer,
      });

      if (lookupSnap.exists()) {
        tx.update(lookupRef, {
          status: 'cancelled',
          updatedAt: nowServer,
        });
      }

      lockSnaps.forEach((snap, idx) => {
        if (snap.exists() && snap.data().bookingId === booking.bookingId) {
          tx.delete(doc(db, 'roomLocks', `${booking.roomId}_${nightDates[idx]}`));
        }
      });
    });
  } catch (error) {
    if (error instanceof BookingValidationError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.bookingId}`);
  }
}

/**
 * Look up booking status by Booking ID + Phone Number via unlistable SHA-256 keyed record.
 */
export async function lookupBookingByIdAndPhone(
  bookingId: string,
  phone: string
): Promise<BookingLookupRecord | null> {
  const cleanId = bookingId.trim().toUpperCase();
  if (!BOOKING_ID_PATTERN.test(cleanId)) {
    throw new BookingValidationError('Please enter a valid Booking ID (e.g., RJR-8K4P2X9A).');
  }
  const phoneErr = validatePhoneInput(phone);
  if (phoneErr) {
    throw new BookingValidationError(phoneErr);
  }

  const lookupKey = await computeLookupKey(cleanId, phone);
  const lookupPath = `bookingLookups/${lookupKey}`;

  try {
    const snap = await getDoc(doc(db, 'bookingLookups', lookupKey));
    if (!snap.exists()) {
      return null;
    }
    return normalizeLookupDoc(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, lookupPath);
  }
}

/**
 * Fetch all bookings belonging to the signed-in customer (sorted newest-first client-side).
 */
export async function fetchMyBookings(userId: string): Promise<BookingRecord[]> {
  try {
    const q = query(collection(db, 'bookings'), where('userId', '==', userId));
    const snap = await getDocs(q);
    const records: BookingRecord[] = [];
    snap.forEach((docSnap) => {
      records.push(normalizeBookingDoc(docSnap.data()));
    });
    records.sort((a, b) => {
      const aSec = a.createdAt?.seconds ?? 0;
      const bSec = b.createdAt?.seconds ?? 0;
      return bSec - aSec;
    });
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

/**
 * Admin-only: Fetch all bookings across the resort.
 */
export async function fetchAllBookingsForAdmin(): Promise<BookingRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'bookings'));
    const records: BookingRecord[] = [];
    snap.forEach((docSnap) => {
      records.push(normalizeBookingDoc(docSnap.data()));
    });
    records.sort((a, b) => {
      const aSec = a.createdAt?.seconds ?? 0;
      const bSec = b.createdAt?.seconds ?? 0;
      return bSec - aSec;
    });
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}
