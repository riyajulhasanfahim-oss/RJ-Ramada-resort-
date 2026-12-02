# RJ Ramada Resort — Firestore Security Specification

## 1. Data Invariants

1. **Master Ownership & Identity**:
   - Every `/bookings/{bookingId}` document belongs strictly to `userId == request.auth.uid` (verified email required).
   - Every `/users/{userId}` document is readable and writable only by `request.auth.uid == userId` or an admin.
   - No client can ever self-assign admin privileges or write into `/admins/{adminUid}`.
2. **Atomic Double-Booking Prevention**:
   - Every `/bookings/{bookingId}` creation MUST atomically create the corresponding `/roomLocks/{roomId}_{checkIn}` lock in the same transaction (`existsAfter` + `getAfter` bookingId & userId check).
   - Every `/roomLocks/{lockId}` document ID MUST equal `roomId + '_' + date` and MUST NOT already exist (`create` only; customers can never update or delete locks).
   - Every `/roomLocks/{lockId}` creation MUST atomically reference a newly created `/bookings/{bookingId}` document belonging to the same user (`existsAfter` + `getAfter`).
3. **Manual Payment & Pending-Status Integrity**:
   - Customers can ONLY create bookings with `status == 'pending'` and `paymentStatus in ['unpaid', 'pending_verification']`.
   - Customers can NEVER set `status == 'confirmed'` or `paymentStatus == 'paid'`.
   - Once a booking reaches `'confirmed'` or `'cancelled'`, customer updates are permanently locked (Terminal State Locking).
   - When submitting manual payment details on an existing `'pending'` booking, customers may ONLY modify `paymentMethod`, `paymentSenderNumber`, `paymentTransactionId`, `paymentAmount`, `paymentNote`, `paymentStatus` (forced to `'pending_verification'`), and `updatedAt` (`== request.time`).
4. **Pricing & Temporal Integrity**:
   - `totalAmount` MUST strictly equal `pricePerNight * nights`, with `1 <= nights <= 30` and `checkOut > checkIn`.
   - When `/rooms/{roomId}` exists in Firestore, `pricePerNight` MUST match the authoritative room tariff.
   - `createdAt` on create and `updatedAt` on create/update MUST strictly equal `request.time`; `createdAt` is immutable on update.
5. **PII Isolation & Zero Scraping**:
   - `/bookings` `allow list` strictly requires `isAdmin() || resource.data.userId == request.auth.uid`.
   - `/bookingLookups` strictly enforces `allow list: if false;` and requires a 64-char SHA-256 hex `lookupKey` derived from `bookingId + phone`, exposing only non-sensitive booking status fields.
   - `/roomLocks` contains zero PII (only `roomId`, `date`, `bookingId`, `userId`, `status`, `createdAt`).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Action | Expected Result |
|---|---------------|-------------|----------------------------|-----------------|
| 1 | **Self-Approval Escalation** | `/bookings/RJR-100001` (create) | `{ status: "confirmed", paymentStatus: "paid", ... }` as customer | `PERMISSION_DENIED` |
| 2 | **Unverified Payment Paid Spoof** | `/bookings/RJR-100001` (update) | `{ paymentStatus: "paid", updatedAt: request.time }` as owner | `PERMISSION_DENIED` |
| 3 | **Shadow / Ghost Field Injection** | `/bookings/RJR-100001` (create) | Valid booking + `{ isVerified: true, discountOverride: 100 }` | `PERMISSION_DENIED` |
| 4 | **Identity Spoofing** | `/bookings/RJR-100002` (create) | `{ userId: "victim_uid_999", ... }` as `attacker_uid` | `PERMISSION_DENIED` |
| 5 | **Orphaned Booking Without Lock** | `/bookings/RJR-100003` (create) | Creates booking without creating `/roomLocks/{roomId}_{checkIn}` in same transaction | `PERMISSION_DENIED` |
| 6 | **Double-Book Lock Overwrite** | `/roomLocks/room-standard_2026-12-10` (update/delete) | Customer attempts to overwrite or delete an existing date lock | `PERMISSION_DENIED` |
| 7 | **Price Tampering** | `/bookings/RJR-100004` (create) | `{ pricePerNight: 2500, nights: 3, totalAmount: 100 }` | `PERMISSION_DENIED` |
| 8 | **Terminal State Mutation** | `/bookings/RJR-100005` (update) | Owner tries to update payment details on a booking already `status: "confirmed"` | `PERMISSION_DENIED` |
| 9 | **PII Cross-User Read** | `/bookings/RJR-100001` (get) | Authenticated user B tries to `get` user A's booking document | `PERMISSION_DENIED` |
| 10 | **Lookup Collection Scraping** | `/bookingLookups` (list) | Any user attempts `getDocs(collection(db, 'bookingLookups'))` | `PERMISSION_DENIED` |
| 11 | **ID Poisoning / Size Exhaustion** | `/bookings/AAA...200chars` (create) | Oversized document ID or 5KB string inside `customerName` | `PERMISSION_DENIED` |
| 12 | **Admin Privilege Escalation & Email Spoof** | `/admins/attacker_uid` (create) or unverified email token | Non-admin writes `/admins` OR token has admin email with `email_verified: false` | `PERMISSION_DENIED` |
