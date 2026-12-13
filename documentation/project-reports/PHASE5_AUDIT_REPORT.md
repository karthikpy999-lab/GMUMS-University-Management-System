# Phase 5 — Read-Only Project Audit Report

**Project:** GM University Management System (GMUMS)
**Audit date:** 2026-12-06
**Mode:** Read-only audit (no source, schema, or database changes; no fixes implemented)
**Auditor basis:** Static code review + Phase 4 live verification artifacts
**Repository root:** `C:\Users\HP\GM University Management System`

---

## 0. Scope, Method, and Severity Scale

**Reviewed:**
- All backend controllers, services, security/config, DTOs, exception handling, schema, and tests.
- All frontend pages for admin, faculty, and student portals, plus shared API layer, routing, layout, and mock data.
- `README.md`, `PROJECT_STRUCTURE.md`, `database/README.md`, and `documentation/` contents.
- Phase 4 live authentication/authorization verification evidence.

**Not changed:** no application code, no database schema or records, no dependencies, no configuration. This report is the only file created.

**Severity scale:**
- **P0 Critical** — security/privacy breach, broken authentication for whole user classes, or secret exposure. Fix before any real use.
- **P1 High** — cross-user data access/tampering, major feature presented as real but non-persistent, or data-loss risk.
- **P2 Medium** — correctness/robustness defects, validation gaps, missing quality gates, misleading behavior in edge cases.
- **P3 Low** — cosmetic labels, minor UX inconsistencies, documentation drift.

---

## 1. Executive Summary

The system is a working full-stack demo for the three seeded accounts: login, role-based routing, core academic CRUD, attendance, marks, assignments, analytics, and feedback are wired end-to-end and passed live verification in Phase 4.

The main risks are:
1. **Authorization is incomplete.** Several read endpoints expose all students/faculty/results/submissions/notifications to any authenticated user, and notifications can be modified/deleted across users.
2. **Admin-created students and faculty cannot log in.** No `users` account or password is created or linked.
3. **Several screens are non-persistent placeholders** (Requests, Accounts, Settings, Resources, admin Profile, student event registration) yet appear as working features.
4. **Faculty write actions are not ownership-scoped** for assignments, submissions, exams, results, timetable, announcements, and events.
5. **Documentation is inaccurate** in demo credentials, mock-fallback behavior, and described folder structure.

**Finding counts:** P0 = 3 · P1 = 9 · P2 = 14 · P3 = 8.

---

## 2. Completed Functionality

Verified working (live backend, seeded accounts):

- **Authentication & session**
  - Login by email, student USN, or faculty employee ID (`AuthService`, `/api/auth/login`).
  - JWT issuance, `/api/auth/me`, client-side logout, session persistence.
  - Role-based route guards and portal routing (`AppRoutes.jsx`, `AuthContext.jsx`).
  - Phase 4 live verification: all three roles reach correct portals, invalid creds return 401, guards redirect correctly.
- **Backend modules**
  - Auth, health, departments, faculty, students, courses, enrollments, timetable, attendance, assignments, submissions, examinations, results, announcements, events, notifications, reports, analytics, feedback.
- **Admin portal (API-backed)**
  - Dashboard and Reports analytics (live poll), Feedback triage, Departments/Faculty/Students/Courses CRUD, Timetable, Announcements, Events.
- **Faculty portal (API-backed)**
  - Dashboard, Attendance marking (with enrollment and ownership checks), Marks entry, Assignments create/evaluate, Students, Classes, Timetable, Profile, Announcements, Feedback.
- **Student portal (API-backed)**
  - Dashboard, Attendance, Results, Courses, Assignments, Examinations, Timetable, ID, Profile, Events, Announcements, Feedback.
- **Shared UI**
  - Responsive layout, sidebar/topnav, toasts, modals, tables (search/sort/pagination), charts, loading/error/empty states.
- **Automated tests present**
  - Backend: 6 MockMvc/H2 integration test classes (`AuthApiTest`, `AuthIdentifierTest`, `AcademicApiTest`, `AttendanceApiTest`, `AnalyticsApiTest`, `FeedbackApiTest`).
  - Frontend: 1 test file (`src/api/auth.test.js`).
  - H2 test profile configured (`backend/src/test/resources/application-test.properties`).

---

## 3. Incomplete Functionality

