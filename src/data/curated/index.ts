import type { OsmVenue, VenueType } from '../../types';
import { createCuratedRegistry, type CuratedPool } from './registry';
import type { CuratedRegion } from './core';
import { VENUES as northVenues } from './regions/north';
import { VENUES as centerVenues } from './regions/center';
import { VENUES as jerusalemVenues } from './regions/jerusalem';
import { VENUES as southVenues } from './regions/south';
import { VENUES as shomronVenues } from './regions/shomron';
import { VENUES as expansionNorth } from './regions/expansion-north';
import { VENUES as expansionCenter } from './regions/expansion-center';
import { VENUES as expansionJerusalem } from './regions/expansion-jerusalem';
import { VENUES as expansionSouth } from './regions/expansion-south';
import { VENUES as expansionShomron } from './regions/expansion-shomron';
import { VENUES as expansionFood } from './regions/expansion-food';
import { VENUES as expansionFun } from './regions/expansion-fun';

export { venue, inferRegion } from './core';
export type { CuratedVenueInput, CuratedRegion } from './core';
export {
  buildVenueIndexes,
  createCuratedRegistry,
  kosherStatusFromTags,
  type CuratedPool,
  type KosherStatus,
} from './registry';

/** All hand-curated venues — single source of truth */
export const CURATED_VENUES: OsmVenue[] = [
  ...northVenues,
  ...centerVenues,
  ...jerusalemVenues,
  ...southVenues,
  ...shomronVenues,
  ...expansionNorth,
  ...expansionCenter,
  ...expansionJerusalem,
  ...expansionSouth,
  ...expansionShomron,
  ...expansionFood,
  ...expansionFun,
];

const registry = createCuratedRegistry(CURATED_VENUES);

export const CURATED_REGISTRY = registry;
export const CURATED_BY_TYPE = registry.indexes.byType;
export const CURATED_BY_REGION = registry.indexes.byRegion;
export const CURATED_POOLS = registry.indexes.pools;
export const CURATED_GRID = registry.indexes.grid;

export function getCuratedByType(types: VenueType[]): OsmVenue[] {
  return registry.getCuratedByType(types);
}

export function getCuratedByRegion(region: CuratedRegion): OsmVenue[] {
  return registry.getCuratedByRegion(region);
}

export function getCuratedByPool(pool: CuratedPool): OsmVenue[] {
  return registry.getCuratedByPool(pool);
}

export function getCuratedNear(
  lat: number,
  lng: number,
  radiusKm: number,
  opts?: { types?: VenueType[]; region?: CuratedRegion; pool?: CuratedPool },
): OsmVenue[] {
  return registry.getCuratedNear(lat, lng, radiusKm, opts);
}
