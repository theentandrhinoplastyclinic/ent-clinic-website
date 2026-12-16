# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Verified Admin Only Writes**: Public visitors may read `clinic_config/main`, `clinic_media/portrait`, `gallery_items` where `isPublic == true`, and `test/connection`, while all writes (`create`, `update`, `delete`) require `request.auth != null`, `request.auth.token.email_verified == true`, and verified admin identity (`the.ent.and.rhinoplasty.clinic@gmail.com` or `/admins/{uid}`).
2. **Strict Document Shape & No Shadow Fields**: Every document in `clinic_config`, `clinic_media`, `gallery_items`, and `admins` must pass strict `keys().hasAll(...)` and `keys().hasOnly(...)` schema validation on create and `affectedKeys().hasOnly(...)` on update.
3. **Immutable Audit & Ownership Fields**: `createdAt` and `authorId` (on gallery items) are immutable after creation; timestamps (`createdAt`, `updatedAt`) must equal `request.time` server time.
4. **Volumetric Bounds (Anti-DoS / Anti-1MB-Overflow)**: Every string and array is strictly bounded by `.size()` matching `firebase-blueprint.json` (`imageUrl <= 850000` for portrait, `<= 450000` for gallery photo, `<= 350000` for before/after pairs).
5. **Path Hardening**: All document IDs are validated with `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) and singleton paths (`main`, `portrait`, `connection`) are pinned explicitly.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Config Overwrite** (`clinic_config/main`): `{ "heroTitle": "Hacked Clinic" }` with `auth == null`.
2. **Unverified Admin Email Spoof** (`clinic_media/portrait`): Valid payload with `auth.token.email == "the.ent.and.rhinoplasty.clinic@gmail.com"` and `auth.token.email_verified == false`.
3. **Shadow / Ghost Field Injection** (`clinic_config/main`): Valid payload plus `{ "isSuperAdmin": true }`.
4. **Identity Spoofing on Gallery Create** (`gallery_items/gal-999`): `{ "id": "gal-999", "authorId": "other-uid", ... }` where `authorId != request.auth.uid`.
5. **Forged Client Timestamp** (`clinic_media/portrait`): `{ "imageUrl": "...", "createdAt": "2020-01-01T00:00:00Z", "updatedAt": "2020-01-01T00:00:00Z" }` (`!= request.time`).
6. **Immutable `createdAt` Mutation** (`clinic_config/main`): Update attempting to modify `createdAt` to `request.time`.
7. **Immutable `authorId` Hijack** (`gallery_items/photo-1`): Update attempting to change `authorId` to a different UID.
8. **1.5KB Poisoned Document ID** (`gallery_items/<1500 chars>`): Violates `isValidId()` length and character constraints.
9. **Oversized Portrait Blob (> 850KB)** (`clinic_media/portrait`): `{ "imageUrl": "data:image/webp;base64,..." }` exceeding 850,000 bytes.
10. **Invalid Gallery Kind Enum** (`gallery_items/item-1`): `{ "kind": "arbitrary-html-script", ... }`.
11. **Self-Assigned Admin Escalation** (`admins/attacker-uid`): Non-admin verified user attempting `create` on `/admins/attacker-uid` with `{ "role": "admin" }`.
12. **Unscoped List Query Scraping** (`gallery_items`): Client issuing `getDocs(collection(db, 'gallery_items'))` without `where('isPublic', '==', true)`.
