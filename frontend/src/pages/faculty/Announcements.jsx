import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapAnnouncement, mapCourse, mapFaculty } from '../../api/adapters';
import { Megaphone, Plus } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const stripLocal = (row) => {
  if (!row) return row;
  const { __local, __localAction, ...rest } = row;
  return rest;
};

export default function FacultyAnnouncements() {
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
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/api/courses', [], mapCourse);
  const {
    data: announcements,
    setData: setAnnouncements,
    error: announcementsError,
    loading: announcementsLoading,
    retry: retryAnnouncements,
    source: announcementsSource,
  } = useApiData('/api/announcements', [], mapAnnouncement);
  const faculty = useMemo(() => facultyList.find((item) =>
    String(item.id) === String(user?.id) || item.email === user?.email || item.employeeId === user?.employeeId
  ) || facultyList[0], [facultyList, user]);
  const facultyCourses = useMemo(() => courses.filter((course) =>
    String(course.facultyId) === String(faculty?.id) || course.faculty === faculty?.name || course.faculty?.name === faculty?.name
  ), [courses, faculty]);
  const [filter, setFilter] = useState('all');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', courseCode: facultyCourses[0]?.code || 'ALL', priority: 'medium' });

  useEffect(() => {
    setForm((prev) => facultyCourses.some((course) => course.code === prev.courseCode)
      ? prev
      : { ...prev, courseCode: facultyCourses[0]?.code || 'ALL' });
  }, [facultyCourses]);

  const filtered = announcements.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !a.read;
    if (filter === 'high') return a.priority === 'high';
    return true;
  });

  const markRead = (id) => {
    setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  };

  const createAnnouncement = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      addToast({ type: 'error', message: 'Title and content are required.' });
      return;
    }
    const courseCode = form.courseCode === 'ALL' ? undefined : form.courseCode;
    const item = {
      id: `ann${Date.now()}`,
      title: form.title.trim(),
      content: form.content.trim(),
      date: new Date().toISOString().split('T')[0],
      type: form.courseCode === 'ALL' ? 'department' : 'course',
      priority: form.priority,
      courseCode,
      read: false,
    };
    const payloadItem = stripLocal(item);
    try {
      const saved = await api.post('/api/announcements', {
        title: payloadItem.title,
        content: payloadItem.content,
        category: form.courseCode === 'ALL' ? 'DEPARTMENT' : 'COURSE',
        targetRole: 'ALL',
        publishedAt: `${payloadItem.date}T09:00:00`,
        active: true,
      });
      setAnnouncements((prev) => [{ ...stripLocal(mapAnnouncement(saved)), priority: form.priority, courseCode, read: false }, ...prev]);
      addToast({ type: 'success', message: 'Announcement published successfully.' });
    } catch {
      setAnnouncements((prev) => [{ ...item, __local: true }, ...prev]);
      addToast({ type: 'error', message: error?.message || 'Unable to post announcement.' });
    }
    setCreating(false);
    setForm({ title: '', content: '', courseCode: facultyCourses[0]?.code || 'ALL', priority: 'medium' });
  };

  const pageError = announcementsError || facultyError || coursesError;
  const pageLoading = announcementsLoading || facultyLoading || coursesLoading;
  const retryAll = () => {
    if (announcementsError) retryAnnouncements();
    if (facultyError) retryFaculty();
    if (coursesError) retryCourses();
  };
  const pageSources = [facultySource, coursesSource, announcementsSource];
  const pageSource = pageSources.includes('none') ? 'none' : pageSources.includes('demo') ? 'demo' : 'live';
  const announcementsEmpty = !pageError && !pageLoading && filtered.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
          <p className="text-gray-500">View and post announcements for your courses</p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button onClick={() => setCreating(true)}><Plus className="w-4 h-4 mr-2" />New Announcement</Button>
        </div>
      </div>
      {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load announcements." />}
      {pageLoading && <ApiLoadingState label="Loading announcements..." />}

      <Card>
        <Card.Header className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-gray-500" />
              <h3 className="font-semibold text-gray-900">Course Announcements</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {[['all', 'All'], ['unread', 'Unread'], ['high', 'High Priority']].map(([key, label]) => (
                <Button key={key} size="sm" variant={filter === key ? 'primary' : 'outline'} onClick={() => setFilter(key)}>{label}</Button>
              ))}
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          {announcementsEmpty && <ApiEmptyState label="No announcements found." />}
          {!announcementsEmpty && (
            <div className="space-y-4">
              {filtered.map((a) => (
                <div key={a.id} className={`flex items-start gap-4 p-4 rounded-xl border ${a.read ? 'border-gray-200 bg-white' : 'border-blue-200 bg-blue-50/30'}`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${a.priority === 'high' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-500 uppercase">{a.type}{a.courseCode ? ` • ${a.courseCode}` : ''}</span>
                      <Badge variant={a.priority === 'high' ? 'danger' : 'info'} className="text-xs">{a.priority}</Badge>
                      {!a.read && <Badge variant="warning" className="text-xs">New</Badge>}
                    </div>
                    <p className="font-medium text-gray-800">
                      <span className="flex items-center gap-2"><span>{a.title}</span>{a.__local && <LocalBadge />}</span>
                    </p>
                    <p className="text-sm text-gray-600 mt-1">{a.content}</p>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <p className="text-xs text-gray-400">{a.date}</p>
                      {!a.read && <Button size="sm" variant="ghost" onClick={() => markRead(a.id)}>Mark Read</Button>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card.Body>
      </Card>

      <Modal isOpen={creating} onClose={() => setCreating(false)} title="Post Announcement" className="max-w-lg">
        <form onSubmit={createAnnouncement} className="space-y-3">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows="4" className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
              <select value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                <option value="ALL">Department-wide</option>
                {facultyCourses.map((c) => <option key={c.id} value={c.code}>{c.code}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit">Post</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
