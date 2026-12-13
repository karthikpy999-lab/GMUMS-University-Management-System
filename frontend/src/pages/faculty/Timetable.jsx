import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapFaculty, mapTimetable } from '../../api/adapters';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import BarChart from '../../components/charts/BarChart';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function FacultyTimetable() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const facultyRef = user?.id || user?.employeeId || '';
  const facultyQuery = facultyRef ? `?facultyId=${encodeURIComponent(facultyRef)}` : '';
  const {
    data: facultyList,
    error: facultyError,
    loading: facultyLoading,
    retry: retryFaculty,
    source: facultySource,
  } = useApiData('/api/faculty', [], mapFaculty);
  const {
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/api/courses', [], mapCourse);
  const {
    data: timetableData,
    error: timetableError,
    loading: timetableLoading,
    retry: retryTimetable,
    source: timetableSource,
  } = useApiData(`/api/timetable${facultyQuery}`, [], mapTimetable);
  const faculty = useMemo(() => facultyList.find((item) =>
    String(item.id) === String(user?.id) || item.email === user?.email || item.employeeId === user?.employeeId
  ) || facultyList[0], [facultyList, user]);
  const [dayFilter, setDayFilter] = useState('All');

  const schedule = useMemo(() => {
    const byCode = new Map(courses.map((course) => [course.code, course]));
    return timetableData
      .filter((entry) => String(entry.facultyId) === String(faculty?.id) || entry.faculty === faculty?.name || entry.faculty === 'Unknown')
      .map((entry) => {
        const course = byCode.get(entry.courseCode) || courses.find((item) => String(item.id) === String(entry.courseId));
        return {
          ...entry,
          subject: entry.subject || course?.name || (coursesError ? 'Unavailable' : ''),
          courseCode: entry.courseCode || course?.code || '',
          semester: entry.semester || course?.semester || '—',
        };
      })
      .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || String(a.time).localeCompare(String(b.time)));
  }, [timetableData, courses, faculty, coursesError]);

  const filtered = schedule.filter((t) => dayFilter === 'All' || t.day === dayFilter);
  const classesPerDay = DAYS.map((day) => ({ label: day.slice(0, 3), value: schedule.filter((t) => t.day === day).length }));

  const pageError = facultyError || coursesError || timetableError;
  const pageLoading = facultyLoading || coursesLoading || timetableLoading;
  const retryAll = () => {
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
    if (timetableError) retryTimetable();
  };
  const pageSources = [facultySource, coursesSource, timetableSource];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';
  const scheduleEmpty = !pageError && !pageLoading && filtered.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Timetable</h1>
          <p className="text-gray-500">Weekly teaching schedule</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataSourceBadge source={pageSource} />
          {['All', ...DAYS].map((d) => (
            <Button key={d} size="sm" variant={dayFilter === d ? 'primary' : 'outline'} onClick={() => { setDayFilter(d); if (d !== 'All') addToast({ type: 'info', message: `Showing ${d} schedule.` }); }}>
              {d === 'All' ? 'All' : d.slice(0, 3)}
            </Button>
          ))}
        </div>
      </div>
      {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load your timetable." />}
      {pageLoading && <ApiLoadingState label="Loading timetable..." />}

      <Card>
        <Card.Body className="p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Classes Per Day</h3>
          <div className="max-w-lg">
            <BarChart data={classesPerDay} label="Classes" unit="" color="bg-indigo-500" max={Math.max(...classesPerDay.map((d) => d.value), 1)} emptyLabel={pageError ? 'Timetable data unavailable.' : 'No timetable data'} />
          </div>
        </Card.Body>
      </Card>

      <Card>
        <Card.Header className="pb-3">
          <h3 className="font-semibold text-gray-900">Weekly Schedule</h3>
        </Card.Header>
        <Card.Body>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Day</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Time</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Subject</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Classroom</th>
                  <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Semester</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={`${t.day}-${t.time}-${t.courseCode}`} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{t.day}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 font-mono">{t.time}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{t.subject || 'Unavailable'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 font-mono">{t.classroom || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.semester}</td>
                  </tr>
                ))}
                {scheduleEmpty && (
                  <tr><td colSpan="5" className="px-4 py-8"><ApiEmptyState label="No classes scheduled." /></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
