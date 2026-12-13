# Dashboard Data-Gap Root Cause Report

**Project:** GM University Management System (GMUMS)  
**Date:** 2026-12-06  
**Mode:** Inspection-only (no code/schema/config/data changes). No demo/fabricated attendance, grades, or feedback added.

## Live Admin Analytics API (supplied by user)

- HTTP status: 200
- ttendance.totalClasses = 0
- ttendanceByDepartment = []
- gradeDistribution = {}
- eedbackSummary.total = 2, open = 2, verageRating = 3.5
- eedbackSummary.byCategory = { Facilities: 1, Faculty: 1 }
- enrollmentByDepartment populated

This confirms the admin analytics endpoint is reachable and returns a valid payload; the empty attendance/grade widgets are not a 501/404 transport failure in this run.

## Executive findings

1. **Attendance empty (confirmed data gap):** ttendance_records table has 0 rows in live DB. Faculty attendance UI exists and POSTs to the correct API (POST /api/attendance), but no records have been persisted. Analytics computes attendance from ttendance_records only, so 0 records => 0/empty.
2. **Grade distribution empty (confirmed data gap):** esults table has 0 rows. Faculty Marks UI saves to /api/results (POST/PUT) and can create published results, but no results exist. Analytics grade distribution reads esultRepository.findAll() and returns empty map.
3. **Feedback data exists but admin dashboard widget is structurally at risk / easy to misread (defect risk, not missing data):** API shows 2 feedback records by category and status. Admin dashboard renders eedbackSummary.byStatus only; it does not render yCategory or verageRating. Because yStatus has data (OPEN:2), it should render when mapped correctly; however the chart/empty handling and payload-shape assumptions need verification in live browser. Category/rating are currently invisible on this widget.
4. **Same underlying gaps affect Student/Faculty dashboards:** both use /student/analytics and /faculty/analytics from AnalyticsService, which also derive attendance from ttendance_records and grades/results-dependent metrics from esults/submissions.
5. **No evidence of wrong API mapping for these widgets.** Frontend reads the exact keys present in the supplied payload (ttendanceByDepartment, gradeDistribution, eedbackSummary.byStatus/byCategory).

## 1) Attendance workflow trace (Faculty UI -> DB)

| Layer | Evidence |
|---|---|
| Frontend UI | rontend/src/pages/faculty/Attendance.jsx loads faculty/courses/students/enrollments, loads existing records via GET /attendance?courseId=&from=&to= (useLiveApiData, 30s), and saves per-student marks with POST /api/attendance (handleSave, lines ~154-221). Payload: { studentId:Number, courseId:Number, attendanceDate, status: 'PRESENT'|'ABSENT' }. |
| Frontend API client | rontend/src/api/client.js resolves to /api/..., attaches Authorization: Bearer <token> from localStorage, throws on non-OK/success:false. |
| Backend controller | CampusController GET /api/attendance -> campusService.listAttendance(currentEmail, studentId, courseId, from, to); POST /api/attendance (@PreAuthorize hasAnyRole('ADMIN','FACULTY')) -> campusService.createAttendanceRecord(currentEmail, request) (CampusController.java:93-140). |
| Backend service | CampusService.createAttendanceRecord requires student/course, resolves markedBy (faculty must be signed-in faculty; admin may pass markedBy), checks faculty owns course and student enrolled (uthorizeAttendanceWrite, equireEnrollment), rejects duplicate by (student, course, attendanceDate), normalizes status, saves (CampusService.java:255-270, 333-366, 994-1045). |
| Repository/table | AttendanceRecordRepository.save/findByStudentIdAndCourseIdAndAttendanceDate... -> ttendance_records table (schema.sql: unique uk_attendance_student_course_date, FKs to students/courses/faculty). |
| DB state (verified) | ttendance_records count = 0. Enrollments exist (6). Timetable exists (4). Faculty-course links exist. |

