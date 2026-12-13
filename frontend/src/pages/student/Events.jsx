import { useMemo, useState } from 'react';
import { useApiData } from '../../api/useApiData';
import { mapEvent } from '../../api/adapters';
import { useToast } from '../../context/ToastContext';
import { Calendar, Search } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function StudentEvents() {
  const { addToast } = useToast();
  const { data: events, error, loading, retry, source } = useApiData('/api/events/upcoming', [], mapEvent);
  const [query, setQuery] = useState('');
  const [registered, setRegistered] = useState({});
  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => !q || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q));
  }, [events, query]);

  const toggleRegister = (id, title) => {
    setRegistered((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      addToast({ type: next[id] ? 'success' : 'info', message: next[id] ? `Registered for ${title}.` : `Registration cancelled for ${title}.` });
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campus Events</h1>
          <p className="text-gray-500">Upcoming events and activities at GM University</p>
        </div>
        <DataSourceBadge source={source} />
      </div>

      {loading && <ApiLoadingState label="Loading events..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && events.length === 0 && <ApiEmptyState label="No upcoming events available." />}

      {!loading && !error && events.length > 0 && (
        <>
          <Card>
            <Card.Body className="p-4">
              <div className="max-w-md">
                <Input placeholder="Search events" value={query} onChange={(e) => setQuery(e.target.value)} leftIcon={<Search className="h-4 w-4" />} containerClassName="mb-0" />
              </div>
            </Card.Body>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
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
                      <h3 className="font-semibold text-gray-900">
                        {event.title}
                      </h3>
                      <p className="text-sm text-gray-500 mt-2">{event.description}</p>
                      <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {event.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                          {event.venue}
                        </span>
                      </div>
                      <div className="mt-4">
                        <Button size="sm" variant={registered[event.id] ? 'outline' : 'primary'} onClick={() => toggleRegister(event.id, event.title)}>
                          {registered[event.id] ? 'Registered' : 'Register'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            ))}
            {filteredEvents.length === 0 && (
              <Card className="md:col-span-2 xl:col-span-3">
                <Card.Body className="p-8 text-center text-sm text-gray-500">No events match the current search.</Card.Body>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}
