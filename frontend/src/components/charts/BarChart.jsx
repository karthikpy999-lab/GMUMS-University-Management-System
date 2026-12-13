export default function BarChart({
  data,
  label = 'Value',
  color = 'bg-indigo-500',
  max,
  unit = '%',
  emptyLabel = 'No data available',
}) {
  if (!data.length) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
        {emptyLabel}
      </div>
    );
  }

  const values = data.map((item) => item.value);
  const scale = max ?? Math.max(...values, 1);

  return (
    <div className="space-y-3" role="img" aria-label={`${label} bar chart`}>
      {data.map((item, index) => (
        <div key={`${item.label}-${index}`}>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="min-w-0 truncate font-medium text-gray-600">{item.label}</span>
            <span className="shrink-0 font-semibold text-gray-900">{item.value}{unit}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className={`h-full rounded-full ${color}`}
              style={{ width: `${Math.min(100, Math.max(0, (item.value / scale) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
