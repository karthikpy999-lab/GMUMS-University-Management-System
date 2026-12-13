import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapExamination } from '../../api/adapters';
import { CalendarClock, BookOpen, Megaphone, Plus, Edit2, Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const ICONS = { CalendarClock, BookOpen, Megaphone };

const INITIAL_ITEMS = [
  { id: 'ac1', title: 'Academic Year', icon: CalendarClock, desc: 'Current academic year', status: 'Active' },
  { id: 'ac2', title: 'Fall Semester', icon: BookOpen, desc: 'August - December', status: 'Ongoing' },
  { id: 'ac3', title: 'Spring Semester', icon: BookOpen, desc: 'January - May', status: 'Upcoming' },
  { id: 'ac4', title: 'Examination Schedule', icon: Megaphone, desc: 'Examination schedule', status: 'Published' },
  { id: 'ac5', title: 'Academic Calendar', icon: CalendarClock, desc: 'Holidays and important dates', status: 'Available' },
];

const STATUSES = ['Active', 'Ongoing', 'Upcoming', 'Published', 'Available', 'Archived'];

const today = new Date().toISOString().slice(0, 10);

const buildExaminationPayload = (form, courses) => ({
  courseId: courses[0]?.id ?? 1,
  title: form.title,
  examType: form.status || 'Active',
  examDate: today,
  startTime: '09:00:00',
  endTime: '12:00:00',
  durationMinutes: 180,
  totalMarks: 100,
  location: form.desc || '',
});

const examinationToItem = (examination, form, id) => ({
  id,
  examId: examination.id,
  title: examination.title || form.title,
  desc: form.desc || [examination.course, examination.date].filter(Boolean).join(' ') || 'No description provided',
  status: form.status || 'Published',
  icon: ICONS[form.icon] || CalendarClock,
});

export default function AdminAcademic() {
  const { addToast } = useToast();
  const {
    data: courses,
    loading: coursesLoading,
    error: coursesError,
    source: coursesSource,
    retry: retryCourses,
  } = useApiData('/api/courses', [], mapCourse);
  const {
    data: examinations,
    setData: setExaminations,
    loading: examinationsLoading,
    error: examinationsError,
    source: examinationsSource,
    retry: retryExaminations,
  } = useApiData('/api/examinations', [], mapExamination);
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', desc: '', status: 'Active', icon: 'CalendarClock' });

  const pageLoading = coursesLoading || examinationsLoading;
  const pageError = coursesError || examinationsError;
  const pageSource = [examinationsSource, coursesSource].includes('none')
    ? 'none'
    : [examinationsSource, coursesSource].includes('demo')
      ? 'demo'
      : null;
  const retryAll = () => {
    if (examinationsError) retryExaminations();
    if (coursesError) retryCourses();
  };

  const openAdd = () => {
    setForm({ title: '', desc: '', status: 'Active', icon: 'CalendarClock' });
    setEditing('new');
  };

  const openEdit = (item) => {
    setForm({
      title: item.title,
      desc: item.desc,
      status: item.status,
      icon: typeof item.icon === 'string' ? item.icon : 'CalendarClock',
    });
    setEditing(item.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      addToast({ message: 'An academic item title is required.', type: 'error' });
      return;
    }
    const isNew = editing === 'new';
    const existingItem = items.find((item) => item.id === editing);
    const examId = existingItem?.examId ?? null;
    const optimisticItem = {
      title: form.title,
      desc: form.desc || 'No description provided',
      status: form.status,
      icon: ICONS[form.icon] || CalendarClock,
      id: isNew ? `ac-${Date.now()}` : editing,
      examId,
    };
    const payload = buildExaminationPayload(form, courses);
    try {
      const response = isNew || !examId
        ? await api.post('/api/examinations', payload)
        : await api.put(`/api/examinations/${examId}`, payload);
      const mappedExamination = response ? mapExamination(response) : null;
      const savedItem = mappedExamination
        ? examinationToItem(mappedExamination, form, optimisticItem.id)
        : optimisticItem;
      setItems((prev) =>
        isNew
          ? [...prev, savedItem]
          : prev.map((item) => (item.id === editing ? savedItem : item))
      );
      if (mappedExamination) {
        setExaminations((prev) =>
          isNew || !examId
            ? [...prev, mappedExamination]
            : prev.map((entry) => (String(entry.id) === String(examId) ? mappedExamination : entry))
        );
      }
      addToast({
        message: isNew ? `${form.title} added to the academic calendar.` : `${form.title} updated successfully.`,
        type: 'success',
      });
    } catch {
      const localItem = { ...optimisticItem, __local: true };
      setItems((prev) =>
        isNew
          ? [...prev, localItem]
          : prev.map((item) => (item.id === editing ? localItem : item))
      );
      addToast({ message: `${form.title} saved in offline/fallback mode.`, type: 'warning' });
    }
    setEditing(null);
  };

  const handleDelete = async (item) => {
    const examId = item.examId ?? (typeof item.id === 'number' ? item.id : null);
    try {
      if (!examId) throw new Error('Examination id is unavailable');
      await api.del(`/api/examinations/${examId}`);
      setExaminations((prev) => prev.filter((entry) => String(entry.id) !== String(examId)));
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      addToast({ message: `${item.title} removed from the academic calendar.`, type: 'warning' });
    } catch {
      setItems((prev) => prev.map((entry) => (
        entry.id === item.id ? { ...entry, __local: true, __localAction: 'delete' } : entry
      )));
      addToast({ message: `${item.title} delete not saved.`, type: 'warning' });
    }
  };

  const displayedItems = items.map((item) =>
    item.id === 'ac4'
      ? {
          ...item,
          desc: examinationsError
            ? 'Exam schedule unavailable'
            : `Midterm exams begin ${examinations[0]?.date || '—'}`,
        }
      : item
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Academic Management</h1>
          <p className="text-gray-500">Manage academic years, semesters, and calendar</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={pageSource} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Add Academic Item
          </Button>
        </div>
      </div>

      {pageLoading ? (
        <ApiLoadingState label="Loading academic items..." />
      ) : (
        <>
          {pageError && <ApiErrorState error={pageError} onRetry={retryAll} label="Unable to load academic data." />}
          {displayedItems.length === 0 ? (
            <ApiEmptyState label="No academic items found." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedItems.map((item) => {
                const Icon = typeof item.icon === 'string' ? ICONS[item.icon] || CalendarClock : item.icon;
                return (
                  <Card key={item.id}>
                    <Card.Body className="p-5">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-medium text-gray-500 uppercase">{item.status}</span>
                      </div>
                      <h3 className="font-semibold text-gray-900 mb-2">
                        {item.title}
                        {item.__local && <LocalBadge className="ml-2" />}
                        {item.__localAction === 'delete' && <Badge variant="danger" className="ml-2 text-xs">delete not saved</Badge>}
                      </h3>
                      <p className="text-sm text-gray-600">{item.desc}</p>
                      <div className="mt-4 flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(item)} aria-label={`Edit ${item.title}`}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-500 hover:bg-red-50"
                          onClick={() => handleDelete(item)}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Academic Item' : 'Edit Academic Item'}
      >
        <form onSubmit={handleSave} className="space-y-1">
          <Input id="academic-title" label="Title" value={form.title} onChange={updateField('title')} required />
          <Input id="academic-desc" label="Description" value={form.desc} onChange={updateField('desc')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <div>
              <label htmlFor="academic-status" className="mb-1 block text-sm font-medium text-gray-700">Status</label>
              <select
                id="academic-status"
                value={form.status}
                onChange={updateField('status')}
                className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="academic-icon" className="mb-1 block text-sm font-medium text-gray-700">Icon</label>
              <select
                id="academic-icon"
                value={form.icon}
                onChange={updateField('icon')}
                className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.keys(ICONS).map((icon) => (
                  <option key={icon} value={icon}>{icon}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Academic Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
