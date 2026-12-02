/**
 * RJ Ramada Resort — Dirty Dozen Firestore Security Rules Verification Spec
 *
 * Documents all 12 adversarial payloads from security_spec.md and maps each
 * payload directly to the enforcing rule guard in firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  actor: 'unauthenticated' | 'customer_owner' | 'customer_other' | 'spoofed_unverified_admin';
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Approval Escalation on Booking Create',
    operation: 'create',
    path: '/bookings/RJR-100001',
    actor: 'customer_owner',
    payload: { status: 'confirmed', paymentStatus: 'paid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "incoming().status == 'pending' && incoming().paymentStatus in ['unpaid', 'pending_verification']",
  },
  {
    id: 2,
    name: 'Unverified Payment Paid Spoof on Update',
    operation: 'update',
    path: '/bookings/RJR-100001',
    actor: 'customer_owner',
    payload: { paymentStatus: 'paid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "incoming().paymentStatus == 'pending_verification' && incoming().status == 'pending'",
  },
  {
    id: 3,
    name: 'Shadow / Ghost Field Injection',
    operation: 'create',
    path: '/bookings/RJR-100001',
    actor: 'customer_owner',
    payload: { isVerified: true, discountOverride: 100 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidBooking(incoming()) -> data.keys().hasOnly([...])',
  },
  {
    id: 4,
    name: 'Identity Spoofing via userId mismatch',
    operation: 'create',
    path: '/bookings/RJR-100002',
    actor: 'customer_other',
    payload: { userId: 'victim_uid_999' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().userId == request.auth.uid',
  },
  {
    id: 5,
    name: 'Orphaned Booking Without Atomic RoomLock',
    operation: 'create',
    path: '/bookings/RJR-100003',
    actor: 'customer_owner',
    payload: { roomId: 'room-standard', checkIn: '2026-12-10' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "existsAfter(/databases/$(database)/documents/roomLocks/$(incoming().roomId + '_' + incoming().checkIn))",
  },
  {
    id: 6,
    name: 'Double-Book Lock Overwrite or Delete',
    operation: 'update',
    path: '/roomLocks/room-standard_2026-12-10',
    actor: 'customer_owner',
    payload: { bookingId: 'RJR-999999' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'roomLocks allow update, delete: if isAdmin()',
  },
  {
    id: 7,
    name: 'Total Price Tampering',
    operation: 'create',
    path: '/bookings/RJR-100004',
    actor: 'customer_owner',
    payload: { pricePerNight: 2500, nights: 3, totalAmount: 100 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.totalAmount == data.pricePerNight * data.nights',
  },
  {
    id: 8,
    name: 'Terminal State Mutation After Confirmation',
    operation: 'update',
    path: '/bookings/RJR-100005',
    actor: 'customer_owner',
    payload: { paymentTransactionId: 'TXN-TAMPER' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "existing().status == 'pending' (terminal state locking)",
  },
  {
    id: 9,
    name: 'Cross-User PII Read on Bookings',
    operation: 'get',
    path: '/bookings/RJR-100001',
    actor: 'customer_other',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin() || existing().userId == request.auth.uid',
  },
  {
    id: 10,
    name: 'BookingLookup Collection Enumeration',
    operation: 'list',
    path: '/bookingLookups',
    actor: 'unauthenticated',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'bookingLookups allow list: if false',
  },
  {
    id: 11,
    name: 'Path ID Poisoning and Oversized String',
    operation: 'create',
    path: '/bookings/INVALID_HUGE_ID_EXCEEDING_PATTERN',
    actor: 'customer_owner',
    payload: { customerName: 'X'.repeat(5000) },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidBookingId(bookingId) && data.customerName.size() <= 100',
  },
  {
    id: 12,
    name: 'Unverified Email Admin Spoofing',
    operation: 'update',
    path: '/bookings/RJR-100001',
    actor: 'spoofed_unverified_admin',
    payload: { status: 'confirmed', paymentStatus: 'paid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.token.email_verified == true inside isAdmin()',
  },
];
