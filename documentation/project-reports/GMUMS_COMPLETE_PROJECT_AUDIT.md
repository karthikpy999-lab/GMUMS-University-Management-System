# GMUMS Complete Project Audit

**Project:** GM University Management System (GMUMS)  
**Location:** `C:\Users\HP\GM University Management System`  
**Audit date:** 2026-12-06  
**Mode:** Inspection-only (no source/schema/data changes; no dependency changes; no password reset/reseed/migration)

## 1. Executive Summary

GMUMS is a Java 21 / Spring Boot 3.3.5 + React/Vite + MySQL full-stack university portal with seeded Admin/Faculty/Student demo flows. Core flows are implemented (JWT auth, role routing, CRUD for academic/campus entities, attendance, results, feedback, analytics, dashboards). Automated checks executed during this audit passed: backend `mvn -o test` (38 tests, 0 failures), frontend `npm test` (31 tests, 4 files passed), frontend `npm run build` (success).

Main risks/gaps remain:
- **P0/P1 security & data exposure:** authenticated users can read broad datasets (students/faculty/enrollments/timetable/assignments/submissions/exams/results/announcements/events) and several faculty/admin write paths lack ownership scoping; client-supplied identity fields are still trusted in some writes (`createdBy`, timetable faculty/course linkage, attendance markedBy for admin path). Notifications were scoped in Phase 5.1 (verified by code/tests).
- **Login/operations confusion:** live DB has only 3 `users` rows; all 5 `students` and 5 `faculty` rows have `user_id = NULL` (expected from schema seed; login still resolves by email/USN/employeeId for the 3 seeded linked-by-email accounts). Current login failure "Invalid email or password" is likely environmental/config/identifier mismatch (missing `JWT_SECRET`/backend env for startup, backend not running with expected config, or wrong identifier) rather than missing DB rows for the 3 demo accounts.
- **Incomplete/placeholder features:** Admin Requests/Accounts/Settings/Profile and Student Resources/Settings/Event registration are local/mock-only; several pages use local fallback on API failure and can show misleading "saved locally" state. Student Courses/ID/Profile fall back to `students[0]` when the signed-in student cannot be matched (privacy risk).
- **Quality/robustness:** no CI, no DB migration framework (schema.sql init), limited tests (no broad frontend page tests/E2E), generic 500 handler leaks exception message, no token revocation/rate limiting/pagination.

Phase 5/5.1 reports exist (`documentation/project-reports/PHASE5_AUDIT_REPORT.md`, `PHASE5.1_REPORT.md`) and show SEC-1/2/3 fixes were applied; this audit confirms current code/DB state after those changes.

## 2. Actual Technology Stack (verified)

| Area | Evidence | Actual |
|---|---|---|
| Backend runtime/build | `backend/pom.xml` | Java 21 (`<java.version>21</java.version>`), Spring Boot parent 3.3.5, Maven project `gmu-backend` 1.0.0 |
| Backend libs | `backend/pom.xml` | Spring Web, Spring Data JPA, Validation, Security, JJWT 0.12.6 (api/impl/jackson), MySQL connector (runtime), H2 (test), DevTools optional |
| Frontend | `frontend/package.json` | React 18.3.1, React DOM 18.3.1, React Router DOM 7.18.7, Vite 8.3.8, Tailwind 3.4.14, Framer Motion 11.11.0, Lucide React 1.79.0, Vitest 5.1.2 |
| Frontend scripts | `frontend/package.json` | `dev:vite`, `build:vite build`, `preview:vite preview`, `test:vitest run` (no lint/typecheck script) |
| DB | `backend/src/main/resources/application.properties`, `database/README.md`, live query | MySQL configured (`jdbc:mysql://localhost:3306/gmums...`, driver MySQL), MySQL80 service running, port 3306 reachable; live DB `gmums` inspected read-only |
| Auth | `application.properties`, `SecurityConfig.java`, `JwtService.java` | Stateless JWT, BCrypt, `JWT_SECRET` required (no default), expiry default 86400000 ms |
| API/proxy | `frontend/vite.config.js`, `frontend/.env.example` | Frontend base `/api`; Vite dev proxy `/api -> http://localhost:8080` with 502 JSON on proxy error |
| Tests | backend/frontend test files, executed commands | Backend MockMvc/H2 tests (9 test classes) passed 38/38; frontend 4 Vitest files passed 31/31; build passed |

