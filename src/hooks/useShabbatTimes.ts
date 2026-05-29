import { useQuery } from '@tanstack/react-query';
import { useUserPrefsStore } from '../store/userPrefs';

export interface ShabbatInfo {
  candleLighting: Date | null;
  havdalah: Date | null;
  isShabbatNow: boolean;
  isErevShabbat: boolean;    // within 3 h before candle lighting
  holidayName: string | null;
  shabbatLabel: string;      // "היום" / "הערב" / "מחר" / ""
}

const EMPTY: ShabbatInfo = {
  candleLighting: null,
  havdalah: null,
  isShabbatNow: false,
  isErevShabbat: false,
  holidayName: null,
  shabbatLabel: '',
};

async function fetchShabbat(lat: number, lng: number): Promise<ShabbatInfo> {
  const url =
    `https://www.hebcal.com/shabbat?cfg=json` +
    `&latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
    `&tzid=Asia%2FJerusalem&M=on&b=18`;

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return EMPTY;

  const data = await res.json() as {
    items?: Array<{ category: string; title: string; date: string }>;
  };

  const items = data.items ?? [];

  let candleLighting: Date | null = null;
  let havdalah: Date | null = null;
  let holidayName: string | null = null;

  for (const item of items) {
    if (item.category === 'candles') candleLighting = new Date(item.date);
    if (item.category === 'havdalah') havdalah = new Date(item.date);
    if (item.category === 'holiday') holidayName = item.title;
  }

  const now = new Date();
  const isShabbatNow =
    candleLighting !== null &&
    havdalah !== null &&
    now >= candleLighting &&
    now <= havdalah;

  const msUntilCandles = candleLighting ? candleLighting.getTime() - now.getTime() : Infinity;
  const isErevShabbat = !isShabbatNow && msUntilCandles > 0 && msUntilCandles <= 3 * 60 * 60 * 1000;

  let shabbatLabel = '';
  if (isShabbatNow) {
    shabbatLabel = 'שבת שלום';
  } else if (candleLighting) {
    const cl = candleLighting;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const clDay = new Date(cl); clDay.setHours(0, 0, 0, 0);
    const diffDays = Math.round((clDay.getTime() - today.getTime()) / 86400000);
    if (diffDays === 0) shabbatLabel = 'הערב שבת';
    else if (diffDays === 1) shabbatLabel = 'מחר שבת';
  }

  return { candleLighting, havdalah, isShabbatNow, isErevShabbat, holidayName, shabbatLabel };
}

export function useShabbatTimes(): ShabbatInfo {
  const lat = useUserPrefsStore((s) => s.lat);
  const lng = useUserPrefsStore((s) => s.lng);

  const { data } = useQuery<ShabbatInfo>({
    queryKey: ['shabbat', lat.toFixed(2), lng.toFixed(2)],
    queryFn: () => fetchShabbat(lat, lng),
    staleTime: 1000 * 60 * 60,  // 1 hour
    retry: 0,
  });

  return data ?? EMPTY;
}
