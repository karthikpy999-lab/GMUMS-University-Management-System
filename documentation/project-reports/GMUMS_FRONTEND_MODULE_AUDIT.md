# GMUMS Frontend Module Audit (Phase 1 - evidence-based)

Legend: A=Fully connected to backend+DB, B=Partially connected, C=Browser-local only, D=Mock/demo only, E=Not implemented.

## Admin
- Dashboard (`admin/Dashboard.jsx`) - **A**. Uses `/admin/analytics` live API; loading/error/empty states.
- Feedback (`admin/Feedback.jsx`) - **A/B**. Uses `/admin/feedback` and PUT response API; real data. Needs live UI verification.
- Reports (`admin/Reports.jsx`) - **A**. Uses `/admin/analytics` live API; CSV export from live data.
- Attendance analytics (via dashboard) - **A/B**. Backend analytics real; depends on persisted records.
- Courses (`admin/Courses.jsx`) - **B->A (fixed this session)**. Real `/api/courses/departments/faculty` CRUD; removed mock fallback/local-save-on-error.
- Departments (`admin/Departments.jsx`) - **B->A (fixed this session)**. Real `/api/departments` CRUD; removed mock/local fallback.
- Students (`admin/Students.jsx`) - **B->A (fixed this session)**. Real `/api/students/departments` CRUD; removed mock/local fallback.
- Faculty (`admin/Faculty.jsx`) - **B->A (fixed this session)**. Real `/api/faculty/departments` CRUD; removed mock/local fallback.
- Announcements (`admin/Announcements.jsx`) - **B**. Uses `/api/announcements` via useApiData but still has MOCK fallback import/param; CRUD handlers need verification.
- Events (`admin/Events.jsx`) - **B**. Uses `/api/events` but still has MOCK fallback import/param.
- Timetable (`admin/Timetable.jsx`) - **B/D**. Uses `/api/timetable` but has MOCK_TIMETABLE fallback.
- Academic/Exams (`admin/Academic.jsx`) - **B/D**. Uses exams API with MOCK fallback.
- Requests (`admin/Requests.jsx`) - **D/C**. Hardcoded local requests; approve/reject mutates local state only; no backend.
- Accounts (`admin/Accounts.jsx`) - **C (intentional/explicit)**. localStorage only; UI now labeled browser-local/no server sync.
- Settings (`admin/Settings.jsx`) - **C**. localStorage preferences only.
- Profile (`admin/Profile.jsx`) - **C/D**. Local demo save message; no backend profile endpoint.

## Faculty
- Dashboard (`faculty/Dashboard.jsx`) - **A**. `/faculty/analytics` live API.
- Attendance (`faculty/Attendance.jsx`) - **A**. Real attendance APIs; scoped server-side.
- Assignments (`faculty/Assignments.jsx`) - **A (fixed)**. Real assignments/submissions APIs; no local/mock fallback.
- Marks (`faculty/Marks.jsx`) - **A (fixed)**. Real results API; no local/mock fallback.
- Feedback (`faculty/Feedback.jsx`) - **A/B**. Real feedback submit/summary APIs.
- Students (`faculty/Students.jsx`) - **B/D**. Uses APIs with MOCK fallbacks.
- Classes (`faculty/Classes.jsx`) - **B/D**. Uses APIs with MOCK fallbacks.
- Timetable (`faculty/Timetable.jsx`) - **B/D**. Uses API with MOCK fallbacks.
- Announcements (`faculty/Announcements.jsx`) - **B**. Real API post path; had mock fallback import; local-save fallback removed.
- Profile (`faculty/Profile.jsx`) - **B**. Real PUT `/api/faculty/{id}`; misleading local fallback removed.
- Settings (`faculty/Settings.jsx`) - **C**. localStorage preferences only.

## Student
- Dashboard (`student/Dashboard.jsx`) - **A**. `/student/analytics` live API.
- Attendance (`student/Attendance.jsx`) - **A**. Real attendance/courses/analytics APIs.
- Assignments (`student/Assignments.jsx`) - **A (fixed)**. Real assignments/submissions APIs; server-side ownership checks.
- Results (`student/Results.jsx`) - **A (fixed)**. Real results API (server-scoped); mock removed.
- Feedback (`student/Feedback.jsx`) - **A**. Real submit/mine APIs.
- Announcements (`student/Announcements.jsx`) - **B/D**. API with MOCK fallback.
- Courses (`student/Courses.jsx`) - **B/D**. API with MOCK fallbacks.
- Events (`student/Events.jsx`) - **B/D**. API with MOCK fallback.
- Examinations (`student/Examinations.jsx`) - **B/D**. API with MOCK fallbacks.
- Timetable (`student/Timetable.jsx`) - **B/D**. API with MOCK fallbacks.
- ID (`student/ID.jsx`) - **B/D**. API with MOCK fallback.
- Profile (`student/Profile.jsx`) - **B**. Real PUT `/api/students/{id}`; misleading local fallback removed.
- Resources (`student/Resources.jsx`) - **D**. Static mock links only; no backend resource module.
- Settings (`student/Settings.jsx`) - **C**. localStorage preferences only.

## Key notes
- Backend already has real endpoints for departments/courses/students/faculty/enrollments/timetable/attendance/assignments/submissions/results/exams/announcements/events/notifications/feedback/analytics/auth.
- Main remaining risk: pages with mock fallbacks may still show demo data in demo mode or confuse users; some CRUD pages still need full local-fallback removal and end-to-end live verification.
- No schema-destructive changes made.