**Why attendance is not in analytics (confirmed):** analytics reads attendance from ttendance_records only.
- Admin: AnalyticsService.adminAnalytics() loads ttendanceRecordRepository.findAll() and computes ttendance/ttendanceByDepartment (AnalyticsService.java:193-227, 395-417).
- Student: studentAnalytics() filters all attendance by student id (AnalyticsService.java:120-131).
- Faculty: acultyAnalytics() filters attendance by courseIds (AnalyticsService.java:171-186).

With 0 rows, empty/zero is mathematically expected.

**Possible creation blockers (unverified without live save attempt):** faculty identity lookup must match signed-in user (FacultyAttendance.jsx uses faculty profile by email/employeeId; backend esolveMarkedBy uses acultyRepository.findByEmailIgnoreCase). Course ownership/enrollment required (CampusService.authorizeAttendanceWrite/requireEnrollment). Save errors surface as toast/inline error; but no record exists now. Also UI requires manual Save (unmarked rows are not saved).

## 2) Marks/results workflow trace

| Layer | Evidence |
|---|---|
| Frontend UI | rontend/src/pages/faculty/Marks.jsx loads courses/students/enrollments/results (GET /api/results?courseId=), allows entering marks and Save; Save POSTs/PUTs /api/results (lines ~120-207). Payload includes studentId, courseId, marksObtained, totalMarks:100, grade, status:'PUBLISHED'. On failure it stores local __local rows and warns "saved locally..." |
| Backend controller | CampusController GET /api/results (authenticated) and POST/PUT /api/results (ADMIN/FACULTY) (CampusController.java:229-276). |
| Backend service | CampusService.createResult/updateResult validates marks/total, rejects duplicate (student, examination), calculates percentage/grade, stores result (CampusService.java:594-686, 1180-1225). No exam linkage required (exam optional). |
| Repository/table | ResultRepository -> esults table (schema.sql: FK student/course/exam, unique student+examination). |
| DB state | esults count = 0. ssignment_submissions count = 0. examinations count = 3. |

**Why gradeDistribution is empty (confirmed):** AnalyticsService.gradeDistribution() reads esultRepository.findAll() (AnalyticsService.java:453-462); 0 results => {}. Admin analytics and student analytics both use this path.

**Not a mapping defect:** frontend admin dashboard passes Object.entries(data.gradeDistribution || {}) to PieChart (AdminDashboard.jsx:71). PieChart returns "No published results available" when total is 0 (rontend/src/components/charts/PieChart.jsx:8-14) — expected for {}.

## 3) Feedback dashboard trace

| Layer | Evidence |
|---|---|
| Admin dashboard widget | rontend/src/pages/admin/Dashboard.jsx:88-100 renders BarChart from eedbackSummary.byStatus only. Empty label: "No feedback recorded yet." |
| Admin feedback management page | rontend/src/pages/admin/Feedback.jsx fetches GET /admin/feedback?status= and supports updates via PUT /admin/feedback/:id (separate working page). |
| API payload (supplied) | eedbackSummary.total=2, open=2, averageRating=3.5, byCategory={Facilities:1,Faculty:1}, byStatus not shown in excerpt but total/open implies yStatus contains OPEN=2. |
| Backend | AnalyticsService.feedbackSummary() builds yStatus, yCategory, total/open/averageRating from eedbackRepository.findAll() (AnalyticsService.java:507-528). FeedbackService/FeedbackController handle submit/list/respond. |
| DB | feedback count = 2 (OPEN, Facilities; OPEN, Faculty anonymous). |

**Assessment:** **Data exists.** The admin dashboard widget is wired to yStatus and should show a bar for OPEN=2 if yStatus is present in the actual payload. It is **not a backend data-missing issue**. Possible frontend gaps/defects to confirm in browser: if yStatus is missing/null (shape mismatch), chart becomes empty; current code defaults to {} so it would show empty label. Widget also omits category/averageRating even though API provides them (product gap, not a bug causing "empty" given OPEN count).

## 4) Dashboard empty-state handling