| Area | Finding | Evidence |
|------|---------|----------|
| Admin → Requests | Fully hardcoded requests; approve/reject only mutates local state. No backend entity/API. | `frontend/src/pages/admin/Requests.jsx` |
| Admin → Accounts | Mock accounts/roles in `localStorage` (`gmu.accounts.admin`, `gmu.roles.admin`); no real `users` CRUD. | `frontend/src/pages/admin/Accounts.jsx` |
| Admin → Settings | Saves to `localStorage` only; page states no backend service is used. | `frontend/src/pages/admin/Settings.jsx` |
| Admin → Profile | “Save” only shows a toast; nothing persisted. | `frontend/src/pages/admin/Profile.jsx` |
| Admin → Academic | Maps “academic year / semester” edits to Examination create/update with hardcoded date/time/marks and `courses[0]` fallback. Misleading record type. | `frontend/src/pages/admin/Academic.jsx` |
| Admin → Reports | “Generate snapshot” only sets a timestamp/toast; no report persisted. | `frontend/src/pages/admin/Reports.jsx` |
| Faculty → Settings | `localStorage` only (`gmu.settings.faculty`). | `frontend/src/pages/faculty/Settings.jsx` |
| Student → Settings | `localStorage` only (`gmu.settings.student`). | `frontend/src/pages/student/Settings.jsx` |
| Student → Resources | Renders `MOCK_CAMPUS_RESOURCES` only; no API. | `frontend/src/pages/student/Resources.jsx` |
| Student → Events | “Register” toggles local component state only; resets on reload. | `frontend/src/pages/student/Events.jsx` |
| Student → Profile | `address` is editable but omitted from the PUT payload; never persists. | `frontend/src/pages/student/Profile.jsx` |
| Student → Assignments | No real file upload; generates fake `fileName`/`fileUrl`. Submission numeric-ID coercion forces local fallback for mock IDs. | `frontend/src/pages/student/Assignments.jsx` |
| Student → ID | “Download” produces a `.txt` summary, not an ID card image/PDF. | `frontend/src/pages/student/ID.jsx` |
| Student → Results | “SGPA” is `averageMarks / 10`, not credit-weighted grade points. | `frontend/src/pages/student/Results.jsx` |
| Admin → Courses | `studentCount` is editable but not sent to the API. | `frontend/src/pages/admin/Courses.jsx` |
| Admin → Announcements | `priority` shown but omitted from POST/PUT. | `frontend/src/pages/admin/Announcements.jsx` |
| Admin → Events | Payload forces `00:00:00`–`23:59:59`, discarding chosen time; category/organizer not editable. | `frontend/src/pages/admin/Events.jsx` |
| Admin → Students/Faculty | Some fields not editable/persisted (e.g., faculty `address`, student status workflow). | `frontend/src/pages/admin/Students.jsx`, `Faculty.jsx` |
| Account provisioning | Admin-created students/faculty have no `users` row, password, or `user_id` link, so they cannot log in. | `AcademicService.java:100-171`; `entity/Student.java:55-57`, `entity/Faculty.java:52-54` |

---

## 4. Broken Functionality

| Area | Defect | Evidence |
|------|--------|----------|
| Admin → Timetable (demo) | Mock slots have no `id`; edit/delete target `/api/timetable/undefined`. | `frontend/src/pages/admin/Timetable.jsx` |
| Student → Assignments (demo) | `Number(id)` / `Number(user.id)` yields `NaN`, so every demo submission takes the local fallback. | `frontend/src/pages/student/Assignments.jsx` |
| Student → Timetable | Filters only by semester, not student/department; may show other students’ slots. Mon–Fri tabs hide Saturday entries. | `frontend/src/pages/student/Timetable.jsx` |
| Student → Courses / ID / Profile | Falls back to `students[0]` if the logged-in student is not matched — wrong-user data can be displayed. | `Courses.jsx`, `ID.jsx`, `Profile.jsx` |
| Student → Examinations | Fetch is unfiltered; type filter offers only “Midterm”, so “Final” (`ENDSSEM`) is unfilterable. | `frontend/src/pages/student/Examinations.jsx` |
| Student → Analytics (demo) | Dashboard shows all zeros in demo mode; Attendance/Feedback show empty lists. | `student/Dashboard.jsx`, `Attendance.jsx`, `Feedback.jsx` |
| Dates | Form defaults use `toISOString()` (UTC), producing possible off-by-one dates in local time zones. | Admin Announcements/Events and others |
| Deletes | Deleting referenced departments/faculty/students/courses/exams can hit FK constraints with no handling → HTTP 500. | `schema.sql` (no cascade); `AcademicService`/`CampusService` delete methods |
| Error handling | Generic handler returns `"Unexpected server error: " + exception.getMessage()`, leaking internals. | `GlobalExceptionHandler.java:53-57` |
| Operational | Requests from `127.0.0.1:5174` get 403 because CORS allows only `http://localhost:5173`; must use the documented origin. | `application.properties:27`, `WebConfig.java` |

