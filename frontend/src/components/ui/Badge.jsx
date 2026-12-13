export default function Badge({ children, className = "", variant = "default", tone }) {
  const variants = {
    default: "border border-gmu-border bg-gmu-cream text-gmu-charcoal",
    success: "border border-green-200 bg-green-100 text-green-700",
    warning: "border border-yellow-200 bg-yellow-100 text-yellow-700",
    danger: "border border-red-200 bg-red-100 text-red-700",
    info: "border border-gmu-gold/50 bg-gmu-gold/15 text-gmu-brown",
    primary: "border border-gmu-brown bg-gmu-brown text-white",
  };
  const selected = tone || variant;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${variants[selected] || variants.default} ${className}`}
    >
      {children}
    </span>
  );
}
