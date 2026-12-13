import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapAnnouncement } from '../../api/adapters';
import { Megaphone, Plus, Edit2, Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const today = new Date().toISOString().slice(0, 10);
const EMPTY_ANNOUNCEMENT = {
  title: '',
  content: '',
  date: today,
  type: 'university',
  priority: 'medium',
};

const stripLocal = (row) => {
  const next = { ...row };
  delete next.__local;
  delete next.__localAction;
  return next;
};

export default function AdminAnnouncements() {
  const { addToast } = useToast();
  const {
    data: announcements,
    setData: setAnnouncements,
    loading,
    error,
    source,
    retry,
  } = useApiData('/api/announcements', [], mapAnnouncement);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ANNOUNCEMENT);

  const filtered = announcements.filter(
    (a) =>
      String(a.title || '').toLowerCase().includes(search.toLowerCase()) ||
      String(a.content || '').toLowerCase().includes(search.toLowerCase())
  );
  const showList = filtered.length > 0 || !error;

  const openAdd = () => {
    setForm({ ...EMPTY_ANNOUNCEMENT });
    setEditing('new');
  };

  const openEdit = (announcement) => {
    setForm(stripLocal({ ...announcement }));
    setEditing(announcement.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      addToast({ message: 'Title and content are required.', type: 'error' });
      return;
    }
    const isNew = editing === 'new';
    const existingAnnouncement = announcements.find((announcement) => announcement.id === editing);
    const optimisticAnnouncement = isNew
      ? { ...form, id: `ann-${Date.now()}`, __local: true }
      : { ...existingAnnouncement, ...form, __local: true };
    const payload = {
      title: form.title,
      content: form.content,
      category: form.type,
      targetRole: form.targetRole || 'all',
      publishedAt: `${form.date || today}T00:00:00`,
      active: true,
    };
    try {
      const response = isNew
        ? await api.post('/api/announcements', payload)
        : await api.put(`/api/announcements/${editing}`, payload);
      const savedAnnouncement = {
        ...(response ? mapAnnouncement(response) : stripLocal(optimisticAnnouncement)),
        priority: form.priority,
      };
      setAnnouncements((prev) =>
        isNew
          ? [savedAnnouncement, ...prev]
          : prev.map((announcement) => (announcement.id === editing ? savedAnnouncement : announcement))
      );
      addToast({
        message: isNew ? 'Announcement published successfully.' : 'Announcement updated successfully.',
        type: 'success',
      });
    } catch {
      setAnnouncements((prev) =>
        isNew
          ? [optimisticAnnouncement, ...prev]
          : prev.map((announcement) => (announcement.id === editing ? optimisticAnnouncement : announcement))
      );
      addToast({ message: 'Announcement saved in offline/fallback mode.', type: 'warning' });
    }
    setEditing(null);
  };

  const handleDelete = async (announcement) => {
    try {
      await api.del(`/api/announcements/${announcement.id}`);
      setAnnouncements((prev) => prev.filter((item) => item.id !== announcement.id));
      addToast({ message: `${announcement.title} deleted.`, type: 'warning' });
    } catch {
      setAnnouncements((prev) => prev.map((item) => (
        item.id === announcement.id ? { ...stripLocal(item), __local: true, __localAction: 'delete' } : item
      )));
      addToast({ message: `${announcement.title} delete not saved.`, type: 'warning' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
          <p className="text-gray-500">Create and manage university announcements</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={source} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Create Announcement
          </Button>
        </div>
      </div>

      <Card>
        <Card.Body className="p-6">
          <div className="mb-6">
            <Input
              id="announcement-search"
              label="Search announcements"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {loading ? (
            <ApiLoadingState label="Loading announcements..." />
          ) : (
            <>
              {error && <ApiErrorState error={error} onRetry={retry} label="Unable to load announcements." />}
              {filtered.length === 0 && !error ? (
                <ApiEmptyState label="No announcements found." />
              ) : showList ? (
                <div className="space-y-4">
                  {filtered.map((a) => (
                    <div key={a.id} className="flex flex-col sm:flex-row items-start gap-4 p-4 rounded-xl border border-gray-200 bg-white">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${a.priority === 'high' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                        <Megaphone className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-gray-500 uppercase">{a.type}</span>
                          <Badge variant={a.priority === 'high' ? 'danger' : 'info'} className="text-xs">
                            {a.priority}
                          </Badge>
                        </div>
                        <p className="font-medium text-gray-800">
                          {a.title}
                          {a.__local && <LocalBadge className="ml-2" />}
                          {a.__localAction === 'delete' && <Badge variant="danger" className="ml-2 text-xs">delete not saved</Badge>}
                        </p>
                        <p className="text-sm text-gray-600 mt-1 break-words">{a.content}</p>
                        <p className="text-xs text-gray-400 mt-2">{a.date}</p>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-start">
                        <Button variant="outline" size="sm" onClick={() => openEdit(a)} aria-label={`Edit ${a.title}`}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-500 hover:bg-red-50"
                          onClick={() => handleDelete(a)}
                          aria-label={`Delete ${a.title}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </Card.Body>
      </Card>

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Create Announcement' : 'Edit Announcement'}
      >
        <form onSubmit={handleSave} className="space-y-1">
          <Input id="announcement-title" label="Title" value={form.title} onChange={updateField('title')} required />
          <div>
            <label htmlFor="announcement-content" className="mb-1 block text-sm font-medium text-gray-700">Content</label>
            <textarea
              id="announcement-content"
              rows="4"
              value={form.content}
              onChange={updateField('content')}
              className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4">
            <Input id="announcement-date" label="Date" type="date" value={form.date} onChange={updateField('date')} />
            <div>
              <label htmlFor="announcement-type" className="mb-1 block text-sm font-medium text-gray-700">Type</label>
              <select
                id="announcement-type"
                value={form.type}
                onChange={updateField('type')}
                className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="university">University</option>
                <option value="department">Department</option>
              </select>
            </div>
            <div>
              <label htmlFor="announcement-priority" className="mb-1 block text-sm font-medium text-gray-700">Priority</label>
              <select
                id="announcement-priority"
                value={form.priority}
                onChange={updateField('priority')}
                className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Announcement</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
