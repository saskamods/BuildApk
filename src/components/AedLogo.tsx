interface AedLogoProps {
  className?: string;
}

export function AedLogoMark({ className = 'w-7 h-7' }: AedLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id="aedShellGrad"
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient
          id="aedFacetLight"
          x1="18"
          y1="14"
          x2="34"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient
          id="aedFacetDeep"
          x1="32"
          y1="14"
          x2="48"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      {/* Precision obsidian squircle chassis */}
      <rect x="4" y="4" width="56" height="56" rx="15" fill="url(#aedShellGrad)" />
      <rect
        x="4.75"
        y="4.75"
        width="54.5"
        height="54.5"
        rx="14.25"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      {/* Origami Geometric Prism "A" Mark */}
      <path d="M32 13L16 49H24.6L32 30.8V13Z" fill="url(#aedFacetLight)" />
      <path d="M32 13L48 49H39.4L32 30.8V13Z" fill="url(#aedFacetDeep)" />
      {/* Precision White Structural Core */}
      <path d="M25.6 38.5H38.4L32 23.2L25.6 38.5Z" fill="#0F172A" />
      <path d="M28.2 38.5L32 29.4L35.8 38.5H28.2Z" fill="#FFFFFF" />
      {/* Corner Build Apex Highlight */}
      <path d="M32 13L36.2 22.5H27.8L32 13Z" fill="#DBEAFE" fillOpacity="0.95" />
    </svg>
  );
}
