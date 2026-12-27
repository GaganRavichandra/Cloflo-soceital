import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  CloudRain,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Navigation,
  ShieldCheck,
} from "lucide-react";
import type {
  DynamicIslandState,
  DynamicRerouteSuggestion,
} from "@/engine/navigationEngine";

export interface NavigationDynamicIslandProps {
  state: DynamicIslandState;
  rerouteSuggestion?: DynamicRerouteSuggestion | null;
  onAcceptReroute?: () => void;
  onKeepCurrentRoute?: () => void;
}

function renderManeuverIcon(type?: string, modifier?: string) {
  if (type === "arrive") return <Flag size={16} aria-hidden="true" />;
  const mod = (modifier || "").toLowerCase();
  if (mod.includes("left")) return <CornerUpLeft size={16} aria-hidden="true" />;
  if (mod.includes("right")) return <CornerUpRight size={16} aria-hidden="true" />;
  if (type === "depart") return <Navigation size={15} aria-hidden="true" />;
  return <ArrowUp size={16} aria-hidden="true" />;
}

export function NavigationDynamicIsland({
  state,
  rerouteSuggestion,
  onAcceptReroute,
  onKeepCurrentRoute,
}: NavigationDynamicIslandProps) {
  const [expanded, setExpanded] = useState(false);

  const toneClasses: Record<DynamicIslandState["accentColor"], { border: string; iconBg: string; pillBadge: string }> = {
    neutral: {
      border: "border-white/20",
      iconBg: "bg-white/10 text-[#f5f5f7]",
      pillBadge: "bg-white/10 text-[#d1d5db]",
    },
    cyan: {
      border: "border-[#38bdf8]/50",
      iconBg: "bg-[#38bdf8]/18 text-[#64d2ff]",
      pillBadge: "bg-[#38bdf8]/20 text-[#7dd3fc]",
    },
    amber: {
      border: "border-[#f59e0b]/55",
      iconBg: "bg-[#f59e0b]/20 text-[#fbbf24]",
      pillBadge: "bg-[#f59e0b]/20 text-[#fde68a]",
    },
    orange: {
      border: "border-[#f97316]/60",
      iconBg: "bg-[#f97316]/22 text-[#fb923c]",
      pillBadge: "bg-[#f97316]/22 text-[#fed7aa]",
    },
    red: {
      border: "border-[#ef4444]/70",
      iconBg: "bg-[#ef4444]/24 text-[#f87171]",
      pillBadge: "bg-[#ef4444]/24 text-[#fecaca]",
    },
  };

  const tone = toneClasses[state.accentColor];
  const isWarningMode = state.mode === "confirmed_hazard" || state.mode === "predictive_risk";

  const renderPrimaryIcon = () => {
    if (state.mode === "confirmed_hazard") {
      return <AlertOctagon size={17} aria-hidden="true" />;
    }
    if (state.mode === "predictive_risk") {
      return <AlertTriangle size={17} aria-hidden="true" />;
    }
    if (state.mode === "rain") {
      return <CloudRain size={17} aria-hidden="true" />;
    }
    return renderManeuverIcon(state.maneuverType, state.maneuverModifier);
  };

  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-50 flex w-full max-w-[min(94vw,420px)] -translate-x-1/2 flex-col items-center gap-2 px-2">
      <div
        className={`ios-dynamic-island pointer-events-auto w-full border ${tone.border} ${
          expanded || isWarningMode ? "rounded-[24px] px-4 py-3" : "rounded-full px-3.5 py-2"
        }`}
      >
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="lm-focus-ring flex w-full items-center justify-between gap-2.5 text-left"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone.iconBg}`}
            >
              {renderPrimaryIcon()}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {state.badgeText && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-tight ${tone.pillBadge}`}
                  >
                    {state.badgeText}
                  </span>
                )}
                <span className="truncate text-xs font-semibold text-[#f5f5f7]">
                  {state.title}
                </span>
              </div>
              {!expanded && (
                <p className="truncate text-[11px] text-[#d1d5db]/85">{state.subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#f5f5f7]">
              {state.distanceText}
            </span>
            <span className="text-[#9ca3af]">
              {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
            </span>
          </div>
        </button>

        {expanded && (
          <div className="mt-2.5 flex flex-col gap-2 border-t border-white/10 pt-2.5 text-[11px]">
            <p className="leading-relaxed text-[#f5f5f7]/90">{state.subtitle}</p>
            {state.upcomingStep && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[#d1d5db]">
                <span className="inline-flex items-center gap-1.5 truncate">
                  {renderManeuverIcon(state.upcomingStep.maneuverType, state.upcomingStep.maneuverModifier)}
                  <span className="truncate">Then: {state.upcomingStep.instruction}</span>
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#9ca3af]">
              {state.weatherSourceLabel && <span>{state.weatherSourceLabel}</span>}
              {state.disclaimer && <span>{state.disclaimer}</span>}
            </div>
            {state.weatherUnavailableNotice && (
              <p className="text-[10px] text-[#fbbf24]">{state.weatherUnavailableNotice}</p>
            )}
          </div>
        )}
      </div>

      {rerouteSuggestion && (
        <div
          role="status"
          className={`ios-dynamic-island pointer-events-auto flex w-full flex-col gap-2 rounded-[22px] border px-3.5 py-2.5 ${
            rerouteSuggestion.isUrgentClosure ? "border-[#ef4444]/70" : "border-[#38bdf8]/55"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#38bdf8]/20 text-[#64d2ff]">
                <ShieldCheck size={15} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#f5f5f7]">
                  {rerouteSuggestion.headline}
                </div>
                <div className="truncate text-[11px] text-[#d1d5db]">
                  {rerouteSuggestion.reason}
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onKeepCurrentRoute}
              className="lm-focus-ring rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-[#d1d5db] hover:bg-white/10"
            >
              Keep current route
            </button>
            <button
              type="button"
              onClick={onAcceptReroute}
              className="lm-focus-ring rounded-full border border-[#38bdf8]/60 bg-[#0a84ff]/25 px-3.5 py-1.5 text-[11px] font-semibold text-[#f5f5f7] hover:bg-[#0a84ff]/40"
            >
              Accept
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
