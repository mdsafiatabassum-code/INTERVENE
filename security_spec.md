# INTERVENE Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every path not explicitly matched under `/databases/{database}/documents` is unconditionally denied for both reads and writes.
2. **PII Isolation**: `/users/{userId}` stores email and displayName and is strictly readable (`get`) and writable (`create`, `update`, `delete`) only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). Global `list` on `/users` is forbidden.
3. **Master Gate Parent Existence**: Subcollections `/users/{userId}/incidents/{incidentId}` and `/users/{userId}/trustedContacts/{contactId}` cannot be created unless the parent `/users/{userId}` document already exists (`exists(...)`), preventing orphaned records.
4. **Strict Identity & Immutability**: Document fields `uid` / `userId` and `id` must match path wildcards and `request.auth.uid` on create, and remain immutable along with `createdAt` across all updates.
5. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
6. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), type checks, enum bounds, list size bounds (`<= 8` / `<= 6`), and explicit string `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write**: Creating `/users/alice` with `request.auth == null`.
2. **Unverified Email Spoof**: Creating `/users/alice` with `request.auth.uid == 'alice'` and `email_verified == false`.
3. **Cross-User PII Read**: Authenticated user `bob` calling `get` on `/users/alice`.
4. **User Directory Enumeration**: Authenticated user `bob` calling `list` on `/users`.
5. **Ghost Field Shadow Injection**: Creating `/users/alice` with `{ ..., role: 'admin', isVerified: true }`.
6. **Document ID Poisoning**: Creating `/users/alice/incidents/invalid$id..1234` with illegal characters or `> 128` chars.
7. **Orphaned Subcollection Write**: Creating `/users/alice/incidents/inc-1` before `/users/alice` exists.
8. **Foreign Owner Spoof**: User `bob` creating `/users/bob/incidents/inc-1` with `userId: 'alice'`.
9. **Client Timestamp Tampering**: Creating `/users/alice/incidents/inc-1` with backdated `createdAt` != `request.time`.
10. **Immutable Field Mutation**: Updating `createdAt` or `userId` on `/users/alice/incidents/inc-1`.
11. **Array Exhaustion Attack**: Creating an incident with `recommendedActions` having 25 items (`> 8`).
12. **Cross-User Incident List Scraping**: User `bob` calling `list` on `/users/alice/incidents`.
