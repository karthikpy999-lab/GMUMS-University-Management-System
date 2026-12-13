export default function StatCard({ title, value, icon, trend, trendLabel, className = "" }) {
  const iconColors = {
    brown: "bg-gmu-cream text-gmu-brown",
    gold: "bg-gmu-gold/20 text-gmu-brown",
    green: "bg-green-100 text-green-700",
    yellow: "bg-yellow-100 text-yellow-700",
    red: "bg-red-100 text-red-700",
    charcoal: "bg-gmu-border/60 text-gmu-charcoal",
  };
  const legacyTones = {
    blue: "brown",
    indigo: "charcoal",
    purple: "gold",
    gray: "charcoal",
  };
  const toneKeys = Object.keys(iconColors);
  const iconKey = typeof icon === "string" ? icon : "";
  const tone = iconColors[iconKey]
    ? iconKey
    : legacyTones[iconKey]
      ? legacyTones[iconKey]
      : iconKey
        ? toneKeys[iconKey.charCodeAt(0) % toneKeys.length]
        : "brown";
  const hasTrend = trend !== undefined && trend !== null && trend !== "";
  const numericTrend = typeof trend === "number" && Number.isFinite(trend);
  const trendText = String(trend || "");
  const positive = numericTrend ? trend > 0 : /good|on track|success|up/i.test(trendText);
  const negative = numericTrend ? trend < 0 : /risk|down|decrease|warning/i.test(trendText);
  const trendLabelText = numericTrend ? `${trendLabel || ""}` : trendLabel || "";

  return (
    <div className={`rounded-lg border border-gmu-border bg-white p-6 shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gmu-muted">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gmu-charcoal">{value}</p>
          {hasTrend && (
            <p className={`mt-1 text-xs font-medium ${
              positive ? "text-green-700" : negative ? "text-red-600" : "text-gmu-muted"
            }`}>
              {numericTrend ? `${trend > 0 ? "+" : ""}${trend}% ` : `${trend} `}{trendLabelText}
            </p>
          )}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${iconColors[tone] || iconColors.brown}`}>
          {typeof icon === "string" ? (
            <span className="text-sm font-semibold">{icon[0]}</span>
          ) : (
            icon
          )}
        </div>
      </div>
    </div>
  );
}