---

## 5. Missing Functionality

- **Account lifecycle:** no password change/reset, no admin user-account creation/disable, no `/api/users` endpoints, no user↔profile linkage on create.
- **Session security:** no server-side token revocation/refresh; logout only discards the client token.
- **Pagination:** list endpoints return full tables; analytics loads all rows into memory.
- **Workflow features:** no real admin request workflow, no resource management API, no event registration persistence, no server-side report generation/export.
- **Profile/settings persistence:** admin profile, all settings pages, and student address are not backed by APIs.
- **File handling:** no upload/storage for assignment submissions.
- **Notifications:** no targeting/recipient management; create is self-only.
- **Operational/quality:** no CI workflow, no migrations (`database/migrations`, `seeds`, `schemas` folders absent), no deployment scripts, no API docs (`documentation/` subfolders are empty), no coverage thresholds, one frontend test file.

---

## 6. Security Concerns

| ID | Sev | Issue | Evidence |
|----|-----|-------|----------|
| SEC-1 | **P0** | **Notification IDOR:** `GET /api/notifications` returns all users’ notifications; `GET/PUT/DELETE /api/notifications/{id}` have no ownership check. Any authenticated user can read, alter, or delete others’ notifications. | `CampusService.java:768-812`; `CampusController.java:346-387` |
| SEC-2 | **P0** | **JWT secret fallback committed:** `jwt.secret=${JWT_SECRET:gmu-development-secret-...}`. If `JWT_SECRET` is unset, a known secret signs tokens (forgery risk). | `application.properties:23` |
| SEC-3 | **P0** | **No login provisioning for created users:** admin-created students/faculty cannot authenticate; only 3 seeded `users` exist. Blocks real onboarding and invites insecure workarounds. | `AcademicService.java:100-171`; `DataInitializer.java:22-36` |
| SEC-4 | **P1** | **PII enumeration:** `GET /api/students`, `/api/faculty`, `/api/enrollments` are available to any authenticated role and return full records (email, phone, USN/employee ID). | `AcademicController.java:66-76,97-107,159-169`; `AcademicService.java:91-99,132-140,208-216` |
| SEC-5 | **P1** | **Results readable across users:** `listResults`/`getResult` are unscoped; any authenticated user can read any student’s marks. | `CampusService.java:594-628`; `CampusController.java:229-242` |
| SEC-6 | **P1** | **Submissions readable across users:** `listSubmissions`/`getSubmission` unscoped; exposes marks, feedback, file URLs. | `CampusService.java:439-465` |
| SEC-7 | **P1** | **Faculty mutations lack course ownership checks** for assignments, submissions, exams, results, timetable, announcements, events (role-only via `@PreAuthorize`). A faculty user can alter records for courses they do not own; `createdBy` is client-supplied. | `CampusService.java:135-183,397-521,542-686,708-766` |
| SEC-8 | **P1** | **Admin-created profile not linked to auth** (same root cause as SEC-3): `student.user_id`/`faculty.user_id` FKs exist but are never set. | `schema.sql:45-46,68-69`; `AcademicService.java` |
| SEC-9 | **P1** | **Student/faculty context derived on the client:** pages compute the “current” profile from lists and fall back to `privacy-safe` defaults such as `students[0]`/`facultyList[0]`; a mismatch shows another user’s data. | Student `Courses.jsx`, `ID.jsx`, `Profile.jsx`; Faculty `Marks.jsx`, `Classes.jsx`, `Assignments.jsx` |
| SEC-10 | **P2** | JWT stored in `localStorage` (XSS token theft); no HttpOnly cookie or CSP. | `client.js:4,12-25` |
| SEC-11 | **P2** | No login rate limiting/lockout; credentials can be brute-forced. | `AuthController.java`, `SecurityConfig.java` |
| SEC-12 | **P2** | Generic exception handler leaks internal messages/stack context to clients. | `GlobalExceptionHandler.java:53-57` |
| SEC-13 | **P2** | Demo credentials hardcoded in source (`DataInitializer`); acceptable for demo, unsafe if deployed unchanged. | `DataInitializer.java:25-27` |
| SEC-14 | **P3** | Stateless logout does not revoke the JWT; replayed token stays valid until expiry. | `AuthController.java` logout handler |