## 3. Project Folder Structure (actual)

Root (`C:\Users\HP\GM University Management System`): `backend/`, `frontend/`, `database/`, `documentation/`, `scripts/` (empty), `testing/` (empty subfolders), `deployment/` (empty), `backups/`, `.gitignore`, `PROJECT_STRUCTURE.md`, `README.md`.

- `backend/src/main/java/com/gmu/university/` (62 Java files): `config/` (3), `controller/` (6), `dto/` (5), `entity/` (16 incl. `BaseEntity`), `exception/` (5), `repository/` (16), `security/` (4), `service/` (5), `GmuUniversityApplication.java`.
- `backend/src/main/resources/`: `application.properties`, `schema.sql`.
- `backend/src/test/java/...`: 9 tests (`AccountProvisioningTest`, `AcademicApiTest`, `AnalyticsApiTest`, `AttendanceApiTest`, `AuthApiTest`, `AuthIdentifierTest`, `FeedbackApiTest`, `NotificationOwnershipTest`, `JwtServiceTest`).
- `frontend/src/`: `api/`, `components/` (api/charts/feedback/layout/ui), `config/`, `context/`, `data/`, `layouts/`, `pages/` (admin/faculty/student/auth/welcome/NotFound), `routes/`, `utils/`.
- `database/`: only `README.md` (no migrations/seeds/schemas folders present despite README text).
- `documentation/`: `project-reports/` contains `PHASE5_AUDIT_REPORT.md`, `PHASE5.1_REPORT.md`; other subfolders empty.

Structure drift: `PROJECT_STRUCTURE.md` and `database/README.md` mention folders/files not present (e.g. hooks/services/styles/common/forms/tables, migrations/seeds/schemas/backups) and omit real ones (`api`, `utils`, `config`).

## 4. Java OOP Concept Analysis (evidence-based)

