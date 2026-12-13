import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapFaculty, mapStudent, mapTimetable } from '../../api/adapters';
import { Building, Users, CalendarClock } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function FacultyClasses() {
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
    data: students,
    error: studentsError,
    loading: studentsLoading,
    retry: retryStudents,
    source: studentsSource,
  } = useApiData('/api/students', [], mapStudent);
  const {
    data: enrollments,
    error: enrollmentsError,
    loading: enrollmentsLoading,
    retry: retryEnrollments,
    source: enrollmentsSource,
  } = useApiData('/api/enrollments', []);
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
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [modalMode, setModalMode] = useState('details');

  const classes = useMemo(() => {
    const owned = courses.filter((course) =>
      String(course.facultyId) === String(faculty?.id) || course.faculty === faculty?.name || course.faculty?.name === faculty?.name);
    return owned.map((course) => {
      const enrolledIds = new Set(enrollments
        .filter((enrollment) => String(enrollment.courseId) === String(course.id))
        .map((enrollment) => String(enrollment.studentId)));
      const enrolledStudents = students.filter((student) =>
        enrolledIds.has(String(student.id)) || enrolledIds.has(student.usn));
      const schedule = timetableData.filter((entry) =>
        String(entry.courseId) === String(course.id) || entry.courseCode === course.code || entry.subject === course.name);
      return {
        ...course,
        enrolledStudents,
        schedule,
        classroom: schedule[0]?.classroom || 'TBA',
      };
    });
  }, [courses, enrollments, students, timetableData, faculty]);

  const selectedClass = classes.find((c) => c.id === selectedClassId) || null;
  const totalStudents = classes.reduce((sum, c) => sum + c.enrolledStudents.length, 0);

  const openClass = (id, mode) => {
    setSelectedClassId(id);
    setModalMode(mode);
  };

  const pageError = facultyError || coursesError || studentsError || enrollmentsError || timetableError;
  const pageLoading = facultyLoading || coursesLoading || studentsLoading || enrollmentsLoading || timetableLoading;
  const retryAll = () => {
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
    if (studentsError) retryStudents();
    if (enrollmentsError) retryEnrollments();
    if (timetableError) retryTimetable();
  };
  const pageSources = [facultySource, coursesSource, studentsSource, enrollmentsSource, timetableSource];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';
  const classesEmpty = !pageLoading && !pageError && classes.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Classes</h1>
          <p className="text-gray-500">Courses assigned to you this semester</p>
        </div>
        <DataSourceBadge source={pageSource} />
      </div>
      {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load your classes." />}
      {pageLoading && <ApiLoadingState label="Loading classes..." />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((cls) => (
          <Card key={cls.id}>
            <Card.Body className="p-5">
              <div className="flex items-center justify-between mb-4 gap-2">
                <span className="text-xs font-bold text-green-600 uppercase tracking-wider">{cls.code || '—'}</span>
                <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">{cls.credits} Credits</span>
              </div>
              <h3 className="font-bold text-gray-900 text-lg mb-2">{cls.name || 'Unavailable'}</h3>
              <div className="space-y-2 text-sm text-gray-600 mb-6">
                <p><span className="font-medium text-gray-800">Students:</span> {cls.enrolledStudents.length}</p>
                <p><span className="font-medium text-gray-800">Classroom:</span> {cls.classroom}</p>
                <p><span className="font-medium text-gray-800">Department:</span> {cls.department || 'Unavailable'}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="w-full" onClick={() => openClass(cls.id, 'students')}>
                  View Students
                </Button>
                <Button variant="primary" size="sm" className="w-full" onClick={() => openClass(cls.id, 'details')}>
                  Manage Class
                </Button>
              </div>
            </Card.Body>
          </Card>
        ))}
        {classesEmpty && (
          <Card className="md:col-span-2 lg:col-span-3">
            <Card.Body className="p-8"><ApiEmptyState label="No classes assigned." /></Card.Body>
          </Card>
        )}
      </div>

      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Building className="w-4 h-4" />Faculty Summary</h3>
        <p className="text-sm text-gray-600">
          You are assigned to teach <span className="font-semibold text-gray-900">{classes.length} courses</span> with{' '}
          <span className="font-semibold text-gray-900">{totalStudents} enrolled students</span> across {faculty?.department || 'Unavailable'}.
        </p>
      </div>

      <Modal
        isOpen={!!selectedClass}
        onClose={() => setSelectedClassId(null)}
        title={selectedClass ? `${selectedClass.code || '—'} - ${selectedClass.name || 'Unavailable'}` : 'Class Details'}
        className="max-w-2xl"
      >
        {selectedClass && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="info">{selectedClass.department || 'Unavailable'}</Badge>
              <Badge variant="success">{selectedClass.enrolledStudents.length} Students</Badge>
              <Badge variant="warning">{selectedClass.classroom}</Badge>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant={modalMode === 'details' ? 'primary' : 'outline'} onClick={() => setModalMode('details')}>Details</Button>
              <Button size="sm" variant={modalMode === 'students' ? 'primary' : 'outline'} onClick={() => setModalMode('students')}>Students</Button>
            </div>

            {modalMode === 'details' ? (
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex items-center gap-2"><CalendarClock className="w-4 h-4 text-gray-500" /><span className="font-medium">Schedule</span></div>
                {selectedClass.schedule.length > 0 ? (
                  <div className="space-y-2">
                    {selectedClass.schedule.map((slot) => (
                      <div key={`${slot.day}-${slot.time}-${slot.classroom}`} className="p-3 rounded-lg border border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <span>{slot.day} • {slot.time}</span>
                        <span className="font-mono text-gray-600">{slot.classroom || '—'}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No timetable slots found.</p>
                )}
                <div className="pt-2">
                  <Button
                    size="sm"
                    onClick={() => addToast({ type: 'success', message: `${selectedClass.code} class details reviewed.` })}
                  >
                    Mark Reviewed
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-700"><Users className="w-4 h-4 text-gray-500" /><span className="font-medium">Enrolled Students</span></div>
                {selectedClass.enrolledStudents.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                    {selectedClass.enrolledStudents.map((s) => (
                      <div key={s.id} className="px-3 py-2 flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray-800">{s.name}</span>
                        <span className="font-mono text-gray-500 text-xs">{s.usn}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No enrolled students found.</p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
