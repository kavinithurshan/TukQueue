# TukQueue Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: Unmatched Firestore paths deny all reads and writes.
2. **RBAC Isolation**: Users cannot self-assign `admin` or `operator` roles. Only existing admins (or the verified bootstrap admin email `prabakarankavinithurshan@gmail.com`) can manage `/admins`, stands, driver registrations, and dispute resolutions.
3. **PII Isolation**: User emails, phones, and addresses are excluded from shared stand/driver queue listings.
4. **Immutable Identity & Timestamps**: `ownerUid`, `standId`, `driverId`, `createdByUid`, `submittedByUid`, and `createdAt` cannot be modified after creation. Server time (`request.time`) is enforced on `createdAt` and `updatedAt`.
5. **Terminal State Locking**: Once a `RideAllocation` reaches `completed` or `cancelled`, a `RideExchange` reaches `approved` or `rejected`, or a `Complaint` reaches `resolved` or `dismissed`, non-admins cannot reopen or mutate it.
6. **Strict Validation Blueprints**: Every `create` and `update` calls an `isValid[Entity]` helper enforcing exact allowed keys, types, enums, ID regex (`^[a-zA-Z0-9_\-]+$`), and string length limits.
7. **List Query Enforcement**: Every `allow list` verifies caller identity (`isAdmin()` or ownership / stand membership) against `resource.data`.
8. **Duplicate Allocation Guard**: Every ride allocation requires an `idempotencyKey` and atomic state validation.

## 2. The "Dirty Dozen" Rejected Payloads
1. **Self-Admin Promotion**: `PUT /users/{uid}` setting `role: "admin"` by non-admin.
2. **Shadow Ghost Field**: `POST /stands/{standId}/drivers/{id}` with extra field `isVerified: true`.
3. **Spoofed Unverified Email**: Request claiming admin email with `email_verified: false`.
4. **ID Poisoning**: Document ID > 128 chars or containing special chars (`../bad$id`).
5. **Cross-Owner Read on Private User Doc**: User B reading `/users/{userA}`.
6. **Mutable Ride Outcome**: Driver updating a `completed` ride back to `in_progress`.
7. **Client-Forged Timestamp**: Creating a complaint with `createdAt: "2020-01-01T00:00:00Z"`.
8. **Oversized Description DoS**: Complaint description exceeding 1000 characters.
9. **Unauthorized Stand Creation**: Non-admin creating `/stands/evil-stand`.
10. **Exchange Hijacking**: Driver editing `fromDriverId` or `toDriverId` on an existing exchange.
11. **Audit Log Deletion/Tampering**: Deleting or updating an entry in `/stands/{standId}/auditLogs/{logId}`.
12. **Blanket Unscoped List**: Querying `/users` without being an admin.