**Authorization model note:** URL-level rules only protect `/api/admin/**`, `/api/faculty/**`, `/api/student/**`. Most domain endpoints (`/api/students`, `/api/results`, `/api/notifications`, …) fall through to `anyRequest().authenticated()` and rely on `@PreAuthorize` + service checks. Most controllers have `@PreAuthorize`, but the service-layer ownership checks listed above are missing.

---

## 7. Database–API Integration Gaps

1. **Mock vs live behavior mismatch:** `useApiData` uses mock data **only** when `DEMO_MODE=true`; in live mode it returns an empty shape on error and never falls back to mock. `README.md` claims bundled-demo fallback when the backend is unavailable — inaccurate (`useApiData.js:5-10,47-74`).
2. **Silent field drops:** `studentCount` (Courses), `priority` (Announcements), `address` (student Profile), and event time/category/organizer are collected but not sent to the API.
3. **Record-type mismatch:** admin “Academic” writes Examination rows for academic-year/semester edits.
4. **No user linkage:** created `students`/`faculty` rows never set `user_id`; auth only reads `users`.
5. **No cascade/cleanup:** schema FKs have no `ON DELETE` rules; delete services do not check dependents → likely 500 on referenced deletes.
6. **Analytics in memory:** `AnalyticsService` scans all rows per request/poll rather than aggregating in SQL; will not scale.
7. **Seed mismatch:** schema seeds 5 students/5 faculty but only 3 users; profile lists for the other rows cannot authenticate.
8. **Untyped/free-form fields:** status/role/category strings are size-normalized but not enum-validated; primitive booleans make “missing” indistinguishable from “false”.
9. **Inconsistent path prefixes** (`/api/x` vs `/x`) are harmless because `client.js` normalizes the leading `/api`, but they invite future mistakes.
10. **Data source badge** never shows “LIVE”; it shows only DEMO/LOCAL/UNAVAILABLE, so live pages have no positive indicator.

---

## 8. Recommended Fixes

### P0 — Critical (do first)
1. **Scope notifications** by authenticated user for `GET list`, `GET by id`, `PUT`, `DELETE`; return 404/403 on foreign IDs. Add tests.
2. **Remove the JWT secret fallback**; fail fast if `JWT_SECRET` is absent. Document required env var.
3. **Provision login accounts** when admins create students/faculty: create/link a `users` row, set `user_id`, define initial-password or invite flow (never hardcode/print secrets).

### P1 — High
4. Scope `results` and `submissions` reads to the authenticated student (and to owning faculty for their courses); scope `get` by ID.
5. Add course-ownership checks to all faculty mutations (assignments, submissions, exams, results, timetable, announcements, events) and ignore client-supplied `createdBy`.
6. Restrict `GET /students`, `/faculty`, `/enrollments` by role/relationship (students see self; faculty see own-course students; admin sees all), or minimize returned PII.
7. Replace admin-only placebo screens with either real APIs or clearly labeled “not available” states: Requests, Accounts, Settings, admin Profile, Academic, Reports snapshot.
8. Persist dropped fields (`address`, `priority`, `studentCount`, event time/category) or remove them from the UI.
9. Fix wrong-user fallbacks (`students[0]`/`facultyList[0]`): block with their own empty/unauthorized state instead.
10. Add FK-safe delete handling (pre-check dependents and return 409).

### P2 — Medium
11. Replace client-supplied identity with server-derived context everywhere.
12. Add pagination to list endpoints and SQL-side analytics aggregation.
13. Harden exception handling: no `getMessage()` leakage; map `DataIntegrityViolationException` to 409.
14. Add login rate limiting and consider HttpOnly cookie tokens or CSP + short token TTL.
15. Correct demo-mode defects (missing IDs, NaN coercion, empty analytics) or disable demo mode for delivery.
16. Add tests for the identified IDOR paths, academic CRUD, assignments/submissions, exams/results, notifications.
17. Persist or remove admin Reports “snapshot”; implement real SGPA.
18. Fix UTC date defaults and add delete confirmations.

