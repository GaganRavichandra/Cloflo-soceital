import type React from "react";

export interface GlassChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  children: React.ReactNode;
}

export function GlassChip({
  selected = false,
  children,
  className = "",
  type = "button",
  ...rest
}: GlassChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`lm-focus-ring inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-xl transition-all duration-200 ${
        selected
          ? "border-[#38bdf8]/75 bg-gradient-to-b from-[#0a84ff]/30 to-[#0a84ff]/14 text-[#f5f5f7] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_rgba(10,132,255,0.2)]"
          : "border-white/15 bg-white/[0.05] text-[#d1d5db] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-white/30 hover:bg-white/[0.1]"
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
