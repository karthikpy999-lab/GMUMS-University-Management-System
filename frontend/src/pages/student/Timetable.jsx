import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapTimetable } from '../../api/adapters';
import { DEMO_MODE } from '../../config/runtime';
import { buildStudentTimetablePath } from '../../utils/timetable';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function StudentTimetable() {
  const { user } = useAuth();
  const semester = user?.semester || '';
  const timetablePath = buildStudentTimetablePath({
    semester,
    demoMode: DEMO_MODE,
    demoAcademicYear: '2025-26',
  });
  const {
    data: timetableData,
    error: timetableError,
    loading: timetableLoading,
    retry: retryTimetable,
    source: timetableSource,
  } = useApiData(timetablePath, [], mapTimetable);
  const {
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/api/courses', [], mapCourse);
  const [selectedDay, setSelectedDay] = useState('Monday');

  const error = timetableError || coursesError;
  const loading = timetableLoading || coursesLoading;
  const sources = [timetableSource, coursesSource];
  const badgeSource = sources.includes('none') ? 'none' : sources.includes('demo') ? 'demo' : null;
  const retry = () => {
    if (timetableError) retryTimetable();
    if (coursesError) retryCourses();
  };

  const timetable = useMemo(() => {
    const courseById = new Map(courses.map((course) => [String(course.id), course]));
    return timetableData.map((entry) => {
      const course = courseById.get(String(entry.courseId));
      return {
        ...entry,
        subject: entry.subject || course?.name || 'Unavailable',
        faculty: entry.faculty && entry.faculty !== 'Unknown' ? entry.faculty : course?.faculty || '—',
        courseCode: entry.courseCode || course?.code || '—',
      };
    });
  }, [timetableData, courses]);

  const dayClasses = timetable.filter((entry) => entry.day === selectedDay);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Timetable</h1>
          <p className="text-gray-500">Weekly class schedule for {user?.department || '—'}</p>
        </div>
        <DataSourceBadge source={badgeSource} />
      </div>

      {loading && <ApiLoadingState label="Loading timetable..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && timetableData.length === 0 && <ApiEmptyState label="No timetable entries available." />}

      {!loading && !error && timetableData.length > 0 && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-4">
            {DAYS.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedDay === day
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          <Card>
            <Card.Header className="pb-3">
              <h3 className="font-semibold text-gray-900">{selectedDay} Schedule</h3>
            </Card.Header>
            <Card.Body>
              {dayClasses.length > 0 ? (
                <div className="space-y-3">
                  {dayClasses.map((cls) => (
                    <div key={`${cls.courseCode}-${cls.time}`} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 rounded-xl border border-gray-200 bg-white shadow-sm">
                      <div className="sm:w-32 shrink-0">
                        <p className="font-mono font-bold text-gray-800 text-sm">{cls.time}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800">{cls.subject}</p>
                        <p className="text-sm text-gray-500">{cls.courseCode}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-gray-500">{cls.faculty}</span>
                        <Badge variant="info" className="text-xs">{cls.classroom}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-gray-500">
                  No classes scheduled for {selectedDay}
                </div>
              )}
            </Card.Body>
          </Card>

          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4">Weekly Overview</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {DAYS.map((day) => {
                const count = timetable.filter((t) => t.day === day).length;
                return (
                  <div key={day} className="flex flex-col items-center gap-2 p-3 rounded-lg border border-gray-200 bg-white">
                    <p className="text-xs font-medium text-gray-600">{day.slice(0, 3)}</p>
                    <Badge variant="primary" className="text-xs">
                      {count} classes
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
