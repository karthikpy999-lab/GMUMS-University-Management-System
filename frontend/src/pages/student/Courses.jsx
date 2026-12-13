import { useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapStudent } from '../../api/adapters';
import { BookOpen } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function StudentCourses() {
  const { user } = useAuth();
  const {
    data: students,
    error: studentsError,
    loading: studentsLoading,
    retry: retryStudents,
    source: studentsSource,
  } = useApiData('/api/students', [], mapStudent);
  const {
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/api/courses', [], mapCourse);
  const {
    data: enrollments,
    error: enrollmentsError,
    loading: enrollmentsLoading,
    retry: retryEnrollments,
    source: enrollmentsSource,
  } = useApiData('/api/enrollments', []);

  const error = studentsError || coursesError || enrollmentsError;
  const loading = studentsLoading || coursesLoading || enrollmentsLoading;
  const sources = [studentsSource, coursesSource, enrollmentsSource];
  const badgeSource = sources.includes('none') ? 'none' : sources.includes('demo') ? 'demo' : null;
  const retry = () => {
    if (studentsError) retryStudents();
    if (coursesError) retryCourses();
    if (enrollmentsError) retryEnrollments();
  };

  const student = useMemo(() => students.find((item) =>
    String(item.id) === String(user?.id) || item.usn === user?.usn || item.email === user?.email
  ) || students[0], [students, user]);

  const enrolledCourses = useMemo(() => {
    const enrolledIds = new Set(enrollments
      .filter((enrollment) => String(enrollment.studentId) === String(student?.id) || enrollment.student?.usn === student?.usn)
      .map((enrollment) => String(enrollment.courseId)));
    return courses.filter((course) => enrolledIds.has(String(course.id)));
  }, [enrollments, courses, student]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
          <p className="text-gray-500">Enrolled courses for current semester</p>
        </div>
        <DataSourceBadge source={badgeSource} />
      </div>

      {loading && <ApiLoadingState label="Loading courses..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && enrolledCourses.length === 0 && <ApiEmptyState label="No enrolled courses found." />}

      {!loading && !error && enrolledCourses.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map((course) => (
              <Card key={course.id} className="group hover:shadow-md transition-shadow">
                <Card.Body className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                      {course.code || '—'}
                    </span>
                    <Badge variant="info" className="text-xs">
                      {course.credits} Credits
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                    <BookOpen className="w-5 h-5 text-gray-400 shrink-0" />
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {course.name || 'Unavailable'}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">
                    Faculty: {course.faculty || 'Unavailable'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Semester {course.semester || '—'}</span>
                    <span className="text-xs font-medium text-gray-600">
                      {course.studentCount} students
                    </span>
                  </div>
                </Card.Body>
              </Card>
            ))}
          </div>

          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4">Enrollment Summary</h3>
            <p className="text-sm text-gray-600">
              You are enrolled in {enrolledCourses.length} courses totaling{' '}
              <span className="font-semibold text-gray-900">
                {enrolledCourses.reduce((sum, c) => sum + c.credits, 0)}
              </span>{' '}
              credits for semester {enrolledCourses[0]?.semester || '—'}.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
