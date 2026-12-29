import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, MapPin, RotateCcw, X } from 'lucide-react';
import type { GeoPoint } from '../types';
import { dispatchGmpQuotaEvent, isGmpQuotaError } from '../utils/locationUtils';
import { useMapsAvailable } from './MapsProvider';
import { TRANSLATIONS } from '../i18n/translations';

interface PlaceSearchInputProps {
  id?: string;
  label?: string;
  value: string;
  selectedPoint?: GeoPoint | null;
  placeholder?: string;
  required?: boolean;
  locationBias?: { lat: number; lng: number } | null;
  language: import('../types').Language;
  onChangeText: (text: string) => void;
  onSelectPoint: (point: GeoPoint | null, displayText: string) => void;
}

interface SuggestionEntry {
  id: string;
  mainText: string;
  secondaryText: string;
  prediction: google.maps.places.PlacePrediction;
}

const InnerPlaceSearchInput: React.FC<PlaceSearchInputProps & { mapsReady: boolean }> = ({
  id,
  label,
  value,
  selectedPoint,
  placeholder,
  required,
  locationBias,
  language,
  onChangeText,
  onSelectPoint,
  mapsReady,
}) => {
  const t = TRANSLATIONS[language];
  const autoId = useId();
  const inputId = id || autoId;
  const listboxId = `${inputId}-listbox`;

  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const requestSeqRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const [suggestions, setSuggestions] = useState<SuggestionEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const ensureSessionToken = useCallback(() => {
    if (!placesLib) return null;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
    }
    return sessionTokenRef.current;
  }, [placesLib]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
  }, []);

  const fetchSuggestions = useCallback(
    async (query: string) => {
      const trimmed = query.trim();
      if (!mapsReady || !placesLib || trimmed.length < 2) {
        setSuggestions([]);
        setError(null);
        setLoading(false);
        return;
      }

      const seq = ++requestSeqRef.current;
      setLoading(true);
      setError(null);

      try {
        const token = ensureSessionToken();
        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: token || undefined,
          includedRegionCodes: ['lk'],
        };
        if (locationBias) {
          request.locationBias = {
            center: locationBias,
            radius: 15_000,
          };
        }

        const { suggestions: raw } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);

        if (seq !== requestSeqRef.current) return;

        const mapped: SuggestionEntry[] = [];
        for (const s of raw || []) {
          const pred = s.placePrediction;
          if (!pred) continue;
          mapped.push({
            id: pred.placeId || pred.text?.text || String(mapped.length),
            mainText: pred.mainText?.text || pred.text?.text || '',
            secondaryText: pred.secondaryText?.text || '',
            prediction: pred,
          });
        }
        setSuggestions(mapped);
        setActiveIndex(mapped.length > 0 ? 0 : -1);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        if (isGmpQuotaError(err)) {
          dispatchGmpQuotaEvent();
        }
        setSuggestions([]);
        setError(t.locations.searchPlaceError);
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [ensureSessionToken, locationBias, mapsReady, placesLib, t.locations.searchPlaceError]
  );

  // Debounce autocomplete requests by 350ms when user is actively typing
  useEffect(() => {
    if (!open || !mapsReady || !placesLib) return;
    if (value.trim().length < 2) {
      setSuggestions([]);
      setError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchSuggestions(value);
    }, 350);
    return () => window.clearTimeout(timer);
    // Intentionally omit fetchSuggestions identity instability; locationBias values tracked via primitives
  }, [value, open, mapsReady, placesLib, locationBias?.lat, locationBias?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close dropdown on outside click
  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  const handleSelect = async (entry: SuggestionEntry) => {
    setOpen(false);
    setSuggestions([]);
    setLoading(true);
    setError(null);
    try {
      const place = entry.prediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      resetSession();
      const loc = place.location;
      const displayText = place.displayName || entry.mainText;
      if (loc) {
        const point: GeoPoint = {
          lat: Math.round(loc.lat() * 1_000_000) / 1_000_000,
          lng: Math.round(loc.lng() * 1_000_000) / 1_000_000,
          label: displayText,
          address: place.formattedAddress || entry.secondaryText || undefined,
          placeId: entry.prediction.placeId || undefined,
          source: 'place',
          updatedAt: new Date().toISOString(),
        };
        onChangeText(displayText);
        onSelectPoint(point, displayText);
      } else {
        onChangeText(displayText);
        onSelectPoint(null, displayText);
      }
    } catch (err) {
      if (isGmpQuotaError(err)) {
        dispatchGmpQuotaEvent();
      }
      setError(t.locations.searchPlaceError);
      onChangeText(entry.mainText);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      void handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open && (suggestions.length > 0 || loading || !!error)}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 && suggestions[activeIndex]
              ? `${listboxId}-opt-${activeIndex}`
              : undefined
          }
          required={required}
          value={value}
          onFocus={() => {
            if (value.trim().length >= 2) setOpen(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            onChangeText(next);
            if (selectedPoint) onSelectPoint(null, next);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full h-10 pl-9 pr-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" />
          ) : value ? (
            <button
              type="button"
              onClick={() => {
                onChangeText('');
                onSelectPoint(null, '');
                setSuggestions([]);
                setError(null);
                setOpen(false);
              }}
              aria-label="Clear location"
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {selectedPoint && (
        <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
          {selectedPoint.source === 'gps' ? t.locations.liveGps : t.locations.pinnedLocation} ·{' '}
          {selectedPoint.lat.toFixed(5)}, {selectedPoint.lng.toFixed(5)}
        </p>
      )}

      {open && (suggestions.length > 0 || error) && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-40 left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-lg"
        >
          {error ? (
            <div className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void fetchSuggestions(value)}
                className="inline-flex items-center gap-1 font-semibold underline shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                {t.locations.retry}
              </button>
            </div>
          ) : (
            suggestions.map((entry, idx) => (
              <button
                key={entry.id}
                id={`${listboxId}-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => void handleSelect(entry)}
                className={`w-full text-left px-3 py-2 flex items-start gap-2.5 transition-colors border-b border-slate-100 dark:border-slate-800 last:border-b-0 ${
                  idx === activeIndex
                    ? 'bg-amber-50 dark:bg-amber-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {entry.mainText}
                  </span>
                  {entry.secondaryText && (
                    <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                      {entry.secondaryText}
                    </span>
                  )}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export const PlaceSearchInput: React.FC<PlaceSearchInputProps> = (props) => {
  const mapsAvailable = useMapsAvailable();
  if (!mapsAvailable) {
    return (
      <div>
        {props.label && (
          <label
            htmlFor={props.id}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            {props.label}
          </label>
        )}
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id={props.id}
            type="text"
            required={props.required}
            value={props.value}
            onChange={(e) => props.onChangeText(e.target.value)}
            placeholder={props.placeholder}
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
        {props.selectedPoint && (
          <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
            {props.selectedPoint.lat.toFixed(5)}, {props.selectedPoint.lng.toFixed(5)}
          </p>
        )}
      </div>
    );
  }
  return <InnerPlaceSearchInput {...props} mapsReady={true} />;
};
