# Security Spec — Hormozgan Live Traffic & Accident Reports

## Data Invariants
1. A `traffic_reports/{reportId}` document may only be created by an authenticated, email-verified user (`request.auth.uid`) with `reporterId == request.auth.uid`, `status == 'active'`, `visibility == 'public'`, `confirmations == 1`, valid Hormozgan WGS84 coordinates (`lat` in `[25.0, 28.6]`, `lon` in `[52.5, 59.5]`), and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
2. No PII (`email`, `phone`, `address`) is stored in `traffic_reports`.
3. `list` queries on `traffic_reports` strictly enforce `resource.data.visibility == 'public' && resource.data.status == 'active'` (or `resource.data.reporterId == request.auth.uid`).
4. `status: 'resolved'` is terminal for non-admin updates.
5. Community confirmation increments `confirmations` by exactly `+1` atomically alongside creation of `traffic_reports/{reportId}/confirmations/{request.auth.uid}` (`existsAfter`).
6. Confirmations cannot be forged for another UID (`userId == request.auth.uid`).
7. Extra/shadow keys are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## Dirty Dozen Payloads (All must yield PERMISSION_DENIED)
1. Unauthenticated create to `/traffic_reports/rep_1`.
2. Identity spoofing: `reporterId: "other-user-uid"` while authenticated as `alice`.
3. Ghost/shadow field: adding `isVerified: true` or `email: "a@b.com"`.
4. Out-of-bounds coordinates: `lat: 99.0, lon: 56.2`.
5. Poisoned ID: `/traffic_reports/bad$id!with*symbols`.
6. Client-forged timestamp: `createdAt: "2020-01-01T00:00:00Z"`.
7. Initial spam confirmations: `confirmations: 999` on create.
8. Non-owner resolving report: `bob` updating `status: "resolved"` on `alice`'s report.
9. Terminal state bypass: updating a report whose existing `status == "resolved"`.
10. Duplicate/non-atomic confirmation: incrementing `confirmations` without creating `/confirmations/{uid}` in the same batch.
11. Multi-step confirmation inflation: updating `confirmations` from `1` to `10`.
12. Value poisoning: updating `title` to a 10,000-character string or non-string type.
