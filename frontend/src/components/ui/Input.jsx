import { useId } from 'react';

export default function Input({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  className = "",
  containerClassName = "",
  inputClassName = "",
  error,
  required,
  leftIcon,
  rightIcon,
  "aria-describedby": ariaDescribedBy,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const describedBy = [error ? errorId : null, ariaDescribedBy || null].filter(Boolean).join(' ') || undefined;
  const hasLeftIcon = Boolean(leftIcon);
  const hasRightIcon = Boolean(rightIcon);

  return (
    <div className={containerClassName || className || 'mb-4'}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1 block text-sm font-medium text-gmu-charcoal"
        >
          {label} {required && <span className="text-gmu-brown">*</span>}
        </label>
      )}
      <div className="relative">
        {hasLeftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gmu-muted">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-md border bg-white py-2 text-gmu-charcoal placeholder:text-gmu-muted transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gmu-gold/40 sm:text-sm ${hasLeftIcon ? 'pl-10' : 'pl-3'} ${hasRightIcon ? 'pr-10' : 'pr-3'} ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/30" : "border-gmu-border focus:border-gmu-brown"} ${inputClassName}`}
          {...props}
        />
        {hasRightIcon && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-gmu-muted">
            {rightIcon}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
