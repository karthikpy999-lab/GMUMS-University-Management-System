import FeedbackForm from '../../components/feedback/FeedbackForm';
import { useLiveApiData } from '../../api/useLiveApiData';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import { ShieldCheck } from 'lucide-react';
import { ApiErrorState, ApiEmptyState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const FALLBACK = { total: 0, open: 0, averageRating: 0, byCategory: {}, byStatus: {} };

export default function FacultyFeedback() {
  const { data, loading, error, refresh, retry, source, isEmpty } = useLiveApiData('/faculty/feedback/summary', FALLBACK, undefined, { intervalMs: 30000 });
  const categoryData = error ? [] : Object.entries(data?.byCategory || {}).map(([label, value]) => ({ label, value }));
  const statusData = error ? [] : Object.entries(data?.byStatus || {}).map(([label, value]) => ({ label, value }));
  const statValue = (value, suffix = '') => (error || value === undefined || value === null ? '—' : `${value}${suffix}`);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Feedback</h1>
          <p className="mt-1 text-sm text-gmu-muted">Submit feedback and review anonymized trends across the university.</p>
        </div>
        <DataSourceBadge source={source} />
      </div>
      {error && <ApiErrorState error={error} onRetry={retry} label="Unable to load feedback summary." />}
      {loading && <ApiLoadingState label="Loading feedback summary..." />}
      {isEmpty && !loading && !error && <ApiEmptyState label="No feedback data available." />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total feedback" value={statValue(data?.total)} icon="F" className="border-l-4 border-gmu-brown" />
        <StatCard title="Open items" value={statValue(data?.open)} icon="O" className="border-l-4 border-gmu-gold" />
        <StatCard title="Average rating" value={error ? '—' : `${data?.averageRating || 0}/5`} icon="R" className="border-l-4 border-gmu-charcoal" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <Card.Header><h2 className="font-semibold text-gmu-charcoal">Feedback by category</h2></Card.Header>
          <Card.Body><PieChart data={categoryData} label="Feedback categories" emptyLabel={error ? 'Feedback data unavailable.' : 'No feedback recorded yet.'} /></Card.Body>
        </Card>
        <Card>
          <Card.Header><h2 className="font-semibold text-gmu-charcoal">Current status mix</h2></Card.Header>
          <Card.Body><BarChart data={statusData} label="Feedback status" color="bg-gmu-gold" max={data?.total || 1} unit="" emptyLabel={error ? 'Feedback data unavailable.' : 'No feedback recorded yet.'} /></Card.Body>
        </Card>
      </div>
      <div className="flex items-start gap-3 rounded-lg border border-gmu-border bg-gmu-cream/60 px-4 py-3 text-sm text-gmu-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Faculty analytics show only aggregate trends. Individual identities and messages are not exposed here.</span>
      </div>
      <FeedbackForm onSubmitted={refresh} />
    </div>
  );
}
