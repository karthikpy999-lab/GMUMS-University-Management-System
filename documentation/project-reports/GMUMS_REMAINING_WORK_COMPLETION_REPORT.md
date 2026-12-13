# GMUMS Remaining Work Completion Report (Interim - evidence-based)

## Scope / safety
- Continued existing GMUMS project (no rebuild). No destructive DB operations (no drop/truncate/delete/reset/migrations). No fabricated academic records inserted. No secrets/passwords/JWTs exposed.
- Backups created before edits:
  - `backups/attendance-phase1-20261206-155404` (preserved; prior phase)
  - `backups/remaining-work-20261206-172537` (this session; contains backed-up originals for edited backend/frontend files)
- Inspection performed (code + schema + reports + DB read-only counts). Git repo not present (`.git` absent).

## Baseline (read-only DB counts)
- Before this session's code changes (also verified after): `attendance_records=2`, `assignment_submissions=0`, `results=2`, `feedback=2`, `assignments=4`, `enrollments=6`.
- Post-change read-only verification (same query, no writes): `attendance_records=2`, `assignment_submissions=0`, `results=2`, `feedback=2`.

## Phase 1 — Assignment submission (implemented)
**Root cause (confirmed):** student UI posted `POST /api/submissions` but backend mutation was `ADMIN/FACULTY` only; frontend caught 403/error and falsely showed `Submission saved locally; server unavailable.` Also submission listing/creation was not ownership/enrollment scoped.

**Fixes:**
- Backend (`CampusController.java`, `CampusService.java`): submission endpoints now pass authenticated user; `POST /api/submissions` allows `STUDENT|FACULTY|ADMIN` but service enforces ownership/enrollment/deadline rules. Student can submit only own profile, only enrolled course, only before due date; duplicate same assignment+student upserts existing record (no duplicate row); graded submissions cannot be replaced by student; marks/feedback cannot be set by student submission. Submission list/get scoped by role (student own, faculty own-course/creator, admin all). Delete/update manage actions scoped to faculty owner/admin.
- Backend (`AuthDtos.java`, `AuthService.java`): login/me payload now includes linked `studentId`/`facultyId` (needed for safe frontend identity; no secrets).
- Frontend (`frontend/src/pages/student/Assignments.jsx`): removed false local-success fallback; now shows real server success/error. Resolves student profile via `/api/students` + auth identity; submits real payload to `/api/submissions`; refreshes local state from server response only.
- Frontend (`frontend/src/pages/faculty/Assignments.jsx`): removed local-fallback "saved locally/server unavailable" create/evaluate paths; uses real API success/error; removed mock data fallbacks.

**Tests added:** `backend/src/test/java/com/gmu/university/controller/SubmissionApiTest.java` (4 tests): student submit persists; cannot submit for another student; cannot submit after deadline; duplicate submission updates existing record.

## Phase 2 — Attendance (verified existing + regression)
- Prior Phase 1 attendance fixes retained (PRESENT/ABSENT + future-date validation, delete ownership). No fabricated attendance data.
- Existing `AttendanceApiTest` passed in regression run.

## Phase 3 — Marks/results (partially hardened)
- Backend (`CampusController.java`, `CampusService.java`): results list/get/create/update/delete now authenticated+scoped. Students can only view own results (server enforces). Faculty can only manage/view own-course results; enrollment required; marks validated 0..total; create upserts existing course-level result (same student+course, no exam) to support legitimate updates.
- Frontend (`frontend/src/pages/faculty/Marks.jsx`): removed mock/local-save fallback and "saved locally" behavior; saves via real API and shows real errors; no local fake rows.
- Frontend (`frontend/src/pages/student/Results.jsx`): removed mock fallback and studentId query spoofing; uses `/api/results` (server-scoped).

## Phase 4 — Feedback (not changed in this session)
- Existing feedback endpoints/UI present (student submit real API, admin list/respond real API, faculty summary real API). Analytics service already reads feedback. No fake feedback added. Needs live UI verification against running app to confirm admin dashboard representation issue.

## Phase 5 — Dashboards/analytics (partially addressed)
- Dashboards already wired to `/admin|faculty|student/analytics` live endpoints. Assignment/marks/results pages had misleading local/mock behavior; fixed for student assignments, faculty assignments, faculty marks, student results. Other pages still need audit for mock/local fallback.

## Phase 6 — Auth/account linking (small safe improvement)
- Added `studentId`/`facultyId` to auth payload for linked profiles (read-only lookup by email). No credential/password/JWT changes. Existing JWT hardcoded-secret guard remains (Phase 5.1).

## Phase 7 — Security/privacy (partially hardened)
- Added server-side scoping/ownership checks for submissions, results, assignments (view/create/update/delete), and student list/get (`AcademicController`/`AcademicService`). Did not weaken existing attendance/feedback controls.

## Phase 8 — DB/backend reliability
- No schema/migration changes. No destructive operations. Used existing JPA upsert/unique constraints.

## Automated test/build evidence (this session)
- Backend targeted: `SubmissionApiTest` PASS (4/4).
- Backend targeted: `AttendanceApiTest,SubmissionApiTest` PASS (15/15).
- Backend full suite: `mvn -o test` PASS (**45/45**, 0 failures, 0 errors).
- Frontend tests: `npm test` PASS (**31/31**, 4 files).
- Frontend production build: `npm run build` PASS (chunk-size warning only).

## Live verification (not fully completed)
- Automated tests passed and DB read-only counts unchanged. Full live end-to-end browser verification (student submit in running app, faculty/admin dashboard reflection, marks live flow, feedback admin UI, logout/login refresh persistence across all roles) was **not executed** in this session.
- DB live verification performed: read-only counts only; no writes.

## Changed files (this session)
- `backend/src/main/java/com/gmu/university/controller/CampusController.java`
- `backend/src/main/java/com/gmu/university/service/CampusService.java`
- `backend/src/main/java/com/gmu/university/dto/AuthDtos.java`
- `backend/src/main/java/com/gmu/university/service/AuthService.java`
- `backend/src/main/java/com/gmu/university/controller/AcademicController.java`
- `backend/src/main/java/com/gmu/university/service/AcademicService.java`
- `backend/src/main/java/com/gmu/university/security/` (no code changes intended)
- `backend/src/test/java/com/gmu/university/controller/SubmissionApiTest.java` (new)
- `frontend/src/pages/student/Assignments.jsx`
- `frontend/src/pages/faculty/Assignments.jsx`
- `frontend/src/pages/faculty/Marks.jsx`
- `frontend/src/pages/student/Results.jsx`
- `documentation/project-reports/GMUMS_REMAINING_WORK_COMPLETION_REPORT.md` (this report)

## Remaining blockers / next safe steps
- Run live app verification for submission/attendance/marks/feedback/dashboard flows with real login sessions and confirm MySQL row creation/update visibility (requires running backend+frontend with configured env secrets).
- Complete remaining dashboard/analytics audit for all pages/components and remove any remaining misleading mock/local-save patterns outside the pages fixed.
- Feedback admin dashboard discrepancy needs live reproduction against running UI/API.
- Review/extend tests for result authorization/scoping and assignment scoping (new service signatures compile; behavior covered partially by existing suite but not fully by new endpoint-specific tests).
- `npm` reports unknown env config `http-proxy` warning (environment issue; build/tests still passed).
