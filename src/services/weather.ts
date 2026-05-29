import type { WeatherData } from '../types';

const WMO: Record<number, [string, string]> = {
  0: ['שמיים בהירים', '☀️'], 1: ['בהיר בעיקר', '🌤️'], 2: ['מעונן חלקית', '⛅'],
  3: ['מעונן', '☁️'], 45: ['ערפל', '🌫️'], 48: ['ערפל כבד', '🌫️'],
  51: ['ממטר קל', '🌦️'], 53: ['ממטר', '🌧️'], 55: ['ממטר חזק', '🌧️'],
  61: ['גשם קל', '🌧️'], 63: ['גשם', '🌧️'], 65: ['גשם חזק', '⛈️'],
  71: ['שלג קל', '❄️'], 73: ['שלג', '❄️'], 77: ['שלג כבד', '❄️'],
  80: ['מקלחות קלות', '🌦️'], 81: ['מקלחות', '🌦️'], 82: ['מקלחות חזקות', '⛈️'],
  95: ['סופת רעמים', '⛈️'], 99: ['סופת ברד', '⛈️'],
};

export async function fetchWeather(lat: number, lng: number): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,apparent_temperature,wind_speed_10m&timezone=Asia%2FJerusalem`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('Weather fetch failed');
  const data = await res.json();
  const temp: number = Math.round(data.current.temperature_2m);
  const feelsLike: number = Math.round(data.current.apparent_temperature ?? temp);
  const code: number = data.current.weather_code;
  const [description, icon] = WMO[code] ?? ['לא ידוע', '🌡️'];

  const isRainy = (code >= 51 && code <= 82) || code >= 95;
  const isSunny = code <= 2;
  const effectiveTemp = feelsLike; // use feels-like for recommendations

  return {
    temperature: temp,
    feelsLike,
    weatherCode: code,
    description,
    icon,
    isRainy,
    isSunny,
    // Hot = feels like > 28°C AND sunny (beach-worthy)
    isHot: effectiveTemp >= 28 && !isRainy,
    // Cold = feels like < 15°C
    isCold: effectiveTemp < 15,
    // Perfect outdoor = 18-27°C, not rainy
    isPerfectOutdoor: effectiveTemp >= 18 && effectiveTemp < 29 && !isRainy,
  };
}
