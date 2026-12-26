# Security Specification — RelayDesk

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections is strictly private to `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. `scheduledMessages` accepts exactly one `recipientPhone` string matching `^\+?[0-9]{7,15}$` — bulk recipient arrays and shadow keys are rejected.
3. Once a `scheduledMessages` document transitions to a terminal state (`sent`, `failed`, `cancelled`), subsequent updates are blocked.
4. `ownerId` and `createdAt` are immutable after creation, and `createdAt`/`updatedAt` must match server `request.time`.
5. `autoForwards` enforces valid WhatsApp JID format (`@s.whatsapp.net` or `@g.us`) for both source and target.
6. Every single-document ID path segment is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size <= 128`).

## Dirty Dozen Adversarial Payloads (all must fail with PERMISSION_DENIED)
1. Cross-tenant read on `/users/{otherUid}/scheduledMessages/{id}`
2. Unverified email write on `/users/{uid}/autoReplies/{id}` (`email_verified: false`)
3. Shadow field injection (`isAdmin: true`) on `/users/{uid}` create
4. Owner spoofing (`ownerId: otherUid`) on `/users/{uid}/autoReplies/{id}` create
5. Bulk array injection (`recipients: ["+15551112222", "+15553334444"]`) on `scheduledMessages`
6. Invalid phone format (`recipientPhone: "all-contacts"`) on `scheduledMessages`
7. Client-forged timestamp (`createdAt: "2020-01-01T00:00:00Z"`) on `autoReplies` create
8. Mutating `ownerId` during `autoForwards` update
9. Re-opening a terminal scheduled message (`status: "sent"` -> `status: "pending"`)
10. Oversized message body (`message` length > 1500) on `scheduledMessages`
11. Malformed JID (`sourceJid: "http://evil.example"`) on `autoForwards`
12. Poisoned document ID (`messageId` length > 128 or containing spaces/slashes)
