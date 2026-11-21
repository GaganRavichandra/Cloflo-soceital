import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Navigation, AlertCircle } from 'lucide-react';
import { searchPlaces } from '../services/locationiq';

export default function GoogleMapsSearchBar({
  onSelectPlace,
  onRouteToPlace
}) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      const results = await searchPlaces(query);
      setSuggestions(results);
      setLoading(false);
      setIsOpen(true);
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (place) => {
    setQuery(place.display_name.split(',')[0]);
    setIsOpen(false);
    if (onSelectPlace) onSelectPlace(place);
  };

  return (
    <div ref={containerRef} className="absolute top-20 left-4 z-20 w-80 sm:w-96">
      <div className="apple-glass px-3.5 py-2.5 flex items-center gap-2.5 shadow-xl">
        <Search className="w-4 h-4 text-[#EBEBF5]/50 flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
          placeholder="Search Bengaluru tech parks, hotspots, or corridors..."
          className="w-full bg-transparent text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              setIsOpen(false);
            }}
            className="p-1 hover:bg-white/10 rounded-full text-[#EBEBF5]/50 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="apple-glass mt-2 overflow-hidden shadow-2xl py-1 divide-y divide-white/5">
          {suggestions.map((item, index) => (
            <div
              key={index}
              className="px-3.5 py-2.5 hover:bg-white/10 cursor-pointer flex items-center justify-between transition-colors group"
              onClick={() => handleSelect(item)}
            >
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <MapPin className="w-4 h-4 text-[#0A84FF] flex-shrink-0" />
                <div className="truncate">
                  <div className="text-xs font-medium text-white truncate">{item.name}</div>
                  <div className="text-[10px] text-[#EBEBF5]/50 truncate">{item.display_name}</div>
                </div>
              </div>

              {onRouteToPlace && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    onRouteToPlace(item);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-[#0A84FF]/20 text-[#0A84FF] hover:bg-[#0A84FF] hover:text-white transition-all"
                  title="Plan Route Here"
                >
                  <Navigation className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
