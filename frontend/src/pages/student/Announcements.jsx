import { useMemo, useState } from 'react';
import { useApiData } from '../../api/useApiData';
import { mapAnnouncement } from '../../api/adapters';
import { Megaphone, Search } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function StudentAnnouncements() {
  const { data: announcements, error, loading, retry, source } = useApiData('/api/announcements/active', [], mapAnnouncement);
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('all');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return announcements.filter((a) => {
      const matchesQuery = !q || a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q) || a.type.toLowerCase().includes(q);
      const matchesPriority = priority === 'all' || a.priority === priority;
      return matchesQuery && matchesPriority;
    });
  }, [announcements, query, priority]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
          <p className="text-gray-500">University and department announcements</p>
        </div>
        <DataSourceBadge source={source} />
      </div>

      {loading && <ApiLoadingState label="Loading announcements..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && announcements.length === 0 && <ApiEmptyState label="No announcements available." />}

      {!loading && !error && announcements.length > 0 && (
        <Card>
          <Card.Header className="pb-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-gray-500" />
                <h3 className="font-semibold text-gray-900">Recent Announcements</h3>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
                <div className="sm:w-64">
                  <Input placeholder="Search announcements" value={query} onChange={(e) => setQuery(e.target.value)} leftIcon={<Search className="h-4 w-4" />} containerClassName="mb-0" />
                </div>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700">
                  <option value="all">All priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
          </Card.Header>
          <Card.Body>
            <div className="space-y-4">
              {filtered.map((a) => (
                <div key={a.id} className="flex items-start gap-4 p-4 rounded-xl border border-gray-200 bg-white">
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
                    <p className="font-medium text-gray-800">{a.title}</p>
                    <p className="text-sm text-gray-600 mt-1">{a.content}</p>
                    <p className="text-xs text-gray-400 mt-2">{a.date}</p>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="py-10 text-center text-sm text-gray-500">No announcements match the current filters.</div>
              )}
            </div>
          </Card.Body>
        </Card>
      )}
    </div>
  );
}
