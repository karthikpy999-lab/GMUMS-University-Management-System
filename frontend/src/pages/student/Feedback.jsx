import FeedbackForm from '../../components/feedback/FeedbackForm';
import { useLiveApiData } from '../../api/useLiveApiData';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

const formatDate = (value) => value ? new Date(value).toLocaleString() : '—';

export default function StudentFeedback() {
  const { data, error, loading, refresh, retry, source } = useLiveApiData('/feedback/mine', [], undefined, { intervalMs: 60000 });

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center gap-2">
        <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Feedback</h1>
        <DataSourceBadge source={source} />
      </div>
      <p className="mt-1 text-sm text-gmu-muted">Share concerns and suggestions with the university administration.</p>
      <FeedbackForm onSubmitted={refresh} />
      <Card>
        <Card.Header>
          <h2 className="font-semibold text-gmu-charcoal">My submissions</h2>
        </Card.Header>
        <Card.Body className="space-y-3">
          {error && <ApiErrorState error={error} onRetry={retry || refresh} />}
          {!error && loading && <ApiLoadingState label="Loading feedback..." />}
          {!loading && !error && data.length === 0 && (
            <ApiEmptyState label="You have not submitted any non-anonymous feedback yet." />
          )}
          {!error && data.map((item) => (
            <div key={item.id} className="rounded-lg border border-gmu-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-gmu-charcoal">{item.subject}</p>
                  <p className="text-xs text-gmu-muted">{item.category} · {formatDate(item.createdAt)}</p>
                </div>
                <Badge variant={item.status === 'RESOLVED' ? 'success' : item.status === 'IN_REVIEW' ? 'info' : 'warning'}>
                  {item.status}
                </Badge>
              </div>
              <p className="mt-3 text-sm text-gmu-muted">{item.message}</p>
              {item.response && (
                <p className="mt-3 rounded-md bg-gmu-cream px-3 py-2 text-sm text-gmu-charcoal">
                  <span className="font-semibold">Response: </span>{item.response}
                </p>
              )}
            </div>
          ))}
        </Card.Body>
      </Card>
    </div>
  );
}
