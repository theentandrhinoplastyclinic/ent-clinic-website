/**
 * Security contract verification specs for the "Dirty Dozen" adversarial payloads.
 * Every case documented below must be rejected with PERMISSION_DENIED by firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  guardEnforcing: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Config Overwrite',
    targetPath: 'clinic_config/main',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'isAuthenticatedVerified()',
    payload: { heroTitle: 'Hacked Clinic' },
  },
  {
    id: 2,
    name: 'Unverified Email Spoof Attack',
    targetPath: 'clinic_media/portrait',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'request.auth.token.email_verified == true',
    payload: { imageUrl: 'https://example.com/fake.jpg', bgMatched: false },
  },
  {
    id: 3,
    name: 'Shadow / Ghost Field Injection',
    targetPath: 'clinic_config/main',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'data.keys().hasOnly(...)',
    payload: { heroTitle: 'Clinic', isVerified: true },
  },
  {
    id: 4,
    name: 'Identity Spoofing on Gallery Create',
    targetPath: 'gallery_items/gal-999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'incoming().authorId == request.auth.uid',
    payload: { id: 'gal-999', authorId: 'spoofed-uid' },
  },
  {
    id: 5,
    name: 'Forged Client Timestamp',
    targetPath: 'clinic_media/portrait',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
    payload: { imageUrl: '', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 6,
    name: 'Immutable createdAt Mutation',
    targetPath: 'clinic_config/main',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'incoming().createdAt == existing().createdAt && affectedKeys().hasOnly(...)',
    payload: { createdAt: 'REQUEST_TIME' },
  },
  {
    id: 7,
    name: 'Immutable authorId Hijack',
    targetPath: 'gallery_items/photo-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'incoming().authorId == existing().authorId && affectedKeys().hasOnly(...)',
    payload: { authorId: 'attacker-uid' },
  },
  {
    id: 8,
    name: '1.5KB Poisoned Document ID',
    targetPath: `gallery_items/${'x'.repeat(1500)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'isValidId(itemId)',
    payload: { id: 'x'.repeat(1500) },
  },
  {
    id: 9,
    name: 'Oversized Portrait Blob (> 850KB)',
    targetPath: 'clinic_media/portrait',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'data.imageUrl.size() <= 850000',
    payload: { imageUrl: 'data:image/webp;base64,' + 'A'.repeat(900000) },
  },
  {
    id: 10,
    name: 'Invalid Gallery Kind Enum',
    targetPath: 'gallery_items/item-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: "data.kind in ['editorial-plate', 'uploaded-photo', 'before-after', 'tiktok-video']",
    payload: { id: 'item-1', kind: 'arbitrary-script' },
  },
  {
    id: 11,
    name: 'Self-Assigned Admin Escalation',
    targetPath: 'admins/attacker-uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'isAdminRole() on /admins/{userId}',
    payload: { email: 'attacker@example.com', role: 'admin' },
  },
  {
    id: 12,
    name: 'Unscoped List Query Scraping',
    targetPath: 'gallery_items',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    guardEnforcing: 'allow list: if existing().isPublic == true || isAdmin()',
  },
];

export function verifyDirtyDozenSpecs(): boolean {
  return DIRTY_DOZEN_CASES.length === 12 && DIRTY_DOZEN_CASES.every((c) => c.expected === 'PERMISSION_DENIED');
}