| Concept | Implemented? | Evidence (file/class) | Example | Gap/risk |
|---|---|---|---|---|
| Encapsulation | Yes (basic) | `entity/User.java`, `entity/Student.java`, `entity/Faculty.java` private fields + getters/setters; DTO records/private fields in `dto/*` | `User.passwordHash` private with accessor; `ApiResponse` private final fields | Entities are anemic (broad setters, little invariant behavior) |
| Inheritance | Yes | `entity/BaseEntity.java` (`@MappedSuperclass`) extended by all entities; exceptions extend `RuntimeException`; `JwtAuthenticationFilter extends OncePerRequestFilter` | `Student extends BaseEntity`, `AttendanceRecord extends BaseEntity` | Only one custom abstract base; no domain inheritance hierarchy |
| Polymorphism | Yes (framework/interface/override) | `UserDetailsServiceImpl implements UserDetailsService`; repositories extend `JpaRepository`; overrides in `DataInitializer.run`, `JwtAuthenticationFilter.doFilterInternal`, `UserDetailsServiceImpl.loadUserByUsername`, `WebConfig.addCorsMappings` | `SecurityConfig.authenticationProvider` accepts `UserDetailsService` impl | Mostly Spring polymorphism; no custom business interface polymorphism |
| Abstraction | Yes | `BaseEntity` abstract audit lifecycle (`@PrePersist/@PreUpdate`); repository interfaces abstract persistence; service layer abstracts controllers | `StudentRepository extends JpaRepository<Student,Long>` | No service interfaces; abstractions are thin |
| Classes/objects | Yes | All entities/controllers/services/DTOs/tests are classes; objects created via `new`/DI | `new User(...)` in `DataInitializer.seedDemoUser`; DTO construction in services | None |
| Constructors | Yes | Constructor injection in controllers/services/config/security; entity/DTO constructors | `AuthService(...)`, `CampusController(CampusService)`, `User()` and convenience constructor | None |
| Method overloading | Limited | `CampusService.resolveMarkedBy(User, Long)` and `resolveMarkedBy(User, Long, Faculty)`; `ApiResponse.ok(T)` and `ok(String,T)` | `CampusService.java` overloads | Limited use only |
| Method overriding | Yes | `@Override run/doFilterInternal/loadUserByUsername/addCorsMappings`; exception handlers by annotation contract | `JwtAuthenticationFilter.doFilterInternal` | No entity behavior overrides |
| Interfaces | Yes (mostly framework) | 16 repository interfaces, `UserDetailsService`, `WebMvcConfigurer`, `CommandLineRunner` | `StudentRepository`, `UserDetailsServiceImpl` | No custom business interfaces |
| Abstract classes | Minimal | `entity/BaseEntity.java` only | BaseEntity timestamps/lifecycle | Minimal by design |
| Exception handling | Yes | Custom `BadRequest/Conflict/Forbidden/ResourceNotFoundException`; `GlobalExceptionHandler` maps 400/401/403/404/409/500; service validation throws domain exceptions | `AuthService.resolveEmail` throws `BadRequestException`; JWT filter catches parse errors and clears context | `GlobalExceptionHandler` returns `"Unexpected server error: " + exception.getMessage()` (leaks internals); broad catches in JWT code |
| Collections | Yes | `List/Map/Optional/Set/LinkedHashMap/Comparator/streams` across services | `AcademicService/CampusService/AnalyticsService/FeedbackService` stream/map/filter records | Analytics loads all rows into memory (scalability) |
| Class relationships | Yes | JPA: Student/Faculty/Course->Department; Student/Faculty->User (OneToOne, nullable); Course->Faculty; Enrollment->Student/Course; Attendance/Submission/Result/Timetable/Assignment/Exam relations; Notification/Announcement/Feedback->User | `schema.sql` FKs match entities (e.g. `students.user_id -> users.id`) | `user_id` linkage nullable and not guaranteed for seeded rows; no cascade delete rules |

## 5. Backend Architecture (inspection)

**Structure:** Controller -> Service -> Repository -> Entity, DTOs for requests/responses, centralized exception handler, stateless JWT security. Main classes: `Auth/Academic/Campus/Feedback/Analytics/HealthController`, corresponding services, 16 repositories.

**Endpoint/auth map (high level):**
- Public: `/api/auth/**`, `/api/health`, `OPTIONS /**` (`SecurityConfig`).
- Role URL gates: `/api/admin/**` ADMIN; `/api/faculty/**` FACULTY/ADMIN; `/api/student/**` STUDENT/FACULTY/ADMIN; other `/api/**` authenticated.
- Method security present (`@PreAuthorize`) on controllers.

**Good controls (evidence):** attendance endpoints scope by authenticated user (`CampusService.listAttendance/getAttendanceRecord` checks student self / faculty course ownership / admin); notification endpoints are self-scoped (`CampusController` passes `currentEmail`, `CampusService.requireOwnedNotification` returns 404 for foreign); analytics resolves student/faculty identity for role; account provisioning creates linked user + BCrypt hash (`AcademicService`, tests pass); JWT secret validated for length/presence (`JwtService`).

**Gaps/defects:**
- **Unscoped reads (any authenticated):** `/api/students`, `/api/faculty`, `/api/courses`, `/api/enrollments`, `/api/timetable`, `/api/assignments`, `/api/submissions`, `/api/examinations`, `/api/results`, `/api/announcements*`, `/api/events*` expose broad data; results/submissions/PII are sensitive (`AcademicController`, `CampusController`, `CampusService.findAll()` patterns).
- **Missing ownership on writes:** faculty/admin role checks exist but no course/resource ownership checks for timetable, assignments, submissions, exams, results, announcements, events, course/enrollment/department updates; client-supplied IDs accepted (`createdBy`, timetable facultyId/courseId etc.). Attendance is the stronger exception.
- **Identity binding gaps:** `AuthController.me` assumes authenticated principal; logout is stateless no-op (no revocation). Admin can set `markedBy` on attendance path.
- **Validation/integrity:** many status/category/role strings free-form; schema has no enum/check constraints; deletes can fail with FK violations (no ON DELETE/cascade/precheck) returning 500.
- **Duplication/dead code:** repeated mapping helpers across services; unused repository query methods; duplicate `/api/notifications` and `/api/notifications/mine` behavior; announcement author not set.
- **Config:** `JWT_SECRET` required (good) but means startup fails without env; `DB_PASSWORD` required (no default). No `.env` loading by Spring Boot.

