# Atelier Decants — Firestore Security Specification

## 1. Data Invariants
1. **Operator-only catalog mutations**: Only a verified operator (`isAdmin()`) may create, update, or delete `/colognes/{cologneId}` or `/storeConfig/public`.
2. **Customer zero-login ordering**: Customers may create `/orders/{orderId}` without signing in, strictly constrained to `status == 'new'`, `operatorNote == ''`, `createdAt == request.time`, `updatedAt == request.time`, bounded sizes, and exact allowed keys.
3. **PII isolation on orders**: Orders contain customer name/phone/notes and may NEVER be read (`get` or `list`), updated, or deleted by non-admins.
4. **Immutable order audit fields**: Once an order is created, only `status`, `operatorNote`, and `updatedAt` (`== request.time`) may be updated by an admin.
5. **Email verification gate**: Bootstrapped admin email matching strictly requires `request.auth.token.email_verified == true`.
6. **Bounded payloads and valid IDs**: All document IDs on single-document operations must match `^[a-zA-Z0-9_\-]+$` (max 128 chars), and every string/list enforces strict size limits.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated cologne write**: Guest tries to create `/colognes/fake-1` -> DENIED.
2. **Non-admin authenticated cologne update**: Signed-in non-operator tries to lower price on `/colognes/sospiro-vibrato` -> DENIED.
3. **Email spoofing attack**: User with matching admin email but `email_verified: false` attempts to list `/orders` -> DENIED.
4. **Order PII snooping (get)**: Unauthenticated or non-admin user tries `get(/orders/order-1)` -> DENIED.
5. **Order PII snooping (list)**: Non-admin user runs `list(/orders)` -> DENIED.
6. **Order shadow field injection**: Customer creates `/orders/ord-1` with extra ghost field `isPaid: true` -> DENIED.
7. **Order state shortcutting on create**: Customer creates `/orders/ord-2` with `status: 'completed'` -> DENIED.
8. **Order operatorNote spoofing on create**: Customer creates `/orders/ord-3` with `operatorNote: 'Free bottle'` -> DENIED.
9. **Client timestamp spoofing**: Customer creates `/orders/ord-4` with backdated `createdAt` (`!= request.time`) -> DENIED.
10. **Order value poisoning / DoW**: Customer creates `/orders/ord-5` with 2,000-char `itemsSummary` or `totalDollars: -50` -> DENIED.
11. **ID poisoning**: Client attempts to create `/orders/../../admins/hacker` or 200-char doc ID -> DENIED.
12. **Admin privilege self-escalation**: Signed-in non-admin tries to write `/admins/{theirUid}` -> DENIED.
