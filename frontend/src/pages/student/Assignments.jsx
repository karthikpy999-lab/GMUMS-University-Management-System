import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapAssignment, mapCourse } from '../../api/adapters';
import { useToast } from '../../context/ToastContext';
import { FileText, CheckCircle, Clock, Search } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const fmt = (v) => (v ? new Date(v).toLocaleString() : '—');

export default function StudentAssignments() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { data: assignmentData, setData: setAssignments, error: assignmentsError, loading: assignmentsLoading, retry: retryAssignments, source: assignmentsSource } = useApiData('/api/assignments', [], mapAssignment);
  const { data: students, error: studentsError, loading: studentsLoading, retry: retryStudents, source: studentsSource } = useApiData('/api/students', []);
  const { data: submissionsData, setData: setSubmissions, error: submissionsError, loading: submissionsLoading, retry: retrySubmissions, source: submissionsSource } = useApiData('/api/submissions', []);
  const { data: courses, error: coursesError, loading: coursesLoading, retry: retryCourses, source: coursesSource } = useApiData('/api/courses', [], mapCourse);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [submittingId, setSubmittingId] = useState(null);

  const currentStudent = useMemo(() => students.find((student) =>
    (user?.studentId && String(student.id) === String(user.studentId))
    || (user?.email && String(student.email || '').toLowerCase() === String(user.email).toLowerCase())
    || (user?.usn && String(student.usn || '').toLowerCase() === String(user.usn).toLowerCase())
  ) || null, [students, user]);
  const studentId = Number(user?.studentId || currentStudent?.id);
  const submissions = useMemo(() => {
    if (!Number.isFinite(studentId)) return [];
    return submissionsData.filter((item) => String(item.studentId) === String(studentId));
  }, [submissionsData, studentId]);

  const error = assignmentsError || submissionsError || coursesError || studentsError;
  const loading = assignmentsLoading || submissionsLoading || coursesLoading || studentsLoading;
  const sources = [assignmentsSource, submissionsSource, coursesSource, studentsSource];
  const badgeSource = sources.includes('none') ? 'none' : sources.includes('demo') ? 'demo' : 'live';
  const retry = () => { if (assignmentsError) retryAssignments(); if (submissionsError) retrySubmissions(); if (coursesError) retryCourses(); if (studentsError) retryStudents(); };
  const courseById = useMemo(() => new Map(courses.map((course) => [String(course.id), course])), [courses]);

  const assignments = useMemo(() => assignmentData.map((assignment) => {
    const course = courseById.get(String(assignment.courseId));
    const submission = submissions.find((item) => String(item.assignmentId) === String(assignment.id));
    const normalizedStatus = String(submission?.status || '').toUpperCase();
    return {
      ...assignment,
      course: assignment.course || course?.name || 'Unavailable',
      courseCode: assignment.courseCode || course?.code || '—',
      submission,
      status: normalizedStatus === 'GRADED' ? 'graded' : (submission ? 'submitted' : (assignment.status || 'pending')),
    };
  }), [assignmentData, submissions, courseById]);

  const filteredAssignments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assignments.filter((a) => {
      const matchesQuery = !q || a.title.toLowerCase().includes(q) || a.course.toLowerCase().includes(q) || String(a.courseCode).toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [assignments, query, statusFilter]);

  const handleSubmit = async (id) => {
    const assignment = assignments.find((item) => item.id === id);
    const assignmentId = Number(id);
    const resolvedStudentId = Number(studentId);
    if (!assignment || !Number.isFinite(assignmentId) || !Number.isFinite(resolvedStudentId)) {
      addToast({ type: 'error', message: 'Unable to identify your student profile. Please sign in again.' });
      return;
    }
    setSubmittingId(assignmentId);
    try {
      const saved = await api.post('/api/submissions', {
        assignmentId,
        studentId: resolvedStudentId,
        fileName: `${assignment.title || 'assignment'}.txt`,
        fileUrl: `submissions/${assignmentId}-${resolvedStudentId}`,
        status: 'SUBMITTED',
      });
      const savedSubmission = saved && typeof saved === 'object' ? saved : null;
      setSubmissions((prev) => {
        const next = [...prev];
        const idx = next.findIndex((item) => String(item.assignmentId) === String(assignmentId) && String(item.studentId) === String(resolvedStudentId));
        const row = savedSubmission || { assignmentId, studentId: resolvedStudentId, status: 'SUBMITTED' };
        if (idx >= 0) next[idx] = { ...next[idx], ...row }; else next.push(row);
        return next;
      });
      setAssignments((prev) => prev.map((item) => item.id !== id ? item : { ...item, status: 'submitted' }));
      addToast({ type: 'success', message: 'Assignment submitted successfully.' });
      await retrySubmissions();
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to submit assignment.' });
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
          <p className="text-gray-500">Track your assignments, submissions, marks, and feedback</p>
        </div>
        <DataSourceBadge source={badgeSource} />
      </div>

      {loading && <ApiLoadingState label="Loading assignments..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && assignmentData.length === 0 && <ApiEmptyState label="No assignments available." />}

      {!loading && !error && assignmentData.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs font-medium text-gray-500">Total</span><span className="text-2xl font-bold text-gray-900">{assignments.length}</span></div></div>
            <div className="bg-white rounded-xl border border-gray-200 p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs font-medium text-gray-500">Submitted</span><span className="text-2xl font-bold text-green-600">{assignments.filter((a) => a.submission).length}</span></div></div>
            <div className="bg-white rounded-xl border border-gray-200 p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs font-medium text-gray-500">Pending</span><span className="text-2xl font-bold text-yellow-600">{assignments.filter((a) => !a.submission).length}</span></div></div>
          </div>

          <Card>
            <Card.Header className="pb-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-gray-500" /><h3 className="font-semibold text-gray-900">Assignment List</h3></div>
                <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
                  <div className="sm:w-64"><Input placeholder="Search assignments" value={query} onChange={(e) => setQuery(e.target.value)} leftIcon={<Search className="h-4 w-4" />} containerClassName="mb-0" /></div>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700">
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="submitted">Submitted</option>
                    <option value="graded">Graded</option>
                  </select>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              <div className="space-y-3">
                {filteredAssignments.map((a) => (
                  <div key={a.id} className="flex flex-col md:flex-row md:items-start justify-between gap-3 p-4 rounded-xl border border-gray-200 bg-white">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-gray-600 uppercase">{a.courseCode}</span>
                        <Badge variant="info" className="text-xs">{a.type}</Badge>
                      </div>
                      <p className="font-medium text-gray-800 truncate">{a.title}</p>
                      <p className="text-sm text-gray-500">Due: {a.dueDate || '—'} &bull; {a.course}</p>
                      {a.submission && (
                        <div className="mt-2 text-xs text-gray-600 space-y-1">
                          <p><span className="font-medium text-gray-700">Submitted:</span> {fmt(a.submission.submittedAt)} {a.submission.fileName ? `(${a.submission.fileName})` : ''}</p>
                          <p><span className="font-medium text-gray-700">Marks:</span> {a.submission.marksObtained ?? 'Not graded yet'}{a.totalMarks != null ? ` / ${a.totalMarks}` : ''}</p>
                          {a.submission.feedback ? <p><span className="font-medium text-gray-700">Feedback:</span> {a.submission.feedback}</p> : null}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={a.status === 'graded' ? 'info' : a.status === 'submitted' ? 'success' : 'warning'} className="text-xs">{a.status.charAt(0).toUpperCase() + a.status.slice(1)}</Badge>
                      {a.submission ? <CheckCircle className="w-4 h-4 text-green-500" /> : <><Clock className="w-4 h-4 text-yellow-500" /><Button size="sm" onClick={() => handleSubmit(a.id)} disabled={submittingId === Number(a.id)}>{submittingId === Number(a.id) ? 'Submitting...' : 'Submit'}</Button></>}
                    </div>
                  </div>
                ))}
                {filteredAssignments.length === 0 && <div className="py-10 text-center text-sm text-gray-500">No assignments match the current filters.</div>}
              </div>
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
}