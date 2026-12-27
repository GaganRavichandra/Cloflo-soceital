import type React from "react";

export interface GlassSliderProps {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  helperText?: string;
  onChange: (value: number) => void;
}

export function GlassSlider({
  id,
  label,
  value,
  min,
  max,
  step = 5,
  unit = "mm/hr",
  helperText,
  onChange,
}: GlassSliderProps) {
  const inputId = id || `slider-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-3 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-[#d1d5db]"
        >
          {label}
        </label>
        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#f5f5f7]">
          {value} {unit}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lm-range-input lm-focus-ring"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={`${label} (${value} ${unit})`}
      />
      {helperText && (
        <p className="text-[11px] leading-snug text-[#9ca3af]">{helperText}</p>
      )}
    </div>
  );
}
