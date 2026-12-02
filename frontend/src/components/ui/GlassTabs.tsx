import type React from "react";

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export interface GlassTabsProps<T extends string = string> {
  tabs: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
}

export function GlassTabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  ariaLabel = "Navigation tabs",
}: GlassTabsProps<T>) {
  return (
    <nav
      aria-label={ariaLabel}
      role="tablist"
      className="flex items-center gap-1 overflow-x-auto p-1"
    >
      {tabs.map((tab, idx) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                onChange(tabs[(idx + 1) % tabs.length].id);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                onChange(tabs[(idx - 1 + tabs.length) % tabs.length].id);
              }
            }}
            className={`lm-focus-ring inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${
              selected
                ? "border-white/30 bg-[#272732] text-[#f5f5f7] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(0,0,0,0.45)]"
                : "border-transparent bg-transparent text-[#d1d5db] hover:bg-white/10 hover:text-[#f5f5f7]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
