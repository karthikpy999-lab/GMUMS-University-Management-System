import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapAssignment, mapCourse, mapFaculty } from '../../api/adapters';
import { ClipboardList, Plus } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import BarChart from '../../components/charts/BarChart';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const fmt = (v) => (v ? new Date(v).toLocaleString() : '—');
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };

export default function FacultyAssignments() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { data: facultyList, error: facultyError, loading: facultyLoading, retry: retryFaculty, source: facultySource } = useApiData('/api/faculty', [], mapFaculty);
  const { data: courses, error: coursesError, loading: coursesLoading, retry: retryCourses, source: coursesSource } = useApiData('/api/courses', [], mapCourse);
  const faculty = useMemo(() => facultyList.find((item) =>
    (user?.facultyId && String(item.id) === String(user.facultyId))
    || (user?.email && String(item.email || '').toLowerCase() === String(user.email).toLowerCase())
    || (user?.employeeId && String(item.employeeId || '').toLowerCase() === String(user.employeeId).toLowerCase())
  ) || null, [facultyList, user]);
  const facultyDbId = num(faculty?.id ?? user?.facultyId);
  const assignmentQuery = facultyDbId ? `?createdBy=${encodeURIComponent(facultyDbId)}` : '';
  const { data: assignmentData, setData: setAssignments, error: assignmentError, loading: assignmentLoading, retry: retryAssignments, source: assignmentSource } = useApiData(facultyDbId ? `/api/assignments${assignmentQuery}` : null, [], mapAssignment);
  const { data: submissions, setData: setSubmissions, error: submissionsError, loading: submissionsLoading, retry: retrySubmissions, source: submissionsSource } = useApiData(facultyDbId ? '/api/submissions' : null, []);

  const facultyCourses = useMemo(() => courses.filter((course) =>
    facultyDbId && String(course.facultyId) === String(facultyDbId)
  ), [courses, facultyDbId]);
  const courseById = useMemo(() => new Map(courses.map((course) => [String(course.id), course])), [courses]);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [activeSubmission, setActiveSubmission] = useState(null);
  const [gradeForm, setGradeForm] = useState({ marksObtained: '', feedback: '', status: 'GRADED' });
  const [savingGrade, setSavingGrade] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newAssignment, setNewAssignment] = useState({ title: '', courseCode: '', dueDate: '', type: 'written' });

  useEffect(() => {
    setNewAssignment((prev) => facultyCourses.some((course) => course.code === prev.courseCode)
      ? prev : { ...prev, courseCode: facultyCourses[0]?.code || '' });
  }, [facultyCourses]);

  const assignments = useMemo(() => assignmentData.map((assignment) => {
    const course = courseById.get(String(assignment.courseId));
    const rows = submissions.filter((item) => String(item.assignmentId) === String(assignment.id));
    const graded = rows.filter((s) => String(s.status || '').toUpperCase() === 'GRADED').length;
    const submitted = rows.length;
    return {
      ...assignment,
      course: assignment.course || course?.name || 'Unavailable',
      courseCode: assignment.courseCode || course?.code || '—',
      submissionCount: submitted,
      gradedCount: graded,
      pendingCount: Math.max(0, submitted - graded),
      status: submitted === 0 ? 'pending' : (graded === submitted ? 'evaluated' : 'submitted'),
    };
  }), [assignmentData, courseById, submissions]);

  const filtered = assignments.filter((a) => (filter === 'all' ? true : a.status === filter));
  const counts = {
    total: assignments.length,
    submitted: assignments.filter((a) => a.status === 'submitted').length,
    pending: assignments.filter((a) => a.status === 'pending').length,
    evaluated: assignments.filter((a) => a.status === 'evaluated').length,
  };
  const selectedSubmissions = useMemo(() => submissions.filter((s) => selected && String(s.assignmentId) === String(selected.id)), [submissions, selected]);

  const openAssignment = (assignment) => { setSelected(assignment); setActiveSubmission(null); setGradeForm({ marksObtained: '', feedback: '', status: 'GRADED' }); };
  const openSubmission = (s) => {
    setActiveSubmission(s);
    setGradeForm({ marksObtained: s.marksObtained ?? '', feedback: s.feedback || '', status: String(s.status || 'SUBMITTED').toUpperCase() === 'GRADED' ? 'GRADED' : 'SUBMITTED' });
  };

  const handleGrade = async (e) => {
    e.preventDefault();
    if (!activeSubmission) return;
    const submissionId = num(activeSubmission.id);
    const assignmentId = num(activeSubmission.assignmentId);
    const studentId = num(activeSubmission.studentId);
    const marks = gradeForm.marksObtained === '' ? null : num(gradeForm.marksObtained);
    if (!submissionId || !assignmentId || !studentId) { addToast({ type: 'error', message: 'Submission data is incomplete.' }); return; }
    if (marks !== null && (marks < 0 || (selected?.totalMarks != null && marks > Number(selected.totalMarks)))) {
      addToast({ type: 'error', message: `Marks must be between 0 and ${selected?.totalMarks ?? 'total marks'}.` }); return;
    }
    setSavingGrade(true);
    try {
      const saved = await api.put(`/api/submissions/${submissionId}`, {
        assignmentId,
        studentId,
        fileName: activeSubmission.fileName || `${selected?.title || 'assignment'}.txt`,
        fileUrl: activeSubmission.fileUrl || `submissions/${assignmentId}-${studentId}`,
        marksObtained: marks,
        status: gradeForm.status || 'GRADED',
        feedback: gradeForm.feedback || '',
      });
      const row = saved && typeof saved === 'object' ? saved : { ...activeSubmission, marksObtained: marks, feedback: gradeForm.feedback, status: gradeForm.status };
      setSubmissions((prev) => prev.map((item) => (String(item.id) === String(submissionId) ? { ...item, ...row } : item)));
      setActiveSubmission((prev) => (prev && String(prev.id) === String(submissionId) ? { ...prev, ...row } : prev));
      addToast({ type: 'success', message: `Saved grading for ${row.studentName || activeSubmission.studentName || 'student'}.` });
    } catch (error) {
      addToast({ type: 'error', message: error?.message || 'Unable to save grading.' });
    } finally {
      setSavingGrade(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newAssignment.title.trim() || !newAssignment.courseCode || !newAssignment.dueDate) { addToast({ type: 'error', message: 'Title, course, and due date are required.' }); return; }
    const course = facultyCourses.find((item) => item.code === newAssignment.courseCode);
    try {
      const courseId = num(course?.id);
      const createdBy = facultyDbId;
      if (!courseId || !createdBy) throw new Error('Unable to determine faculty/course context.');
      const saved = await api.post('/api/assignments', { courseId, title: newAssignment.title.trim(), description: '', dueDate: `${newAssignment.dueDate}T23:59:00`, totalMarks: 100, createdBy });
      setAssignments((prev) => [mapAssignment(saved), ...prev]);
      addToast({ type: 'success', message: 'Assignment created successfully.' });
      setCreating(false);
      setNewAssignment({ title: '', courseCode: facultyCourses[0]?.code || '', dueDate: '', type: 'written' });
    } catch (error) {
      addToast({ type: 'error', message: error?.message || 'Unable to create assignment.' });
    }
  };

  const pageError = assignmentError || facultyError || coursesError || submissionsError;
  const pageLoading = assignmentLoading || facultyLoading || coursesLoading || submissionsLoading;
  const retryAll = () => { if (assignmentError) retryAssignments(); if (facultyError) retryFaculty(); if (coursesError) retryCourses(); if (submissionsError) retrySubmissions(); };
  const pageSources = [facultySource, coursesSource, assignmentSource, submissionsSource];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';
  const assignmentsEmpty = !pageError && !pageLoading && filtered.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
          <p className="text-gray-500">Manage assignments and review student submissions</p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button onClick={() => setCreating(true)} disabled={!facultyDbId}><Plus className="w-4 h-4 mr-2" />Create Assignment</Button>
        </div>
      </div>
      {!facultyLoading && !facultyDbId && <ApiErrorState error={{ message: 'No faculty profile is linked to this account.' }} label="Faculty profile not found." />}
      {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load assignments." />}
      {pageLoading && <ApiLoadingState label="Loading assignments..." />}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <Card className="p-5"><p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Total</p><p className="text-3xl font-bold text-gray-900">{counts.total}</p></Card>
        <Card className="p-5"><p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Has Submissions</p><p className="text-3xl font-bold text-green-600">{counts.submitted}</p></Card>
        <Card className="p-5"><p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">No Submissions</p><p className="text-3xl font-bold text-yellow-600">{counts.pending}</p></Card>
        <Card className="p-5"><p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Fully Graded</p><p className="text-3xl font-bold text-blue-600">{counts.evaluated}</p></Card>
      </div>

      <Card>
        <Card.Body className="p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Assignment Status</h3>
          <div className="max-w-md">
            <BarChart data={[
              { label: 'Submitted', value: counts.total ? Math.round((counts.submitted / counts.total) * 100) : 0 },
              { label: 'Pending', value: counts.total ? Math.round((counts.pending / counts.total) * 100) : 0 },
              { label: 'Evaluated', value: counts.total ? Math.round((counts.evaluated / counts.total) * 100) : 0 },
            ]} label="Assignments" color="bg-green-500" max={100} emptyLabel={pageError ? 'Assignment data unavailable.' : 'No assignments data.'} />
          </div>
        </Card.Body>
      </Card>

      <Card>
        <Card.Header className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2"><ClipboardList className="w-4 h-4 text-gray-500" /><h3 className="font-semibold text-gray-900">Assignment List</h3></div>
            <div className="flex flex-wrap gap-2">
              {['all', 'submitted', 'pending', 'evaluated'].map((s) => (
                <Button key={s} size="sm" variant={filter === s ? 'primary' : 'outline'} onClick={() => setFilter(s)}>{s[0].toUpperCase() + s.slice(1)}</Button>
              ))}
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Title</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Course</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Due Date</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Submissions</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Action</th>
              </tr></thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{a.title}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{a.course}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 font-mono">{a.dueDate || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{a.submissionCount} submitted / {a.gradedCount} graded</td>
                    <td className="px-4 py-3"><Badge variant={a.status === 'submitted' ? 'success' : a.status === 'evaluated' ? 'info' : 'warning'} className="text-xs">{a.status.charAt(0).toUpperCase() + a.status.slice(1)}</Badge></td>
                    <td className="px-4 py-3"><Button variant="outline" size="sm" onClick={() => openAssignment(a)}>View submissions</Button></td>
                  </tr>
                ))}
                {assignmentsEmpty && <tr><td colSpan="6" className="px-4 py-8"><ApiEmptyState label="No assignments found." /></td></tr>}
              </tbody>
            </table>
          </div>
        </Card.Body>
      </Card>

      <Modal isOpen={!!selected} onClose={() => { setSelected(null); setActiveSubmission(null); }} title={<span>{selected?.title || 'Assignment'}</span>} className="max-w-5xl">
        {selected && (
          <div className="space-y-4 text-sm text-gray-700">
            <div className="grid gap-2 sm:grid-cols-2">
              <p><span className="font-medium text-gray-900">Course:</span> {selected.course} ({selected.courseCode})</p>
              <p><span className="font-medium text-gray-900">Due Date:</span> {selected.dueDate || '—'}</p>
              <p><span className="font-medium text-gray-900">Total Marks:</span> {selected.totalMarks ?? '—'}</p>
              <p><span className="font-medium text-gray-900">Submissions:</span> {selectedSubmissions.length}</p>
            </div>
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b font-medium text-gray-900">Student Submissions</div>
              {submissionsLoading ? <div className="p-4"><ApiLoadingState label="Loading submissions..." /></div> : selectedSubmissions.length === 0 ? <div className="p-4 text-gray-500">No submissions yet for this assignment.</div> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead><tr className="border-b">
                      <th className="px-3 py-2 text-xs text-gray-500 uppercase">Student</th>
                      <th className="px-3 py-2 text-xs text-gray-500 uppercase">Submitted</th>
                      <th className="px-3 py-2 text-xs text-gray-500 uppercase">Status</th>
                      <th className="px-3 py-2 text-xs text-gray-500 uppercase">Marks</th>
                      <th className="px-3 py-2 text-xs text-gray-500 uppercase">Action</th>
                    </tr></thead>
                    <tbody>
                      {selectedSubmissions.map((s) => (
                        <tr key={s.id} className={`border-b last:border-b-0 ${String(activeSubmission?.id) === String(s.id) ? 'bg-gmu-cream/40' : ''}`}>
                          <td className="px-3 py-2"><div className="font-medium text-gray-900">{s.studentName || `Student #${s.studentId}`}</div><div className="text-xs text-gray-500">{s.studentUsn || ''}</div></td>
                          <td className="px-3 py-2 text-xs text-gray-600">{fmt(s.submittedAt)}</td>
                          <td className="px-3 py-2"><Badge variant={String(s.status || '').toUpperCase() === 'GRADED' ? 'info' : 'success'} className="text-xs">{s.status || 'SUBMITTED'}</Badge></td>
                          <td className="px-3 py-2">{s.marksObtained ?? '—'}</td>
                          <td className="px-3 py-2"><Button size="sm" variant="outline" onClick={() => openSubmission(s)}>Review</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {activeSubmission && (
              <form onSubmit={handleGrade} className="border rounded-lg p-4 space-y-3 bg-gray-50">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-semibold text-gray-900">Review: {activeSubmission.studentName || `Student #${activeSubmission.studentId}`}</h4>
                  <span className="text-xs text-gray-500">{activeSubmission.studentUsn || ''}</span>
                </div>
                <p><span className="font-medium text-gray-900">File:</span> {activeSubmission.fileName || '—'} {activeSubmission.fileUrl ? <span className="text-gray-500">({activeSubmission.fileUrl})</span> : null}</p>
                <p><span className="font-medium text-gray-900">Submitted:</span> {fmt(activeSubmission.submittedAt)}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Marks obtained</span>
                    <input type="number" min="0" max={selected.totalMarks ?? undefined} value={gradeForm.marksObtained} onChange={(e) => setGradeForm((p) => ({ ...p, marksObtained: e.target.value }))} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-gray-700">Status</span>
                    <select value={gradeForm.status} onChange={(e) => setGradeForm((p) => ({ ...p, status: e.target.value }))} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                      <option value="SUBMITTED">SUBMITTED</option>
                      <option value="GRADED">GRADED</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-gray-700">Feedback</span>
                  <textarea rows={3} maxLength={1000} value={gradeForm.feedback} onChange={(e) => setGradeForm((p) => ({ ...p, feedback: e.target.value }))} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="Feedback for the student..." />
                </label>
                <div className="flex gap-2">
                  <Button type="submit" disabled={savingGrade}>{savingGrade ? 'Saving...' : 'Save Grade'}</Button>
                  <Button type="button" variant="outline" onClick={() => setActiveSubmission(null)}>Close Review</Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      <Modal isOpen={creating} onClose={() => setCreating(false)} title="Create Assignment" className="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input label="Title" value={newAssignment.title} onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })} required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
            <select value={newAssignment.courseCode} onChange={(e) => setNewAssignment({ ...newAssignment, courseCode: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              {facultyCourses.map((c) => <option key={c.id} value={c.code}>{c.code} - {c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Due Date" type="date" value={newAssignment.dueDate} onChange={(e) => setNewAssignment({ ...newAssignment, dueDate: e.target.value })} required />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select value={newAssignment.type} onChange={(e) => setNewAssignment({ ...newAssignment, type: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                <option value="written">Written</option><option value="coding">Coding</option><option value="project">Project</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setCreating(false)}>Cancel</Button><Button type="submit">Create</Button></div>
        </form>
      </Modal>
    </div>
  );
}