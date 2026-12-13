import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapFaculty, mapResult, mapStudent } from '../../api/adapters';
import { Save } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import BarChart from '../../components/charts/BarChart';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const stripLocal = (row) => {
  if (!row) return row;
  const { __local, __localAction, ...rest } = row;
  return rest;
};

const getGrade = (mark) => {
  if (mark === '' || mark === null || mark === undefined) return '-';
  const n = Number(mark);
  if (Number.isNaN(n)) return '-';
  if (n >= 90) return 'A+';
  if (n >= 80) return 'A';
  if (n >= 70) return 'B+';
  if (n >= 60) return 'B';
  if (n >= 50) return 'C';
  return 'F';
};

export default function FacultyMarks() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const {
    data: facultyList,
    error: facultyError,
    loading: facultyLoading,
    retry: retryFaculty,
    source: facultySource,
  } = useApiData('/api/faculty', [], mapFaculty);
  const {
    data: coursesData,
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
  const [selectedCourse, setSelectedCourse] = useState('');
  const [marksByCourse, setMarksByCourse] = useState({});
  const resultPath = selectedCourse ? `/api/results?courseId=${encodeURIComponent(selectedCourse)}` : null;
  const {
    data: results,
    setData: setResults,
    error: resultsError,
    loading: resultsLoading,
    retry: retryResults,
    source: resultsSource,
    isEmpty: resultsIsEmpty,
  } = useApiData(resultPath, [], mapResult);

  const courses = useMemo(() => coursesData.filter((course) =>
    String(course.facultyId) === String(faculty?.id) || course.faculty === faculty?.name || course.faculty?.name === faculty?.name
  ), [coursesData, faculty]);
  const selectedCourseObj = courses.find((course) => String(course.id) === String(selectedCourse));

  useEffect(() => {
    if (!results.some((result) => result?.studentId && result?.courseId)) return;
    setMarksByCourse((prev) => {
      const next = { ...prev };
      results.forEach((result) => {
        if (!next[result.courseId]) next[result.courseId] = {};
        next[result.courseId][String(result.studentId)] = String(result.marks ?? '');
      });
      return next;
    });
  }, [results]);

  const studentsInCourse = useMemo(() => {
    if (!selectedCourse) return [];
    const enrolledIds = new Set(enrollments
      .filter((enrollment) => String(enrollment.courseId) === String(selectedCourse))
      .map((enrollment) => String(enrollment.studentId)));
    const enrolled = students.filter((student) => enrolledIds.has(String(student.id)) || enrolledIds.has(student.usn));
    if (enrolled.length > 0) return enrolled;
    return students.filter((student) => student.department === (selectedCourseObj?.department || faculty?.department));
  }, [selectedCourse, enrollments, students, selectedCourseObj?.department, faculty?.department]);

  const marks = marksByCourse[selectedCourse] || {};

  const handleMarkChange = (studentId, value) => {
    if (value === '') {
      setMarksByCourse((prev) => ({ ...prev, [selectedCourse]: { ...(prev[selectedCourse] || {}), [studentId]: '' } }));
      return;
    }
    const num = Number(value);
    if (Number.isNaN(num) || num < 0 || num > 100) return;
    setMarksByCourse((prev) => ({ ...prev, [selectedCourse]: { ...(prev[selectedCourse] || {}), [studentId]: String(num) } }));
  };

  const handleSave = async () => {
    if (!selectedCourse) {
      addToast({ type: 'error', message: 'Select a course before saving marks.' });
      return;
    }
    if (studentsInCourse.length === 0) {
      addToast({ type: 'warning', message: 'No students found for the selected course.' });
      return;
    }
    const enteredStudents = studentsInCourse.filter((student) => marks[student.id] !== '' && marks[student.id] !== undefined);
    if (enteredStudents.length === 0) {
      addToast({ type: 'error', message: 'Enter marks for at least one student.' });
      return;
    }
    try {
      const courseId = Number(selectedCourse);
      if (!Number.isFinite(courseId)) throw new Error('Offline course data');
      const savedResults = await Promise.all(enteredStudents.map((student) => {
        const studentId = Number(student.id);
        if (!Number.isFinite(studentId)) throw new Error('Offline student data');
        const existing = results.find((result) =>
          String(result.studentId) === String(student.id) && String(result.courseId) === String(selectedCourse) && result.id);
        const existingRow = existing ? stripLocal(existing) : null;
        const payload = {
          studentId,
          courseId,
          marksObtained: Number(marks[student.id]),
          totalMarks: 100,
          grade: getGrade(marks[student.id]),
          status: 'PUBLISHED',
        };
        return existingRow && Number.isFinite(Number(existingRow.id))
          ? api.put(`/api/results/${existingRow.id}`, payload)
          : api.post('/api/results', payload);
      }));
      setResults((prev) => {
        const next = [...prev];
        savedResults.forEach((saved) => {
          const mapped = stripLocal(mapResult(saved));
          const index = next.findIndex((result) => String(result.id) === String(mapped.id)
            || (String(result.studentId) === String(mapped.studentId) && String(result.courseId) === String(mapped.courseId)));
          if (index >= 0) next[index] = mapped;
          else next.push(mapped);
        });
        return next;
      });
      addToast({ type: 'success', message: `Marks saved for ${selectedCourseObj?.code || 'course'} (${enteredStudents.length}/${studentsInCourse.length}).` });
    } catch (error) {
      addToast({ type: 'error', message: error?.message || 'Unable to save marks.' });
    }
  };

  const distribution = useMemo(() => {
    const buckets = { 'A+/A': 0, 'B+/B': 0, 'C': 0, 'F/Empty': 0 };
    studentsInCourse.forEach((s) => {
      const g = getGrade(marks[s.id]);
      if (g === 'A+' || g === 'A') buckets['A+/A'] += 1;
      else if (g === 'B+' || g === 'B') buckets['B+/B'] += 1;
      else if (g === 'C') buckets['C'] += 1;
      else buckets['F/Empty'] += 1;
    });
    const total = Math.max(studentsInCourse.length, 1);
    return Object.entries(buckets).map(([label, count]) => ({ label, value: Math.round((count / total) * 100) }));
  }, [studentsInCourse, marks]);

  const pageError = resultsError || facultyError || coursesError || studentsError || enrollmentsError;
  const pageLoading = resultsLoading || facultyLoading || coursesLoading || studentsLoading || enrollmentsLoading;
  const retryAll = () => {
    if (resultsError) retryResults();
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
    if (studentsError) retryStudents();
    if (enrollmentsError) retryEnrollments();
  };
  const pageSources = [facultySource, coursesSource, studentsSource, enrollmentsSource, ...(resultPath ? [resultsSource] : [])];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';
  const resultsEmpty = !pageError && !pageLoading && Boolean(selectedCourse) && resultsIsEmpty && results.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Marks Management</h1>
          <p className="text-gray-500">Enter and manage student marks</p>
        </div>
        <DataSourceBadge source={pageSource} />
      </div>
      {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load marks." />}
      {pageLoading && <ApiLoadingState label="Loading marks..." />}

      <Card>
        <Card.Body className="p-6">
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex flex-col gap-2 md:w-64">
              <label htmlFor="marks-course" className="text-sm font-medium text-gray-700">Select Course</label>
              <select
                id="marks-course"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="">-- Select Course --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name || 'Unavailable'}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button variant="primary" onClick={handleSave} disabled={!selectedCourse}>
                <Save className="w-4 h-4 mr-2" />
                Save Marks
              </Button>
            </div>
          </div>

          {selectedCourse ? (
            <div className="border-t border-gray-200 pt-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-600">Student Marks Entry ({selectedCourseObj?.code || 'â€”'})</span>
                <span className="text-sm text-gray-400">Save publishes marks to the server</span>
              </div>
              {resultsEmpty && <ApiEmptyState label="No published marks found for this course." />}
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Student</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">USN</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Marks (0-100)</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentsInCourse.map((s) => (
                      <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-800">
                          <span>{s.name}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 font-mono">{s.usn}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={marks[s.id] ?? ''}
                            onChange={(e) => handleMarkChange(s.id, e.target.value)}
                            className="w-24 px-2 py-1.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            placeholder="0"
                            aria-label={`Marks for ${s.name}`}
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 font-mono">{getGrade(marks[s.id])}</td>
                      </tr>
                    ))}
                    {studentsInCourse.length === 0 && (
                      <tr>
                        <td colSpan="4" className="px-4 py-8"><ApiEmptyState label="No students found for this course." /></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="max-w-md">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Grade Distribution</h3>
                <BarChart data={distribution} label="Percentage" color="bg-indigo-500" max={100} emptyLabel="No marks data" />
              </div>
            </div>
          ) : (
            <div className="border-t border-gray-200 pt-6 text-sm text-gray-500">Select a course to enter marks.</div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

