import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Navigation, Loader2 } from 'lucide-react';
import { searchPlaces } from '../../services/locationiq';
import { SEARCH_DEBOUNCE_MS } from '../../config/apis';

const MAX_SUGGESTIONS = 6;

/**
 * Pure keyboard state transition helper for the search combobox.
 */
export function computeNextHighlightIndex(key, currentIdx, count) {
  if (!count || count <= 0) return -1;
  if (key === 'ArrowDown') {
    return currentIdx < count - 1 ? currentIdx + 1 : 0;
  }
  if (key === 'ArrowUp') {
    return currentIdx > 0 ? currentIdx - 1 : count - 1;
  }
  return currentIdx;
}

export function normalizeSelectedPlace(place) {
  if (!place) return null;
  const primaryName =
    place.name || (place.display_name || '').split(',')[0] || 'Selected location';
  return {
    ...place,
    name: primaryName,
    display_name: place.display_name || primaryName,
  };
}

export async function runSearchQuery({ query, searchFn = searchPlaces, limit = MAX_SUGGESTIONS }) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  if (trimmed.length < 2) {
    return { status: 'too_short', results: [], error: null };
  }
  try {
    const res = await searchFn(trimmed);
    const sliced = Array.isArray(res) ? res.slice(0, limit) : [];
    return { status: 'ok', results: sliced, error: null };
  } catch {
    return {
      status: 'error',
      results: [],
      error: 'Search failed. Check your connection and try again.',
    };
  }
}

