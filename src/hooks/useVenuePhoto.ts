import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFallbackPhotoForVenue, getVenuePhoto, type VenueForPhoto } from '../services/photos';

export function useVenuePhoto(venue: VenueForPhoto | null | undefined): string {
  const { data } = useQuery({
    queryKey: ['photo', String(venue?.id ?? ''), venue?.type],
    queryFn: () => getVenuePhoto(venue!),
    enabled: !!venue,
    staleTime: Infinity,
    retry: false,
    gcTime: 1000 * 60 * 60,
  });

  return data ?? getFallbackPhotoForVenue(venue);
}

export function useVenuePhotoWithFallback(venue: VenueForPhoto | null | undefined) {
  const preferredPhoto = useVenuePhoto(venue);
  const fallbackPhoto = getFallbackPhotoForVenue(venue);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const photo = useMemo(() => {
    const candidates = [preferredPhoto, fallbackPhoto].filter(Boolean) as string[];
    return candidates.find((candidate) => !failedSources.includes(candidate)) ?? '';
  }, [preferredPhoto, fallbackPhoto, failedSources]);

  const handlePhotoError = useCallback(() => {
    if (!photo) return;
    setFailedSources((current) => (current.includes(photo) ? current : [...current, photo]));
  }, [photo]);

  return { photo, handlePhotoError };
}
