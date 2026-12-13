export default function UniversityBrand({ size = 'md', showTitle = true, className = '' }) {
  const imageSize = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const titleSize = size === 'sm' ? 'text-[13px]' : 'text-sm sm:text-[15px]';

  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <img
        src="/assets/logos/gmu-logo.jpg"
        alt="GM University official logo"
        width={size === 'sm' ? 32 : 40}
        height={size === 'sm' ? 32 : 40}
        className={`shrink-0 object-contain ${imageSize}`}
      />
      {showTitle && (
        <span className={`truncate font-heading font-bold text-gmu-charcoal ${titleSize}`}>
          GM University Management System
        </span>
      )}
    </div>
  );
}
