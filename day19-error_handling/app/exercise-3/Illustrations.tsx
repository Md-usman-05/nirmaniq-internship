export function ProjectsEmptyIllustration() {
  return (
    <svg
      width="112"
      height="88"
      viewBox="0 0 112 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-muted-foreground"
    >
      {/* Back folder tab */}
      <rect
        x="14"
        y="18"
        width="34"
        height="14"
        rx="4"
        className="fill-muted stroke-border"
        strokeWidth="1.5"
      />
      {/* Main folder body */}
      <rect
        x="14"
        y="26"
        width="84"
        height="50"
        rx="8"
        className="fill-card stroke-border"
        strokeWidth="1.5"
      />
      {/* Blueprint dashed placeholder lines */}
      <line
        x1="28"
        y1="44"
        x2="66"
        y2="44"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 4"
        opacity="0.45"
      />
      <line
        x1="28"
        y1="56"
        x2="54"
        y2="56"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 4"
        opacity="0.3"
      />
      {/* Plus badge */}
      <circle cx="88" cy="26" r="13" className="fill-primary/15 stroke-primary" strokeWidth="1.5" />
      <path
        d="M88 21V31M83 26H93"
        className="stroke-primary"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TowersEmptyIllustration() {
  return (
    <svg
      width="120"
      height="88"
      viewBox="0 0 120 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-muted-foreground"
    >
      {/* Ground line */}
      <line
        x1="12"
        y1="76"
        x2="108"
        y2="76"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.4"
      />
      {/* Left dashed tower silhouette */}
      <rect
        x="22"
        y="34"
        width="26"
        height="42"
        rx="3"
        className="fill-muted/40 stroke-border"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      {/* Center main tower silhouette */}
      <rect
        x="52"
        y="16"
        width="30"
        height="60"
        rx="3"
        className="fill-card stroke-primary/60"
        strokeWidth="1.5"
      />
      {/* Floor windows */}
      <rect x="59" y="24" width="6" height="6" rx="1" className="fill-primary/20" />
      <rect x="69" y="24" width="6" height="6" rx="1" className="fill-primary/20" />
      <rect x="59" y="36" width="6" height="6" rx="1" className="fill-primary/20" />
      <rect x="69" y="36" width="6" height="6" rx="1" className="fill-primary/20" />
      <rect x="59" y="48" width="6" height="6" rx="1" className="fill-primary/20" />
      <rect x="69" y="48" width="6" height="6" rx="1" className="fill-primary/20" />
      {/* Right small annex silhouette */}
      <rect
        x="86"
        y="46"
        width="18"
        height="30"
        rx="3"
        className="fill-muted/40 stroke-border"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
    </svg>
  );
}

export function ActivityEmptyIllustration() {
  return (
    <svg
      width="104"
      height="84"
      viewBox="0 0 104 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-muted-foreground"
    >
      {/* Clipboard frame */}
      <rect
        x="22"
        y="14"
        width="60"
        height="62"
        rx="8"
        className="fill-card stroke-border"
        strokeWidth="1.5"
      />
      {/* Top clip */}
      <rect
        x="39"
        y="8"
        width="26"
        height="11"
        rx="4"
        className="fill-muted stroke-border"
        strokeWidth="1.5"
      />
      {/* Vertical timeline spine */}
      <line
        x1="36"
        y1="32"
        x2="36"
        y2="62"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 3"
        opacity="0.35"
      />
      {/* Empty timeline dots & placeholder rows */}
      <circle cx="36" cy="34" r="3.5" className="fill-primary/25 stroke-primary" strokeWidth="1.5" />
      <rect x="46" y="31" width="24" height="5" rx="2.5" className="fill-muted" />
      <circle cx="36" cy="48" r="3.5" className="fill-muted stroke-border" strokeWidth="1.5" />
      <rect x="46" y="45" width="18" height="5" rx="2.5" className="fill-muted" />
      <circle cx="36" cy="62" r="3.5" className="fill-muted stroke-border" strokeWidth="1.5" />
      <rect x="46" y="59" width="22" height="5" rx="2.5" className="fill-muted" />
    </svg>
  );
}