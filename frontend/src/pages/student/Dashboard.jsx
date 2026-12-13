import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLiveApiData } from '../../api/useLiveApiData';
import { Activity, BookOpen, CalendarClock, ClipboardList } from 'lucide-react';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const FALLBACK = {
  student: { name: 'Student', usn: '' },
  enrolledCourses: 0,
  attendance: { percentage: 0, totalClasses: 0, attended: 0 },
  attendanceByCourse: [],
  lowAttendanceCourses: [],
  gradeDistribution: {},
  averagePercentage: 0,
  assignmentCompletion: { total: 0, submitted: 0, percentage: 0 },
  upcomingExams: [],
  todayClasses: [],
  attendanceThreshold: 75,
  liveRefreshSeconds: 30,
};

const formatTime = (value) => value ? String(value).slice(0, 5) : '—';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, error, loading, refresh, retry, source, isEmpty } = useLiveApiData('/student/analytics', FALLBACK, undefined, { intervalMs: 30000 });
  const attendanceData = error ? [] : (data.attendanceByCourse || []).map((row) => ({ label: row.label, value: row.percentage }));
  const gradeData = error ? [] : Object.entries(data.gradeDistribution || {}).map(([label, value]) => ({ label, value }));
  const lowCourses = error ? [] : data.lowAttendanceCourses || [];
  const statValue = (value, suffix = '') => (error || value === undefined || value === null ? '—' : `${value}${suffix}`);
  const hideContent = loading || (source === 'live' && isEmpty);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Student Dashboard</h1>
          <p className="mt-1 text-sm text-gmu-muted">
            Welcome back, {data.student?.name || user?.name || 'Student'}
            {data.student?.usn ? ` · ${data.student.usn}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={source} />
          <Badge variant="success">Active</Badge>
          <Avatar src={user?.avatar} name={data.student?.name || user?.name || 'Student'} size="md" />
        </div>
      </div>

      {loading && <ApiLoadingState label="Loading analytics..." />}
      {error && <ApiErrorState error={error} onRetry={retry || refresh} />}
      {!loading && !error && source === 'live' && isEmpty && <ApiEmptyState label="No analytics available." />}

      {!hideContent && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Overall attendance" value={statValue(data.attendance?.percentage, '%')} icon="A" className="border-l-4 border-gmu-brown" trendLabel={error ? 'data unavailable' : `${data.attendance?.totalClasses || 0} recorded classes`} />
            <StatCard title="Enrolled courses" value={statValue(data.enrolledCourses)} icon="C" className="border-l-4 border-gmu-gold" trendLabel={error ? 'data unavailable' : 'current enrollment'} />
            <StatCard title="Assignments submitted" value={error ? '—' : `${data.assignmentCompletion?.submitted || 0}/${data.assignmentCompletion?.total || 0}`} icon="S" className="border-l-4 border-gmu-charcoal" trendLabel={error ? 'data unavailable' : `${data.assignmentCompletion?.percentage || 0}% complete`} />
            <StatCard title="Average marks" value={statValue(data.averagePercentage, '%')} icon="M" className="border-l-4 border-gmu-brown" trendLabel={error ? 'data unavailable' : 'published results'} />
          </div>

          {lowCourses.length > 0 && (
            <div className="rounded-lg border-l-4 border-yellow-500 bg-yellow-50/60 px-4 py-3 text-sm text-yellow-800">
              <span className="font-semibold">Attendance alert:</span> {lowCourses.length} course{lowCourses.length === 1 ? '' : 's'} below the {data.attendanceThreshold}% threshold.
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <Card.Header>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-gmu-charcoal">Attendance by course</h3>
                  <span className="text-xs text-gmu-muted">Live · {data.liveRefreshSeconds || 30}s</span>
                </div>
              </Card.Header>
              <Card.Body>
                <BarChart data={attendanceData} label="Course attendance" color="bg-gmu-brown" max={100} emptyLabel={error ? 'Attendance data unavailable.' : loading ? 'Loading attendance...' : 'No attendance records available.'} />
              </Card.Body>
            </Card>
            <Card>
              <Card.Header><h3 className="font-semibold text-gmu-charcoal">Grade distribution</h3></Card.Header>
              <Card.Body><PieChart data={gradeData} label="Grade distribution" emptyLabel={error ? 'Grade data unavailable.' : loading ? 'Loading grades...' : 'No published results available.'} /></Card.Body>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <Card.Header>
                <h3 className="flex items-center gap-2 font-semibold text-gmu-charcoal"><CalendarClock className="h-4 w-4" /> Today's classes</h3>
              </Card.Header>
              <Card.Body className="space-y-2">
                {error && <p className="text-sm text-gmu-muted">Schedule data unavailable.</p>}
                {!error && (data.todayClasses || []).length === 0 && <p className="text-sm text-gmu-muted">No classes scheduled for today.</p>}
                {!error && (data.todayClasses || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-md border border-gmu-border px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gmu-charcoal">{item.courseName}</p>
                      <p className="text-xs text-gmu-muted">{item.room || 'Room not set'}</p>
                    </div>
                    <span className="shrink-0 text-sm text-gmu-brown">{formatTime(item.startTime)} - {formatTime(item.endTime)}</span>
                  </div>
                ))}
              </Card.Body>
            </Card>
            <Card>
              <Card.Header>
                <h3 className="flex items-center gap-2 font-semibold text-gmu-charcoal"><ClipboardList className="h-4 w-4" /> Upcoming examinations</h3>
              </Card.Header>
              <Card.Body className="space-y-2">
                {error && <p className="text-sm text-gmu-muted">Examination data unavailable.</p>}
                {!error && (data.upcomingExams || []).length === 0 && <p className="text-sm text-gmu-muted">No upcoming examinations.</p>}
                {!error && (data.upcomingExams || []).map((exam) => (
                  <div key={exam.id} className="flex items-center justify-between gap-3 rounded-md border border-gmu-border px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gmu-charcoal">{exam.title}</p>
                      <p className="text-xs text-gmu-muted">{exam.courseName || exam.courseCode}</p>
                    </div>
                    <span className="shrink-0 text-sm text-gmu-brown">{String(exam.date || '').slice(0, 10) || '—'}</span>
                  </div>
                ))}
              </Card.Body>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Link to="/student/attendance" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
              <Activity className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">View attendance</span>
            </Link>
            <Link to="/student/courses" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
              <BookOpen className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">View courses</span>
            </Link>
            <Link to="/student/feedback" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
              <ClipboardList className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">Share feedback</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
