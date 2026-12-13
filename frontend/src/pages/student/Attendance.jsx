import { useMemo } from 'react';
import { useLiveApiData } from '../../api/useLiveApiData';
import { mapAttendance, mapCourse } from '../../api/adapters';
import { buildStudentAttendanceView, DEFAULT_ATTENDANCE_THRESHOLD } from '../../utils/studentAttendance';
import BarChart from '../../components/charts/BarChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const ANALYTICS_FALLBACK = {
  attendanceThreshold: DEFAULT_ATTENDANCE_THRESHOLD,
  attendance: { totalClasses: 0, attended: 0, absent: 0, percentage: 0 },
  attendanceByCourse: [],
  lowAttendanceCourses: [],
  liveRefreshSeconds: 30,
};

export default function StudentAttendance() {
  const {
    data: records,
    error: recordsError,
    loading: recordsLoading,
    retry: retryRecords,
    source: recordsSource,
  } = useLiveApiData('/attendance', [], mapAttendance, { intervalMs: 30000 });
  const {
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
  } = useLiveApiData('/courses', [], mapCourse, { intervalMs: 60000 });
  const {
    data: analytics,
    error: analyticsError,
    retry: retryAnalytics,
  } = useLiveApiData('/student/analytics', ANALYTICS_FALLBACK, undefined, { intervalMs: 30000 });

  const view = useMemo(() => buildStudentAttendanceView({
    records,
    recordsError,
    courses,
    coursesError,
    analytics,
    analyticsError,
  }), [records, recordsError, courses, coursesError, analytics, analyticsError]);

  const summary = view.summary;
  const safeRecords = Array.isArray(records) ? records : [];
  const courseById = useMemo(() => new Map(
    (Array.isArray(courses) ? courses : []).map((course) => [String(course.id), course])
  ), [courses]);
  const sortedRecords = safeRecords.slice().sort((left, right) =>
    String(right.attendanceDate || right.date || '').localeCompare(String(left.attendanceDate || left.date || '')) ||
    Number(right.id || 0) - Number(left.id || 0)
  );

  const initialLoading = recordsLoading && recordsSource === 'pending';
  const showSummary = !recordsError && !initialLoading && view.hasRecords && summary;
  const badgeSource = recordsSource === 'demo' ? 'demo' : recordsSource === 'none' ? 'none' : null;

  const retry = () => {
    retryRecords();
    if (coursesError) retryCourses();
    if (analyticsError) retryAnalytics();
  };

  const courseNameFor = (record) =>
    record.courseName || courseById.get(String(record.courseId))?.name || '—';

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">My Attendance</h1>
          <DataSourceBadge source={badgeSource} />
        </div>
        <p className="mt-1 text-sm text-gmu-muted">Saved attendance records from the university register.</p>
      </div>

      {recordsError && <ApiErrorState error={recordsError} onRetry={retry} label="Unable to load your attendance records." />}

      {!recordsError && initialLoading && <ApiLoadingState label="Loading attendance..." />}

      {!recordsError && !initialLoading && view.analyticsError && (
        <div className="rounded-lg border-l-4 border-blue-500 bg-blue-50/60 px-4 py-3 text-sm text-blue-800">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Analytics is temporarily unavailable. Attendance totals below are calculated from your saved records.</span>
            <button type="button" onClick={retryAnalytics} className="self-start font-semibold underline sm:self-auto">Retry</button>
          </div>
        </div>
      )}

      {!recordsError && !initialLoading && view.coursesError && (
        <div className="rounded-lg border-l-4 border-yellow-500 bg-yellow-50/60 px-4 py-3 text-sm text-yellow-800">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Course details could not be refreshed. Showing saved course information where available.</span>
            <button type="button" onClick={retryCourses} className="self-start font-semibold underline sm:self-auto">Retry</button>
          </div>
        </div>
      )}

      {!recordsError && !initialLoading && view.showEmpty && (
        <ApiEmptyState label="No attendance records found for this student." />
      )}

      {showSummary && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Overall attendance"
              value={`${summary.overall.percentage}%`}
              icon="A"
              className="border-l-4 border-gmu-brown"
              trendLabel={`${summary.overall.totalClasses} recorded classes`}
            />
            <StatCard title="Classes attended" value={summary.overall.attended} icon="P" className="border-l-4 border-gmu-gold" />
            <StatCard title="Classes missed" value={summary.overall.absent} icon="M" className="border-l-4 border-gmu-charcoal" />
            <StatCard
              title="Warning threshold"
              value={`${view.threshold}%`}
              icon="T"
              className="border-l-4 border-gmu-brown"
            />
          </div>

          {summary.lowCourses.length > 0 && (
            <div className="rounded-lg border-l-4 border-yellow-500 bg-yellow-50/60 px-4 py-3 text-sm text-yellow-800">
              Below threshold: {summary.lowCourses.map((row) => row.courseCode || row.label).join(', ')}
            </div>
          )}

          <Card>
            <Card.Header><h2 className="font-semibold text-gmu-charcoal">Course-wise attendance</h2></Card.Header>
            <Card.Body className="space-y-4">
              <BarChart
                data={summary.chartData}
                label="Course attendance"
                color="bg-gmu-brown"
                max={100}
                emptyLabel="No course attendance data available."
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="text-xs uppercase text-gmu-muted">
                    <tr>
                      <th className="py-2">Course</th>
                      <th>Classes</th>
                      <th>Attended</th>
                      <th>Missed</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.courses.map((row) => (
                      <tr key={String(row.courseId)} className="border-t border-gmu-border">
                        <td className="py-3">
                          <p className="font-medium text-gmu-charcoal">{row.courseCode || row.label}</p>
                          {row.courseName && <p className="text-xs text-gmu-muted">{row.courseName}</p>}
                        </td>
                        <td>{row.totalClasses}</td>
                        <td>{row.attended}</td>
                        <td>{row.absent}</td>
                        <td>
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{row.percentage}%</span>
                            <Badge variant={row.atRisk ? 'warning' : 'success'}>{row.atRisk ? 'Below threshold' : 'On track'}</Badge>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {coursesLoading && <p className="text-xs text-gmu-muted">Refreshing course details...</p>}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-gmu-charcoal">Attendance history</h2>
                <span className="text-xs text-gmu-muted">Most recent first</span>
              </div>
            </Card.Header>
            <Card.Body className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs uppercase text-gmu-muted">
                  <tr>
                    <th className="py-2">Date</th>
                    <th>Course</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRecords.map((record) => (
                    <tr key={record.id} className="border-t border-gmu-border">
                      <td className="py-3">{String(record.attendanceDate || record.date || '').slice(0, 10)}</td>
                      <td>
                        <p className="font-medium text-gmu-charcoal">{record.courseCode || courseById.get(String(record.courseId))?.code || '—'}</p>
                        <p className="text-xs text-gmu-muted">{courseNameFor(record)}</p>
                      </td>
                      <td>
                        <Badge variant={String(record.status).toUpperCase() === 'PRESENT' ? 'success' : 'warning'}>
                          {record.status}
                        </Badge>
                      </td>
                      <td className="text-gmu-muted">{record.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
}
