import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapFaculty, mapStudent } from '../../api/adapters';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import BarChart from '../../components/charts/BarChart';
import DataTable from '../../components/ui/DataTable';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function FacultyStudents() {
  const { user } = useAuth();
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
  const faculty = useMemo(() => facultyList.find((item) =>
    String(item.id) === String(user?.id) || item.email === user?.email || item.employeeId === user?.employeeId
  ) || facultyList[0], [facultyList, user]);
  const facultyCourses = useMemo(() => courses.filter((course) =>
    String(course.facultyId) === String(faculty?.id) || course.faculty === faculty?.name || course.faculty?.name === faculty?.name
  ), [courses, faculty]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState('all');

  const enrolledStudentIds = useMemo(() => {
    const ids = new Set();
    enrollments.forEach((enrollment) => {
      if (facultyCourses.some((course) => String(course.id) === String(enrollment.courseId))) {
        ids.add(String(enrollment.studentId));
        if (enrollment.student?.usn) ids.add(enrollment.student.usn);
      }
    });
    return ids;
  }, [enrollments, facultyCourses]);

  const baseStudents = useMemo(() => {
    const fromEnrollments = students.filter((student) => enrolledStudentIds.has(String(student.id)) || enrolledStudentIds.has(student.usn));
    return fromEnrollments.length > 0
      ? fromEnrollments
      : students.filter((student) => student.department === faculty?.department);
  }, [students, enrolledStudentIds, faculty?.department]);

  const departmentOptions = useMemo(
    () => Array.from(new Set(baseStudents.map((student) => student.department))),
    [baseStudents]
  );

  const courseStudents = baseStudents.filter((student) =>
    selectedCourse === 'all' || enrollments.some((enrollment) =>
      String(enrollment.studentId) === String(student.id) && String(enrollment.courseId) === String(selectedCourse)
    )
  );

  const visibleStudents = courseStudents.filter((student) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || Object.values(student).some((value) =>
      String(value ?? '').toLowerCase().includes(query)
    );
    return matchesSearch && (department === 'all' || student.department === department);
  });

  const deptChart = Array.from(
    visibleStudents.reduce(
      (map, student) => map.set(student.department, (map.get(student.department) || 0) + 1),
      new Map()
    ),
    ([label, value]) => ({
      label,
      value: visibleStudents.length ? Math.round((value / visibleStudents.length) * 100) : 0,
    })
  );

  const columns = [
    {
      key: 'name',
      label: 'Student',
      render: (_, student) => (
        <div className="flex items-center gap-3">
          <Avatar src={student.avatar} name={student.name} size="sm" />
          <span className="whitespace-nowrap font-medium text-gmu-charcoal">{student.name || 'Unavailable'}</span>
        </div>
      ),
    },
    { key: 'usn', label: 'USN', render: (value) => <span className="font-mono text-xs">{value || '—'}</span> },
    { key: 'department', label: 'Department', render: (value) => value || 'Unavailable' },
    { key: 'semester', label: 'Semester', render: (value) => `Semester ${value || '—'}` },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={value === 'Active' ? 'success' : 'warning'} className="text-xs">
          {value || 'Active'}
        </Badge>
      ),
    },
  ];

  const pageError = facultyError || coursesError || studentsError || enrollmentsError;
  const pageLoading = facultyLoading || coursesLoading || studentsLoading || enrollmentsLoading;
  const retryAll = () => {
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
    if (studentsError) retryStudents();
    if (enrollmentsError) retryEnrollments();
  };
  const pageSources = [facultySource, coursesSource, studentsSource, enrollmentsSource];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';
  const studentsEmpty = !pageError && !pageLoading && visibleStudents.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Students</h1>
          <p className="mt-1 text-sm text-gmu-muted">View students enrolled in your courses</p>
        </div>
        <DataSourceBadge source={pageSource} />
      </div>
      {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load students." />}
      {pageLoading && <ApiLoadingState label="Loading students..." />}

      <Card>
        <Card.Body className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="md:col-span-2">
              <label htmlFor="faculty-course-filter" className="mb-1 block text-sm font-medium text-gmu-charcoal">
                Filter by course
              </label>
              <select
                id="faculty-course-filter"
                value={selectedCourse}
                onChange={(event) => setSelectedCourse(event.target.value)}
                className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 text-sm text-gmu-charcoal focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              >
                <option value="all">All My Courses</option>
                {facultyCourses.map((course) => (
                  <option key={course.id} value={course.id}>{course.code || 'Unavailable'}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-w-md">
            <h2 className="mb-3 text-sm font-semibold text-gmu-charcoal">Students by Department</h2>
            <BarChart
              data={deptChart}
              label="Students"
              color="bg-gmu-brown"
              max={100}
              emptyLabel={pageError ? 'Student data unavailable.' : 'No students available.'}
            />
          </div>
        </Card.Body>
      </Card>

      <DataTable
        columns={columns}
        data={courseStudents}
        searchable
        sortable
        filterKey="department"
        filterOptions={departmentOptions}
        pageSize={8}
        searchValue={search}
        onSearchChange={setSearch}
        filterValue={department}
        onFilterChange={setDepartment}
        emptyLabel={studentsEmpty ? <ApiEmptyState label="No students match the current filters" /> : undefined}
      />
    </div>
  );
}
