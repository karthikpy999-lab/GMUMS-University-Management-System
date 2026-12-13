# Dashboard Empty Data Investigation

**Project:** GM University Management System (GMUMS)  
**Date:** 2026-12-06  
**Mode:** Inspection-only (no code/schema/data/config changes)

## Scope

Inspected Admin, Student, and Faculty dashboards and traced each requested widget: React component -> API client/hook -> backend controller -> service -> repository/JPA query -> MySQL table. Also verified live DB record counts/relationships (read-only) and runtime port state.

## Runtime context (important evidence)

- Frontend API base defaults to `/api` and Vite proxies `/api` to `http://localhost:8080` (`frontend/src/api/client.js:1-12`, `frontend/vite.config.js:12-27`, `frontend/.env.example`; no `frontend/.env` present).
- During this inspection, port 8080 was LISTENING on PID 23084 (`python.exe -m http.server 8080`) — not the GMUMS Spring Boot backend. Probes to `http://localhost:8080`: `GET /api/health` => 404 HTML "File not found"; `POST /api/auth/login` => 501 HTML "Unsupported method ('POST')". This means live dashboard API calls would fail when the frontend targets port 8080 in this state.
- Dashboard hooks use live API mode by default (`useLiveApiData` -> `useApiData`; `DEMO_MODE` only when `VITE_DEMO_MODE=true`). On API error, `useApiData` sets error + empty data (`frontend/src/api/useApiData.js:53-83`).

**Impact classification:** if backend is not running on 8080 (current observed state), all dashboard widgets fail to load live data (Category D). The per-widget analysis below also gives the underlying DB/query result that would apply when the correct GMUMS backend is running.

## Live database evidence (read-only)

Counts (`gmums`):
- users=3, students=5, faculty=5, departments=6, courses=7, enrollments=6, timetable_entries=4
- attendance_records=0, assignments=3, assignment_submissions=0, examinations=3, results=0, feedback=2, notifications=0

Key relationships:
- Users: `alice.johnson@gmu.edu` (STUDENT, id=1), `dr.sarah.chen@gmu.edu` (FACULTY, id=2), `admin@gmu.edu` (ADMIN, id=3), all enabled.
- Profile linkage: all 5 students `user_id=NULL`; all 5 faculty `user_id=NULL` (includes Alice/GMU2023001 and Dr. Sarah Chen/FAC001). Login/profile resolution is email-based in code, so this does not block analytics resolution for these two seeded accounts.
- Courses: CSE301/CSE302 dept CSE faculty FAC001; ISE301 dept ISE FAC002; ECE301 dept ECE FAC003; ME301 dept ME FAC004; MBA201 dept MBA FAC005; MATH201 dept MATH faculty NULL.
- Enrollments (all 2025-26 sem 6, ENROLLED): Alice->CSE301,CSE302; Rahul->CSE301,CSE302; Meera->ISE301; Karan->ECE301. Sneha (MBA, sem2) has no enrollments.
- Timetable: CSE301 Mon 09:00-10:30, CSE302 Tue 11:00-12:30, ISE301 Wed 09:00-10:30, ECE301 Thu 14:00-15:30 (all 2025-26 sem 6). No Sunday/Saturday entries.
- Assignments: CSE301 "Graph Traversal..." due 2026-12-10, CSE302 "Schema Design..." due 2026-12-15 (created by FAC001), ISE301 "Network Protocol..." due 2026-12-12 (FAC002).
- Examinations: CSE301 MidSem 2026-10-12 (past), CSE302 EndSem 2026-11-20 (past), CSE301 "Academic Calendar" type Available 2026-12-06.
- Feedback: 2 rows, both status OPEN (category Facilities, student; category Faculty, anonymous).

## Widget-by-widget trace

