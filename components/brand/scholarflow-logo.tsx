import { useId } from "react";

type ScholarFlowLogoProps = {
  variant?: "full" | "sidebar" | "icon";
  size?: "sm" | "md" | "lg";
  className?: string;
  showTagline?: boolean;
};

export function ScholarFlowMark({
  className = "h-10 w-10",
  title = "ScholarFlow",
}: {
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradMain = `sf-grad-main-${uid}`;
  const gradBook = `sf-grad-book-${uid}`;
  const gradOrbit = `sf-grad-orbit-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={gradMain} x1="16" y1="14" x2="104" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#168BFF" />
          <stop offset="48%" stopColor="#247BFF" />
          <stop offset="100%" stopColor="#744BFF" />
        </linearGradient>
        <linearGradient id={gradBook} x1="18" y1="74" x2="102" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#168BFF" />
          <stop offset="45%" stopColor="#247BFF" />
          <stop offset="100%" stopColor="#744BFF" />
        </linearGradient>
        <linearGradient id={gradOrbit} x1="10" y1="98" x2="108" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#168BFF" />
          <stop offset="55%" stopColor="#247BFF" />
          <stop offset="100%" stopColor="#744BFF" />
        </linearGradient>
      </defs>

      {/* Orbital academic flow arc */}
      <path
        d="M36 96C16 98 8 88 22 73"
        stroke={`url(#${gradOrbit})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M84 31C103 33 108 46 92 61C79 73 60 85 41 94"
        stroke={`url(#${gradOrbit})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* 4-point sparkle star */}
      <path
        d="M103 18L105.4 24.6L112 27L105.4 29.4L103 36L100.6 29.4L94 27L100.6 24.6L103 18Z"
        fill="#247BFF"
      />

      {/* Graduation cap */}
      <path
        d="M60 17L24 31.5L60 45.5L96 31.5L60 17Z"
        fill={`url(#${gradMain})`}
      />
      <path
        d="M39 39V49.5C39 53.5 48.5 57.5 60 57.5C71.5 57.5 81 53.5 81 49.5V39L60 47.5L39 39Z"
        fill={`url(#${gradMain})`}
        opacity="0.92"
      />
      {/* Tassel */}
      <path
        d="M27 33V48"
        stroke="#744BFF"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="27" cy="51.5" r="3" fill="#744BFF" />

      {/* AI chip core */}
      <g stroke="#DCE8FF" strokeWidth="2.4" strokeLinecap="round">
        {/* Pins */}
        <line x1="54" y1="49" x2="54" y2="53.5" />
        <line x1="60" y1="49" x2="60" y2="53.5" />
        <line x1="66" y1="49" x2="66" y2="53.5" />

        <line x1="54" y1="74.5" x2="54" y2="79" />
        <line x1="60" y1="74.5" x2="60" y2="79" />
        <line x1="66" y1="74.5" x2="66" y2="79" />

        <line x1="43" y1="59" x2="47.5" y2="59" />
        <line x1="43" y1="64" x2="47.5" y2="64" />
        <line x1="43" y1="69" x2="47.5" y2="69" />

        <line x1="72.5" y1="59" x2="77" y2="59" />
        <line x1="72.5" y1="64" x2="77" y2="64" />
        <line x1="72.5" y1="69" x2="77" y2="69" />
      </g>
      <rect
        x="48"
        y="53.5"
        width="24"
        height="21"
        rx="4"
        fill="#0B1233"
        stroke="#DCE8FF"
        strokeWidth="2.6"
      />
      <text
        x="60"
        y="68"
        textAnchor="middle"
        fill="#F8FAFF"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="Inter, system-ui, sans-serif"
        letterSpacing="0.04em"
      >
        AI
      </text>

      {/* Open book */}
      <path
        d="M60 95C50 83 34 78 19 80L24 93C38 92 50 96 60 105C70 96 82 92 96 93L101 80C86 78 70 83 60 95Z"
        fill={`url(#${gradBook})`}
      />
      <path
        d="M60 104C49 97 35 95 21 97L25 104C38 102 50 104 60 110C70 104 82 102 95 104L99 97C85 95 71 97 60 104Z"
        fill={`url(#${gradBook})`}
        opacity="0.72"
      />
    </svg>
  );
}

export function ScholarFlowLogo({
  variant = "full",
  size = "md",
  className = "",
  showTagline = true,
}: ScholarFlowLogoProps) {
  if (variant === "icon") {
    const iconSizes = {
      sm: "h-8 w-8",
      md: "h-10 w-10",
      lg: "h-12 w-12",
    };
    return <ScholarFlowMark className={`${iconSizes[size]} ${className}`.trim()} />;
  }

  if (variant === "sidebar") {
    return (
      <div className={`inline-flex items-center gap-3 ${className}`.trim()}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#050A24] border border-[rgba(148,163,184,0.16)] p-1">
          <ScholarFlowMark className="h-8 w-8" />
        </div>
        <div className="min-w-0">
          <div className="flex items-baseline text-lg font-bold tracking-tight leading-none">
            <span className="text-[#F8FAFF]">Scholar</span>
            <span className="sf-gradient-text">Flow</span>
          </div>
          {showTagline && (
            <p className="mt-1 text-[11px] font-medium tracking-[0.06em] text-[#AAB5D1] truncate">
              Learn • Ask • Achieve
            </p>
          )}
        </div>
      </div>
    );
  }

  const sizeStyles = {
    sm: {
      mark: "h-10 w-10",
      divider: "h-8",
      title: "text-xl",
      tagline: "text-[10px]",
      line: "w-4",
    },
    md: {
      mark: "h-14 w-14",
      divider: "h-12",
      title: "text-3xl",
      tagline: "text-xs",
      line: "w-6",
    },
    lg: {
      mark: "h-16 w-16 sm:h-20 sm:w-20",
      divider: "h-14 sm:h-16",
      title: "text-3xl sm:text-4xl",
      tagline: "text-xs sm:text-sm",
      line: "w-8",
    },
  }[size];

  return (
    <div className={`inline-flex items-center gap-3.5 sm:gap-4 ${className}`.trim()}>
      <ScholarFlowMark className={`${sizeStyles.mark} shrink-0`} />
      <div className={`${sizeStyles.divider} w-px bg-[rgba(148,163,184,0.24)] shrink-0`} />
      <div className="flex flex-col items-start">
        <div className={`${sizeStyles.title} font-bold tracking-tight leading-none`}>
          <span className="text-[#F8FAFF]">Scholar</span>
          <span className="sf-gradient-text">Flow</span>
        </div>
        {showTagline && (
          <div className={`mt-1.5 flex items-center gap-2 ${sizeStyles.tagline} font-medium tracking-[0.08em] text-[#AAB5D1]`}>
            <span className={`${sizeStyles.line} h-px bg-gradient-to-r from-transparent to-[#247BFF]`} />
            <span>Learn • Ask • Achieve</span>
            <span className={`${sizeStyles.line} h-px bg-gradient-to-l from-transparent to-[#744BFF]`} />
          </div>
        )}
      </div>
    </div>
  );
}
