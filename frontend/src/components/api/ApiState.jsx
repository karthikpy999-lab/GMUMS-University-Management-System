import Badge from '../ui/Badge';

export function DemoBadge({ className = '' }) {
  return <Badge variant="warning" className={className}>DEMO</Badge>;
}

export function LocalBadge({ className = '' }) {
  return <Badge variant="warning" className={className}>LOCAL</Badge>;
}

export function DataSourceBadge({ source, className = '' }) {
  if (source === 'demo') return <DemoBadge className={className} />;
  if (source === 'local') return <LocalBadge className={className} />;
  if (source === 'none') return <Badge variant="danger" className={className}>UNAVAILABLE</Badge>;
  return null;
}

export function ApiErrorState({ error, onRetry, label = 'Unable to load this data.' }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
      <span>{error || label}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="self-start font-semibold underline sm:self-auto">
          Retry
        </button>
      )}
    </div>
  );
}

export function ApiEmptyState({ label = 'No records found.' }) {
  return (
    <div className="rounded-md border border-dashed border-gmu-border bg-white px-4 py-8 text-center text-sm text-gmu-muted">
      {label}
    </div>
  );
}

export function ApiLoadingState({ label = 'Loading...' }) {
  return (
    <div className="rounded-md border border-gmu-border bg-white px-4 py-8 text-center text-sm text-gmu-muted">
      {label}
    </div>
  );
}
