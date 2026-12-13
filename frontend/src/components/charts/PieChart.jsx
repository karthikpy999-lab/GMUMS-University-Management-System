const PALETTE = ['#542522', '#E3B559', '#766A64', '#342723', '#9C6B4F', '#B6894D'];

export default function PieChart({ data = [], label = 'Distribution', emptyLabel = 'No data available' }) {
  const rows = (data || []).filter((item) => Number(item.value) > 0);
  const total = rows.reduce((sum, item) => sum + Number(item.value), 0);

  if (!total) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
        {emptyLabel}
      </div>
    );
  }

  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;
  const segments = rows.map((item, index) => {
    const length = (Number(item.value) / total) * circumference;
    const visible = Math.max(length - 2, 0);
    const segment = {
      key: `${item.label}-${index}`,
      value: item.value,
      label: item.label,
      color: item.color || PALETTE[index % PALETTE.length],
      dash: `${visible} ${circumference - visible}`,
      offset: -consumed,
      percent: Math.round((Number(item.value) / total) * 100),
    };
    consumed += length;
    return segment;
  });

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start" role="img" aria-label={`${label} pie chart`}>
      <svg viewBox="0 0 120 120" className="h-40 w-40 shrink-0" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#E3DCD5" strokeWidth="18" />
        {segments.map((segment) => (
          <circle
            key={segment.key}
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth="18"
            strokeDasharray={segment.dash}
            strokeDashoffset={segment.offset}
            transform="rotate(-90 60 60)"
          />
        ))}
        <text x="60" y="58" textAnchor="middle" className="fill-gmu-charcoal text-[14px] font-bold">
          {total}
        </text>
        <text x="60" y="72" textAnchor="middle" className="fill-gmu-muted text-[8px] uppercase tracking-wide">
          Total
        </text>
      </svg>
      <ul className="w-full space-y-2 text-sm">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-gmu-muted">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="truncate">{segment.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-gmu-charcoal">{segment.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
