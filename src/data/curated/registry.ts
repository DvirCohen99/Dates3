import type { OsmVenue, VenueType } from '../../types';
import { haversineKm } from '../../services/overpass';
import type { CuratedRegion } from './core';
import {
  FOOD_VENUE_TYPES,
  INDOOR_FUN_TYPES,
  OUTDOOR_VENUE_TYPES,
} from './core';

export type CuratedPool = 'outdoor' | 'food' | 'indoorFun' | 'coffeeCarts' | 'kosherFood';

export type KosherStatus = 'yes' | 'no' | 'unknown';

/** Local kosher check — mirrors venueInfo.getKosherStatus to avoid circular imports at build time */
export function kosherStatusFromTags(tags: Record<string, string>): KosherStatus {
  if (tags['date:kosher'] === 'yes') return 'yes';
  if (tags['date:kosher'] === 'no') return 'no';
  if (
    tags['diet:kosher'] === 'yes' ||
    tags.kosher === 'yes' ||
    tags.kosher === 'supervised' ||
    tags.kosher === 'strictly'
  ) {
    return 'yes';
  }
  if (tags['diet:kosher'] === 'no' || tags.kosher === 'no') return 'no';
  const kosherRegex = /כשר|למהדרין|בדצ|בד"ץ/;
  for (const value of Object.values(tags)) {
    if (typeof value === 'string' && kosherRegex.test(value)) return 'yes';
  }
  return 'unknown';
}

export interface VenueIndexes {
  flat: OsmVenue[];
  byType: Map<VenueType, OsmVenue[]>;
  byRegion: Map<CuratedRegion, OsmVenue[]>;
  pools: Record<CuratedPool, OsmVenue[]>;
  grid: Map<string, number[]>;
}

export function buildVenueIndexes(venues: OsmVenue[]): VenueIndexes {
  const byType = new Map<VenueType, OsmVenue[]>();
  const byRegion = new Map<CuratedRegion, OsmVenue[]>();
  const grid = new Map<string, number[]>();

  const pools: Record<CuratedPool, OsmVenue[]> = {
    outdoor: [],
    food: [],
    indoorFun: [],
    coffeeCarts: [],
    kosherFood: [],
  };

  for (let i = 0; i < venues.length; i++) {
    const v = venues[i];
    if (!byType.has(v.type)) byType.set(v.type, []);
    byType.get(v.type)!.push(v);

    const region = (v.tags['date:region'] ?? 'center') as CuratedRegion;
    if (!byRegion.has(region)) byRegion.set(region, []);
    byRegion.get(region)!.push(v);

    const cellKey = `${Math.round(v.lat * 2)},${Math.round(v.lng * 2)}`;
    if (!grid.has(cellKey)) grid.set(cellKey, []);
    grid.get(cellKey)!.push(i);

    if (OUTDOOR_VENUE_TYPES.includes(v.type)) pools.outdoor.push(v);
    if (FOOD_VENUE_TYPES.includes(v.type)) pools.food.push(v);
    if (INDOOR_FUN_TYPES.includes(v.type)) pools.indoorFun.push(v);
    if (v.type === 'cafe' && v.tags.amenity === 'food_cart') pools.coffeeCarts.push(v);
    if (FOOD_VENUE_TYPES.includes(v.type) && kosherStatusFromTags(v.tags) === 'yes') {
      pools.kosherFood.push(v);
    }
  }

  return { flat: venues, byType, byRegion, pools, grid };
}

function getSpatialCandidates(
  grid: Map<string, number[]>,
  flat: OsmVenue[],
  lat: number,
  lng: number,
  radiusKm: number,
): OsmVenue[] {
  const cellSpanLat = Math.ceil(radiusKm / 50) + 1;
  const cellSpanLng = Math.ceil(radiusKm / 40) + 1;
  const baseLat = Math.round(lat * 2);
  const baseLng = Math.round(lng * 2);
  const seen = new Set<number>();
  const candidates: OsmVenue[] = [];

  for (let dlat = -cellSpanLat; dlat <= cellSpanLat; dlat++) {
    for (let dlng = -cellSpanLng; dlng <= cellSpanLng; dlng++) {
      const key = `${baseLat + dlat},${baseLng + dlng}`;
      const idxs = grid.get(key);
      if (!idxs) continue;
      for (const idx of idxs) {
        if (!seen.has(idx)) {
          seen.add(idx);
          candidates.push(flat[idx]);
        }
      }
    }
  }
  return candidates;
}

export function createCuratedRegistry(venues: OsmVenue[]) {
  const indexes = buildVenueIndexes(venues);

  return {
    indexes,

    getCuratedByType(types: VenueType[]): OsmVenue[] {
      const out: OsmVenue[] = [];
      const seen = new Set<number>();
      for (const t of types) {
        for (const v of indexes.byType.get(t) ?? []) {
          if (!seen.has(v.id)) {
            seen.add(v.id);
            out.push(v);
          }
        }
      }
      return out;
    },

    getCuratedByRegion(region: CuratedRegion): OsmVenue[] {
      return indexes.byRegion.get(region) ?? [];
    },

    getCuratedByPool(pool: CuratedPool): OsmVenue[] {
      return indexes.pools[pool] ?? [];
    },

    getCuratedNear(
      lat: number,
      lng: number,
      radiusKm: number,
      opts?: { types?: VenueType[]; region?: CuratedRegion; pool?: CuratedPool },
    ): OsmVenue[] {
      const searchRadius = Math.max(radiusKm * 1.5, 5);
      let candidates =
        searchRadius >= 80
          ? indexes.flat
          : getSpatialCandidates(indexes.grid, indexes.flat, lat, lng, searchRadius);

      if (opts?.region) {
        candidates = candidates.filter(v => v.tags['date:region'] === opts.region);
      }
      if (opts?.pool) {
        const poolSet = new Set(indexes.pools[opts.pool].map(v => v.id));
        candidates = candidates.filter(v => poolSet.has(v.id));
      }

      const typeSet = opts?.types ? new Set(opts.types) : null;

      return candidates
        .filter(v => !typeSet || typeSet.has(v.type))
        .map(v => ({ ...v, distanceKm: haversineKm(lat, lng, v.lat, v.lng) }))
        .filter(v => (v.distanceKm ?? 999) <= searchRadius)
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    },
  };
}
