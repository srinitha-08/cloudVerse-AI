# CloudVerse AI Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Student Ownership**: Every document under `/users/{userId}` and its subcollections (`lessonProgress`, `completedLessons`, `quizResults`, `bookmarks`, `progress`) belongs exclusively to `userId` (`request.auth.uid == userId`).
2. **PII Isolation**: Student email addresses exist only in `/users/{userId}` and are strictly readable only by the owner (`isOwner(userId)`). No blanket `isSignedIn()` reads are permitted on user documents.
3. **Master Gate Relational Sync**: Every subcollection write verifies the parent `/users/{userId}` profile document exists and belongs to `request.auth.uid`.
4. **Immutable Ownership & Timestamps**: `uid` / `ownerId` and `createdAt` can never be mutated on update. All `createdAt` / `updatedAt` fields must equal `request.time`.
5. **Bounded Values & Anti-Shadow-Fields**: Every string, number, map, and list has explicit type and size constraints. Both `hasAll()` + `hasOnly()` on create and `affectedKeys().hasOnly()` on update prevent ghost/shadow fields (e.g., `role`, `isAdmin`).
6. **Course Catalog Protection**: `/courses/{courseId}` and `/courses/{courseId}/lessons/{lessonId}` are readable by authenticated students (`isSignedIn()`) and writable only by admins present in `/admins/{uid}`.
7. **Admin Privilege Protection**: `/admins/{userId}` cannot be written from client SDKs; only the owner can check their own marker doc.
8. **Verification Gate**: All client writes require `request.auth.token.email_verified == true` (automatically `true` for Google Sign-In and after clicking the email verification link for Email/Password accounts).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user profile read**: User `bob` calls `get(/users/alice)`.
2. **Cross-user profile update**: User `bob` calls `update(/users/alice, { displayName: "Hacked" })`.
3. **Shadow field privilege escalation**: User `alice` creates `/users/alice` with extra field `isAdmin: true` or `role: "admin"`.
4. **UID spoofing on create**: User `alice` creates `/users/bob/completedLessons/c1-computer` with `ownerId: "bob"`.
5. **Immutable field mutation**: User `alice` updates `/users/alice` changing `uid` or `createdAt`.
6. **Unverified email write**: User with `email_verified: false` attempts `set(/users/alice, ...)`.
7. **Fake client timestamp**: User `alice` creates `/users/alice/quizResults/c1-computer` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Out-of-bounds quiz score**: User `alice` writes `quizResults/c1-computer` with `scorePct: 999`.
9. **ID poisoning**: User `alice` writes `/users/alice/bookmarks/<200-char-invalid-id$!>`.
10. **Oversized reflection payload**: User `alice` writes `lessonProgress/c1-computer` with a 10,000-character `reflectionNote`.
11. **Student tampering with course catalog**: Non-admin user `alice` calls `set(/courses/course-1, ...)`.
12. **Self-promotion to admin**: User `alice` calls `set(/admins/alice, { uid: "alice", grantedAt: request.time })`.
