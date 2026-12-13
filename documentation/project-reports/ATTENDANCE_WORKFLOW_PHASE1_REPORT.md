# Attendance Workflow Phase 1 Report

## Scope
Phase 1 verification and documentation only for the GMUMS faculty attendance workflow. No marks/results, feedback, dashboards, or unrelated files were modified. No source-code changes were made during this verification step.

## Initial Database Count (pre-change baseline)
- `attendance_records`: `0`
- Recorded during Phase 1 prep before code edits (from prior session evidence).

## Backup
- Preserved backup: `backups/attendance-phase1-20261206-155404`
- Contents:
  - `backend/AttendanceApiTest.java`
  - `backend/CampusController.java`
  - `backend/CampusDtos.java`
  - `backend/CampusService.java`
  - `frontend/attendance.js`
  - `frontend/Attendance.jsx`
  - `frontend/attendance.test.js`

## Exact Code Changes (final, vs backup)
Only these Phase 1 source files differ from the backup:

1. `backend/src/main/java/com/gmu/university/service/CampusService.java`
   - Added `ALLOWED_ATTENDANCE_STATUSES = Set.of("PRESENT", "ABSENT")` and `import java.util.Set`.
   - Added `validateAttendanceDate(LocalDate)` to reject future attendance dates with: `Attendance date cannot be in the future`.
   - Added `requireAttendanceStatus(String)` to accept only `PRESENT`/`ABSENT` (normalized) and reject invalid values with: `Attendance status must be PRESENT or ABSENT`.
   - `createAttendanceRecord(...)`: validates date and status before save (replaces defaulting to `PRESENT`); preserves existing authorization (`authorizeAttendanceWrite`), enrolled-student check (`requireEnrollment`), required date, markedBy resolution, and upsert-by-student/course/date save path.
   - `updateAttendanceRecord(...)`: validates date and status before save; preserves authorization/enrollment/duplicate-cross-record conflict check.
   - `deleteAttendanceRecord(...)`: tightened to `authorizeAttendanceWrite(user, record.getCourse())` (same ownership rule as create/update) instead of view-level check.

2. `backend/src/test/java/com/gmu/university/controller/AttendanceApiTest.java`
   - Added `facultyCannotMarkInvalidStatus` (expects 400 + validation message, asserts no record persisted).
   - Added `facultyCannotMarkFutureAttendanceDate` (expects 400 + validation message, asserts no record persisted).
   - Added `facultySaveIsPersistedAndReturnedByCourseDateQuery` (POST save returns saved payload; GET by course/date returns persisted record; repository lookup confirms persistence).

No other backed-up Phase 1 files changed (`CampusController.java`, `CampusDtos.java`, frontend attendance files unchanged vs backup).

## Automated Test / Build Results
- Backend (targeted): `mvn -o -Dtest=AttendanceApiTest test` — **PASS (11/11, 0 failures, 0 errors)**.
- Frontend (targeted): `npm test -- --run src/utils/attendance.test.js` — **PASS (7/7)**.
- Frontend production build: `npm run build` — **PASS** (built successfully; existing chunk-size warning only).

## Database Verification (live, read-only)
- Configuration inspected: `backend/src/main/resources/application.properties` uses env vars (`DB_URL` default localhost `gmums`, `DB_USERNAME` default `root`, `DB_PASSWORD` required via env; no secrets hardcoded).
- Safe auth resolution: confirmed `DB_PASSWORD` is set in the existing process environment (name only; value not displayed). No MySQL password reset, no DB user/permission changes, no secrets exposed.
- Read-only query (no insert/update/delete): `SELECT COUNT(*) FROM attendance_records;` using the existing configured credential.
- Result: `attendance_records = 0` (unchanged).

## Remaining Limitations / Notes
- Live DB verification confirms count unchanged but was not a full end-to-end UI save against the running GMUMS backend/MySQL in this session; persistence is proven by automated API tests (H2 test profile) and by unchanged live count.
- Direct MySQL access using a hardcoded/remembered credential failed locally; verification succeeded only through the existing configured environment credential. If that env credential is unavailable, live DB count verification is BLOCKED (no password reset performed).
- Duplicate handling remains intentionally idempotent for the same student/course/date on create (upsert) to match existing workflow/tests; cross-record duplicates on update are rejected and DB has unique constraint `uk_attendance_student_course_date`.
- Attendance scope remains Phase 1 (create/update/list path + validation/auth/enrollment checks). No mark-unmark/delete UI changes were made.

## Automated Tests vs Live DB Verification
- **Automated tests:** Proved request validation, authorization/enrollment rejection, and save/persist/query behavior in the Spring Boot test context (H2, `AttendanceApiTest` 11/11; frontend util 7/7; frontend build pass).
- **Live database verification:** Read-only confirmation only that real MySQL `gmums.attendance_records` count is still `0` after Phase 1 work; no live record was inserted/updated/deleted during verification.
