import { useState } from 'react';
import { useUserPrefsStore } from '../store/userPrefs';
import { getLocationName } from '../services/geocoding';

export const LOCATION_CONFIRM_DELAY_MS = 1000;

export function useGpsLocation(
  onSuccess?: (name: string) => void,
  onError?: () => void,
) {
  const setLocation = useUserPrefsStore(s => s.setLocation);
  const setLocationName = useUserPrefsStore(s => s.setLocationName);
  const setUseGps = useUserPrefsStore(s => s.setUseGps);
  const [gpsLoading, setGpsLoading] = useState(false);

  const requestGps = () => {
    if (!navigator.geolocation) {
      onError?.();
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation(latitude, longitude);
        setUseGps(true);
        const name = await getLocationName(latitude, longitude);
        if (name) setLocationName(name);
        setGpsLoading(false);
        onSuccess?.(name);
      },
      () => {
        setGpsLoading(false);
        onError?.();
      },
      { timeout: 8000 }
    );
  };

  return { gpsLoading, requestGps };
}