## 6. Database Audit (read-only, live `gmums`)

Live inspection (MySQL80 running, port 3306 open) using read-only SELECTs:

**Tables present (16):** announcements, assignment_submissions, assignments, attendance_records, courses, departments, enrollments, events, examinations, faculty, feedback, notifications, results, students, timetable_entries, users.

**Row counts:** departments 6, courses 7, enrollments 6, attendance_records 0, assignments 3, assignment_submissions 0, examinations 2, results 0, announcements 3, events 2, notifications 0, feedback 1, timetable_entries 4, users 3, students 5, faculty 5.

**Users (no secrets):** 1 `alice.johnson@gmu.edu` STUDENT Alice Johnson enabled=1; 2 `dr.sarah.chen@gmu.edu` FACULTY Dr. Sarah Chen enabled=1; 3 `admin@gmu.edu` ADMIN Robert Williams enabled=1.

**Profile linkage issue (confirmed):** all 5 students `user_id=NULL` (GMU2023001..GMU2023005, including Alice Johnson); all 5 faculty `user_id=NULL` (FAC001..FAC005, including Dr. Sarah Chen). No student/faculty rows linked to users.

**Impact:** Authentication still works for the 3 seeded users because `AuthService.resolveEmail()` maps USN/employeeId by `students/faculty` record email or accepts email, then authenticates against `users` by email; it does not require `user_id`. `getCurrentUser`/DTO enrichment also use email lookups. However, relational integrity is incomplete: profiles are not FK-linked to accounts, seeded non-user profiles cannot log in, and future user_id-based features would break. This matches Phase 5.1 limitation ("existing unlinked profiles not automatically backfilled").

**Schema constraints observed:** PKs on all tables; unique keys on users.email, departments.code/name, faculty.employee_id/email, students.usn/email, courses.code; FKs present for department/faculty/student/course/enrollment/attendance/assignment/submission/exam/result/announcement/event/notification/feedback/timetable relations (see schema/FK query). No ON DELETE cascade rules. `spring.jpa.hibernate.ddl-auto=none` and `spring.sql.init.mode=always`.

**Data consistency notes:** no orphan user-profile links (none linked). Attendance/submissions/results/notifications are empty. No destructive cleanup attempted.

## 7. Authentication & Security Investigation

**Reported issue:** "Invalid email or password."  
**Previously verified accounts (from prompt):** alice.johnson@gmu.edu STUDENT, dr.sarah.chen@gmu.edu FACULTY, admin@gmu.edu ADMIN. Live DB confirms these 3 users exist/enabled. Password hashes not inspected/exposed.

**Identifier rules (code):** `AuthService.resolveEmail` accepts `identifier` or legacy `email`; blank -> 400. If contains `@` -> lowercased email. If no `@` -> lookup student by USN ignore case then email; else faculty by employeeId ignore case then email; else fallback to raw lowercased value. Auth then uses `AuthenticationManager` + `DaoAuthenticationProvider` + `BCryptPasswordEncoder`; `UserDetailsServiceImpl` loads by lowercased email and marks disabled when `!user.isEnabled()`. JWT issued on success (`JwtService.generateToken`).

