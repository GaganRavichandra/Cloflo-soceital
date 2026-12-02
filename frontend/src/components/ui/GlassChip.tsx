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
      className={`lm-focus-ring inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${
        selected
          ? "border-[#64d2ff] bg-[#163142] text-[#f5f5f7]"
          : "border-white/15 bg-[#16161d] text-[#d1d5db] hover:border-white/30 hover:bg-[#22222b]"
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
