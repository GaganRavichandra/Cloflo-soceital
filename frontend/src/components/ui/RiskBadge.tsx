import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";

export type RiskLevel = "Low" | "Moderate" | "High" | "Severe";

const RISK_META: Record<
  RiskLevel,
  { bg: string; border: string; text: string; Icon: typeof CheckCircle2 }
> = {
  Low: {
    bg: "rgba(34, 197, 94, 0.16)",
    border: "rgba(34, 197, 94, 0.55)",
    text: "#86efac",
    Icon: CheckCircle2,
  },
  Moderate: {
    bg: "rgba(245, 158, 11, 0.18)",
    border: "rgba(245, 158, 11, 0.6)",
    text: "#fcd34d",
    Icon: AlertTriangle,
  },
  High: {
    bg: "rgba(249, 115, 22, 0.2)",
    border: "rgba(249, 115, 22, 0.65)",
    text: "#fdba74",
    Icon: ShieldAlert,
  },
  Severe: {
    bg: "rgba(239, 68, 68, 0.22)",
    border: "rgba(239, 68, 68, 0.7)",
    text: "#fca5a5",
    Icon: AlertOctagon,
  },
};

export interface RiskBadgeProps {
  level: RiskLevel;
  compact?: boolean;
}

export function RiskBadge({ level, compact = false }: RiskBadgeProps) {
  const meta = RISK_META[level] || RISK_META.Low;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
      style={{
        backgroundColor: meta.bg,
        borderColor: meta.border,
        color: meta.text,
      }}
    >
      <Icon size={compact ? 12 : 14} aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
}
