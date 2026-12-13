import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLiveApiData } from '../../api/useLiveApiData';
import { Activity, ClipboardList, Users } from 'lucide-react';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const FALLBACK = {
  faculty: { name: 'Faculty' },
  courses: 0,
  students: 0,
  assignments: 0,
  pendingSubmissions: 0,
  attendance: { percentage: 0, totalClasses: 0 },
  attendanceByCourse: [],
  lowAttendanceStudents: [],
  todayClasses: [],
  feedbackSummary: { byCategory: {} },
  attendanceThreshold: 75,
  liveRefreshSeconds: 30,
};

const formatTime = (value) => value ? String(value).slice(0, 5) : '—';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const { data, loading, error, retry, source, isEmpty } = useLiveApiData('/faculty/analytics', FALLBACK, undefined, { intervalMs: 30000 });
  const attendanceData = error ? [] : (data.attendanceByCourse || []).map((row) => ({ label: row.label, value: row.percentage }));
  const feedbackData = error ? [] : Object.entries(data.feedbackSummary?.byCategory || {}).map(([label, value]) => ({ label, value }));
  const statValue = (value, suffix = '') => (error || value === undefined || value === null ? '—' : `${value}${suffix}`);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Faculty Dashboard</h1>
          <p className="mt-1 text-sm text-gmu-muted">Welcome back, {data.faculty?.name || user?.name || 'Faculty'}</p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={source} />
          <Badge variant="info">{data.faculty?.designation || 'Faculty'}</Badge>
          <Avatar src={user?.avatar} name={data.faculty?.name || user?.name || 'Faculty'} size="md" />
        </div>
      </div>
      {error && <ApiErrorState error={error} onRetry={retry} label="Unable to load dashboard analytics." />}
      {loading && <ApiLoadingState label="Loading analytics..." />}
      {isEmpty && !loading && !error && <ApiEmptyState label="No analytics data available." />}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="My courses" value={statValue(data.courses)} icon="C" className="border-l-4 border-gmu-brown" />
        <StatCard title="Students taught" value={statValue(data.students)} icon="S" className="border-l-4 border-gmu-gold" trendLabel={error ? 'data unavailable' : 'enrolled'} />
        <StatCard title="Class attendance" value={statValue(data.attendance?.percentage, '%')} icon="A" className="border-l-4 border-gmu-charcoal" trendLabel={error ? 'data unavailable' : `${data.attendance?.totalClasses || 0} records`} />
        <StatCard title="Pending submissions" value={statValue(data.pendingSubmissions)} icon="P" className="border-l-4 border-gmu-brown" />
      </div>

      {(data.lowAttendanceStudents || []).length > 0 && (
        <div className="rounded-lg border-l-4 border-yellow-500 bg-yellow-50/60 px-4 py-3 text-sm text-yellow-800">
          {data.lowAttendanceStudents.length} student(s) below the {data.attendanceThreshold}% attendance threshold.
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
          <Card.Body><BarChart data={attendanceData} label="Course attendance" color="bg-gmu-brown" max={100} emptyLabel={error ? 'Attendance data unavailable.' : loading ? 'Loading attendance...' : 'No attendance records available.'} /></Card.Body>
        </Card>
        <Card>
          <Card.Header><h3 className="font-semibold text-gmu-charcoal">University feedback themes</h3></Card.Header>
          <Card.Body><PieChart data={feedbackData} label="Feedback categories" emptyLabel={error ? 'Feedback data unavailable.' : loading ? 'Loading feedback...' : 'No feedback recorded yet.'} /></Card.Body>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <Card.Header><h3 className="flex items-center gap-2 font-semibold text-gmu-charcoal"><Activity className="h-4 w-4" /> Students needing attention</h3></Card.Header>
          <Card.Body className="space-y-2">
            {loading && <p className="text-sm text-gmu-muted">Loading analytics...</p>}
            {error && <p className="text-sm text-gmu-muted">Student attendance data unavailable.</p>}
            {!loading && !error && (data.lowAttendanceStudents || []).length === 0 && <p className="text-sm text-gmu-muted">No students below the threshold.</p>}
            {!error && (data.lowAttendanceStudents || []).map((student) => (
              <div key={student.studentId} className="flex items-center justify-between gap-3 rounded-md border border-gmu-border px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-gmu-charcoal">{student.name}</p>
                  <p className="text-xs text-gmu-muted">{student.usn}</p>
                </div>
                <span className="text-sm font-semibold text-yellow-700">{student.percentage}%</span>
              </div>
            ))}
          </Card.Body>
        </Card>
        <Card>
          <Card.Header><h3 className="font-semibold text-gmu-charcoal">Today's classes</h3></Card.Header>
          <Card.Body className="space-y-2">
            {error && <p className="text-sm text-gmu-muted">Schedule data unavailable.</p>}
            {!loading && !error && (data.todayClasses || []).length === 0 && <p className="text-sm text-gmu-muted">No classes scheduled for today.</p>}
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
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/faculty/attendance" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
          <Activity className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">Mark attendance</span>
        </Link>
        <Link to="/faculty/assignments" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
          <ClipboardList className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">Review assignments</span>
        </Link>
        <Link to="/faculty/students" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
          <Users className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">View students</span>
        </Link>
      </div>
    </div>
  );
}
