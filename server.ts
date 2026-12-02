import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Server-only HMAC signing key for booking validation receipts (never exposed to browser)
const VALIDATION_SECRET =
  process.env.BOOKING_VALIDATION_SECRET || crypto.randomBytes(32).toString('hex');

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
let expectedProjectId = '';
try {
  const parsed = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
    projectId?: string;
  };
  expectedProjectId = typeof parsed.projectId === 'string' ? parsed.projectId : '';
} catch {
  expectedProjectId = '';
}

const VALID_CATEGORIES = new Set([
  'Standard',
  'Deluxe',
  'Premium',
  'Family Room',
  'Sea View Suite',
]);
const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const PHONE_PATTERN = /^[0-9+\-\s]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SeasonalRulePayload {
  name: string;
  roomCategory: string;
  startDate: string;
  endDate: string;
  adjustmentType: 'fixed_price' | 'percentage';
  value: number;
  isActive: boolean;
}

/**
 * Authoritative Bangladesh Standard Time (UTC+6) calendar date (YYYY-MM-DD)
 * so bookings cannot bypass past-date checks by tampering with browser clocks.
 */
function getServerDateBST(): string {
  const nowUtcMs = Date.now();
  const bstMs = nowUtcMs + 6 * 60 * 60 * 1000;
  return new Date(bstMs).toISOString().slice(0, 10);
}

function decodeBearerClaims(
  authHeader: string | undefined
): { uid: string; emailVerified: boolean } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf-8');
    const claims = JSON.parse(payloadJson) as {
      user_id?: string;
      sub?: string;
      aud?: string;
      exp?: number;
      email_verified?: boolean;
    };
    const uid = claims.user_id || claims.sub || '';
    if (!uid || typeof claims.exp !== 'number') return null;
    if (claims.exp * 1000 < Date.now() - 30_000) return null;
    if (expectedProjectId && claims.aud && claims.aud !== expectedProjectId) return null;
    return {
      uid,
      emailVerified: Boolean(claims.email_verified),
    };
  } catch {
    return null;
  }
}

