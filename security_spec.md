# Pavilion Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Gate**: Every undefined path returns `PERMISSION_DENIED`.
2. **Venue Ownership Integrity**: A venue can only be created with `ownerId == request.auth.uid` by an email-verified user; `ownerId` and `createdAt` are immutable forever.
3. **PII Isolation (`inquiries` & `users`)**: Customer phone numbers and emails exist strictly inside `/inquiries/{inquiryId}` and are readable only by `customerId`, `ownerId`, or `isAdmin()`. `/venues` and `/availabilitySlots` contain zero customer PII.
4. **Relational Sync (Master Gate & Existence)**:
   - Creating a review in `/venues/{venueId}/reviews/{reviewId}` requires `exists(/venues/{venueId})` and `incoming().venueId == venueId`.
   - Creating an inquiry in `/inquiries/{inquiryId}` requires `exists(/venues/{venueId})` and `incoming().ownerId == parentVenue.ownerId`.
   - Creating an availability slot in `/availabilitySlots/{slotId}` requires `exists(/venues/{venueId})` and `parentVenue.ownerId == request.auth.uid || isAdmin()`.
5. **Terminal State Locking**: Once an inquiry reaches `'declined'` or `'cancelled'`, non-admin updates are blocked.
6. **Temporal Integrity**: `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
7. **Volumetric & Key Bounds**: All strings enforce `.size()` limits, all arrays enforce `.size() <= MAX` and index-0 type guards, and every create/update enforces strict `hasAll` / `hasOnly` / `affectedKeys().hasOnly()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Venue Create**: Adding `{ isFeatured: true }` to `/venues/v1`.
2. **Identity Spoofing on Venue Create**: Setting `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
3. **Role Escalation on User Profile**: Setting `role: "admin"` during `/users/{uid}` creation.
4. **Email Spoofing Admin Bypass**: Authenticating with admin email but `email_verified: false`.
5. **PII Blanket Read on Inquiries**: Authenticated non-owner reading another customer's `/inquiries/inq1`.
6. **Unscoped List Query Scraping**: Listing `/inquiries` without matching `customerId` or `ownerId`.
7. **Orphaned Inquiry Creation**: Creating an inquiry pointing to non-existent `venueId: "ghost_hall"`.
8. **Owner Mismatch on Inquiry**: Creating an inquiry for a real venue while setting `ownerId: "attacker_uid"`.
9. **Terminal State Re-opening**: Owner attempting to change a `'cancelled'` inquiry back to `'confirmed'`.
10. **Value Poisoning on Update**: Updating `status` on `/inquiries/inq1` to a boolean `true` or 2KB string.
11. **Path Variable ID Poisoning**: Creating `/venues/$$$invalid..id!!!` or a 300-character ID.
12. **Client Timestamp Forgery**: Setting `createdAt` to a backdated timestamp instead of `request.time`.
