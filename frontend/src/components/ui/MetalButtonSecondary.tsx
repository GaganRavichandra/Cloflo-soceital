import type React from "react";

export interface MetalButtonSecondaryProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export function MetalButtonSecondary({
  children,
  className = "",
  type = "button",
  ...rest
}: MetalButtonSecondaryProps) {
  return (
    <button
      type={type}
      className={`lm-metal-secondary lm-focus-ring ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
