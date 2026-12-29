interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg sm:text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="seekho-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14b89a" />
            <stop offset="100%" stopColor="#0d856f" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#seekho-grad)" />
        {/* Stylized open book + rising neural spark node */}
        <path
          d="M11 26.5C11 23.8 13.8 22 17.5 22H20V29H17.5C14.2 29 11 28 11 26.5Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        <path
          d="M29 26.5C29 23.8 26.2 22 22.5 22H20V29H22.5C25.8 29 29 28 29 26.5Z"
          fill="#FFFFFF"
          fillOpacity="0.78"
        />
        <path
          d="M20 9.5L22.2 14.3L27 16.5L22.2 18.7L20 23.5L17.8 18.7L13 16.5L17.8 14.3L20 9.5Z"
          fill="#f26430"
        />
        <circle cx="20" cy="16.5" r="2.2" fill="#FFFFFF" />
      </svg>
      <span
        className={`${textSize} font-bold tracking-tight text-slate-900 leading-none font-[var(--font-display)]`}
      >
        SEEKHO AI<span className="text-[#f26430]">.</span>
      </span>
    </span>
  );
}
