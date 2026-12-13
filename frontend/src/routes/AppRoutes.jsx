import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useNavigate } from 'react-router-dom';
import Login from '../pages/auth/Login';
import Welcome from '../pages/welcome/Welcome';
import PortalLayout from '../layouts/PortalLayout';
import { useAuth } from '../context/AuthContext';
import StudentDashboard from '../pages/student/Dashboard';
import StudentTimetable from '../pages/student/Timetable';
import StudentAttendance from '../pages/student/Attendance';
import StudentCourses from '../pages/student/Courses';
import StudentAssignments from '../pages/student/Assignments';
import StudentExaminations from '../pages/student/Examinations';
import StudentResults from '../pages/student/Results';
import StudentAnnouncements from '../pages/student/Announcements';
import StudentEvents from '../pages/student/Events';
import StudentResources from '../pages/student/Resources';
import StudentID from '../pages/student/ID';
import StudentProfile from '../pages/student/Profile';
import StudentSettings from '../pages/student/Settings';
import StudentFeedback from '../pages/student/Feedback';
import FacultyDashboard from '../pages/faculty/Dashboard';
import FacultyClasses from '../pages/faculty/Classes';
import FacultyTimetable from '../pages/faculty/Timetable';
import FacultyAttendance from '../pages/faculty/Attendance';
import FacultyAssignments from '../pages/faculty/Assignments';
import FacultyMarks from '../pages/faculty/Marks';
import FacultyStudents from '../pages/faculty/Students';
import FacultyAnnouncements from '../pages/faculty/Announcements';
import FacultyProfile from '../pages/faculty/Profile';
import FacultySettings from '../pages/faculty/Settings';
import FacultyFeedback from '../pages/faculty/Feedback';
import AdminDashboard from '../pages/admin/Dashboard';
import AdminProfile from '../pages/admin/Profile';
import AdminStudents from '../pages/admin/Students';
import AdminFaculty from '../pages/admin/Faculty';
import AdminDepartments from '../pages/admin/Departments';
import AdminCourses from '../pages/admin/Courses';
import AdminAcademic from '../pages/admin/Academic';
import AdminTimetable from '../pages/admin/Timetable';
import AdminRequests from '../pages/admin/Requests';
import AdminAnnouncements from '../pages/admin/Announcements';
import AdminEvents from '../pages/admin/Events';
import AdminAccounts from '../pages/admin/Accounts';
import AdminReports from '../pages/admin/Reports';
import AdminFeedback from '../pages/admin/Feedback';
import AdminSettings from '../pages/admin/Settings';
import NotFound from '../pages/NotFound';

function GuestRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/welcome" replace /> : <Login />;
}

function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    const knownRoles = ['student', 'faculty', 'admin'];
    return <Navigate to={knownRoles.includes(user?.role) ? `/${user.role}` : '/unauthorized'} replace />;
  }
  return children || <Outlet />;
}

function UnauthorizedRoute() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">Unauthorized account</h1>
        <p className="mt-2 text-sm text-gray-600">
          This demo account does not have a recognized portal role. Sign in with a student, faculty, or admin account.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
          className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Return to login
        </button>
      </div>
    </div>
  );
}

function LogoutRoute() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  return null;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <GuestRoute />,
  },
  {
    path: '/login',
    element: <GuestRoute />,
  },
  {
    path: '/logout',
    element: <LogoutRoute />,
  },
  {
    path: '/unauthorized',
    element: <UnauthorizedRoute />,
  },
  {
    path: '/welcome',
    element: (
      <ProtectedRoute>
        <Welcome />
      </ProtectedRoute>
    ),
  },
  {
    path: '/student',
    element: (
      <ProtectedRoute allowedRoles={['student']}>
        <PortalLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <StudentDashboard /> },
      { path: 'timetable', element: <StudentTimetable /> },
      { path: 'attendance', element: <StudentAttendance /> },
      { path: 'courses', element: <StudentCourses /> },
      { path: 'assignments', element: <StudentAssignments /> },
      { path: 'examinations', element: <StudentExaminations /> },
      { path: 'results', element: <StudentResults /> },
      { path: 'announcements', element: <StudentAnnouncements /> },
      { path: 'events', element: <StudentEvents /> },
      { path: 'resources', element: <StudentResources /> },
      { path: 'id', element: <StudentID /> },
      { path: 'profile', element: <StudentProfile /> },
      { path: 'settings', element: <StudentSettings /> },
      { path: 'feedback', element: <StudentFeedback /> },
    ],
  },
  {
    path: '/faculty',
    element: (
      <ProtectedRoute allowedRoles={['faculty']}>
        <PortalLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <FacultyDashboard /> },
      { path: 'classes', element: <FacultyClasses /> },
      { path: 'timetable', element: <FacultyTimetable /> },
      { path: 'attendance', element: <FacultyAttendance /> },
      { path: 'assignments', element: <FacultyAssignments /> },
      { path: 'marks', element: <FacultyMarks /> },
      { path: 'students', element: <FacultyStudents /> },
      { path: 'announcements', element: <FacultyAnnouncements /> },
      { path: 'profile', element: <FacultyProfile /> },
      { path: 'settings', element: <FacultySettings /> },
      { path: 'feedback', element: <FacultyFeedback /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <PortalLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'profile', element: <AdminProfile /> },
      { path: 'students', element: <AdminStudents /> },
      { path: 'faculty', element: <AdminFaculty /> },
      { path: 'departments', element: <AdminDepartments /> },
      { path: 'courses', element: <AdminCourses /> },
      { path: 'academic', element: <AdminAcademic /> },
      { path: 'timetable', element: <AdminTimetable /> },
      { path: 'requests', element: <AdminRequests /> },
      { path: 'announcements', element: <AdminAnnouncements /> },
      { path: 'events', element: <AdminEvents /> },
      { path: 'accounts', element: <AdminAccounts /> },
      { path: 'reports', element: <AdminReports /> },
      { path: 'feedback', element: <AdminFeedback /> },
      { path: 'settings', element: <AdminSettings /> },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
]);

export default router;
