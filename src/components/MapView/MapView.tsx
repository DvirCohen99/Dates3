import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Activity } from '../../types';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface MapViewProps {
  activities: Activity[];
}

function createNumberedIcon(number: number) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width:32px;height:32px;border-radius:50%;
      background:var(--dn-primary,#702336);
      color:#fff;display:flex;align-items:center;justify-content:center;
      font-weight:700;font-size:13px;
      box-shadow:0 2px 8px rgba(0,0,0,0.3);
      border:2px solid #fff;
    ">${number}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
}

async function fetchRoute(activities: Activity[]): Promise<[number, number][] | null> {
  const valid = activities.filter((a) => a.lat !== 0 && a.lng !== 0);
  if (valid.length < 2) return null;
  const coords = valid.map((a) => `${a.lng},${a.lat}`).join(';');
  try {
    const res = await fetch(
      `http://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const geometry = data?.routes?.[0]?.geometry;
    if (!geometry) return null;
    return (geometry.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]);
  } catch {
    return valid.map((a) => [a.lat, a.lng] as [number, number]);
  }
}

function isValidIsraeliCoord(lat: number, lng: number): boolean {
  return lat >= 29.4 && lat <= 33.3 && lng >= 34.2 && lng <= 35.9;
}

export function MapView({ activities }: MapViewProps) {
  const validActivities = activities.filter(
    (a) =>
      a.lat !== 0 &&
      a.lng !== 0 &&
      !isNaN(a.lat) &&
      !isNaN(a.lng) &&
      isValidIsraeliCoord(a.lat, a.lng)
  );
  const excludedCount = activities.length - validActivities.length;

  const [routePoints, setRoutePoints] = useState<[number, number][] | null>(null);
  const activityKey = validActivities.map((a) => a.id).join(',');

  useEffect(() => {
    if (validActivities.length >= 2) {
      fetchRoute(validActivities).then(setRoutePoints);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityKey]);

  if (validActivities.length === 0) return null;

  const center: [number, number] = [validActivities[0].lat, validActivities[0].lng];

  return (
    <div>
      <div style={{ height: '220px', borderRadius: 12, overflow: 'hidden' }}>
        <MapContainer
          center={center}
          zoom={14}
          style={{ width: '100%', height: '100%' }}
          ref={(map) => {
            if (map && validActivities.length > 1) {
              const bounds = L.latLngBounds(
                validActivities.map((a) => [a.lat, a.lng] as [number, number])
              );
              map.fitBounds(bounds, { padding: [30, 30] });
            }
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {routePoints && routePoints.length > 1 && (
            <Polyline
              positions={routePoints}
              color="#702336"
              weight={4}
              opacity={0.85}
              dashArray="10 6"
            />
          )}
          {validActivities.map((activity, idx) => (
            <Marker
              key={activity.id}
              position={[activity.lat, activity.lng]}
              icon={createNumberedIcon(idx + 1)}
            >
              <Popup>
                <div style={{ direction: 'rtl', textAlign: 'right', minWidth: '140px' }}>
                  <strong>{activity.name}</strong>
                  <br />
                  <span style={{ fontSize: '12px', color: '#666' }}>{activity.address}</span>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      {excludedCount > 0 && (
        <p style={{ fontSize: '11px', color: '#888', margin: '4px 0 0', textAlign: 'right', direction: 'rtl' }}>
          * מיקום לא זמין עבור {excludedCount} מקומות
        </p>
      )}
    </div>
  );
}
