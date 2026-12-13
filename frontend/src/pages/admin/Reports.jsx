import { useMemo, useState } from 'react';
import { useLiveApiData } from '../../api/useLiveApiData';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const FALLBACK = {
  students: 0,
  faculty: 0,
  departments: 0,
  courses: 0,
  enrollments: 0,
  activeStudents: 0,
  attendance: { percentage: 0, totalClasses: 0 },
  attendanceByDepartment: [],
  enrollmentByDepartment: [],
  gradeDistribution: {},
  feedbackSummary: { total: 0, averageRating: 0, byCategory: {}, byStatus: {} },
  academicYear: 'Not configured',
  liveRefreshSeconds: 30,
};

export default function AdminReports() {
  const { addToast } = useToast();
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [generatedAt, setGeneratedAt] = useState(null);
  const {
    data,
    error,
    loading,
    isEmpty,
    source,
    retry,
  } = useLiveApiData('/admin/analytics', FALLBACK, undefined, { intervalMs: 30000 });

  const statValue = (value, suffix = '') => (error || value === undefined || value === null ? '—' : `${value}${suffix}`);
  const departments = error ? [] : data.enrollmentByDepartment || [];
  const visibleDepartments = useMemo(
    () => departments.filter((row) => departmentFilter === 'all' || row.label === departmentFilter),
    [departments, departmentFilter]
  );
  const attendanceRows = useMemo(
    () => error ? [] : (data.attendanceByDepartment || []).filter((row) => departmentFilter === 'all' || row.label === departmentFilter),
    [data.attendanceByDepartment, departmentFilter, error]
  );
  const totalStudents = visibleDepartments.reduce((sum, row) => sum + Number(row.students || 0), 0);
  const distributionData = visibleDepartments.map((row) => ({
    label: row.label,
    value: totalStudents ? Math.round((Number(row.students || 0) / totalStudents) * 100) : 0,
    students: row.students,
  }));
  const attendanceData = attendanceRows.map((row) => ({ label: row.label, value: row.percentage }));
  const gradeData = error ? [] : Object.entries(data.gradeDistribution || {}).map(([label, value]) => ({ label, value }));
  const academicYear = data.academicYear || 'Not configured';

  const handleGenerate = () => {
    if (error) {
      addToast({ type: 'error', message: 'Live analytics are unavailable. Retry before generating a snapshot.' });
      return;
    }
    setGeneratedAt(new Date().toLocaleString());
    addToast({ type: 'success', message: `Live report snapshot generated for ${academicYear}.` });
  };

  const handleExportCsv = () => {
    if (error) {
      addToast({ type: 'error', message: 'Live analytics are unavailable. Retry before exporting CSV.' });
      return;
    }
    const rows = [
      ['GM University Analytics Report', academicYear],
      ['Generated At', generatedAt || new Date().toLocaleString()],
      ['Department Filter', departmentFilter === 'all' ? 'All Departments' : departmentFilter],
      [],
      ['Department Distribution'],
      ['Department', 'Students', 'Faculty', 'Courses', 'Enrollments', 'Share (%)'],
      ...distributionData.map((row) => {
        const department = visibleDepartments.find((item) => item.label === row.label) || {};
        return [row.label, row.students, department.faculty, department.courses, department.enrollments, row.value];
      }),
      [],
      ['Attendance Overview'],
      ['Department', 'Attendance (%)', 'Total Classes'],
      ...attendanceData.map((row, index) => [row.label, row.value, attendanceRows[index]?.totalClasses || 0]),
      [],
      ['Grade Distribution'],
      ['Grade', 'Results'],
      ...gradeData.map((row) => [row.label, row.value]),
    ];
    const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    try {
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `gmu-report-${academicYear.replace(/[^a-z0-9-]/gi, '-')}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
      addToast({ type: 'success', message: 'Live report data exported as CSV.' });
    } catch {
      addToast({ type: 'error', message: 'Unable to export the CSV. Please try again.' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Reports &amp; Analytics</h1>
          <p className="mt-1 text-sm text-gmu-muted">Academic year {academicYear} · live university records</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={source} />
          <label className="text-sm text-gmu-charcoal">
            <span className="mr-2 font-medium">Department</span>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className="rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
            >
              <option value="all">All</option>
              {departments.map((row) => <option key={row.departmentId} value={row.label}>{row.label}</option>)}
            </select>
          </label>
          <Button variant="outline" size="sm" onClick={handleGenerate}>Generate snapshot</Button>
          <Button variant="primary" size="sm" onClick={handleExportCsv}>Export CSV</Button>
          <Button variant="ghost" size="sm" onClick={retry}>Refresh</Button>
        </div>
      </div>
      {loading ? (
        <ApiLoadingState label="Loading analytics..." />
      ) : error ? (
        <ApiErrorState error={error} onRetry={retry} label="Unable to load analytics." />
      ) : isEmpty ? (
        <ApiEmptyState label="No analytics records available." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Students" value={statValue(data.students)} icon="S" className="border-l-4 border-gmu-brown" />
            <StatCard title="Faculty" value={statValue(data.faculty)} icon="F" className="border-l-4 border-gmu-gold" />
            <StatCard title="Enrollments" value={statValue(data.enrollments)} icon="E" className="border-l-4 border-gmu-charcoal" />
            <StatCard title="Overall attendance" value={statValue(data.attendance?.percentage, '%')} icon="A" className="border-l-4 border-gmu-brown" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <Card.Header><h2 className="font-semibold text-gmu-charcoal">Student distribution</h2></Card.Header>
              <Card.Body><BarChart data={distributionData} label="Student distribution" color="bg-gmu-brown" max={100} emptyLabel={error ? 'Enrollment data unavailable.' : 'No enrollment records available.'} /></Card.Body>
            </Card>
            <Card>
              <Card.Header><h2 className="font-semibold text-gmu-charcoal">Attendance overview</h2></Card.Header>
              <Card.Body><BarChart data={attendanceData} label="Attendance overview" color="bg-gmu-gold" max={100} emptyLabel={error ? 'Attendance data unavailable.' : 'No attendance records available.'} /></Card.Body>
            </Card>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <Card.Header><h2 className="font-semibold text-gmu-charcoal">Grade distribution</h2></Card.Header>
              <Card.Body><PieChart data={gradeData} label="Grade distribution" emptyLabel={error ? 'Grade data unavailable.' : 'No published results available.'} /></Card.Body>
            </Card>
            <Card>
              <Card.Header><h2 className="font-semibold text-gmu-charcoal">Feedback quality</h2></Card.Header>
              <Card.Body>
                <StatCard title="Average feedback rating" value={error || data.feedbackSummary?.averageRating === undefined ? '—' : `${data.feedbackSummary.averageRating}/5`} icon="R" className="border-l-4 border-gmu-gold" />
                <div className="mt-5">
                  <BarChart
                    data={error ? [] : Object.entries(data.feedbackSummary?.byCategory || {}).map(([label, value]) => ({ label, value }))}
                    label="Feedback categories"
                    color="bg-gmu-brown"
                    max={data.feedbackSummary?.total || 1}
                    unit=""
                    emptyLabel={error ? 'Feedback data unavailable.' : 'No feedback recorded yet.'}
                  />
                </div>
              </Card.Body>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
