import { useMemo, useState } from 'react';
import { api } from '../../api/client';
import { useLiveApiData } from '../../api/useLiveApiData';
import { useToast } from '../../context/ToastContext';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const STATUS_OPTIONS = ['all', 'OPEN', 'IN_REVIEW', 'RESOLVED'];
const statusClasses = {
  OPEN: 'warning',
  IN_REVIEW: 'info',
  RESOLVED: 'success',
};
const formatDate = (value) => value ? new Date(value).toLocaleString() : '—';

export default function AdminFeedback() {
  const { addToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('OPEN');
  const [response, setResponse] = useState('');
  const [saving, setSaving] = useState(false);
  const path = statusFilter === 'all' ? '/admin/feedback' : `/admin/feedback?status=${encodeURIComponent(statusFilter)}`;
  const {
    data,
    error,
    loading,
    source,
    retry,
  } = useLiveApiData(path, [], undefined, { intervalMs: 30000 });

  const statusData = useMemo(() => {
    const counts = data.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([label, value]) => ({ label, value }));
  }, [data]);
  const averageRating = data.length
    ? (data.reduce((sum, item) => sum + Number(item.rating || 0), 0) / data.length).toFixed(1)
    : '0.0';

  const openResponder = (item) => {
    setSelected(item);
    setNextStatus(item.status);
    setResponse(item.response || '');
  };

  const handleRespond = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.put(`/admin/feedback/${selected.id}`, { status: nextStatus, response });
      addToast({ type: 'success', message: 'Feedback response saved.' });
      setSelected(null);
      await retry();
    } catch (requestError) {
      addToast({ type: 'error', message: requestError.message || 'Unable to save response.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Feedback Management</h1>
          <p className="mt-1 text-sm text-gmu-muted">Review submissions and respond without exposing anonymous identities.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataSourceBadge source={source} />
          <label className="text-sm text-gmu-charcoal">
            <span className="mr-2 font-medium">Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
            >
              {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status === 'all' ? 'All' : status}</option>)}
            </select>
          </label>
        </div>
      </div>
      {loading ? (
        <ApiLoadingState label="Loading feedback..." />
      ) : error ? (
        <ApiErrorState error={error} onRetry={retry} label="Unable to load feedback." />
      ) : data.length === 0 ? (
        <ApiEmptyState label="No feedback matches this filter." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard title="Visible submissions" value={data.length} icon="F" className="border-l-4 border-gmu-brown" />
            <StatCard title="Open in view" value={data.filter((item) => item.status === 'OPEN').length} icon="O" className="border-l-4 border-gmu-gold" />
            <StatCard title="Average rating" value={`${averageRating}/5`} icon="R" className="border-l-4 border-gmu-charcoal" />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <Card.Header><h2 className="font-semibold text-gmu-charcoal">Status overview</h2></Card.Header>
              <Card.Body><PieChart data={statusData} label="Feedback status" /></Card.Body>
            </Card>
            <Card className="lg:col-span-2">
              <Card.Header><h2 className="font-semibold text-gmu-charcoal">Submissions</h2></Card.Header>
              <Card.Body className="space-y-3">
                {data.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openResponder(item)}
                    className={`w-full rounded-lg border p-4 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 ${
                      selected?.id === item.id ? 'border-gmu-gold bg-gmu-cream' : 'border-gmu-border hover:bg-gmu-cream/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-gmu-charcoal">{item.subject}</p>
                        <p className="text-xs text-gmu-muted">
                          {item.anonymous ? 'Anonymous' : item.submitterName} · {item.category} · {formatDate(item.createdAt)}
                        </p>
                      </div>
                      <Badge variant={statusClasses[item.status] || 'default'}>{item.status}</Badge>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-gmu-muted">{item.message}</p>
                  </button>
                ))}
              </Card.Body>
            </Card>
          </div>
          <Card>
            <Card.Header><h2 className="font-semibold text-gmu-charcoal">Category breakdown</h2></Card.Header>
            <Card.Body>
              <BarChart
                data={Object.entries(data.reduce((acc, item) => {
                  acc[item.category] = (acc[item.category] || 0) + 1;
                  return acc;
                }, {})).map(([label, value]) => ({ label, value }))}
                label="Feedback categories"
                color="bg-gmu-brown"
                max={data.length || 1}
                unit=""
              />
            </Card.Body>
          </Card>
        </>
      )}
      {selected && (
        <Card>
          <Card.Header>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-gmu-charcoal">Respond to “{selected.subject}”</h2>
              <button type="button" onClick={() => setSelected(null)} className="text-sm text-gmu-muted hover:text-gmu-brown">Close</button>
            </div>
          </Card.Header>
          <Card.Body>
            <p className="mb-4 rounded-md bg-gmu-cream/60 px-3 py-2 text-sm text-gmu-charcoal">{selected.message}</p>
            <form className="grid gap-4 md:grid-cols-[180px_1fr]" onSubmit={handleRespond}>
              <label className="block text-sm text-gmu-charcoal">
                <span className="mb-1 block font-medium">Status</span>
                <select
                  value={nextStatus}
                  onChange={(event) => setNextStatus(event.target.value)}
                  className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
                >
                  {STATUS_OPTIONS.filter((status) => status !== 'all').map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <label className="block text-sm text-gmu-charcoal">
                <span className="mb-1 block font-medium">Response</span>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={response}
                  onChange={(event) => setResponse(event.target.value)}
                  className="w-full resize-y rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
                  placeholder="Write a response for the submitter..."
                />
              </label>
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit" variant="primary" loading={saving}>Save response</Button>
              </div>
            </form>
          </Card.Body>
        </Card>
      )}
    </div>
  );
}