**Conclusion for reported login failure:** for identifiers `GMU2023001` and `FAC001` and `admin@gmu.edu`, resolution should map to existing enabled user emails (`alice.johnson@gmu.edu`, `dr.sarah.chen@gmu.edu`, `admin@gmu.edu`) given current DB rows. Therefore "Invalid email or password" is most likely caused by one of:
1. Backend not running / frontend pointing elsewhere / proxy target mismatch.
2. Backend started without required `DB_PASSWORD` or `JWT_SECRET` (both required now; startup fails-fast) so login was attempted against a non-running/failed service.
3. Wrong password entered (passwords cannot be verified here; no reset performed).
4. CORS/origin mismatch only when using `127.0.0.1` vs allowed `http://localhost:5173` (would be CORS/network symptom, not credential message).
5. Account disabled/password hash mismatch in non-seeded environment (not indicated by current live DB for these 3 users).

**JWT/session:** token stored in localStorage (`frontend/src/api/client.js`, `gmu.auth.token`), user stored in localStorage (`AuthContext`, `gmu.auth.user`), no server-side revocation; logout posts `/api/auth/logout` but server is stateless/no-op and client discards token. No refresh/401 interceptor. Protected routes are client-side only (`ProtectedRoute`/`GuestRoute`).

**Role-based access:** backend URL + `@PreAuthorize` role checks; frontend route guards by role. Some backend endpoints remain authenticated-but-unscoped (data exposure). Student/faculty identity on frontend is sometimes inferred from list and falls back to first record.

**CORS:** `application.properties` default `gmu.cors.allowed-origins=http://localhost:5173`; `WebConfig` uses allowed origin patterns with credentials. Using `http://127.0.0.1:5173` can fail CORS preflight/origin check.

**Secret exposure:** no password hashes/JWT secrets/DB passwords included in this report. `.env.example`/README document env vars; no real secret values found in source.

## 8. Frontend Functionality Analysis

**Routing/auth:** `AppRoutes.jsx` uses `ProtectedRoute`/`GuestRoute`, role-scoped portals, `/logout` route, unknown-role -> `/unauthorized`. `AuthContext` persists sanitized user in localStorage and token separately; demo fallback only when `DEMO_MODE && backend unreachable`.

**Data layer:** `useApiData` returns demo data only when `DEMO_MODE=true`; live mode fetches API and on error returns empty shape + error (no mock fallback). `useLiveApiData` polls. Vite proxies `/api` to `localhost:8080`.

**Page status (evidence-based):**

| Area | Status | Evidence/notes |
|---|---|---|
| Login | Functional | `pages/auth/Login.jsx` posts via auth context; remember-me not wired; forgot password toast only; contact modal uses env vars |
| Welcome/NotFound/Logout | Functional | route-based redirect/logout |
| Student Dashboard/Attendance/Results/Announcements/Examinations/Timetable/Feedback | Functional API-backed (partial) | live API paths with loading/error/empty; timetable/exams/results use broad queries; demo mode returns mock shapes |
| Student Courses/ID/Profile | Partial + privacy risk | fetches `/api/students` and falls back to `students[0]` when no match (`Courses.jsx`, `ID.jsx`, `Profile.jsx`); profile save falls back to local `__local` on API failure; ID download is local TXT |
| Student Assignments | Partial | posts metadata to `/api/submissions` but no real file upload; local fallback on failure |
| Student Events/Resources/Settings | Mock/local-only | register toggles local state; resources static `MOCK_CAMPUS_RESOURCES`; settings localStorage |
| Faculty Dashboard/Classes/Timetable/Students/Feedback summary | Functional/partial | API-backed reads; identity resolved by email/employeeId |
| Faculty Attendance/Assignments/Marks/Announcements/Profile | Partial | real API mutations attempted; some local fallback on failure; attendance uses window.confirm; marks/assignment grading can store local fallback |
| Faculty Settings | Mock/local-only | localStorage |
| Admin Dashboard/Reports/Feedback | Functional/partial | analytics/feedback APIs; report CSV generated client-side |
| Admin CRUD pages (Students/Faculty/Departments/Courses/Academic/Timetable/Announcements/Events) | Partial | API-first CRUD, but many fall back to local optimistic rows on failure; Academic maps to examinations; timetable save/delete differs in demo mode |
| Admin Requests/Accounts/Settings/Profile | Mock/local-only | hardcoded/localStorage/toast-only; no backend persistence |

