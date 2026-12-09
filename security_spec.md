# Firestore Security Specification

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId`.
2. Listing `/users` is strictly prohibited to prevent PII (`email`, `name`) enumeration.
3. On profile creation, `uid` must equal `request.auth.uid`, `provider` must be `"password"` or `"google"`, and `createdAt == request.time && updatedAt == request.time`.
4. On profile update, `uid`, `provider`, and `createdAt` are immutable; only `name`, `email`, and `updatedAt` (`== request.time`) may be modified.
5. A chat message at `/users/{userId}/messages/{messageId}` requires the parent `/users/{userId}` document to exist, `uid == request.auth.uid`, `role` in `["user", "assistant"]`, `text` bounded to `1..4000` characters, and `createdAt == request.time`.
6. Messages are immutable once created (`allow update: if false;`), and list queries are strictly restricted to `resource.data.uid == request.auth.uid`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read of `/users/userA` -> `PERMISSION_DENIED`.
2. Authenticated `userB` attempting `get` on `/users/userA` -> `PERMISSION_DENIED`.
3. Authenticated `userB` attempting `list` on `/users` -> `PERMISSION_DENIED`.
4. Authenticated `userA` creating `/users/userA` with `uid: "userB"` (identity spoofing) -> `PERMISSION_DENIED`.
5. Authenticated `userA` creating `/users/userA` with shadow field `isAdmin: true` -> `PERMISSION_DENIED`.
6. Authenticated `userA` creating `/users/userA` with forged `createdAt` timestamp -> `PERMISSION_DENIED`.
7. Authenticated `userA` updating `/users/userA` to change `uid` or `provider` -> `PERMISSION_DENIED`.
8. Authenticated `userA` updating `/users/userA` with `name` > 60 chars -> `PERMISSION_DENIED`.
9. Authenticated `userA` creating `/users/userA/messages/bad..id` (invalid path ID) -> `PERMISSION_DENIED`.
10. Authenticated `userB` listing `/users/userA/messages` -> `PERMISSION_DENIED`.
11. Authenticated `userA` creating a message with `text` > 4000 chars -> `PERMISSION_DENIED`.
12. Authenticated `userA` attempting `update` on `/users/userA/messages/msg1` -> `PERMISSION_DENIED`.
