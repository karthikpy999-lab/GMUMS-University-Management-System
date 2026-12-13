import { useState } from 'react';

export default function Avatar({ src, name = "", className = "", size = "md" }) {
  const [imageFailed, setImageFailed] = useState(false);
  const sizes = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
    xl: "w-16 h-16 text-xl",
  };

  const initials = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

  return (
    <div
      className={`flex-shrink-0 overflow-hidden rounded-full border border-gmu-border bg-gmu-cream flex items-center justify-center ${sizes[size]} ${className}`}
    >
      {src && !imageFailed ? (
        <img
          src={src}
          alt={name || "User avatar"}
          className="w-full h-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="font-medium text-gmu-brown">{initials}</span>
      )}
    </div>
  );
}