### P3 — Low
19. Update `README.md` demo identifiers to actual seed values (`GMU2023001`, `FAC001`) and correct mock-fallback wording.
20. Reconcile `PROJECT_STRUCTURE.md` with reality; populate `documentation/` subfolders or remove claims.
21. Fix misleading labels (TopNav “unread”, Event “Campus Event”, ID “Download”), and add a LIVE indicator.
22. Normalize status casing/colors in admin Feedback; verify student feedback empty-state copy.

---

## 9. Suggested Implementation Order

1. **Security isolation (P0/P1 SEC-1, SEC-4–SEC-7):** notifications, results, submissions, PII reads, faculty ownership. Add regression tests with each change.
2. **Secrets & auth lifecycle (P0 SEC-2, SEC-3):** remove JWT fallback; build account provisioning + initial-password/invite flow; add password change/reset.
3. **Persistence gaps (P1):** profile/address, settings, priority, studentCount, event time; make or clearly disable placebo screens (Requests, Accounts, Academic, Reports snapshot, Resources, event registration).
4. **Integrity & error handling (P1/P2):** FK-safe deletes, exception mapping, server-derived identity.
5. **Scale & robustness (P2):** pagination, SQL analytics, rate limiting, token strategy.
6. **Quality gates (P2):** broaden backend + frontend tests; add CI (build + test), wire `npm test`, `mvn test`.
7. **Docs & polish (P3):** README/structure accuracy, labels, LIVE badge, date handling.

---

## 10. Tests Needed per Area

| Area | Required tests |
|------|----------------|
| Auth/session | login by email/USN/employee ID; invalid/missing identifier; `/me`; token expiry; guards; (future) password reset |
| Account provisioning | admin creates student/faculty → user row + linkage; new user can log in; duplicate email/USN conflicts |
| Authorization/IDOR | student cannot read others’ student/faculty/results/submissions/attendance; faculty cannot mutate other-course records; notification foreign-ID read/update/delete denied |
| Academic CRUD | department/faculty/student/course/enrollment create/update/delete; duplicate conflicts; FK-delete returns 409 |
| Attendance | mark/upsert, enrollment enforcement, faculty course ownership, student self-read (already partly covered) |
| Assignments/submissions | create assignment; student submit; faculty evaluate only own course; ownership on update/delete |
| Exams/results | create/update; duplicate exam result conflict; student sees only own results |
| Announcements/events | CRUD; active/upcoming filters; role restrictions; priority/time persistence |
| Notifications | self-create; `/mine`; foreign-ID denial; delete scoping |
| Analytics | student/faculty/admin scoping; threshold logic; empty data |
| Feedback | anonymous submission hides identity; `/mine`; admin triage; role denial (partly covered) |
| Frontend | API-layer unit tests; page tests for mock-vs-live, error/empty states, wrong-user fallback removal, submission file flow |
| E2E | three-role login → portal navigation → key CRUD flows → logout; guard redirects |

---

## 11. Documentation Accuracy Findings

- `README.md:104-106` lists demo IDs `GMU21CS001` and `EMP-2018-0042`; actual seeded identifiers are `GMU2023001` and `FAC001` (`schema.sql`). Passwords are not reproduced here.
- `README.md:11` claims automatic demo-data fallback when the backend is down; false in live mode (`useApiData.js`).
- `README.md` testing claims are accurate (H2 + `application-test.properties` + MockMvc tests exist).
- `PROJECT_STRUCTURE.md` describes folders that do not exist (`src/components/common|forms|tables`, `src/hooks`, `src/services`, `src/styles`; `database/migrations|seeds|schemas`; `testing/*`; `deployment/*`) and omits real ones (`src/api`, `src/utils`, `src/config`).
- `documentation/` contains only empty subfolders: `api-documentation`, `architecture`, `project-reports`, `requirements`, `ui-ux-design`.
- `database/README.md` describes `migrations/`, `seeds/`, `schemas/`, `backups/` that are not present.

---

## 12. Audit Artifacts & Environment (Reference)

- Phase 4 backup: `backups\frontend-phase4-20261205-233811\`
- Live verification artifacts: `backups\frontend-phase4-20261205-233811\auth-verification\` (13 screenshots + `auth-verification-results.json`, `auth-guard-results.json`)
- Runtime: backend `http://localhost:8080`, frontend `http://localhost:5173`, MySQL 8.0 (`gmums`).
- Phase 4 live results: all three roles login (HTTP 200), `/me` 200, logout 200, guards redirect correctly, no unexpected console/page errors.
- This audit made **no** code, schema, or data changes.

---

*End of report. Awaiting approval before any remediation work.*
