import { useState, useEffect, useRef } from 'react';
import { searchIsraeliLocations, type LocationResult } from '../services/geocoding';

export function useLocationSearch(query: string, debounceMs = 350) {
  const [results, setResults] = useState<LocationResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    const runId = ++runIdRef.current;

    if (!query || query.trim().length < 2) {
      timerRef.current = setTimeout(() => {
        if (runId === runIdRef.current) {
          setResults([]);
          setIsSearching(false);
        }
      }, 0);
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }

    timerRef.current = setTimeout(async () => {
      if (runId !== runIdRef.current) return;
      setIsSearching(true);
      const found = await searchIsraeliLocations(query);
      if (runId === runIdRef.current) {
        setResults(found);
        setIsSearching(false);
      }
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, debounceMs]);

  return { results, isSearching };
}