function computeNightDatesServer(checkIn: string, checkOut: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(cursor.getTime()) || Number.isNaN(end.getTime())) {
    return [];
  }
  while (cursor < end && dates.length <= 31) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function calculateAuthoritativePricing(
  basePricePerNight: number,
  category: string,
  nightDates: string[],
  seasonalRules: SeasonalRulePayload[]
) {
  const activeRules = seasonalRules.filter(
    (r) =>
      r &&
      r.isActive === true &&
      typeof r.name === 'string' &&
      DATE_PATTERN.test(r.startDate) &&
      DATE_PATTERN.test(r.endDate) &&
      (r.adjustmentType === 'fixed_price' || r.adjustmentType === 'percentage') &&
      typeof r.value === 'number' &&
      Number.isFinite(r.value)
  );

  let finalTotal = 0;
  const appliedNames = new Set<string>();

  for (const dateStr of nightDates) {
    const matching = activeRules.filter(
      (r) =>
        dateStr >= r.startDate &&
        dateStr <= r.endDate &&
        (r.roomCategory === category || r.roomCategory === 'All')
    );
    const chosen = matching.find((r) => r.roomCategory === category) ?? matching[0];
    if (!chosen) {
      finalTotal += basePricePerNight;
    } else {
      appliedNames.add(chosen.name.trim().slice(0, 80));
      if (chosen.adjustmentType === 'fixed_price') {
        finalTotal += Math.min(500000, Math.max(500, Math.round(chosen.value)));
      } else {
        const clampedPct = Math.min(300, Math.max(-50, chosen.value));
        finalTotal += Math.min(
          500000,
          Math.max(500, Math.round(basePricePerNight * (1 + clampedPct / 100)))
        );
      }
    }
  }

  const nights = Math.max(1, nightDates.length);
  return {
    nights,
    totalAmount: finalTotal,
    effectiveNightlyRate: Math.round(finalTotal / nights),
    appliedSeasonName: Array.from(appliedNames).join(', ').slice(0, 80),
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, serverDateBST: getServerDateBST() });
  });

  /**
   * Server-side booking validation endpoint:
   * Validates dates against authoritative server BST clock, guest limits,
   * phone/email formats, seasonal tariff math, and Pay-at-Hotel invariants.
   */
  app.post('/api/bookings/validate', (req: Request, res: Response) => {
    const claims = decodeBearerClaims(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ valid: false, error: 'Authentication required to validate booking.' });
      return;
    }
    if (!claims.emailVerified) {
      res.status(403).json({
        valid: false,
        error: 'A verified email account is required to place a booking.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const roomId = typeof body.roomId === 'string' ? body.roomId.trim() : '';
    const roomCategory = typeof body.roomCategory === 'string' ? body.roomCategory.trim() : '';
    const basePricePerNight = Number(body.basePricePerNight);
    const maxGuests = Number(body.maxGuests);
    const guests = Number(body.guests);
    const checkIn = typeof body.checkIn === 'string' ? body.checkIn.trim() : '';
    const checkOut = typeof body.checkOut === 'string' ? body.checkOut.trim() : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
    const specialRequests =
      typeof body.specialRequests === 'string' ? body.specialRequests.trim().slice(0, 500) : '';
    const seasonalRules = Array.isArray(body.seasonalRules)
      ? (body.seasonalRules as SeasonalRulePayload[])
      : [];

    if (!roomId || !/^[a-zA-Z0-9_\-]{3,64}$/.test(roomId)) {
      res.status(400).json({ valid: false, error: 'Invalid room selected.' });
      return;
    }
    if (!VALID_CATEGORIES.has(roomCategory)) {
      res.status(400).json({ valid: false, error: 'Invalid room category.' });
      return;
    }
    if (!Number.isFinite(basePricePerNight) || basePricePerNight < 500 || basePricePerNight > 500000) {
      res.status(400).json({ valid: false, error: 'Invalid room nightly rate.' });
      return;
    }
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 12) {
      res.status(400).json({ valid: false, error: 'Invalid room guest capacity.' });
      return;
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) {
      res.status(400).json({
        valid: false,
        error: `Selected room supports up to ${maxGuests} guests. Please adjust guests or choose a larger room.`,
      });
      return;
    }
    if (customerName.length < 2 || customerName.length > 100) {
      res.status(400).json({
        valid: false,
        error: 'Please enter your full name (2–100 characters).',
      });
      return;
    }
    if (!PHONE_PATTERN.test(customerPhone)) {
      res.status(400).json({
        valid: false,
        error: 'Please enter a valid mobile number (digits, spaces, + or -).',
      });
      return;
    }
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({
        valid: false,
        error: 'Please enter a valid 10–15 digit mobile number (e.g., 017XX-XXXXXX).',
      });
      return;
    }
    if (customerEmail && (!EMAIL_PATTERN.test(customerEmail) || customerEmail.length > 160)) {
      res.status(400).json({
        valid: false,
        error: 'Please enter a valid email address or leave it blank.',
      });
      return;
    }
    if (!DATE_PATTERN.test(checkIn) || !DATE_PATTERN.test(checkOut)) {
      res.status(400).json({
        valid: false,
        error: 'Please select valid check-in and check-out dates.',
      });
      return;
    }

    const todayBST = getServerDateBST();
    if (checkIn < todayBST) {
      res.status(400).json({
        valid: false,
        error: `Check-in date cannot be earlier than today (${todayBST}).`,
      });
      return;
    }
    if (checkOut <= checkIn) {
      res.status(400).json({
        valid: false,
        error: 'Check-out date must be at least one night after check-in.',
      });
      return;
    }

    const nightDates = computeNightDatesServer(checkIn, checkOut);
    if (nightDates.length < 1 || nightDates.length > 30) {
      res.status(400).json({
        valid: false,
        error: 'Bookings support 1 to 30 consecutive nights. Contact our desk for longer stays.',
      });
      return;
    }

    const pricing = calculateAuthoritativePricing(
      Math.round(basePricePerNight),
      roomCategory,
      nightDates,
      seasonalRules
    );

    const digest = crypto
      .createHmac('sha256', VALIDATION_SECRET)
      .update(`${claims.uid}|${roomId}|${checkIn}|${checkOut}|${pricing.totalAmount}|Pay at Hotel`)
      .digest('hex');

    res.json({
      valid: true,
      serverDateBST: todayBST,
      validated: {
        roomId,
        checkIn,
        checkOut,
        nightDates,
        nights: pricing.nights,
        guests,
        pricePerNight: pricing.effectiveNightlyRate,
        totalAmount: pricing.totalAmount,
        appliedSeasonName: pricing.appliedSeasonName,
        customerName,
        customerPhone,
        customerEmail,
        specialRequests,
        status: 'pending',
        paymentMethod: 'Pay at Hotel',
        paymentStatus: 'unpaid',
        amountReceived: 0,
        remainingBalance: pricing.totalAmount,
        validationDigest: digest,
      },
    });
  });

  /**
   * Server-side cancellation policy check:
   * - Pending bookings may always be cancelled by the customer.
   * - Confirmed bookings may be cancelled online at least 48 hours (2 days) prior to check-in.
   */
  app.post('/api/bookings/validate-cancellation', (req: Request, res: Response) => {
    const claims = decodeBearerClaims(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ allowed: false, error: 'Authentication required.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const status = typeof body.status === 'string' ? body.status : '';
    const checkIn = typeof body.checkIn === 'string' ? body.checkIn : '';

    if (!DATE_PATTERN.test(checkIn)) {
      res.status(400).json({ allowed: false, error: 'Invalid check-in date.' });
      return;
    }
    if (status === 'cancelled') {
      res.status(400).json({ allowed: false, error: 'This booking is already cancelled.' });
      return;
    }
    if (status === 'pending') {
      res.json({
        allowed: true,
        reason: 'Pending booking requests can be cancelled anytime before confirmation.',
      });
      return;
    }
    if (status === 'confirmed') {
      const todayBST = getServerDateBST();
      const todayDate = new Date(`${todayBST}T00:00:00Z`);
      const checkInDate = new Date(`${checkIn}T00:00:00Z`);
      const daysUntilCheckIn = Math.round(
        (checkInDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysUntilCheckIn >= 2) {
        res.json({
          allowed: true,
          reason: `Eligible for free cancellation under our 48-hour policy (${daysUntilCheckIn} days before check-in).`,
        });
        return;
      }
      res.status(200).json({
        allowed: false,
        error:
          'Confirmed bookings within 48 hours of check-in cannot be cancelled online per our Booking Policy. Please call or WhatsApp our Cox’s Bazar front desk directly.',
      });
      return;
    }

    res.status(400).json({ allowed: false, error: 'Invalid booking status.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RJ Ramada Resort server running on port ${PORT}`);
  });
}

void startServer();
