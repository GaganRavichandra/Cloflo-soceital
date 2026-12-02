import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { GlassPanel } from "./GlassPanel";

export interface GlassToastProps {
  message: string | null;
  tone?: "info" | "warn" | "error" | "success";
  onDismiss?: () => void;
}

export function GlassToast({
  message,
  tone = "info",
  onDismiss,
}: GlassToastProps) {
  if (!message) return null;

  const Icon =
    tone === "error" || tone === "warn"
      ? AlertCircle
      : tone === "success"
        ? CheckCircle2
        : Info;

  return (
    <GlassPanel
      role={tone === "error" ? "alert" : "status"}
      elevated
      pill
      className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#f5f5f7]"
    >
      <Icon
        size={15}
        className={
          tone === "error"
            ? "text-[#ef4444]"
            : tone === "warn"
              ? "text-[#f59e0b]"
              : tone === "success"
                ? "text-[#22c55e]"
                : "text-[#64d2ff]"
        }
        aria-hidden="true"
      />
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="lm-focus-ring ml-1 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#d1d5db] hover:bg-white/10"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </GlassPanel>
  );
}
