# Security Specification: CivicEye Firestore Security

This document outlines the Security Specification and validation specs for CivicEye's Firestore Database, establishing Attribute-Based Access Control (ABAC) and Zero-Trust Firestore Security.

## 1. Data Invariants

1. **User Invariant**: A user can only write, modify, or delete their own profile (`users/{userId}`). Only administrators can list user profiles or perform escalations/role shifts.
2. **Issue Invariant**: An issue must have a valid title, category, severity, status, and reporter ID. Users can only create issues where `reportedBy` matches their own `uid`.
3. **Validation Invariant**: Citizens can increment the `validationCount` and update the `witnessLog` to attest to a reported hazard, but they cannot alter core administrative properties (e.g. `assignedTo`, `resourceEstimate`) or change the `status` directly.
4. **Ward Invariant**: Ward statistics are read-only for citizens and can only be modified by administrative personnel or systemic processes.

## 2. The "Dirty Dozen" Payloads

The following malicious payloads must be rejected by Firestore Security Rules:

1. **Identity Spoofing**: Attempting to register or update a user profile under someone else's UID.
2. **Privilege Escalation**: Attempting to write a user profile with `role: "admin"` as a non-admin.
3. **Junk ID Poisoning**: Trying to write an issue or user document with a massive 1MB string or invalid characters as the document ID.
4. **Unauthenticated Write**: Creating an issue without being logged in.
5. **Reporter Impersonation**: Submitting an issue where `reportedBy` is another user's UID.
6. **Admin Field Injection**: A citizen trying to directly update the `status` or `assignedTo` field of an issue.
7. **Ward Stat Sabotage**: A citizen trying to write or modify ward-level statistics.
8. **Malicious Witness Log Mod**: A user trying to rewrite other users' contributions in the `witnessLog`.
9. **Blanket Query Scraping**: Attempting to list all users' private details or ward details without being authenticated.
10. **Over-limit Value Injection**: Injecting massive arrays/fields to cause resource exhaustion (Denial of Wallet).
11. **Negative Count Hack**: Attempting to set `validationCount` to negative values.
12. **Post-Resolution Editing**: Attempting to update an issue's details after it has been marked as `RESOLVED`.

## 3. The Test Runner

A conceptual test runner (`firestore.rules.test.ts`) verifies permission denials for all payloads:

```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";

describe("CivicEye Firestore Security Rules", () => {
  it("should block identity spoofing", async () => {
    const env = await initializeTestEnvironment({ projectId: "burnished-synthesis-wxhgq" });
    const context = env.authenticatedContext("citizen-user");
    await assertFails(context.firestore().collection("users").doc("other-user").set({
      uid: "other-user",
      name: "Spoofed User",
      email: "spoofed@domain.com",
      role: "citizen"
    }));
  });

  it("should block non-admin ward writes", async () => {
    const env = await initializeTestEnvironment({ projectId: "burnished-synthesis-wxhgq" });
    const context = env.authenticatedContext("citizen-user");
    await assertFails(context.firestore().collection("wards").doc("ward-42").set({
      name: "Ward 42",
      city: "Bengaluru",
      healthScore: 100
    }));
  });
});
```
