import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { useLiveApiData } from '../../api/useLiveApiData';
import { mapAttendance, mapCourse, mapFaculty, mapStudent } from '../../api/adapters';
import { hasUnsavedEdits, mergeAttendance, removeSavedEdits, toggleAttendanceEdit } from '../../utils/attendance';
import { Check, X, Save } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import BarChart from '../../components/charts/BarChart';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const todayIso = () => new Date().toISOString().split('T')[0];

export default function FacultyAttendance() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const {
    data: facultyList,
    error: facultyError,
    loading: facultyLoading,
    retry: retryFaculty,
    source: facultySource,
  } = useApiData('/faculty', [], mapFaculty);
  const {
    data: coursesData,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/courses', [], mapCourse);
  const {
    data: students,
    error: studentsError,
    loading: studentsLoading,
    retry: retryStudents,
    source: studentsSource,
  } = useApiData('/students', [], mapStudent);
  const {
    data: enrollments,
    error: enrollmentsError,
    loading: enrollmentsLoading,
    retry: retryEnrollments,
    source: enrollmentsSource,
  } = useApiData('/enrollments', []);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [serverMarks, setServerMarks] = useState({});
  const [draftEdits, setDraftEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const faculty = useMemo(() => facultyList.find((item) =>
    (user?.email && String(item.email).toLowerCase() === String(user.email).toLowerCase()) ||
    (user?.employeeId && String(item.employeeId) === String(user.employeeId))
  ), [facultyList, user]);

  const identityError = !facultyLoading && !faculty
    ? 'Unable to determine the signed-in faculty profile.'
    : null;

  const courses = useMemo(() => coursesData.filter((course) =>
    String(course.facultyId) === String(faculty?.id) || course.faculty === faculty?.name || course.faculty?.name === faculty?.name
  ), [coursesData, faculty]);

  useEffect(() => {
    if (!selectedCourse && courses.length) setSelectedCourse(String(courses[0].id));
  }, [courses, selectedCourse]);

  const selectedCourseObj = courses.find((course) => String(course.id) === String(selectedCourse));
  const recordPath = selectedCourse && selectedDate
    ? `/attendance?courseId=${encodeURIComponent(selectedCourse)}&from=${encodeURIComponent(selectedDate)}&to=${encodeURIComponent(selectedDate)}`
    : null;
  const {
    data: existingRecords,
    error: recordsError,
    loading: recordsLoading,
    refresh: refreshRecords,
    retry: retryRecords,
    source: recordsSource,
    isEmpty: recordsEmpty,
  } = useLiveApiData(recordPath, [], mapAttendance, { intervalMs: 30000 });

  const sessionKey = `${selectedCourse}|${selectedDate}`;

  useEffect(() => {
    setDraftEdits({});
    setServerMarks({});
  }, [sessionKey]);

  useEffect(() => {
    if (!recordPath) {
      setServerMarks({});
      return;
    }
    if (recordsError) return;
    const next = {};
    existingRecords.forEach((record) => {
      if (selectedCourse && String(record.courseId) !== String(selectedCourse)) return;
      if (selectedDate && String(record.attendanceDate || '').slice(0, 10) !== selectedDate) return;
      next[String(record.studentId)] = String(record.status || '').toLowerCase();
    });
    setServerMarks(next);
  }, [existingRecords, recordsError, recordPath, selectedCourse, selectedDate]);

  const attendance = useMemo(() => mergeAttendance(serverMarks, draftEdits), [serverMarks, draftEdits]);
  const dirty = hasUnsavedEdits(draftEdits);

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const studentsInCourse = useMemo(() => {
    if (!selectedCourse) return [];
    const enrolledIds = new Set(enrollments
      .filter((enrollment) => String(enrollment.courseId) === String(selectedCourse))
      .map((enrollment) => String(enrollment.studentId)));
    return students.filter((student) => enrolledIds.has(String(student.id)) || enrolledIds.has(student.usn));
  }, [selectedCourse, enrollments, students]);

  const handleMark = (studentId, status) => {
    setDraftEdits((current) => toggleAttendanceEdit(serverMarks, current, studentId, status));
  };

  const confirmDiscard = () => !dirty || window.confirm('You have unsaved attendance changes. Discard them?');

  const handleCourseChange = (event) => {
    if (!confirmDiscard()) {
      event.target.value = selectedCourse;
      return;
    }
    setSelectedCourse(event.target.value);
  };

  const handleDateChange = (event) => {
    if (!confirmDiscard()) {
      event.target.value = selectedDate;
      return;
    }
    setSelectedDate(event.target.value);
  };

  const handleReset = () => {
    if (!dirty) return;
    setDraftEdits({});
    setSaveError(null);
    addToast({ type: 'success', message: 'Unsaved attendance changes discarded.' });
  };

  const handleSave = async () => {
    if (!selectedCourse || !selectedDate) {
      addToast({ type: 'error', message: 'Select a course and date before saving attendance.' });
      return;
    }
    const edits = Object.entries(draftEdits);
    if (edits.length === 0) {
      addToast({ type: 'error', message: 'No unsaved attendance changes to save.' });
      return;
    }
    if (unmarkedCount > 0 && !window.confirm(`${unmarkedCount} student(s) are unmarked and will not be saved. Continue?`)) {
      return;
    }

    setSaving(true);
    setSaveError(null);
    const savedMarks = {};
    const failedStudents = [];
    let firstError = null;

    for (const [studentId, status] of edits) {
      try {
        await api.post('/attendance', {
          studentId: Number(studentId),
          courseId: Number(selectedCourse),
          attendanceDate: selectedDate,
          status: String(status).toUpperCase(),
        });
        savedMarks[String(studentId)] = status;
      } catch (error) {
        failedStudents.push(studentId);
        if (!firstError) firstError = error;
      }
    }

    if (Object.keys(savedMarks).length > 0) {
      setServerMarks((current) => ({ ...current, ...savedMarks }));
      setDraftEdits((current) => removeSavedEdits(current, Object.keys(savedMarks)));
      refreshRecords().catch(() => {});
    }

    setSaving(false);

    if (failedStudents.length > 0) {
      const message = `${firstError?.message || 'Unable to save attendance.'} ${failedStudents.length} unsaved mark(s) kept for retry.`;
      setSaveError(message);
      addToast({ type: 'error', message });
      return;
    }

    addToast({ type: 'success', message: `Attendance saved for ${selectedCourseObj?.code || 'course'} on ${selectedDate}.` });
  };

  const presentCount = studentsInCourse.filter((student) => attendance[String(student.id)] === 'present').length;
  const absentCount = studentsInCourse.filter((student) => attendance[String(student.id)] === 'absent').length;
  const unmarkedCount = Math.max(0, studentsInCourse.length - presentCount - absentCount);
  const chartData = [
    { label: 'Present', value: studentsInCourse.length ? Math.round((presentCount / studentsInCourse.length) * 100) : 0 },
    { label: 'Absent', value: studentsInCourse.length ? Math.round((absentCount / studentsInCourse.length) * 100) : 0 },
    { label: 'Unmarked', value: studentsInCourse.length ? Math.round((unmarkedCount / studentsInCourse.length) * 100) : 0 },
  ];

  const lookupError = facultyError || coursesError || studentsError || enrollmentsError || identityError;
  const lookupLoading = facultyLoading || coursesLoading || studentsLoading || enrollmentsLoading || Boolean(recordPath && recordsLoading);
  const retryLookups = () => {
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
    if (studentsError) retryStudents();
    if (enrollmentsError) retryEnrollments();
  };
  const pageSources = [facultySource, coursesSource, studentsSource, enrollmentsSource, ...(recordPath ? [recordsSource] : [])];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Attendance Management</h1>
          <p className="mt-1 text-sm text-gmu-muted">Mark attendance against live enrollment and register data.</p>
        </div>
        <DataSourceBadge source={pageSource} />
      </div>
      {lookupError && <ApiErrorState error={lookupError} onRetry={retryLookups} label="Unable to load courses, students, or enrollments." />}
      {lookupLoading && <ApiLoadingState label="Loading attendance register..." />}
      {recordsError && <ApiErrorState error={recordsError} onRetry={() => { retryRecords(); retryLookups(); }} label="Unable to load attendance records." />}
      {recordPath && !recordsLoading && !recordsError && recordsEmpty && <ApiEmptyState label="No attendance records for this course and date." />}
      {saveError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-l-4 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{saveError}</span>
          <Button variant="outline" size="sm" onClick={handleSave} disabled={saving}>Retry save</Button>
        </div>
      )}
      <Card>
        <Card.Body>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm text-gmu-charcoal">
              <span className="mb-1 block font-medium">Course</span>
              <select
                value={selectedCourse}
                onChange={handleCourseChange}
                className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              >
                <option value="">Select a course</option>
                {courses.map((course) => <option key={course.id} value={course.id}>{course.code || '—'} - {course.name || 'Unavailable'}</option>)}
              </select>
            </label>
            <label className="block text-sm text-gmu-charcoal">
              <span className="mb-1 block font-medium">Date</span>
              <input
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              />
            </label>
          </div>
        </Card.Body>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <Card.Header>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-gmu-charcoal">Students</h2>
                {dirty && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Unsaved changes</span>}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleSave} disabled={saving}>
                  <Save className="mr-2 h-4 w-4" />{saving ? 'Saving...' : 'Save'}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleReset} disabled={!dirty || saving}>Reset</Button>
              </div>
            </div>
          </Card.Header>
          <Card.Body className="space-y-2">
            {studentsInCourse.length === 0 && <p className="text-sm text-gmu-muted">No enrolled students found for this course.</p>}
            {studentsInCourse.map((student) => (
              <div key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-gmu-border px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gmu-charcoal">{student.name}</p>
                  <p className="text-xs text-gmu-muted">{student.usn || student.email}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={`Mark ${student.name} present`}
                    aria-pressed={attendance[String(student.id)] === 'present'}
                    onClick={() => handleMark(student.id, 'present')}
                    className={`rounded-md border px-3 py-1.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 ${
                      attendance[String(student.id)] === 'present' ? 'border-green-300 bg-green-100 text-green-700' : 'border-gmu-border text-gmu-muted hover:bg-gmu-cream'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Mark ${student.name} absent`}
                    aria-pressed={attendance[String(student.id)] === 'absent'}
                    onClick={() => handleMark(student.id, 'absent')}
                    className={`rounded-md border px-3 py-1.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 ${
                      attendance[String(student.id)] === 'absent' ? 'border-red-300 bg-red-100 text-red-700' : 'border-gmu-border text-gmu-muted hover:bg-gmu-cream'
                    }`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {studentsInCourse.length > 0 && (
              <p className="pt-2 text-xs text-gmu-muted">
                Unmarked students are not saved. Only students marked Present or Absent will be recorded.
              </p>
            )}
          </Card.Body>
        </Card>
        <Card>
          <Card.Header><h2 className="font-semibold text-gmu-charcoal">Session summary</h2></Card.Header>
          <Card.Body><BarChart data={chartData} label="Attendance session" color="bg-gmu-brown" max={100} /></Card.Body>
        </Card>
      </div>
    </div>
  );
}
