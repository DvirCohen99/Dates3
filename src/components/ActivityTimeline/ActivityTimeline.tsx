import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import type { Activity } from '../../types';
import { useVenuePhoto } from '../../hooks/useVenuePhoto';
import { reverseGeocode, extractOsmAddress } from '../../services/geocoding';
import { parseOpeningHours, extractVenueLinks, formatPhone, getVenueDescription, getKosherStatus } from '../../services/venueInfo';
import { haversineKm, WALKING_DISTANCE_THRESHOLD_KM } from '../../services/overpass';
import { fetchFsqEnrichment, formatFsqRating } from '../../services/foursquare';
import { useUserPrefsStore } from '../../store/userPrefs';
import { usePlansStore } from '../../store/plans';

interface ActivityTimelineProps {
  activities: Activity[];
  startHour?: number;
}

const ACTIVITY_EMOJI: Record<Activity['type'], string> = {
  restaurant: '🍽️', cafe: '☕', park: '🌿', beach: '🏖️', museum: '🏛️',
  market: '🛍️', bar: '🍸', attraction: '⭐', walk: '🚶', cinema: '🎬',
  garden: '🌸', viewpoint: '🔭', gallery: '🖼️', promenade: '🌊',
  nightclub: '🎶', dessert: '🍰', ice_cream: '🍦', bakery: '🥐',
  nature: '🏞️', playground: '🎠', sports: '⚽', shop: '🛍️',
};

function formatTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const KOSHER_FOOD_TYPES: Activity['type'][] = ['restaurant', 'cafe', 'bakery', 'dessert', 'bar'];

function KosherBadge({ tags }: { tags: Record<string, string> }) {
  const status = getKosherStatus(tags);
  if (status === 'yes') {
    return (
      <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: 'rgba(123,31,162,0.12)', color: '#7b1fa2', border: '1px solid rgba(123,31,162,0.25)', borderRadius: 6, padding: '2px 6px', flexShrink: 0 }}>
        ✡️ כשר
      </span>
    );
  }
  if (status === 'no') {
    return (
      <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: '#fef9c3', color: '#92400e', borderRadius: 6, padding: '2px 6px', flexShrink: 0 }}>
        ⚠️ לא כשר
      </span>
    );
  }
  return (
    <span style={{ fontSize: 11, fontWeight: 500, backgroundColor: 'var(--dn-surface-container)', color: 'var(--dn-on-surface-variant)', borderRadius: 6, padding: '2px 6px', flexShrink: 0 }}>
      ❓ אין מידע כשרות
    </span>
  );
}

function TravelSegment({ fromActivity, toActivity, transport }: {
  fromActivity: Activity;
  toActivity: Activity;
  transport: string;
}) {
  const dist = haversineKm(fromActivity.lat, fromActivity.lng, toActivity.lat, toActivity.lng);
  const isWalking = transport === 'walk' || dist < WALKING_DISTANCE_THRESHOLD_KM;
  const speedKmh = isWalking ? 5 : 30;
  const minutes = Math.max(1, Math.round((dist / speedKmh) * 60));

  return (
    <div style={{ display: 'flex', marginRight: 50, marginBottom: 4, marginTop: -8 }}>
      <span style={{
        fontSize: 12, color: 'var(--dn-on-surface-variant)',
        backgroundColor: 'var(--dn-surface-container)',
        borderRadius: 9999,
        padding: '3px 10px',
        fontWeight: 500,
      }}>
        {isWalking ? '🚶' : '🚗'} ~{minutes} דק' {isWalking ? 'הליכה' : 'נסיעה'} ({dist.toFixed(1)} ק"מ)
      </span>
    </div>
  );
}

function useFsqEnrichment(activity: Activity) {
  const { data } = useQuery({
    queryKey: ['fsq', activity.id],
    queryFn: () => fetchFsqEnrichment(activity.id, activity.name, activity.lat, activity.lng),
    staleTime: 7 * 24 * 60 * 60 * 1000,
    retry: false,
    gcTime: 7 * 24 * 60 * 60 * 1000,
  });
  return data ?? {};
}

