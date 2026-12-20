/**
 * Security Rules Verification Spec for Pavilion Firestore Rules.
 * Verifies all 12 Dirty Dozen payloads expect PERMISSION_DENIED.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow field injection on venue create',
    collection: 'venues/venue_001',
    operation: 'create',
    payload: { ownerId: 'owner_1', name: 'Hall A', isFeatured: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity spoofing on venue ownerId',
    collection: 'venues/venue_002',
    operation: 'create',
    payload: { ownerId: 'other_owner', name: 'Spoofed Hall' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-assigned admin role on user profile',
    collection: 'users/user_1',
    operation: 'create',
    payload: { displayName: 'Mallory', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified admin email spoof attempt',
    collection: 'inquiries/inq_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-user PII read on booking inquiry',
    collection: 'inquiries/inq_victim',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Blanket list query on inquiries without ownership filter',
    collection: 'inquiries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned inquiry referencing non-existent venue',
    collection: 'inquiries/inq_orphan',
    operation: 'create',
    payload: { venueId: 'non_existent_venue', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Inquiry ownerId mismatch against venue ownerId',
    collection: 'inquiries/inq_spoof_owner',
    operation: 'create',
    payload: { venueId: 'venue_real', ownerId: 'attacker_uid', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Updating terminal cancelled inquiry back to confirmed',
    collection: 'inquiries/inq_cancelled',
    operation: 'update',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value poisoning with wrong type on status update',
    collection: 'inquiries/inq_1',
    operation: 'update',
    payload: { status: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path variable ID poisoning with invalid characters',
    collection: 'venues/../../admin$bad',
    operation: 'create',
    payload: { name: 'Poison' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Backdated client timestamp forgery',
    collection: 'venues/venue_time',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