| Dashboard | Widget | Frontend | API (method/path) | Backend | DB tables/records | Root cause | Fix area | Priority |
|---|---|---|---|---|---|---|---|---|
| Admin | Dashboard statistics (students/faculty/departments/courses) | `frontend/src/pages/admin/Dashboard.jsx:45-56` uses `useLiveApiData('/admin/analytics')` | GET `/api/admin/analytics` (`frontend/src/api/client.js`) | `AnalyticsController.adminAnalytics` (`AnalyticsController.java:39-43`, ADMIN) -> `AnalyticsService.adminAnalytics` (`AnalyticsService.java:193-233`) -> `user/student/faculty/department/course/enrollmentRepository.findAll()` | users/departments/courses/students/faculty/enrollments exist (3/6/7/5/5/6) | **D when backend not on 8080** (current runtime). With correct backend+admin JWT, should return non-zero counts. | Runtime/startup (backend). | P0 |
| Admin | Attendance by department | `AdminDashboard.jsx:60-67` BarChart `data.attendanceByDepartment` | GET `/api/admin/analytics` | `AnalyticsService.attendanceByDepartment()` (`AnalyticsService.java:395-417`) groups attendance by course.department | `attendance_records=0` (also no attendance entries). courses/departments exist. | **A (+D runtime).** No attendance records exist; service returns empty rows. | Seed/test data entry (attendance) or business process. | P2 |
| Admin | Grade distribution | `AdminDashboard.jsx:69-72` PieChart `gradeDistribution` | GET `/api/admin/analytics` | `AnalyticsService.gradeDistribution(resultRepository.findAll())` (`AnalyticsService.java:453-462`) | `results=0` | **A (+D runtime).** No result records. | Seed/test data entry (results) / publish results. | P2 |
| Admin | Feedback activity | `AdminDashboard.jsx:88-100` BarChart `feedbackSummary.byStatus` | GET `/api/admin/analytics` | `AnalyticsService.feedbackSummary()` (`AnalyticsService.java:507-528`) counts feedback by status | `feedback=2`, both OPEN | **D runtime / display condition.** Data exists and should produce `OPEN=2`. If backend not running, hook returns error+empty and chart shows "Feedback data unavailable." / empty. Code path is correct. | Runtime/startup; optionally distinguish error vs no-data. | P0/P3 |
| Student | Overall attendance | `frontend/src/pages/student/Dashboard.jsx:31-63` `data.attendance` | GET `/api/student/analytics` (`Dashboard.jsx:33`; `AnalyticsController.java:23-30`, roles STUDENT/FACULTY/ADMIN) | `AnalyticsService.studentAnalytics` (`AnalyticsService.java:100-149`) -> `resolveStudent` by email (`studentRepository.findByEmailIgnoreCase`) -> `attendanceRecordRepository.findAll()` filtered by student | Alice has 0 attendance_records; enrollments exist (CSE301,CSE302) | **A (+D runtime).** No attendance records for student. Identity resolution is valid for seeded Alice (email match exists). | Seed/test attendance data; runtime backend. | P2 |
| Student | Attendance by course | `StudentDashboard.jsx:73-82` `attendanceByCourse` | GET `/api/student/analytics` | `attendanceByCourse()` groups student's attendance by course (`AnalyticsService.java:327-353`) | attendance_records=0 | **A (+D runtime).** No attendance records. | Seed/test attendance data. | P2 |
| Student | Grade distribution | `StudentDashboard.jsx:83-86` `gradeDistribution` | GET `/api/student/analytics` | `resultRepository.findByStudentId()` + `gradeDistribution()` (`AnalyticsService.java:137-140,453-462`) | results=0 | **A (+D runtime).** No published results for student. | Seed/test result data. | P2 |
| Student | Today's classes | `StudentDashboard.jsx:90-108` `todayClasses` | GET `/api/student/analytics` | `todayClasses()` filters timetable by `LocalDate.now().getDayOfWeek()` name and enrolledCourseIds/semester (`AnalyticsService.java:485-505`) | Timetable has Mon-Thurs only; no Sunday entry. Today is 2026-12-06 (Sunday). | **F (+D runtime).** Date-dependent: no timetable row for Sunday. Would be non-empty on matching weekdays. | Expected behavior; add Sunday/test-day data only if needed. | P3 |
| Student | Upcoming examinations | `StudentDashboard.jsx:110-128` `upcomingExams` | GET `/api/student/analytics` | Filters exams by enrolled course IDs and `!exam.getExamDate().isBefore(today)` (`AnalyticsService.java:142-148`) | Alice enrolled CSE301/CSE302. Exams: CSE301 2026-10-12 past, CSE302 2026-11-20 past, CSE301 "Academic Calendar" 2026-12-06 (not before today) => 1 candidate | **D runtime / data-quality note.** With correct backend, should show CSE301 "Academic Calendar" (2026-12-06). It appears empty when API fails. Also exam id 3 title/type looks like calendar placeholder, not real exam (data quality). | Runtime/startup; optionally clean/label exam data. | P1/P3 |
| Student | Assignments submitted | `StudentDashboard.jsx:56-58` `assignmentCompletion` | GET `/api/student/analytics` | `assignmentCompletion()` counts assignments in enrolled courses vs submissions by student (`AnalyticsService.java:471-483`) | assignments for Alice courses=2 (CSE301,CSE302); assignment_submissions=0 | **A (+D runtime).** Not an empty chart but shows 0/2 when backend works; becomes "�?" on error. No submission records exist. | Seed/test submission data if demo needed. | P2 |
| Faculty | Class attendance | `frontend/src/pages/faculty/Dashboard.jsx:55-59` `data.attendance` | GET `/api/faculty/analytics` (`FacultyDashboard.jsx:27`; `AnalyticsController.java:31-37`, FACULTY/ADMIN) | `AnalyticsService.facultyAnalytics` (`AnalyticsService.java:152-192`) -> resolve faculty by email -> course IDs from faculty courses+timetable -> attendance filtered by courseIds | Dr. Sarah Chen (FAC001) owns CSE301/CSE302; attendance_records=0 | **A (+D runtime).** No attendance records for faculty courses. | Seed/test attendance data. | P2 |
| Faculty | Attendance by course | `FacultyDashboard.jsx:72-79` `attendanceByCourse` | GET `/api/faculty/analytics` | `attendanceByCourse()` over attendance records for faculty courseIds | attendance_records=0 | **A (+D runtime).** No attendance records. | Seed/test attendance data. | P2 |
| Faculty | Students needing attention | `FacultyDashboard.jsx:88-105` `lowAttendanceStudents` | GET `/api/faculty/analytics` | `lowAttendanceStudents()` returns students below threshold from attendance records (`AnalyticsService.java:354-375`) | attendance_records=0 | **A (+D runtime).** No attendance records means no below-threshold candidates can be computed. | Seed/test attendance data. | P2 |
| Faculty | Today's classes | `FacultyDashboard.jsx:107-123` `todayClasses` | GET `/api/faculty/analytics` | `todayClasses(courseIds, null, facultyId)` filtered by today/day and faculty/course (`AnalyticsService.java:485-505`) | FAC001 has Mon CSE301 and Tue CSE302 only; today Sunday 2026-12-06 | **F (+D runtime).** Date-dependent: no Sunday timetable for FAC001. | Expected behavior; test on weekday or add schedule. | P3 |
| Faculty | University feedback themes | `FacultyDashboard.jsx:81-84` PieChart `feedbackSummary.byCategory` | GET `/api/faculty/analytics` | `feedbackSummary()` over all feedback (`AnalyticsService.java:507-528`) | feedback=2 (Facilities, Faculty categories) exists | **D runtime / not data-missing.** With correct backend should show 2 categories. Empty only when API fails (error shows "Feedback data unavailable.") or in unreachable state. | Runtime/startup. | P0/P3 |

