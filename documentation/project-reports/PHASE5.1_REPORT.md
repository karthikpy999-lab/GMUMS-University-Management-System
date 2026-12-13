# Phase 5.1 — Critical Security Fixes Report

Date: 2026-12-06
Scope: Phase 5.1 only — SEC-1, SEC-2, SEC-3 from `documentation/project-reports/PHASE5_AUDIT_REPORT.md`

## Backup

Source backup was created and verified before any source modification:

- `backups/source-phase5.1-20261206-121845/`
- `backend/` — 74 source files
- `frontend/` — 92 source files
- `root/` — project docs, database/deployment/documentation/scripts/testing directories, `.gitignore`, `README.md`, `PROJECT_STRUCTURE.md`
- `node_modules`, `target`, and `dist` were excluded.
- No database files or records were modified during backup.

## SEC-1 — Notification IDOR

**Root cause:** Notification list used `notificationRepository.findAll()`, and get/update/delete looked up notifications by ID without checking ownership. Any authenticated user could read, modify, or delete another user's notifications. Admins had the same cross-user access.

**Fix:**

- Removed the unscoped `listNotifications()` service method.
- `GET /api/notifications` and `GET /api/notifications/mine` now both return only the authenticated user's notifications.
- `GET`, `PUT`, and `DELETE /api/notifications/{id}` now resolve ownership from the authenticated principal's email.
- Notifications owned by another user return `404` for read, update, and delete.
- Admin policy is explicit: admins use the same self-scoped endpoints and have no cross-user notification access.
- Notification ownership is derived from the server-side authenticated email; no client-supplied user ID is trusted.

**Tests:** `NotificationOwnershipTest` verifies user/faculty/admin list isolation, foreign read/update/delete rejection, owner access, and owner delete.

## SEC-2 — JWT secret fallback

**Root cause:** `jwt.secret` had a committed fallback value. If `JWT_SECRET` was not set, tokens were signed with a publicly known secret.

**Fix:**

- Removed the committed fallback from `application.properties`; it is now `${JWT_SECRET:}`.
- `JwtService` fails at startup when the secret is missing, blank, or shorter than 32 UTF-8 bytes.
- JWT expiration must be greater than zero.
- Error messages identify the missing/invalid configuration without including the supplied secret.
- The signing key is built once from the validated secret.
- `.env.example`, root `README.md`, and `backend/README.md` document that `JWT_SECRET` is required, has no default, and needs at least 32 bytes.

**Environment impact:** `JWT_SECRET` was not set in the current process/User/Machine environment and no `.env` file existed. Local startup now requires `JWT_SECRET` to be set first. No production secret was added to source, docs, or logs.

**Tests:** `JwtServiceTest` covers missing, blank, short, non-positive expiration, valid issuance/parsing, and non-leakage of the secret value in error messages.

## SEC-3 — Student/faculty account provisioning

**Root cause:** Admin-created student and faculty profiles did not create or link a `users` row, so those people could not log in.

**Fix:**

- Added optional `initialPassword` to `FacultyRequest` and `StudentRequest`.
- Creating a student or faculty record now requires `initialPassword` and runs in the existing service transaction:
  - validates the password
  - normalizes the email to lowercase
  - checks user/profile email uniqueness
  - hashes the password with the existing BCrypt `PasswordEncoder`
  - creates a `User` with role `STUDENT` or `FACULTY` and the profile full name
  - links the profile through the existing `user_id` foreign key
- Duplicate account email, student USN, faculty employee ID, or profile email returns `409`.
- Missing or weak initial passwords return `400`.
- API responses do not include the initial password or password hash.
- Updating a profile now keeps the linked user's email and full name in sync. If an existing unlinked profile is updated through the API with a valid `initialPassword`, it is provisioned and linked.
- Admin create modals in the frontend now collect `initialPassword` only for new records; edit forms do not send it, so editing does not silently reset a password.

**Password rules:** 8–72 characters, at least one letter and one digit; BCrypt's 72-byte limit is enforced server-side using UTF-8 byte length.

**Tests:** `AccountProvisioningTest` covers student and faculty creation, login with the new credentials, BCrypt storage, linked `user_id`, duplicate email/USN rejection, missing/weak password rejection, and absence of password material in responses.

## Files Changed

Backend:

- `backend/src/main/java/com/gmu/university/controller/CampusController.java`
- `backend/src/main/java/com/gmu/university/service/CampusService.java`
- `backend/src/main/java/com/gmu/university/security/JwtService.java`
- `backend/src/main/resources/application.properties`
- `backend/src/main/java/com/gmu/university/dto/AcademicDtos.java`
- `backend/src/main/java/com/gmu/university/service/AcademicService.java`
- `backend/src/main/java/com/gmu/university/repository/UserRepository.java`
- `backend/.env.example`
- `backend/README.md`

Backend tests added:

- `backend/src/test/java/com/gmu/university/controller/NotificationOwnershipTest.java`
- `backend/src/test/java/com/gmu/university/controller/AccountProvisioningTest.java`
- `backend/src/test/java/com/gmu/university/security/JwtServiceTest.java`

Frontend:

- `frontend/src/pages/admin/Students.jsx`
- `frontend/src/pages/admin/Faculty.jsx`

Project docs:

- `README.md`

## Schema Impact

None. No table, column, constraint, or migration change was required. Provisioning uses the existing `users` table, `students.user_id`, `faculty.user_id`, and existing unique constraints.

## Environment Variables

| Variable | Change | Notes |
|---|---|---|
| `JWT_SECRET` | Now required | No default. At least 32 bytes. App fails fast if missing, blank, or too short. |
| `JWT_EXPIRATION_MS` | Unchanged | Defaults to `86400000`; must be positive. |

PowerShell generation example documented in the READMEs:

```powershell
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
```

## Verification

Backend:

- `mvn -o test` — 38 tests, 0 failures, 0 errors, 0 skipped
- `mvn -o -DskipTests package` — build success
- New tests: 11 (5 JWT, 2 notification ownership, 4 account provisioning)

Frontend:

- `npm test` — 4 test files, 31 tests passed
- `npm run build` — production build success (existing chunk-size warning only)

No live MySQL verification was performed. All automated tests use the H2 test profile. The real `gmums` database was not modified, and no existing accounts were altered or deleted.

## Limitations / Follow-ups

- Existing unlinked student/faculty profiles are not automatically backfilled. The admin UI only offers an initial password on create; linking an existing profile currently requires the API update path with `initialPassword`. A future admin workflow could expose this safely.
- There is no password-change, password-reset, invite-email, or forced-first-login flow. The initial password remains valid until a future phase adds rotation. The API never returns it.
- Admin notification access remains self-only by design. A future broadcast/audit feature would need a separate, explicitly authorized endpoint.
- Unrelated P1/P2/P3 findings from the Phase 5 audit remain open, including JWT in `localStorage`, stateless logout without revocation, frontend mock/fallback behavior, and broader authorization gaps.
- The frontend admin pages still display a generic offline/fallback warning when a save fails (including `409` duplicates). This was not changed in Phase 5.1.
