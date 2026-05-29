import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserPrefs, City, Transport, Budget, Mood, TimeOfDay } from '../types';
import { CITIES } from '../data/cities';

export type AppTheme = 'dark' | 'light' | 'system';

interface UserPrefsState extends UserPrefs {
  locationConfirmed: boolean;
  kosherOnly: boolean;
  shabbatOnly: boolean;
  browseAllIsrael: boolean;
  // Profile
  userName: string;
  partnerName: string;
  avatarEmoji: string;
  partnerAvatarEmoji: string;
  relationshipStartDate: string | null;
  // Home location
  homeLocationName: string;
  homeLat: number | null;
  homeLng: number | null;
  // Venue preferences
  likedVenueIds: string[];
  dislikedVenueIds: string[];
  profilePhotos: string[];
  // App settings
  theme: AppTheme;
  notificationsEnabled: boolean;
  // Setters
  setCity: (city: City) => void;
  setLocation: (lat: number, lng: number) => void;
  setCustomLocation: (lat: number, lng: number, name: string) => void;
  setLocationName: (name: string) => void;
  setUseGps: (useGps: boolean) => void;
  setTransport: (transport: Transport) => void;
  setBudget: (budget: Budget[]) => void;
  setMoods: (moods: Mood[]) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setMaxRadius: (km: number) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  confirmLocation: () => void;
  setKosherOnly: (v: boolean) => void;
  setShabbatOnly: (v: boolean) => void;
  setBrowseAllIsrael: (v: boolean) => void;
  setUserName: (name: string) => void;
  setPartnerName: (name: string) => void;
  setAvatarEmoji: (emoji: string) => void;
  setPartnerAvatarEmoji: (emoji: string) => void;
  setRelationshipStartDate: (date: string | null) => void;
  setTheme: (theme: AppTheme) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setHomeLocation: (name: string, lat: number | null, lng: number | null) => void;
  addLikedVenue: (id: string) => void;
  removeLikedVenue: (id: string) => void;
  addDislikedVenue: (id: string) => void;
  removeDislikedVenue: (id: string) => void;
  addProfilePhoto: (dataUrl: string) => void;
  removeProfilePhoto: (dataUrl: string) => void;
}

export const useUserPrefsStore = create<UserPrefsState>()(
  persist(
    (set) => ({
      city: 'tel-aviv',
      lat: CITIES['tel-aviv'].lat,
      lng: CITIES['tel-aviv'].lng,
      useGps: false,
      transport: 'car',
      budget: [],
      moods: [],
      timeOfDay: 'all',
      hasOnboarded: false,
      locationConfirmed: false,
      kosherOnly: false,
      shabbatOnly: false,
      browseAllIsrael: false,
      maxRadiusKm: 10,
      // Profile defaults
      userName: '',
      partnerName: '',
      avatarEmoji: '🧑',
      partnerAvatarEmoji: '🧑',
      relationshipStartDate: null,
      // Home location defaults
      homeLocationName: '',
      homeLat: null,
      homeLng: null,
      // Venue preference defaults
      likedVenueIds: [],
      dislikedVenueIds: [],
      profilePhotos: [],
      // App settings defaults
      theme: 'light',
      notificationsEnabled: false,
      // Setters
      setCity: (city) => set({ city, lat: CITIES[city].lat, lng: CITIES[city].lng, useGps: false, browseAllIsrael: false }),
      setLocation: (lat, lng) => set({ lat, lng, useGps: true, browseAllIsrael: false }),
      setCustomLocation: (lat, lng, name) => set({ lat, lng, locationName: name, useGps: false, browseAllIsrael: false }),
      setLocationName: (locationName) => set({ locationName }),
      setUseGps: (useGps) => set({ useGps }),
      setBudget: (budget) => set({ budget }),
      setMoods: (moods) => set({ moods }),
      setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
      setTransport: (transport) => set((state) => ({
        transport,
        maxRadiusKm: transport === 'walk' ? 2 : transport === 'bus' ? 8 : transport === 'any' ? state.maxRadiusKm : 15,
      })),
      setMaxRadius: (maxRadiusKm) => set({ maxRadiusKm }),
      completeOnboarding: () => set({ hasOnboarded: true, locationConfirmed: true }),
      resetOnboarding: () => set({ hasOnboarded: false }),
      confirmLocation: () => set({ locationConfirmed: true }),
      setKosherOnly: (kosherOnly) => set({ kosherOnly }),
      setShabbatOnly: (shabbatOnly) => set({ shabbatOnly }),
      setBrowseAllIsrael: (browseAllIsrael) => set({ browseAllIsrael }),
      setUserName: (userName) => set({ userName }),
      setPartnerName: (partnerName) => set({ partnerName }),
      setAvatarEmoji: (avatarEmoji) => set({ avatarEmoji }),
      setPartnerAvatarEmoji: (partnerAvatarEmoji) => set({ partnerAvatarEmoji }),
      setRelationshipStartDate: (relationshipStartDate) => set({ relationshipStartDate }),
      setTheme: (theme) => set({ theme }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setHomeLocation: (homeLocationName, homeLat, homeLng) => set({ homeLocationName, homeLat, homeLng }),
      addLikedVenue: (id) => set((s) => ({ likedVenueIds: s.likedVenueIds.includes(id) ? s.likedVenueIds : [...s.likedVenueIds, id] })),
      removeLikedVenue: (id) => set((s) => ({ likedVenueIds: s.likedVenueIds.filter((v) => v !== id) })),
      addDislikedVenue: (id) => set((s) => ({ dislikedVenueIds: s.dislikedVenueIds.includes(id) ? s.dislikedVenueIds : [...s.dislikedVenueIds, id] })),
      removeDislikedVenue: (id) => set((s) => ({ dislikedVenueIds: s.dislikedVenueIds.filter((v) => v !== id) })),
      addProfilePhoto: (dataUrl) => set((s) => ({
        profilePhotos: s.profilePhotos.includes(dataUrl) ? s.profilePhotos : [dataUrl, ...s.profilePhotos].slice(0, 30),
      })),
      removeProfilePhoto: (dataUrl) => set((s) => ({ profilePhotos: s.profilePhotos.filter((v) => v !== dataUrl) })),
    }),
    { name: 'user-prefs-v3' }
  )
);