## Classification summary

- **A. No database records exist:** Admin attendance by department; Admin grade distribution; Student overall/course attendance; Student grade distribution; Student assignments submitted (zero submissions); Faculty class attendance; Faculty attendance by course; Faculty students needing attention.
- **B. Records exist but relationships missing:** No blocking relationship mismatch found for requested widgets. Note: all student/faculty rows have `user_id=NULL`, but analytics resolves by email and seeded accounts match; this is integrity debt, not the empty-widget cause for seeded users.
- **C. Incorrect query/filtering:** No incorrect query found for seeded accounts. Queries are broad (`findAll` + in-memory filtering) and role resolution is by email. Potential edge case only for non-seeded/mismatched emails (would throw profile-not-found), not current seeded demo IDs.
- **D. API request fails / wrong server / auth issue:** **Observed runtime blocker** — port 8080 served by Python static server (`python.exe -m http.server 8080`), not GMUMS backend; API probes return 501/404. This makes all live dashboard calls fail. Also stale localStorage auth without real backend can produce authenticated UI + failed API calls.
- **E. Frontend does not display existing data correctly:** No code defect found. Components render returned data; on error they show error/empty fallback labels.
- **F. Date-dependent no matching records for today:** Student today's classes (Sun, no timetable), Faculty today's classes (Sun, no timetable). Student upcoming exams would include CSE301 2026-12-06 when backend works.

## Recommended fixes (no changes applied)

1. **P0 Runtime:** Stop Python static server on 8080; start GMUMS Spring Boot backend on 8080 with required `DB_PASSWORD` and `JWT_SECRET`; verify `/api/health` and `/api/admin|student|faculty/analytics` return 200 with JWT.
2. **P1 Data quality:** Review exam id 3 (`Academic Calendar`, type `Available`, 2026-12-06) — it appears as upcoming exam for CSE301 students; confirm intended.
3. **P2 Demo data (only with approval):** Add attendance records, submissions, and published results through normal app flows or approved seed scripts if dashboards must show non-empty analytics.
4. **P3 UX/ops:** Consider startup self-check/banner when `/api` is served by wrong server; optionally add "No classes today" is already present (correct).

## Evidence references

- Frontend: `frontend/src/pages/student/Dashboard.jsx`, `frontend/src/pages/admin/Dashboard.jsx`, `frontend/src/pages/faculty/Dashboard.jsx`, `frontend/src/api/useLiveApiData.js`, `frontend/src/api/useApiData.js`, `frontend/src/api/client.js`, `frontend/src/config/runtime.js`, `frontend/vite.config.js`.
- Backend: `backend/src/main/java/com/gmu/university/controller/AnalyticsController.java`, `backend/src/main/java/com/gmu/university/service/AnalyticsService.java`, `backend/src/main/java/com/gmu/university/config/SecurityConfig.java`.
- DB: `gmums` read-only queries (counts + table rows listed above).
- Runtime: `netstat` port 8080 PID 23084 `python.exe`; HTTP probes 404/501 from that port.

*Inspection only. No code, schema, config, or data changed.*
