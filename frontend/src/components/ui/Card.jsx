export default function Card({ children, className = "", ...props }) {
  return (
    <div
      className={`rounded-lg border border-gmu-border bg-white shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

Card.Header = function CardHeader({ children, className = "" }) {
  return (
    <div className={`border-b border-gmu-border bg-gmu-cream px-6 py-4 ${className}`}>
      {children}
    </div>
  );
};

Card.Body = function CardBody({ children, className = "" }) {
  return (
    <div className={`px-6 py-4 ${className}`}>{children}</div>
  );
};

Card.Footer = function CardFooter({ children, className = "" }) {
  return (
    <div className={`border-t border-gmu-border bg-gmu-cream px-6 py-3 ${className}`}>
      {children}
    </div>
  );
};
