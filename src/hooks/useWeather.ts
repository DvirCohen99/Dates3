import { useQuery } from '@tanstack/react-query';
import type { WeatherData } from '../types';
import { useUserPrefsStore } from '../store/userPrefs';
import { fetchWeather } from '../services/weather';

export function useWeather() {
  const lat = useUserPrefsStore((s) => s.lat);
  const lng = useUserPrefsStore((s) => s.lng);

  return useQuery<WeatherData>({
    queryKey: ['weather', lat.toFixed(3), lng.toFixed(3)],
    queryFn: () => fetchWeather(lat, lng),
    staleTime: 1000 * 60 * 15,
    retry: 1,
  });
}