function ActivityCard({ activity, index }: { activity: Activity; index: number }) {
  const wikiphoto = useVenuePhoto({ id: activity.id, name: activity.name, type: activity.type, tags: activity.tags });
  const { rating, photoUrl: fsqPhoto } = useFsqEnrichment(activity);
  const photo = wikiphoto || fsqPhoto || undefined;
  const [resolvedAddress, setResolvedAddress] = useState(activity.address || '');
  const [descExpanded, setDescExpanded] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const blockVenue = usePlansStore(s => s.blockVenue);
  const blockedVenueIds = usePlansStore(s => s.blockedVenueIds);
  const isBlocked = blockedVenueIds.includes(activity.id);

  const handleBlock = () => {
    blockVenue(activity.id);
    setBlocked(true);
  };

  const tags = activity.tags ?? {};
  const openingStatus = parseOpeningHours(tags.opening_hours);
  const links = extractVenueLinks(tags, activity.name, resolvedAddress, activity.lat, activity.lng);
  const phone = formatPhone(links.phone);
  const { short: shortDesc, long: longDesc } = getVenueDescription(activity);
  const showKosherBadge = KOSHER_FOOD_TYPES.includes(activity.type);
  const dateVibe = tags['date:vibe'];
  const bestTime = tags['date:best_time'];
  const dateTip = tags['date:tip'];
  const hoursNote = tags['date:hours_note'];
  const crowdNote = tags['date:crowd'];
  const privacyNote = tags['date:privacy'];

  useEffect(() => {
    if (!resolvedAddress && activity.lat && activity.lng) {
      reverseGeocode(activity.lat, activity.lng).then((addr) => {
        if (addr) {
          setResolvedAddress(addr);
        } else {
          setResolvedAddress(extractOsmAddress(activity.tags ?? {}) || activity.name);
        }
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity.id]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 400, damping: 35 }}
      style={{
        backgroundColor: 'var(--dn-surface-container-lowest)',
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(112,35,54,0.06)',
        border: '1px solid var(--dn-outline-variant)',
      }}
    >
      {/* Full-width photo */}
      {photo && (
        <div
          style={{
            height: 140,
            backgroundImage: `url(${photo})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 50%)',
            }}
          />
          <div style={{ position: 'absolute', bottom: 10, right: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 22, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }}>
              {ACTIVITY_EMOJI[activity.type]}
            </span>
          </div>
          {openingStatus.isOpen !== null && (
            <div style={{ position: 'absolute', top: 10, left: 10 }}>
              <span className={openingStatus.isOpen ? 'badge-open' : 'badge-closed'}>
                {openingStatus.isOpen ? '● פתוח' : '● סגור'}
                {openingStatus.label ? ` · ${openingStatus.label}` : ''}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div style={{ padding: '12px 14px' }}>
        {/* Name row + kosher badge */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {!photo && (
              <span style={{ fontSize: 22 }}>{ACTIVITY_EMOJI[activity.type]}</span>
            )}
            <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--dn-on-surface)', fontFamily: 'var(--font-display)' }}>
              {activity.name}
            </span>
            {showKosherBadge && <KosherBadge tags={tags} />}
            {rating != null && (() => {
              const { stars, label } = formatFsqRating(rating);
              return (
                <span style={{
                  fontSize: 11, fontWeight: 700,
                  backgroundColor: rating >= 8 ? '#fef3c7' : rating >= 6 ? '#f0fdf4' : 'var(--dn-surface-container)',
                  color: rating >= 8 ? '#92400e' : rating >= 6 ? '#15803d' : 'var(--dn-on-surface-variant)',
                  borderRadius: 6, padding: '2px 7px',
                  display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0,
                }}>
                  {stars} {label}
                </span>
              );
            })()}
          </div>
          {!photo && openingStatus.isOpen !== null && (
            <span className={openingStatus.isOpen ? 'badge-open' : 'badge-closed'} style={{ flexShrink: 0 }}>
              {openingStatus.isOpen ? '● פתוח' : '● סגור'}
            </span>
          )}
        </div>

        {/* Short description + expand */}
        <div style={{ fontSize: 13, color: 'var(--dn-on-surface-variant)', marginBottom: 6, lineHeight: 1.5 }}>
          {descExpanded ? longDesc : shortDesc}
          {' '}
          {longDesc !== shortDesc && (
            <button
              onClick={() => setDescExpanded((v) => !v)}
              style={{ background: 'none', border: 'none', color: 'var(--dn-primary)', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0 }}
            >
              {descExpanded ? '‹ פחות' : 'עוד ›'}
            </button>
          )}
        </div>

        {(dateVibe || bestTime) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {dateVibe && (
              <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: 'var(--dn-secondary-container)', color: 'var(--dn-on-secondary-container)', borderRadius: 7, padding: '3px 7px' }}>
                {dateVibe}
              </span>
            )}
            {bestTime && (
              <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: 'var(--dn-surface-container)', color: 'var(--dn-on-surface-variant)', borderRadius: 7, padding: '3px 7px' }}>
                זמן מומלץ: {bestTime}
              </span>
            )}
          </div>
        )}

        {dateTip && (
          <div style={{
            fontSize: 12,
            lineHeight: 1.45,
            color: 'var(--dn-on-surface)',
            backgroundColor: 'var(--dn-primary-container)',
            borderRadius: 8,
            padding: '8px 10px',
            marginBottom: 8,
          }}>
            טיפ לדייט: {dateTip}
          </div>
        )}

        {(crowdNote || privacyNote) && (
          <div style={{
            fontSize: 12,
            lineHeight: 1.45,
            color: '#92400e',
            backgroundColor: '#fef3c7',
            borderRadius: 8,
            padding: '8px 10px',
            marginBottom: 8,
          }}>
            {crowdNote && <div>עומס: {crowdNote}</div>}
            {privacyNote && <div>פרטיות: {privacyNote}</div>}
          </div>
        )}

        {/* Address */}
        <div style={{ fontSize: 13, color: 'var(--dn-on-surface-variant)', marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 4 }}>
          <span style={{ flexShrink: 0 }}>📍</span>
          <span>{resolvedAddress || 'טוען כתובת...'}</span>
        </div>

        {(tags.opening_hours || hoursNote) && (
          <div style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 4 }}>
            <span style={{ flexShrink: 0 }}>🕒</span>
            <span>
              {tags.opening_hours ? `שעות: ${tags.opening_hours}` : ''}
              {hoursNote ? `${tags.opening_hours ? ' · ' : ''}${hoursNote}` : ''}
            </span>
          </div>
        )}

        {/* Phone */}
        {phone && (
          <a
            href={`tel:${phone}`}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--dn-primary)', textDecoration: 'none', marginBottom: 10, fontWeight: 600 }}
          >
            📞 {phone}
          </a>
        )}

        {/* Block venue */}
        {(blocked || isBlocked) ? (
          <div style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', padding: '6px 0', textAlign: 'center' }}>
            🚫 המקום לא יוצג יותר
          </div>
        ) : (
          <button
            onClick={handleBlock}
            aria-label={`אל תציג את ${activity.name} יותר`}
            style={{
              width: '100%',
              padding: '6px 10px',
              marginBottom: 8,
              borderRadius: 8,
              border: '1px dashed var(--dn-outline-variant)',
              backgroundColor: 'transparent',
              color: 'var(--dn-on-surface-variant)',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
            }}
          >
            🚫 אל תציג לי את המקום הזה יותר
          </button>
        )}

        {/* Cost + action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--dn-primary)' }}>
              {activity.estimatedCostMin === 0 && activity.estimatedCostMax === 0
                ? '🆓 חינם'
                : `₪${activity.estimatedCostMin}–₪${activity.estimatedCostMax}`}
            </span>
            {links.priceRange && (
              <span style={{ fontSize: 12, color: 'var(--dn-on-surface-variant)', backgroundColor: 'var(--dn-surface-container)', borderRadius: 4, padding: '2px 6px' }}>
                {links.priceRange}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {links.website && (
              <a
                href={links.website}
                target="_blank"
                rel="noreferrer"
                aria-label={`אתר של ${activity.name}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 4,
                  backgroundColor: 'var(--dn-surface-container)',
                  color: 'var(--dn-on-surface)',
                  border: 'none', borderRadius: 8,
                  padding: '6px 12px', fontSize: 12, fontWeight: 600,
                  textDecoration: 'none', cursor: 'pointer',
                }}
              >
                🌐 אתר
              </a>
            )}
            {links.instagram && (
              <a
                href={links.instagram.startsWith('http') ? links.instagram : `https://instagram.com/${links.instagram.replace(/^@/, '')}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`אינסטגרם של ${activity.name}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 4,
                  background: 'linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)',
                  color: '#fff',
                  border: 'none', borderRadius: 8,
                  padding: '6px 10px', fontSize: 12, fontWeight: 600,
                  textDecoration: 'none', cursor: 'pointer',
                }}
              >
                📸 Instagram
              </a>
            )}
            <a
              href={links.googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`פתח ב-Google Maps: ${activity.name}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                backgroundColor: 'var(--dn-surface-container)',
                color: 'var(--dn-on-surface)',
                border: 'none', borderRadius: 8,
                padding: '6px 10px', fontSize: 12, fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              🗺️ Maps
            </a>
            <a
              href={links.wazeUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`נווט עם Waze אל ${activity.name}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                backgroundColor: 'var(--dn-primary)',
                color: '#fff',
                border: 'none', borderRadius: 8,
                padding: '6px 14px', fontSize: 12, fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              🚗 Waze
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function ActivityTimeline({ activities, startHour = 18 }: ActivityTimelineProps) {
  const transport = useUserPrefsStore((s) => s.transport);
  const timelineEntries = useMemo(() => {
    return activities.reduce<{
      entries: Array<{ activity: Activity; timeStr: string }>;
      minutes: number;
    }>((acc, activity) => ({
      entries: [...acc.entries, { activity, timeStr: formatTime(acc.minutes) }],
      minutes: acc.minutes + activity.durationMinutes,
    }), {
      entries: [],
      minutes: startHour * 60,
    }).entries;
  }, [activities, startHour]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {timelineEntries.map(({ activity, timeStr }, idx) => {
        const nextActivity = activities[idx + 1];

        return (
          <div key={activity.id}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              {/* Timeline spine */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: idx * 0.08 + 0.1, type: 'spring', stiffness: 500, damping: 30 }}
                  style={{
                    width: 38, height: 38, borderRadius: '50%',
                    backgroundColor: 'var(--dn-primary)',
                    color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 800, flexShrink: 0,
                    fontFamily: 'var(--font-display)',
                    boxShadow: '0 2px 8px rgba(112,35,54,0.25)',
                  }}
                >
                  {idx + 1}
                </motion.div>
                {idx < activities.length - 1 && (
                  <div style={{ width: 2, flex: 1, minHeight: 20, background: 'linear-gradient(to bottom, var(--dn-primary), rgba(112,35,54,0.15))', margin: '4px 0' }} />
                )}
              </div>

              {/* Card */}
              <div style={{ flex: 1, paddingBottom: idx < activities.length - 1 ? 8 : 0 }}>
                {/* Time badge */}
                <div
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    backgroundColor: 'var(--dn-surface-container)',
                    borderRadius: 9999,
                    padding: '3px 10px', fontSize: 12,
                    color: 'var(--dn-on-surface-variant)',
                    marginBottom: 8, fontWeight: 600,
                  }}
                >
                  🕐 {timeStr} <span style={{ fontWeight: 400, opacity: 0.7 }}>· {activity.durationMinutes} דק'</span>
                </div>

                <ActivityCard activity={activity} index={idx} />
              </div>
            </div>

            {/* Travel segment between activities */}
            {nextActivity && (
              <TravelSegment fromActivity={activity} toActivity={nextActivity} transport={transport} />
            )}
          </div>
        );
      })}
    </div>
  );
}
