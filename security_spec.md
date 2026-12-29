# SEEKHO AI — Firestore Security Specification

## 1. Data Invariants

1. **Enrollment Ownership & PII Isolation**: An enrollment document at `/enrollments/{userId}` may only be read, created, updated, or deleted by the authenticated, email-verified user whose UID matches `{userId}` (`request.auth.uid == userId`). No blanket `list` is allowed on `/enrollments`.
2. **Single Flagship Course Binding**: Every enrollment must have `courseId == 'applied-ai-engineering'` and `totalLessons == 12`, both immutable after creation.
3. **Master Gate Subcollections**: Every document inside `lessonProgress`, `notes`, and `studyLogs` under `/enrollments/{userId}` requires the parent `/enrollments/{userId}` document to exist and belong to `request.auth.uid`.
4. **Immutable Ownership & Temporal Integrity**: `userId`, `enrolledAt` / `createdAt`, `courseId`, `totalLessons`, `lessonId`, `moduleId`, `durationSeconds`, and `dateKey` cannot change on update. `enrolledAt`, `createdAt`, and `updatedAt` must strictly equal `request.time`.
5. **Action-Based Updates & Strict Keys**: Every `create` verifies exact required and allowed keys (`hasAll` + `hasOnly`). Every `update` validates the entity schema and restricts mutated keys with `affectedKeys().hasOnly(...)`.
6. **Query Enforcement**: Every `allow list` checks both `isOwner(userId)` and `resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)

1. **Cross-user enrollment read/write**: User B calls `get/create/update` on `/enrollments/userA`.
2. **Unverified email write**: User A with `email_verified: false` attempts to create `/enrollments/userA`.
3. **Shadow field injection on enrollment**: Valid enrollment payload plus extra field `isAdmin: true`.
4. **Role/course tampering**: Creating enrollment with `courseId: "hacked-course"` or `totalLessons: 1`.
5. **Client-forged timestamp**: Creating enrollment with `enrolledAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **Identity spoofing**: Creating note at `/enrollments/userA/notes/n1` with `userId: "userB"`.
7. **Orphaned subcollection write**: Writing `/enrollments/userA/lessonProgress/intro-ai` before `/enrollments/userA` exists.
8. **ID poisoning**: Document ID longer than 128 chars or containing invalid characters (`../../admin`).
9. **Value poisoning on progress**: Updating `watchSeconds` to `-50` or `999999`, or `completed: "yes"` (string instead of bool).
10. **Immutable field mutation**: Updating a lesson note to change its `lessonId` or `createdAt`.
11. **Oversized note payload**: Creating a note whose `content` exceeds 1000 characters.
12. **Blanket enrollment listing**: Authenticated user attempts `getDocs(collection(db, 'enrollments'))`.
