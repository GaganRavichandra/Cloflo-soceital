import { useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin, Search, X } from "lucide-react";
import {
  deduplicatePlaces,
  matchLocalBengaluruPlaces,
  searchPlacesDetailed,
} from "@/services/locationiq";

export interface PlaceSuggestion {
  name: string;
  display_name: string;
  coordinates: [number, number];
  locality?: string;
}

export interface PlaceAutocompleteInputProps {
  value: string;
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  compact?: boolean;
  onChange: (text: string) => void;
  onSelectPlace: (place: PlaceSuggestion) => void;
  onClear?: () => void;
}

export function PlaceAutocompleteInput({
  value,
  placeholder = "Search Bengaluru location",
  ariaLabel = "Search place",
  id,
  compact = false,
  onChange,
  onSelectPlace,
  onClear,
}: PlaceAutocompleteInputProps) {
  const autoId = useId();
  const inputId = id || autoId;
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipSearchRef = useRef(false);

  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return undefined;
    }

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      return undefined;
    }

    // Immediate instant local matches so typing "mg" shows "MG Road" right away
    const instantLocal = matchLocalBengaluruPlaces(trimmed, 6) as PlaceSuggestion[];
    if (instantLocal.length > 0) {
      setSuggestions(instantLocal);
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setIsLoading(true);
      try {
        const res = await searchPlacesDetailed(trimmed, {
          signal: ctrl.signal,
          limit: 6,
        });
        if (ctrl.signal.aborted) return;
        const remote = Array.isArray(res?.results) ? res.results : [];
        const merged = deduplicatePlaces([...instantLocal, ...remote], 6) as PlaceSuggestion[];
        setSuggestions(merged);
        setActiveIndex(-1);
      } catch {
        // Keep local suggestions on network/abort error
      } finally {
        if (!ctrl.signal.aborted) setIsLoading(false);
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [value]);

  const choose = (place: PlaceSuggestion) => {
    skipSearchRef.current = true;
    onChange(place.name);
    onSelectPlace(place);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex items-center gap-2 rounded-full border border-white/15 bg-[#111116] px-3 shadow-[0_8px_24px_rgba(0,0,0,0.6)] focus-within:border-[#64d2ff]/70 ${
          compact ? "min-h-[38px] py-1" : "min-h-[44px] py-1.5"
        }`}
      >
        <Search size={14} className="shrink-0 text-[#9ca3af]" aria-hidden="true" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen && suggestions.length > 0}
          aria-label={ariaLabel}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            if (value.trim().length >= 2) {
              if (suggestions.length === 0) {
                setSuggestions(matchLocalBengaluruPlaces(value.trim(), 6) as PlaceSuggestion[]);
              }
              setIsOpen(true);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (!isOpen || suggestions.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % suggestions.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
            } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
              e.preventDefault();
              choose(suggestions[activeIndex]);
            } else if (e.key === "Escape") {
              setIsOpen(false);
            }
          }}
          className="w-full appearance-none border-0 bg-transparent text-xs text-[#f5f5f7] placeholder-[#9ca3af] shadow-none outline-none focus:border-0 focus:outline-none focus:ring-0"
        />
        {isLoading && <Loader2 size={13} className="shrink-0 animate-spin text-[#64d2ff]" aria-hidden="true" />}
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              setSuggestions([]);
              setIsOpen(false);
              onClear?.();
            }}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#d1d5db] hover:bg-white/20"
          >
            <X size={11} aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label="Place suggestions"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[90] max-h-64 overflow-y-auto rounded-2xl border border-white/20 bg-[#111116] p-1.5 shadow-[0_22px_48px_rgba(0,0,0,0.92)]"
        >
          {suggestions.map((s, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li key={`${s.display_name}-${idx}`} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                  className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                    isActive
                      ? "bg-[#1a3344] text-[#f5f5f7]"
                      : "bg-transparent text-[#d1d5db] hover:bg-white/10 hover:text-[#f5f5f7]"
                  }`}
                >
                  <MapPin size={13} className="mt-0.5 shrink-0 text-[#64d2ff]" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[#f5f5f7]">{s.name}</span>
                    <span className="block truncate text-[10px] text-[#9ca3af]">{s.display_name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
