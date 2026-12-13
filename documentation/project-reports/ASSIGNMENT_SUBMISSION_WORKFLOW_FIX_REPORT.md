# Assignment Submission Workflow Fix Report

## Scope
- Project: `C:\Users\HP\GM University Management System`
- Task: fix assignment submission -> faculty review/grading -> student marks/feedback visibility end-to-end.
- No unrelated modules redesigned. No DB schema/migration changes. No live academic records created/modified/deleted.

## Backup (preserved)
- `backups/assignment-workflow-20261206-195032/`
  - `backend_src_main_java_com_gmu_university_controller_CampusController.java`
  - `backend_src_main_java_com_gmu_university_service_CampusService.java`
  - `backend_src_test_java_com_gmu_university_controller_SubmissionApiTest.java`
  - `frontend_src_api_adapters.js`
  - `frontend_src_pages_faculty_Assignments.jsx`
  - `frontend_src_pages_student_Assignments.jsx`

## Confirmed Root Cause (code inspection)
1. **Faculty identity mismatch in UI**: `frontend/src/pages/faculty/Assignments.jsx` derived faculty context from `user?.id || user?.employeeId` and queried `/api/assignments?createdBy=${facultyRef}`. This could mismatch the real faculty DB record / linked `facultyId` (auth user id and employee ID are not the faculty table ID), causing wrong/empty faculty assignment context.
2. **No real faculty submission-review workflow**: the faculty page loaded `/api/submissions` but only computed counts. “Evaluate” selected the first submission by assignment (`submissions.find(...)`) and blindly marked it graded; there was no submission list, no per-student selection, no detail view, no marks/feedback inputs, and no safe exact-submission grading.
3. **Submission payload lacked review details**: backend `CampusService.toSubmissionMap()` returned only IDs/basic fields (no student name/USN/email, no assignment title/course). Faculty UI could not display real student submission identity/details.
4. **Backend submission update/list hardening gaps**: faculty listing was filtered by view permission but not explicitly constrained by a faculty-manage helper for own-course/created assignments; update authorized target assignment but did not also authorize the existing submission’s assignment before mutation and reset `submittedAt` on update. (Fixed.)
5. **Student visibility gaps**: student page did not surface marks/feedback/submission timestamp/status details clearly and needed to use linked `studentId` reliably and refresh after submit.

## Files Changed (this fix)
- `backend/src/main/java/com/gmu/university/service/CampusService.java`
- `backend/src/test/java/com/gmu/university/controller/SubmissionApiTest.java`
- `frontend/src/pages/faculty/Assignments.jsx`
- `frontend/src/pages/student/Assignments.jsx`

## Faculty Identity Correction
- Frontend now resolves faculty DB record by linked identity in priority order: `user.facultyId` (linked backend auth payload), then email, then employeeId (`faculty/Assignments.jsx`).
- Assignment/submission queries use the resolved faculty DB id (`createdBy=<facultyDbId>` / faculty-scoped submissions). UI blocks create/review actions when no linked faculty profile is resolved.
- Backend remains authoritative: assignment/submission access uses authenticated user -> linked faculty/student profile (`requireFacultyForUser` / `requireStudentForUser`) and ownership checks (`facultyOwnsCourse` / assignment creator). Frontend faculty id is not trusted as authorization proof.

## Submission Retrieval / Faculty Review & Grading
- Backend `toSubmissionMap` now includes: `assignmentTitle`, `courseId/courseName/courseCode`, `studentId`, `studentName`, `studentUsn`, `studentEmail`, submission file/time/status/marks/feedback.
- Faculty assignment page shows assignments for the resolved faculty, with per-assignment submitted/graded/pending counts.
- “View submissions” opens an assignment modal with actual submission rows (student name, USN, submitted time, status, marks).
- Faculty selects an exact submission row (“Review”) and grades that specific submission (marks, status, feedback). Save calls `PUT /api/submissions/{id}` with the selected submission’s IDs/file fields; success/error toasts shown; local state updated only from API result.
- Grading one submission cannot modify another: UI sends the selected submission id and matching assignment/student IDs; backend validates assignment/student, checks ownership for both existing and target assignment, and rejects duplicate assignment/student conflicts.

## Student Submission / Grade Visibility
- Student page resolves student by linked `user.studentId` (fallback email/USN match) and only shows that student’s submissions.
- Student submission posts to real `/api/submissions` API; success toast only after backend success; errors surfaced from API.
- Submission list/detail shows submitted file name, submitted timestamp, status, marks (`marksObtained/totalMarks`), and faculty feedback after grading.
- Data is loaded from backend (`/api/assignments`, `/api/submissions`, `/api/courses`, `/api/students`) on load/refresh; no localStorage/mock persistence used for academic records.

## Authorization / Validation Rules (enforced)
- Student can submit only for own linked student profile and only when enrolled; cannot submit after due date; cannot set marks/feedback; graded submission cannot be replaced by student.
- Student can view only own submissions (backend forces student scope).
- Faculty can list/view/grade only submissions for assignments they own/created (course owner or assignment creator); cannot view/grade unrelated faculty submissions.
- Faculty update authorizes both existing submission assignment and target assignment; cross-faculty reassignment blocked.
- Invalid marks rejected (`validateSubmissionMarks` / marks > total / negative).
- Duplicate same assignment+student upserts existing record (unique constraint respected); assignment/student association remains correct.
- `submittedAt` preserved on faculty update when already present.
- No credentials/JWT secrets/password hashes exposed.

## Tests Added/Updated
Updated `backend/src/test/java/com/gmu/university/controller/SubmissionApiTest.java` (9 tests):
1. `studentCanSubmitOwnAssignmentAndItPersists`
2. `studentCannotSubmitForAnotherStudent`
3. `studentCannotSubmitAfterDeadline`
4. `duplicateSubmissionUpdatesExistingRecord` (also checks association)
5. `facultyCanReviewAndGradeOwnStudentSubmission` (faculty sees student identity fields, grades, student sees marks/feedback, submittedAt preserved)
6. `unrelatedFacultyCannotViewOrGradeSubmission`
7. `studentCannotViewOthersSubmissionOrSetMarks`
8. `facultyCannotGradeInvalidMarksOrOtherFacultyAssignment`
9. existing auth/login helper used (`identifier` login) for real auth flow

Frontend tests: no new frontend test files added in this fix; existing frontend tests were run (see results).

## Test / Build Results
- Backend targeted: `mvn -o -Dtest=SubmissionApiTest test` — **PASS** (9 tests)
- Backend full: `mvn -o test` — **PASS** (50/50 tests)
- Frontend: `npm test` — **PASS** (31/31 tests)
- Frontend production build: `npm run build` — **PASS**

## MySQL Read-Only Verification (no writes)
Read-only query results after code/test work:
- `assignment_submissions = 0`
- `assignments = 4`
- `enrollments = 6`

Confirmed: **no live MySQL writes occurred** during this fix/verification. No test submissions were created in live MySQL; no records modified/deleted; no tables reset/truncated/dropped.

## Live E2E Status
- **Live browser E2E: NOT VERIFIED.**
- Reason: not executed against a running app+MySQL browser session in this pass; automated H2/API/frontend tests passed. Any live E2E requiring DB writes needs explicit approval and must use a clearly identified test record only.

## Risks / Remaining Limits
- Live end-to-end browser workflow (faculty login -> student submit -> faculty grade -> student refresh) not manually verified against live MySQL.
- Submission “file” remains metadata (`fileName`/`fileUrl`) as existing API supports; no new file-storage system added.
- Pre-existing Maven Mockito/Byte Buddy agent warnings observed during tests; tests passed.
