"use client";

export type RiskLevel = "low" | "medium" | "high";

interface ProgressBarProps {
  value: number;
  riskLevel?: RiskLevel;
  label?: string;
}

const RISK_COLORS: Record<RiskLevel, string> = {
  low: "bg-emerald-600",
  medium: "bg-amber-500",
  high: "bg-red-600",
};

export function ProgressBar({
  value,
  riskLevel = "low",
  label = "Progress",
}: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, Math.round(value)));
  const fillColor = RISK_COLORS[riskLevel];

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-semibold text-slate-900">{clampedValue}%</span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 w-full overflow-hidden rounded-full bg-slate-200"
      >
        <div
          data-testid="progress-fill"
          className={`h-full transition-all duration-300 ${fillColor}`}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
}