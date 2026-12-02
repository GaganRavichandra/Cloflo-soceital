import type React from "react";

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  pill?: boolean;
  elevated?: boolean;
}

export function GlassPanel({
  children,
  className = "",
  pill = false,
  elevated = false,
  style,
  ...rest
}: GlassPanelProps) {
  return (
    <div
      className={`lm-glass-panel ${className}`.trim()}
      style={{
        borderRadius: pill ? "999px" : undefined,
        background: elevated ? "var(--lm-glass-fill-elevated)" : undefined,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