| Component | Behavior | Evidence |
|---|---|---|
| BarChart | Renders "No data available" when !data.length | BarChart.jsx:9-15 |
| PieChart | Filters alue > 0; renders empty label when total is 0 | PieChart.jsx:5-14 |
| Admin dashboard | Uses empty labels for attendance/grades/feedback; passes empty arrays when error | AdminDashboard.jsx:60-100 |
| Student dashboard | Distinguishes loading/error/empty; hides content when live+empty | StudentDashboard.jsx:45-53 |
| Faculty dashboard | Renders empty labels and "No students..." / "No classes..." | FacultyDashboard.jsx:79-124 |

Handling is generally safe; empty arrays/objects do not crash. Risk: payload key mismatch would silently render empty.

## 5) Same gaps on Student/Faculty dashboards

- **Student:** attendance/grade/assignment metrics come from studentAnalytics (same DB sources: attendance_records, results, submissions). With 0 attendance/results/submissions, zeros/empties are expected. upcomingExams/	odayClasses depend on date/timetable.
- **Faculty:** attendance/course attendance/low-attendance come from faculty attendance records (ttendance_records by courseIds). Feedback themes uses feedback summary (data exists). Today's classes date-dependent.
- **Admin:** same attendance/results data gaps; feedback data exists.

## Confirmed defects vs missing records vs unverified

### Confirmed missing DB records (not code defects)
- ttendance_records = 0 (all attendance dashboards empty/zero).
- esults = 0 (grade distributions empty).
- ssignment_submissions = 0 (student submission completion zero).

### Confirmed defects / risks
- **D1 (Medium, UX/data visibility):** Admin dashboard "Feedback activity" shows only yStatus; ignores yCategory and verageRating despite API providing them. Users may expect category/theme chart (faculty dashboard shows categories).
- **D2 (Low, resilience):** Marks save catches all errors and stores local __local results with warning (FacultyMarks.jsx:170-194), which can mask failed real persistence if user misses warning.
- **D3 (Low, observability):** Attendance save reports per-record failures but there is no audit/log surfaced in UI; no records currently exist so creation path is unverified in live run.

### Unverified assumptions
- Whether faculty actually attempted Save in Attendance/Marks and received errors.
- Whether eedbackSummary.byStatus key was present in the exact 200 response (user excerpt omitted it; backend code generates it).
- Whether authenticated faculty profile email matches aculty.email for FAC001 in live session (required by esolveMarkedBy / faculty analytics resolution).
- Runtime during user's 200 response (correct backend was running then; separate earlier 501 was wrong server).

## Prioritized repair plan (after approval)

1. **P1 - Verify/fix attendance persistence path (no fake data):** run live save with FAC001 for enrolled course/date; inspect network response and DB row creation; fix any auth/ownership/enrollment mismatch surfaced.
2. **P1 - Verify/fix marks persistence path:** save one real result via Marks UI/API; confirm row in esults and gradeDistribution changes.
3. **P2 - Admin feedback widget:** confirm payload includes yStatus; if needed, render category chart or both status+category/average rating using existing API fields.
4. **P2 - Remove/limit misleading local-save fallback in Marks/Attendance or make it explicit and blocking.**
5. **P3 - Add integration tests for admin analytics payload shape and dashboard mapping (yStatus/byCategory/averageRating).**

## Exact evidence references

- Frontend: rontend/src/pages/admin/Dashboard.jsx, rontend/src/pages/student/Dashboard.jsx, rontend/src/pages/faculty/Dashboard.jsx, rontend/src/pages/faculty/Attendance.jsx, rontend/src/pages/faculty/Marks.jsx, rontend/src/components/charts/BarChart.jsx, rontend/src/components/charts/PieChart.jsx, rontend/src/api/useApiData.js, rontend/src/api/useLiveApiData.js, rontend/src/api/client.js.
- Backend: ackend/src/main/java/com/gmu/university/controller/AnalyticsController.java, ackend/src/main/java/com/gmu/university/controller/CampusController.java, ackend/src/main/java/com/gmu/university/service/AnalyticsService.java, ackend/src/main/java/com/gmu/university/service/CampusService.java (attendance/result methods), ackend/src/main/resources/schema.sql.
- DB (read-only): attendance_records=0, results=0, assignment_submissions=0, feedback=2 (OPEN/OPEN), enrollments=6, courses=7, timetable 4.

*Inspection only; no fixes applied.*