**Console/responsive notes:** no `console.*` in app source except Vite proxy server error; `window.confirm` used in faculty attendance. Responsive layout components exist (mobile sidebar), but no browser runtime test was executed in this audit.

## 9. Security Findings

1. **P1 - Broad data exposure:** any authenticated role can list/read students/faculty/enrollments/timetable/assignments/submissions/exams/results (`AcademicController`, `CampusController` return unscoped data). Impact: PII/academic record leakage.
2. **P1 - Faculty/admin write ownership gaps:** timetable/assignments/submissions/exams/results/announcements/events/course/enrollment/department writes lack resource ownership checks; client-supplied IDs trusted in places. Impact: cross-course tampering.
3. **P1 - Frontend wrong-user fallback:** student Courses/ID/Profile use `students[0]` when signed-in record not matched. Impact: wrong student data shown.
4. **P1 - Provisioned profile linkage incomplete historically:** live DB has 5/5 students and 5/5 faculty with `user_id=NULL`; new admin-created records now provision/link (Phase 5.1), but existing records remain unlinked. Impact: integrity drift; login works only via email resolution.
5. **P2 - Token/session hardening:** JWT in localStorage, no refresh, no revocation, logout stateless; no 401 global handler. Impact: stolen token replay until expiry; stale session UX.
6. **P2 - Generic 500 leaks message:** `GlobalExceptionHandler` includes `exception.getMessage()`. Impact: internal detail disclosure.
7. **P2 - No rate limiting/lockout on login.** Impact: brute-force risk.
8. **P2 - FK delete behavior unhandled:** no cascade/precheck; deletes may 500. Impact: admin UX/data integrity errors.
9. **P3 - CORS localhost-only default:** `127.0.0.1` origin not allowed by default. Impact: local dev confusion.
10. **P3 - Docs drift:** README demo IDs (`GMU21CS001`/`EMP-2018-0042`) do not match seeded IDs (`GMU2023001`/`FAC001`); structure docs stale.

No passwords/JWT secrets/DB credentials are reported.

## 10. Testing and Build Results (executed)

| Check | Command | Result | Evidence |
|---|---|---|---|
| Backend tests (H2) | `cd backend; mvn -o test` | PASS | `Tests run: 38, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS` |
| Frontend tests | `cd frontend; npm test` | PASS | `4 passed (4)`, `31 passed (31)` |
| Frontend build | `cd frontend; npm run build` | PASS | `✓ built in 5.54s`; chunk-size warning only |
| DB read-only inspection | MySQL SELECTs on `gmums` | PASS (read-only) | tables/counts/users/profile linkage/FK evidence captured |
| Live backend startup/runtime | not executed as full startup | SKIPPED (safe) | would require running service with env secrets/DB password in session; not needed after test pass and to avoid side effects |
| Lint/typecheck | not configured | N/A | no lint/typecheck scripts in frontend package.json |

## 11. Completed Features

- JWT auth with BCrypt, role claims, login by email/USN/employeeId, `/me`, stateless logout endpoint.
- Role-based backend method/URL security and frontend route guards.
- Core CRUD APIs/UI for departments/faculty/students/courses/enrollments/timetable/attendance/assignments/submissions/exams/results/announcements/events/notifications/feedback/analytics.
- Student/faculty/admin dashboards and role portals.
- Attendance ownership checks (student self, faculty course-owned/marked-by-self).
- Notification ownership scoping (Phase 5.1) and tests.
- Admin account provisioning for new student/faculty with initial password + linked user (Phase 5.1) and tests.
- JWT secret required/no fallback (Phase 5.1) and tests.
- H2 backend tests, frontend Vitest tests, production frontend build.

## 12. Incomplete Features

- Password change/reset/invite/first-login rotation.
- Existing unlinked student/faculty profile backfill workflow.
- Real request/approval workflow backend.
- Admin accounts/settings/profile persistence (backend).
- Student resources backend, event registration persistence, real file upload/download, real ID card PDF.
- Ownership-scoped APIs for results/submissions/assignments/exams/timetable/announcements/events.
- Pagination/filtering at API level and SQL-side analytics aggregation.
- CI, lint/typecheck, E2E/browser automation, migration tooling.

