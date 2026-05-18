# Security Specification for ReliefLink

## Data Invariants
1. A request must have a valid `driverId` that matches the authenticated user who created it.
2. A mechanic can only accept a request if its current status is `pending`.
3. Only the assigned mechanic or the driver who created the request can exchange messages.
4. Timestamps (`createdAt`, `updatedAt`) must be strictly validated against `request.time`.
5. A user's `role` is immutable after creation to prevent privilege escalation.

## The Dirty Dozen Payloads
1. **Identity Theft**: Creating a request with a `driverId` that isn't mine.
2. **Role Hijacking**: Updating my user profile to change `role` from 'driver' to 'mechanic' or bypass KYC.
3. **Ghost Field Injection**: Adding `isVerified: true` to a request.
4. **Stolen Acceptance**: A mechanic accepting a request that's already `accepted` by someone else.
5. **Eavesdropping**: Reading messages from a request I'm not part of.
6. **Time Travel**: Setting a `createdAt` in the past or future.
7. **Junk IDs**: Using a 1MB string as a `requestId` to exhaust resources.
8. **Blind Deletion**: Deleting a request as a random user.
9. **Status Jumping**: Moving a request from `pending` directly to `completed` without `accepted`.
10. **Coordinate Poisoning**: Setting non-numeric GPS coordinates.
11. **Metadata Spam**: Adding 100 extra keys to the `User` object.
12. **Double Assignment**: Two mechanics trying to accept the same request simultaneously (relies on atomic check).

## Implementation Strategy
- Use `isValidId()` for all path variables.
- Use `isValidUser()` and `isValidRequest()` helpers.
- Implement action-based update gates for `accept`, `complete`, `arrive`, etc.
