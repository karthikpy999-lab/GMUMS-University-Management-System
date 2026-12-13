import { useState } from 'react';
import { api } from '../../api/client';
import { useApiData } from '../../api/useApiData';
import { mapEvent } from '../../api/adapters';
import { Calendar, Plus, Edit2, Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge, LocalBadge } from '../../components/api/ApiState';

const today = new Date().toISOString().slice(0, 10);
const EMPTY_EVENT = { title: '', date: today, venue: '', description: '' };

const stripLocal = (row) => {
  const next = { ...row };
  delete next.__local;
  delete next.__localAction;
  return next;
};

export default function AdminEvents() {
  const { addToast } = useToast();
  const {
    data: events,
    setData: setEvents,
    loading,
    error,
    source,
    retry,
  } = useApiData('/api/events', [], mapEvent);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);

  const filtered = events.filter(
    (e) =>
      String(e.title || '').toLowerCase().includes(search.toLowerCase()) ||
      String(e.description || '').toLowerCase().includes(search.toLowerCase())
  );
  const showList = filtered.length > 0 || !error;

  const openAdd = () => {
    setForm({ ...EMPTY_EVENT });
    setEditing('new');
  };

  const openEdit = (event) => {
    setForm(stripLocal({ ...event }));
    setEditing(event.id);
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.date) {
      addToast({ message: 'Event title and date are required.', type: 'error' });
      return;
    }
    const isNew = editing === 'new';
    const existingEvent = events.find((item) => item.id === editing);
    const optimisticEvent = isNew
      ? { ...form, id: `ev-${Date.now()}`, __local: true }
      : { ...existingEvent, ...form, __local: true };
    const payload = {
      title: form.title,
      description: form.description,
      startTime: `${form.date}T00:00:00`,
      endTime: `${form.date}T23:59:59`,
      location: form.venue,
      category: form.category || 'campus',
      organizer: form.organizer || '',
      active: true,
    };
    try {
      const response = isNew
        ? await api.post('/api/events', payload)
        : await api.put(`/api/events/${editing}`, payload);
      const savedEvent = response ? mapEvent(response) : stripLocal(optimisticEvent);
      setEvents((prev) =>
        isNew
          ? [...prev, savedEvent]
          : prev.map((item) => (item.id === editing ? savedEvent : item))
      );
      addToast({
        message: isNew ? `${form.title} created successfully.` : `${form.title} updated successfully.`,
        type: 'success',
      });
    } catch {
      setEvents((prev) =>
        isNew
          ? [...prev, optimisticEvent]
          : prev.map((item) => (item.id === editing ? optimisticEvent : item))
      );
      addToast({ message: `${form.title} saved in offline/fallback mode.`, type: 'warning' });
    }
    setEditing(null);
  };

  const handleDelete = async (event) => {
    try {
      await api.del(`/api/events/${event.id}`);
      setEvents((prev) => prev.filter((item) => item.id !== event.id));
      addToast({ message: `${event.title} deleted.`, type: 'warning' });
    } catch {
      setEvents((prev) => prev.map((item) => (
        item.id === event.id ? { ...stripLocal(item), __local: true, __localAction: 'delete' } : item
      )));
      addToast({ message: `${event.title} delete not saved.`, type: 'warning' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Events Management</h1>
          <p className="text-gray-500">Manage campus events and activities</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={source} />
          <Button variant="primary" onClick={openAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Create Event
          </Button>
        </div>
      </div>

      <Card>
        <Card.Body className="p-6">
          <div className="mb-6">
            <Input
              id="event-search"
              label="Search events"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {loading ? (
            <ApiLoadingState label="Loading events..." />
          ) : (
            <>
              {error && <ApiErrorState error={error} onRetry={retry} label="Unable to load events." />}
              {filtered.length === 0 && !error ? (
                <ApiEmptyState label="No events found." />
              ) : showList ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filtered.map((event) => (
                    <Card key={event.id}>
                      <Card.Body className="p-5">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-indigo-600 uppercase tracking-wider mb-1">
                              Campus Event
                            </p>
                            <h3 className="font-semibold text-gray-900 break-words">
                              {event.title}
                              {event.__local && <LocalBadge className="ml-2" />}
                              {event.__localAction === 'delete' && <Badge variant="danger" className="ml-2 text-xs">delete not saved</Badge>}
                            </h3>
                            <p className="text-sm text-gray-600 mt-2 break-words">{event.description}</p>
                            <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {event.date}
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                                {event.venue}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEdit(event)} aria-label={`Edit ${event.title}`}>
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-500 hover:bg-red-50"
                            onClick={() => handleDelete(event)}
                            aria-label={`Delete ${event.title}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </Card.Body>
                    </Card>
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
        title={editing === 'new' ? 'Create Event' : 'Edit Event'}
      >
        <form onSubmit={handleSave} className="space-y-1">
          <Input id="event-title" label="Title" value={form.title} onChange={updateField('title')} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Input id="event-date" label="Date" type="date" value={form.date} onChange={updateField('date')} required />
            <Input id="event-venue" label="Venue" value={form.venue} onChange={updateField('venue')} />
          </div>
          <div>
            <label htmlFor="event-description" className="mb-1 block text-sm font-medium text-gray-700">Description</label>
            <textarea
              id="event-description"
              rows="4"
              value={form.description}
              onChange={updateField('description')}
              className="mb-4 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
