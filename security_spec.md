# Security Specification — AI/ML Mastery Journey

## 1. Data Invariants
1. **Strict Single-Tenant Ownership**: Every document under `/users/{userId}` and its 10 subcollections belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`.
2. **Master Gate**: Every single-document operation (`get`, `create`, `update`, `delete`) on any subcollection requires the parent `/users/{userId}` document to exist via `exists()`.
3. **Zero PII Exposure**: Listing `/users` is globally denied (`allow list: if false`). Reading `/users/{userId}` is strictly limited to `isVerifiedOwner(userId)`.
4. **Immutable Ownership & Timestamps**: `id`, `uid`, and `createdAt` can never be mutated on `update`. All `createdAt` (on create) and `updatedAt` (on create & update) must equal `request.time`.
5. **Relational Integrity**: `recordAttachments` verify the referenced `learningRecords/{recordId}` exists on create; `roadmapTopics` verify the referenced `roadmapStages/{stageId}` exists on create.
6. **Bounded Payloads**: Every string enforces explicit `.size()` limits; `resourceUrls` array is strictly capped at 20 entries; `recordAttachments` caps `fileSize <= 524288` and `contentBase64.size() <= 750000`.
7. **Secure List Queries**: Every subcollection `allow list` validates `isVerifiedOwner(userId) && resource.data.uid == request.auth.uid` with zero `get()`/`exists()` calls.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **Unauthenticated Read**: `GET /users/u1/learningRecords/rec1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Read (PII Leak)**: User `u2` attempting `GET /users/u1` -> `PERMISSION_DENIED`.
3. **User Collection Scraping**: User `u1` attempting `LIST /users` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user `u1` with `email_verified: false` creating `/users/u1` -> `PERMISSION_DENIED`.
5. **Identity Spoofing**: User `u1` creating `/users/u1/learningRecords/r1` with `uid: "u2"` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: User `u1` updating `/users/u1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Immortal Field Mutation**: User `u1` updating `/users/u1/learningRecords/r1` changing `createdAt` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: User `u1` creating `/users/u1/projects/p1` with client-supplied `createdAt` != `request.time` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: User `u1` creating `/users/u1/categories/../../evil` or a 200-char ID -> `PERMISSION_DENIED`.
10. **Orphan Attachment Write**: User `u1` creating `/users/u1/recordAttachments/a1` pointing to nonexistent `recordId` -> `PERMISSION_DENIED`.
11. **Value Poisoning (Enum Bypass)**: User `u1` updating `/users/u1/roadmapTopics/t1` with `status: "Hacked"` -> `PERMISSION_DENIED`.
12. **Denial-of-Wallet Oversized Array/String**: User `u1` creating `learningRecords/r2` with 25 `resourceUrls` or 50,000-char `title` -> `PERMISSION_DENIED`.