## 13. Bugs and Root Causes

| Bug/issue | Evidence | Root cause | Impact |
|---|---|---|---|
| Login can fail with "Invalid email or password" in some runs | Auth code requires valid credentials; `JWT_SECRET`/`DB_PASSWORD` required in config; README demo IDs outdated | Environment/startup misconfig (missing required env vars), wrong identifier/password, or backend not running; identifier mapping itself matches live seeded records | Users cannot access system |
| Seeded student/faculty profiles not linked to users | DB: 5 students + 5 faculty all `user_id NULL`; users only 3 | schema seeds profiles without user rows/links; DataInitializer seeds only 3 users; no backfill | Integrity drift, blocked non-seeded profile login |
| Broad read exposure | controllers/services use `findAll()`/unscoped list for many resources | missing object-level authorization | data/PII leakage |
| Faculty cross-resource mutation risk | role-only checks for many writes | missing course/resource ownership checks | unauthorized modification |
| Student portal can show wrong profile | `students[0]` fallback in Courses/ID/Profile | client-side identity guess when match fails | privacy/confusion |
| Local-only actions look real | Requests/Accounts/Settings/Profile/Resources/Event register/local fallbacks | no backend persistence or fallback-to-local pattern | data loss/misleading state |
| FK delete failures | schema FKs no cascade; services delete directly | no dependency precheck/409 mapping | 500s on referenced deletes |
| 500 error detail leakage | `GlobalExceptionHandler` returns exception message | generic handler design | info disclosure |

## 14. Priority Classification

### P0 — Critical
- Ensure backend startup env (`DB_PASSWORD`, `JWT_SECRET`) and documented identifiers/password flow are correct for real login support; investigate reported login failure in running environment (no code change in this audit).

### P1 — High
- Add object-level authorization/scoping for students/faculty/enrollments/submissions/results/assignments/exams/timetable/announcements/events.
- Remove/replace `students[0]` fallbacks; fetch current user profile via scoped endpoint.
- Add ownership checks for faculty mutations; stop trusting client-supplied owner IDs.
- Backfill/link existing student/faculty profiles to users safely (admin workflow) or document provisioning path.
- Handle FK-delete conflicts with 409.

### P2 — Medium
- Token hardening (revocation/refresh or short-lived + server-side invalidation strategy), 401 handling.
- Rate-limit login; reduce error leakage.
- Replace local-fallback "saved locally" with explicit failure states or real persistence.
- Pagination/SQL aggregation.

### P3 — Low
- Fix README/PROJECT_STRUCTURE/database docs drift.
- Add lint/typecheck/CI/E2E.
- UI polish (remember-me wiring or removal, forgot-password flow, LIVE indicator).

## 15. Recommended Implementation Roadmap

1. **Stabilize auth operations (P0):** verify runbook with required env vars; confirm login with seeded IDs (`GMU2023001`, `FAC001`, `admin@gmu.edu`) against running backend; align README identifiers.
2. **Security authorization pass (P1):** enforce per-object scoping in services for read/write; add tests for IDOR/cross-course mutation; remove client-supplied identity.
3. **Identity/profile integrity (P1):** add scoped "my profile" endpoints and remove `students[0]` fallbacks; add safe admin backfill/link flow for existing null-`user_id` records.
4. **Data integrity & UX truthfulness (P1/P2):** FK prechecks/409s, remove misleading local-save fallbacks or label clearly, persist or disable placeholder screens.
5. **Hardening (P2):** rate limiting, token lifecycle improvements, sanitized error responses, pagination.
6. **Quality/docs (P3):** CI, lint/typecheck, broader tests, update docs/structure.

## Audit Safety Statement

- No application source files were modified.
- No database records/schema were modified.
- No passwords, JWTs, DB credentials, or password hashes were exposed.
- No destructive SQL, migration, reseed, reset, or dependency install/upgrade was performed.
- Tests/build commands run were read-only build/test actions.
