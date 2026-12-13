import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLiveApiData } from '../../api/useLiveApiData';
import { Activity, BarChart3, MessageSquare, Users } from 'lucide-react';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const FALLBACK = {
  students: 0,
  faculty: 0,
  departments: 0,
  courses: 0,
  enrollments: 0,
  attendance: { percentage: 0, totalClasses: 0 },
  attendanceByDepartment: [],
  enrollmentByDepartment: [],
  gradeDistribution: {},
  feedbackSummary: { byCategory: {}, byStatus: {} },
  academicYear: 'Not configured',
  liveRefreshSeconds: 30,
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const {
    data,
    error,
    loading,
    isEmpty,
    source,
    retry,
  } = useLiveApiData('/admin/analytics', FALLBACK, undefined, { intervalMs: 30000 });
  const attendanceData = error ? [] : (data.attendanceByDepartment || []).map((row) => ({ label: row.label, value: row.percentage }));
  const gradeData = error ? [] : Object.entries(data.gradeDistribution || {}).map(([label, value]) => ({ label, value }));
  const statValue = (value) => (error || value === undefined || value === null ? '—' : value);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-gmu-muted">University management overview from live records.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={source} />
          <Badge variant="info">Academic Year {data.academicYear || 'Not configured'}</Badge>
          <Badge variant="success">Super Admin</Badge>
          <Avatar src={user?.avatar} name={user?.name} size="md" />
        </div>
      </div>
      {loading ? (
        <ApiLoadingState label="Loading dashboard analytics..." />
      ) : error ? (
        <ApiErrorState error={error} onRetry={retry} label="Unable to load dashboard analytics." />
      ) : isEmpty ? (
        <ApiEmptyState label="No analytics records available." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total students" value={statValue(data.students)} icon="S" className="border-l-4 border-gmu-brown" trendLabel={error ? 'data unavailable' : 'registered'} />
            <StatCard title="Total faculty" value={statValue(data.faculty)} icon="F" className="border-l-4 border-gmu-gold" trendLabel={error ? 'data unavailable' : 'registered'} />
            <StatCard title="Departments" value={statValue(data.departments)} icon="D" className="border-l-4 border-gmu-charcoal" trendLabel={error ? 'data unavailable' : 'active'} />
            <StatCard title="Courses" value={statValue(data.courses)} icon="C" className="border-l-4 border-gmu-brown" trendLabel={error ? 'data unavailable' : 'offered'} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <Card.Header>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-gmu-charcoal">Attendance by department</h3>
                  <span className="text-xs text-gmu-muted">Auto-refresh · {data.liveRefreshSeconds || 30}s</span>
                </div>
              </Card.Header>
              <Card.Body><BarChart data={attendanceData} label="Department attendance" color="bg-gmu-brown" max={100} emptyLabel={error ? 'Attendance data unavailable.' : loading ? 'Loading attendance...' : 'No attendance records available.'} /></Card.Body>
            </Card>
            <Card>
              <Card.Header><h3 className="font-semibold text-gmu-charcoal">Grade distribution</h3></Card.Header>
              <Card.Body><PieChart data={gradeData} label="Grade distribution" emptyLabel={error ? 'Grade data unavailable.' : loading ? 'Loading grades...' : 'No published results available.'} /></Card.Body>
            </Card>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Link to="/admin/reports" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
              <BarChart3 className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">Reports &amp; analytics</span>
            </Link>
            <Link to="/admin/feedback" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
              <MessageSquare className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">Feedback management</span>
            </Link>
            <Link to="/admin/students" className="flex items-center gap-3 rounded-lg border border-gmu-border bg-white p-4 transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50">
              <Users className="h-5 w-5 text-gmu-brown" /><span className="text-sm font-medium text-gmu-charcoal">Student management</span>
            </Link>
          </div>
          <Card>
            <Card.Header><h3 className="flex items-center gap-2 font-semibold text-gmu-charcoal"><Activity className="h-4 w-4" /> Feedback activity</h3></Card.Header>
            <Card.Body>
              <BarChart
                data={error ? [] : Object.entries(data.feedbackSummary?.byStatus || {}).map(([label, value]) => ({ label, value }))}
                label="Feedback status"
                color="bg-gmu-gold"
                max={data.feedbackSummary?.total || 1}
                unit=""
                emptyLabel={error ? 'Feedback data unavailable.' : 'No feedback recorded yet.'}
              />
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
}
