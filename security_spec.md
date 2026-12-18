# PERCEVA Firestore Security Specification

## 1. Data Invariants
- All user records live under `/users/{userId}` and are strictly private to the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- No collection permits blanket reads (`isSignedIn()` alone) or cross-user listing.
- Every document carries `userId` equal to both the path wildcard and `request.auth.uid`, immutable after creation.
- Timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`.
- All strings and IDs have strict character and length ceilings mirroring `firebase-blueprint.json`.
- Raw camera images are never stored in Firestore documents.

## 2. Dirty Dozen Adversarial Payloads (Must All Be Denied)
1. **Cross-user profile read**: User B attempts `get /users/userA`.
2. **Unverified email write**: Token with `email_verified: false` attempts `create /users/userA`.
3. **UID spoofing on memory**: User A creates `/users/userA/memories/mem1` with `userId: "userB"`.
4. **Shadow field injection**: User A adds `isAdmin: true` on `create /users/userA`.
5. **Client timestamp forgery**: User A sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **ID poisoning**: User A creates `/users/userA/memories/` with a 1500-char ID containing spaces/symbols.
7. **Oversized summary DoW**: User A creates `/users/userA/history/h1` with a 50KB `summary` string.
8. **Immutable field mutation**: User A updates `createdAt` or `userId` on an existing `MemoryItem`.
9. **Type poisoning on update**: User A updates `speechRate` on `/users/userA` to `"fast"` or `99`.
10. **Invalid phone injection**: User A creates `/users/userA/contacts/c1` with `phone: "javascript:alert(1)"`.
11. **Unscoped collection list**: Unauthenticated client or User B runs `list /users/userA/contacts`.
12. **Ghost field on update**: User A updates `/users/userA/memories/mem1` injecting `role: "owner"`.