export default function MapSearchBar({
  selectedPlace = null,
  onSelectPlace,
  onClearPlace,
  onDirectionsToPlace,
  searchFn = searchPlaces,
  initialQuery = '',
  initialSuggestions = null,
  initialOpen = false,
  initialLoading = false,
  initialError = null,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState(initialSuggestions || []);
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [isLoading, setIsLoading] = useState(initialLoading);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [hasSearched, setHasSearched] = useState(Boolean(initialSuggestions));
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const requestIdRef = useRef(0);
  const skipNextDebounceRef = useRef(false);

  // Sync external clear
  useEffect(() => {
    if (!selectedPlace && query && skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
    }
  }, [selectedPlace, query]);

  // Debounced autocomplete via existing LocationIQ helper + local Bengaluru fallback
  useEffect(() => {
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return undefined;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      requestIdRef.current++;
      setSuggestions([]);
      setIsLoading(false);
      setErrorMsg(null);
      setHasSearched(false);
      setActiveIndex(-1);
      return undefined;
    }

    const reqId = ++requestIdRef.current;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMsg(null);
      setIsOpen(true);
      const out = await runSearchQuery({ query: trimmed, searchFn });
      if (reqId !== requestIdRef.current) return;
      if (out.status === 'error') {
        setSuggestions([]);
        setErrorMsg(out.error);
      } else {
        setSuggestions(out.results);
      }
      setHasSearched(true);
      setActiveIndex(-1);
      setIsLoading(false);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, searchFn]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleMouseDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  const choosePlace = (place) => {
    const normalized = normalizeSelectedPlace(place);
    if (!normalized) return;
    skipNextDebounceRef.current = true;
    setQuery(normalized.name);
    setIsOpen(false);
    setActiveIndex(-1);
    setErrorMsg(null);
    onSelectPlace?.(normalized);
  };

  const handleClear = () => {
    requestIdRef.current++;
    skipNextDebounceRef.current = false;
    setQuery('');
    setSuggestions([]);
    setIsOpen(false);
    setIsLoading(false);
    setErrorMsg(null);
    setHasSearched(false);
    setActiveIndex(-1);
    onClearPlace?.();
  };

  const handleKeyDown = async (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen && suggestions.length > 0) {
        setIsOpen(true);
      }
      setActiveIndex((prev) => computeNextHighlightIndex(e.key, prev, suggestions.length));
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        choosePlace(suggestions[activeIndex]);
        return;
      }

      const trimmed = query.trim();
      if (trimmed.length < 2) return;

      const reqId = ++requestIdRef.current;
      setIsLoading(true);
      setErrorMsg(null);
      setIsOpen(true);
      const out = await runSearchQuery({ query: trimmed, searchFn });
      if (reqId !== requestIdRef.current) return;
      if (out.status === 'error') {
        setSuggestions([]);
        setErrorMsg(out.error);
        setHasSearched(true);
        setActiveIndex(-1);
      } else if (out.results.length > 0) {
        choosePlace(out.results[0]);
      } else {
        setSuggestions([]);
        setHasSearched(true);
        setActiveIndex(-1);
      }
      setIsLoading(false);
    }
  };

  const stopMapEvent = (e) => e.stopPropagation();

  const showDropdown =
    isOpen &&
    (isLoading || Boolean(errorMsg) || suggestions.length > 0 || (hasSearched && query.trim().length >= 2));

  return (
    <div
      ref={containerRef}
      className="map-search-anchor"
      onWheel={stopMapEvent}
      onMouseDown={stopMapEvent}
    >
      <div className={`map-search-box ${showDropdown ? 'is-open' : ''}`}>
        <Search size={16} className="map-search-icon" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) {
              setIsOpen(true);
            }
          }}
          onFocus={() => {
            if (query.trim().length >= 2 && (suggestions.length > 0 || errorMsg || hasSearched)) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search Bengaluru"
          aria-label="Search Bengaluru"
          role="combobox"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `map-search-option-${activeIndex}` : undefined
          }
          className="map-search-input"
        />
        {(query || selectedPlace) && (
          <button
            type="button"
            onClick={handleClear}
            className="map-search-clear-btn"
            aria-label="Clear search"
            title="Clear search"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="map-search-dropdown" role="listbox" aria-label="Search suggestions">
          {isLoading && (
            <div className="map-search-state-row" role="status">
              <Loader2 size={14} className="spin-icon" aria-hidden="true" />
              <span>Searching Bengaluru…</span>
            </div>
          )}

          {!isLoading && errorMsg && (
            <div className="map-search-state-row is-error" role="status">
              <span>{errorMsg}</span>
            </div>
          )}

          {!isLoading && !errorMsg && suggestions.length === 0 && hasSearched && (
            <div className="map-search-state-row" role="status">
              <span>No results</span>
            </div>
          )}

          {!isLoading &&
            !errorMsg &&
            suggestions.map((item, idx) => {
              const primary = item.name || (item.display_name || '').split(',')[0];
              const secondary = item.display_name || item.locality || 'Bengaluru';
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={`${primary}-${idx}`}
                  id={`map-search-option-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choosePlace(item)}
                  className={`map-search-option ${isHighlighted ? 'is-active' : ''}`}
                >
                  <MapPin size={15} className="map-search-option-icon" aria-hidden="true" />
                  <span className="map-search-option-text">
                    <span className="map-search-option-name">{primary}</span>
                    <span className="map-search-option-sub">{secondary}</span>
                  </span>
                </button>
              );
            })}
        </div>
      )}

      {selectedPlace && !showDropdown && (
        <div className="map-place-card" role="region" aria-label="Selected place">
          <div className="map-place-header">
            <div className="map-place-info">
              <h3 className="map-place-title">{selectedPlace.name}</h3>
              <p className="map-place-addr">{selectedPlace.display_name}</p>
              {Array.isArray(selectedPlace.coordinates) && selectedPlace.coordinates.length >= 2 && (
                <div className="map-place-coords">
                  {Number(selectedPlace.coordinates[1]).toFixed(5)}°N,{' '}
                  {Number(selectedPlace.coordinates[0]).toFixed(5)}°E
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="map-place-close-btn"
              aria-label="Close place details"
              title="Close"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onDirectionsToPlace?.(selectedPlace)}
            className="map-place-directions-btn"
          >
            <Navigation size={14} aria-hidden="true" />
            <span>Directions</span>
          </button>
        </div>
      )}
    </div>
  );
}
