import type { OsmVenue } from '../types';
import { haversineKm } from '../services/overpass';
import { CURATED_VENUES, buildVenueIndexes } from './curated';

// Pre-seeded real Israeli venues — appear INSTANTLY (before Overpass API responds)
// IDs are negative to avoid conflicts with real OSM IDs (always positive)
const BASE_SEED: OsmVenue[] = [
  // ── תל אביב ──────────────────────────────────────────────────────────────
  { id: -1001, lat: 32.0994, lng: 34.8001, name: 'פארק הירקון', type: 'park', tags: { 'name:he': 'פארק הירקון', name: 'Park HaYarkon', leisure: 'park' } },
  { id: -1002, lat: 32.0957, lng: 34.7740, name: 'נמל תל אביב', type: 'promenade', tags: { 'name:he': 'נמל תל אביב', name: 'Tel Aviv Port' } },
  { id: -1003, lat: 32.0648, lng: 34.7762, name: 'שוק הכרמל', type: 'market', tags: { 'name:he': 'שוק הכרמל', name: 'Shuk HaCarmel', amenity: 'marketplace' } },
  { id: -1004, lat: 32.0777, lng: 34.7697, name: 'חוף גורדון', type: 'beach', tags: { 'name:he': 'חוף גורדון', name: 'Gordon Beach', natural: 'beach' } },
  { id: -1005, lat: 32.0843, lng: 34.7631, name: 'חוף הילטון', type: 'beach', tags: { 'name:he': 'חוף הילטון', name: 'Hilton Beach', natural: 'beach' } },
  { id: -1006, lat: 32.0616, lng: 34.7652, name: 'טיילת תל אביב', type: 'promenade', tags: { 'name:he': 'טיילת תל אביב', name: 'Tel Aviv Promenade', highway: 'pedestrian' } },
  { id: -1007, lat: 32.0779, lng: 34.7873, name: 'מוזיאון תל אביב לאמנות', type: 'museum', tags: { 'name:he': 'מוזיאון תל אביב לאמנות', name: 'Tel Aviv Museum of Art', tourism: 'museum' } },
  { id: -1008, lat: 32.1099, lng: 34.8003, name: 'מוזיאון ארץ ישראל', type: 'museum', tags: { 'name:he': 'מוזיאון ארץ ישראל', name: 'Eretz Israel Museum', tourism: 'museum' } },
  { id: -1009, lat: 32.0707, lng: 34.7909, name: 'שרונה מרקט', type: 'market', tags: { 'name:he': 'שרונה מרקט', name: 'Sarona Market', amenity: 'marketplace' } },
  { id: -1010, lat: 32.0601, lng: 34.7667, name: 'נווה צדק', type: 'attraction', tags: { 'name:he': 'נווה צדק', name: 'Neve Tzedek', tourism: 'attraction' } },
  { id: -1011, lat: 32.0794, lng: 34.7740, name: 'כיכר דיזנגוף', type: 'attraction', tags: { 'name:he': 'כיכר דיזנגוף', name: 'Dizengoff Square', tourism: 'attraction' } },
  { id: -1012, lat: 32.0589, lng: 34.7728, name: 'פלורנטין', type: 'attraction', tags: { 'name:he': 'פלורנטין', name: 'Florentin', tourism: 'attraction' } },
  { id: -1013, lat: 32.0744, lng: 34.7801, name: 'גינת שרה', type: 'garden', tags: { 'name:he': 'גינת שרה', name: 'Gan Sara', leisure: 'garden' } },
  { id: -1014, lat: 32.0751, lng: 34.7764, name: 'שדרות רוטשילד', type: 'promenade', tags: { 'name:he': 'שדרות רוטשילד', name: 'Rothschild Boulevard' } },
  { id: -1015, lat: 32.0800, lng: 34.7756, name: 'בנדיקט', type: 'restaurant', tags: { 'name:he': 'בנדיקט', name: 'Benedict', amenity: 'restaurant' } },
  { id: -1016, lat: 32.0771, lng: 34.7745, name: 'מסעדת הרברט סמואל', type: 'restaurant', tags: { 'name:he': 'הרברט סמואל', name: 'Herbert Samuel', amenity: 'restaurant' } },
  { id: -1017, lat: 32.0640, lng: 34.7740, name: 'ד"ר שקשוקה', type: 'restaurant', tags: { 'name:he': 'ד"ר שקשוקה', name: 'Dr. Shakshuka', amenity: 'restaurant' } },
  { id: -1018, lat: 32.0725, lng: 34.7780, name: 'קפה לנדבר', type: 'cafe', tags: { 'name:he': 'קפה לנדבר', name: 'Café Landwer', amenity: 'cafe' } },
  { id: -1019, lat: 32.0651, lng: 34.7745, name: 'בוסתן', type: 'cafe', tags: { 'name:he': 'בוסתן', name: 'Bustan', amenity: 'cafe' } },
  { id: -1020, lat: 32.0595, lng: 34.7731, name: 'רדיו', type: 'bar', tags: { 'name:he': 'רדיו', name: 'Radio', amenity: 'bar' } },
  { id: -1021, lat: 32.0580, lng: 34.7734, name: 'האנגר', type: 'bar', tags: { 'name:he': 'האנגר', name: 'The Hanger', amenity: 'bar' } },
  { id: -1022, lat: 32.0613, lng: 34.7768, name: 'קולנוע לב', type: 'cinema', tags: { 'name:he': 'קולנוע לב', name: 'Lev Cinema', amenity: 'cinema' } },
  { id: -1023, lat: 32.0513, lng: 34.7545, name: 'תיאטרון גשר', type: 'attraction', tags: { 'name:he': 'תיאטרון גשר', name: 'Gesher Theatre', tourism: 'attraction' } },
  { id: -1024, lat: 32.0741, lng: 34.7770, name: 'אנדלוסית', type: 'cafe', tags: { 'name:he': 'אנדלוסית', name: 'Andalusit', amenity: 'cafe' } },
  { id: -1025, lat: 32.0663, lng: 34.7734, name: 'שילה', type: 'restaurant', tags: { 'name:he': 'שילה', name: 'Shila', amenity: 'restaurant' } },
  { id: -1026, lat: 32.0770, lng: 34.7690, name: 'קפה נמרוד', type: 'cafe', tags: { 'name:he': 'קפה נמרוד', name: 'Café Nimrod', amenity: 'cafe' } },
  { id: -1027, lat: 32.0931, lng: 34.7828, name: 'קניון עזריאלי', type: 'shop', tags: { 'name:he': 'קניון עזריאלי', name: 'Azrieli Center', shop: 'mall' } },
  { id: -1028, lat: 32.0620, lng: 34.7742, name: 'גלריה רוזנפלד', type: 'gallery', tags: { 'name:he': 'גלריה רוזנפלד', name: 'Rosenfeld Gallery', tourism: 'gallery' } },
  { id: -1029, lat: 32.0777, lng: 34.7690, name: 'חוף פרישמן', type: 'beach', tags: { 'name:he': 'חוף פרישמן', name: 'Frishman Beach', natural: 'beach' } },
  { id: -1030, lat: 32.0963, lng: 34.7714, name: 'חוף חוף', type: 'cafe', tags: { 'name:he': 'חוף חוף', name: 'Hof Hof', amenity: 'cafe' } },
  { id: -1031, lat: 32.0745, lng: 34.7768, name: 'מגדל שלום', type: 'viewpoint', tags: { 'name:he': 'מגדל שלום', name: 'Shalom Tower', tourism: 'viewpoint' } },
  { id: -1032, lat: 32.0560, lng: 34.7614, name: 'נמל יפו', type: 'attraction', tags: { 'name:he': 'נמל יפו', name: 'Jaffa Port', tourism: 'attraction' } },
  { id: -1033, lat: 32.0542, lng: 34.7523, name: 'שוק הפשפשים', type: 'market', tags: { 'name:he': 'שוק הפשפשים', name: 'Flea Market Jaffa', amenity: 'marketplace' } },
  { id: -1034, lat: 32.0569, lng: 34.7582, name: 'גן העצמאות יפו', type: 'park', tags: { 'name:he': 'גן העצמאות', name: 'Independence Park Jaffa', leisure: 'park' } },
  { id: -1035, lat: 32.0750, lng: 34.7907, name: 'פארק המסילה', type: 'nature', tags: { 'name:he': 'פארק המסילה', name: 'HaMasila Park', leisure: 'nature_reserve' } },

  // ── ירושלים ───────────────────────────────────────────────────────────────
  { id: -2001, lat: 31.7836, lng: 35.2101, name: 'שוק מחנה יהודה', type: 'market', tags: { 'name:he': 'שוק מחנה יהודה', name: 'Machane Yehuda Market', amenity: 'marketplace' } },
  { id: -2002, lat: 31.7705, lng: 35.2148, name: 'גן סאקר', type: 'park', tags: { 'name:he': 'גן סאקר', name: 'Sacher Park', leisure: 'park' } },
  { id: -2003, lat: 31.7563, lng: 35.2140, name: 'גן ליברטי בל', type: 'park', tags: { 'name:he': 'גן פעמון החירות', name: 'Liberty Bell Park', leisure: 'park' } },
  { id: -2004, lat: 31.7720, lng: 35.2044, name: 'מוזיאון ישראל', type: 'museum', tags: { 'name:he': 'מוזיאון ישראל', name: 'Israel Museum', tourism: 'museum' } },
  { id: -2005, lat: 31.7741, lng: 35.1764, name: 'יד ושם', type: 'museum', tags: { 'name:he': 'יד ושם', name: 'Yad Vashem', tourism: 'museum' } },
  { id: -2006, lat: 31.7834, lng: 35.2099, name: 'מאחניודה', type: 'restaurant', tags: { 'name:he': 'מאחניודה', name: 'Machneyuda', amenity: 'restaurant' } },
  { id: -2007, lat: 31.7815, lng: 35.2164, name: 'תמול שלשום', type: 'cafe', tags: { 'name:he': 'תמול שלשום', name: 'Tmol Shilshom', amenity: 'cafe' } },
  { id: -2008, lat: 31.7460, lng: 35.2340, name: 'טיילת ארמון הנציב', type: 'viewpoint', tags: { 'name:he': 'טיילת ארמון הנציב', name: 'Haas Promenade', tourism: 'viewpoint' } },
  { id: -2009, lat: 31.7943, lng: 35.2420, name: 'הר הצופים', type: 'viewpoint', tags: { 'name:he': 'הר הצופים', name: 'Mount Scopus', tourism: 'viewpoint' } },
  { id: -2010, lat: 31.7828, lng: 35.2163, name: 'רחוב יפו', type: 'promenade', tags: { 'name:he': 'רחוב יפו', name: 'Jaffa Street', highway: 'pedestrian' } },
  { id: -2011, lat: 31.7760, lng: 35.2296, name: 'העיר העתיקה', type: 'attraction', tags: { 'name:he': 'העיר העתיקה', name: 'Old City Jerusalem', tourism: 'attraction' } },
  { id: -2012, lat: 31.7781, lng: 35.2260, name: 'גן גת שמנים', type: 'garden', tags: { 'name:he': 'גן גת שמנים', name: 'Garden of Gethsemane', leisure: 'garden' } },
  { id: -2013, lat: 31.7840, lng: 35.2050, name: 'מוזיאון מדע', type: 'museum', tags: { 'name:he': 'מוזיאון המדע', name: 'Bloomfield Science Museum', tourism: 'museum' } },
  { id: -2014, lat: 31.7818, lng: 35.2120, name: 'קפה בזל', type: 'cafe', tags: { 'name:he': 'קפה בזל', name: 'Café Basel', amenity: 'cafe' } },
  { id: -2015, lat: 31.7798, lng: 35.2142, name: 'גרוטסקה', type: 'bar', tags: { 'name:he': 'גרוטסקה', name: 'Grutska Bar', amenity: 'bar' } },
  { id: -2016, lat: 31.7822, lng: 35.2086, name: 'פסג', type: 'restaurant', tags: { 'name:he': 'פסג', name: 'Pssg', amenity: 'restaurant' } },
  { id: -2017, lat: 31.7745, lng: 35.2160, name: 'קולנוע סינמטק', type: 'cinema', tags: { 'name:he': 'סינמטק ירושלים', name: 'Jerusalem Cinematheque', amenity: 'cinema' } },
  { id: -2018, lat: 31.7600, lng: 35.1990, name: 'יער ירושלים', type: 'nature', tags: { 'name:he': 'יער ירושלים', name: 'Jerusalem Forest', leisure: 'nature_reserve' } },

  // ── חיפה ─────────────────────────────────────────────────────────────────
  { id: -3001, lat: 32.8131, lng: 34.9893, name: 'גנים הבהאים', type: 'garden', tags: { 'name:he': 'גנים הבהאים', name: 'Bahá\'í Gardens', leisure: 'garden', tourism: 'attraction' } },
  { id: -3002, lat: 32.7955, lng: 34.9712, name: 'חוף דדו', type: 'beach', tags: { 'name:he': 'חוף דדו', name: 'Dado Beach', natural: 'beach' } },
  { id: -3003, lat: 32.8249, lng: 34.9717, name: 'חוף בת גלים', type: 'beach', tags: { 'name:he': 'חוף בת גלים', name: 'Bat Galim Beach', natural: 'beach' } },
  { id: -3004, lat: 32.8124, lng: 35.0007, name: 'שוק וואדי ניסנאס', type: 'market', tags: { 'name:he': 'שוק וואדי ניסנאס', name: 'Wadi Nisnas Market', amenity: 'marketplace' } },
  { id: -3005, lat: 32.8097, lng: 34.9859, name: 'טיילת לואי', type: 'viewpoint', tags: { 'name:he': 'טיילת לואי', name: 'Louis Promenade', tourism: 'viewpoint' } },
  { id: -3006, lat: 32.7987, lng: 34.9889, name: 'מוזיאון הכט', type: 'museum', tags: { 'name:he': 'מוזיאון הכט', name: 'Hecht Museum', tourism: 'museum' } },
  { id: -3007, lat: 32.8050, lng: 34.9870, name: 'מסעדת דוזן', type: 'restaurant', tags: { 'name:he': 'דוזן', name: 'Douzan', amenity: 'restaurant' } },
  { id: -3009, lat: 32.8200, lng: 34.9820, name: 'פארק הכרמל', type: 'nature', tags: { 'name:he': 'פארק הכרמל', name: 'Carmel National Park', leisure: 'nature_reserve' } },
  { id: -3010, lat: 32.8148, lng: 34.9920, name: 'גלריה משכן לאמנות', type: 'gallery', tags: { 'name:he': 'משכן לאמנות חיפה', name: 'Haifa Museum of Art', tourism: 'gallery' } },
  { id: -3011, lat: 32.8050, lng: 34.9710, name: 'טיילת החוף', type: 'promenade', tags: { 'name:he': 'טיילת החוף', name: 'Haifa Beach Promenade', highway: 'pedestrian' } },

  // ── אילת ─────────────────────────────────────────────────────────────────
  { id: -4001, lat: 29.5571, lng: 34.9511, name: 'חוף הצפוני', type: 'beach', tags: { 'name:he': 'חוף הצפוני', name: 'North Beach Eilat', natural: 'beach' } },
  { id: -4002, lat: 29.5282, lng: 34.9472, name: 'שמורת חוף האלמוגים', type: 'nature', tags: { 'name:he': 'שמורת חוף האלמוגים', name: 'Coral Beach Nature Reserve', leisure: 'nature_reserve' } },
  { id: -4003, lat: 29.5135, lng: 34.9447, name: 'עולם מתחת למים', type: 'attraction', tags: { 'name:he': 'עולם מתחת למים', name: 'Underwater Observatory', tourism: 'attraction' } },
  { id: -4004, lat: 29.5175, lng: 34.9467, name: 'דולפין ריף', type: 'attraction', tags: { 'name:he': 'דולפין ריף', name: 'Dolphin Reef', tourism: 'attraction' } },
  { id: -4005, lat: 29.5568, lng: 34.9515, name: 'שדרת המלכים', type: 'promenade', tags: { 'name:he': 'שדרת המלכים', name: 'Kings Promenade', highway: 'pedestrian' } },
  { id: -4006, lat: 29.5555, lng: 34.9498, name: 'מסעדת לאסט ריפיוג\'', type: 'restaurant', tags: { 'name:he': 'לאסט ריפיוג\'', name: 'Last Refuge', amenity: 'restaurant' } },
  { id: -4008, lat: 29.5600, lng: 34.9540, name: 'פארק ציפורים', type: 'attraction', tags: { 'name:he': 'פארק הציפורים', name: 'International Birding Center', tourism: 'attraction' } },

  // ── נתניה ─────────────────────────────────────────────────────────────────
  { id: -5001, lat: 32.3215, lng: 34.8532, name: 'חוף שבלונה', type: 'beach', tags: { 'name:he': 'חוף שבלונה', name: 'Sablona Beach', natural: 'beach' } },
  { id: -5002, lat: 32.3230, lng: 34.8560, name: 'פארק נתניה', type: 'park', tags: { 'name:he': 'פארק נתניה', name: 'Netanya Park', leisure: 'park' } },
  { id: -5003, lat: 32.3220, lng: 34.8540, name: 'טיילת נתניה', type: 'promenade', tags: { 'name:he': 'טיילת נתניה', name: 'Netanya Promenade', highway: 'pedestrian' } },
  { id: -5004, lat: 32.3210, lng: 34.8550, name: 'מסעדת אוקיינוס', type: 'restaurant', tags: { 'name:he': 'אוקיינוס', name: 'Ocean Restaurant', amenity: 'restaurant' } },

  // ── הרצליה ────────────────────────────────────────────────────────────────
  { id: -6001, lat: 32.1651, lng: 34.7932, name: 'חוף הרצליה פיתוח', type: 'beach', tags: { 'name:he': 'חוף הרצליה פיתוח', name: 'Herzliya Pituah Beach', natural: 'beach' } },
  { id: -6002, lat: 32.1663, lng: 34.7980, name: 'נמל הרצליה', type: 'attraction', tags: { 'name:he': 'נמל הרצליה', name: 'Herzliya Marina', tourism: 'attraction' } },
  { id: -6003, lat: 32.1660, lng: 34.7985, name: 'מסעדת קולוניה', type: 'restaurant', tags: { 'name:he': 'קולוניה', name: 'Kolonia', amenity: 'restaurant' } },
  { id: -6005, lat: 32.1645, lng: 34.7940, name: 'פארק בגין הרצליה', type: 'park', tags: { 'name:he': 'פארק בגין הרצליה', name: 'Begin Park Herzliya', leisure: 'park' } },

  // ── רעננה ─────────────────────────────────────────────────────────────────
  { id: -7001, lat: 32.1841, lng: 34.8708, name: 'פארק רעננה', type: 'park', tags: { 'name:he': 'פארק רעננה', name: 'Raanana Park', leisure: 'park' } },
  { id: -7002, lat: 32.1830, lng: 34.8695, name: 'אגם רעננה', type: 'nature', tags: { 'name:he': 'אגם רעננה', name: 'Raanana Lake', natural: 'water' } },

  // ── ראשון לציון ───────────────────────────────────────────────────────────
  { id: -8001, lat: 31.9730, lng: 34.7925, name: 'פארק יהלום', type: 'park', tags: { 'name:he': 'פארק יהלום', name: 'Yahalom Park', leisure: 'park' } },
  { id: -8002, lat: 31.9750, lng: 34.7900, name: 'מרכז קומרין', type: 'attraction', tags: { 'name:he': 'מרכז קומרין', name: 'Comarin Center', tourism: 'attraction' } },

  // ── מודיעין ───────────────────────────────────────────────────────────────
  { id: -9001, lat: 31.8903, lng: 35.0104, name: 'פארק ספיר', type: 'park', tags: { 'name:he': 'פארק ספיר', name: 'Sapir Park', leisure: 'park' } },
  { id: -9002, lat: 31.8920, lng: 35.0120, name: 'גן לאומי מכבים', type: 'nature', tags: { 'name:he': 'גן לאומי מכבים', name: 'Maccabim National Park', leisure: 'nature_reserve' } },

  // ── פתח תקווה ─────────────────────────────────────────────────────────────
  { id: -10001, lat: 32.0871, lng: 34.8875, name: 'גן בנימין', type: 'park', tags: { 'name:he': 'גן בנימין', name: 'Binyamin Park', leisure: 'park' } },
  { id: -10002, lat: 32.0890, lng: 34.8895, name: 'שוק פתח תקווה', type: 'market', tags: { 'name:he': 'שוק פתח תקווה', name: 'Petah Tikva Market', amenity: 'marketplace' } },

  // ── אשדוד ─────────────────────────────────────────────────────────────────
  { id: -11001, lat: 31.8044, lng: 34.6553, name: 'חוף לידו', type: 'beach', tags: { 'name:he': 'חוף לידו', name: 'Lido Beach', natural: 'beach' } },
  { id: -11002, lat: 31.8060, lng: 34.6570, name: 'פארק אשדוד', type: 'park', tags: { 'name:he': 'פארק אשדוד', name: 'Ashdod Park', leisure: 'park' } },

  // ── באר שבע ───────────────────────────────────────────────────────────────
  { id: -12001, lat: 31.2529, lng: 34.7915, name: 'פארק הנגב', type: 'park', tags: { 'name:he': 'פארק הנגב', name: 'Negev Park', leisure: 'park' } },
  { id: -12002, lat: 31.2560, lng: 34.7940, name: 'מוזיאון בן גוריון', type: 'museum', tags: { 'name:he': 'מוזיאון בן גוריון', name: 'Ben Gurion Museum', tourism: 'museum' } },
  { id: -12003, lat: 31.2540, lng: 34.7920, name: 'שוק הבדואי', type: 'market', tags: { 'name:he': 'שוק הבדואי', name: 'Bedouin Market', amenity: 'marketplace' } },

  // ── רמת גן ────────────────────────────────────────────────────────────────
  { id: -13001, lat: 32.0780, lng: 34.8144, name: 'פארק הלאומי רמת גן', type: 'park', tags: { 'name:he': 'פארק הלאומי רמת גן', name: 'Ramat Gan National Park', leisure: 'park' } },
  { id: -13002, lat: 32.0810, lng: 34.8200, name: 'ספארי רמת גן', type: 'attraction', tags: { 'name:he': 'ספארי רמת גן', name: 'Ramat Gan Safari', tourism: 'attraction' } },
  { id: -13003, lat: 32.0765, lng: 34.8130, name: 'אגם גני אביב', type: 'nature', tags: { 'name:he': 'אגם גני אביב', name: 'Ganei Aviv Lake', natural: 'water' } },

  // ── חולון ─────────────────────────────────────────────────────────────────
  { id: -14001, lat: 32.0156, lng: 34.7875, name: 'פארק מדע חולון', type: 'attraction', tags: { 'name:he': 'פארק מדע חולון', name: 'Holon Science Park', tourism: 'attraction' } },
  { id: -14002, lat: 32.0200, lng: 34.7820, name: 'גן הילדים חולון', type: 'park', tags: { 'name:he': 'גן הילדים חולון', name: 'Holon Children\'s Park', leisure: 'park' } },
  { id: -14003, lat: 32.0170, lng: 34.7840, name: 'מוזיאון הקריקטורה', type: 'museum', tags: { 'name:he': 'מוזיאון הקריקטורה', name: 'Cartoon Museum Holon', tourism: 'museum' } },

  // ── רחובות ────────────────────────────────────────────────────────────────
  { id: -15001, lat: 31.8928, lng: 34.8113, name: 'פארק ויצמן', type: 'park', tags: { 'name:he': 'פארק ויצמן', name: 'Weizmann Park', leisure: 'park' } },
  { id: -15002, lat: 31.8960, lng: 34.8140, name: 'מכון ויצמן למדע', type: 'attraction', tags: { 'name:he': 'מכון ויצמן למדע', name: 'Weizmann Institute of Science', tourism: 'attraction' } },
  { id: -15003, lat: 31.8940, lng: 34.8120, name: 'פארק הגנים רחובות', type: 'garden', tags: { 'name:he': 'פארק הגנים רחובות', name: 'Rehovot Garden Park', leisure: 'garden' } },

  // ── כפר סבא ───────────────────────────────────────────────────────────────
  { id: -16001, lat: 32.1782, lng: 34.9076, name: 'פארק כפר סבא', type: 'park', tags: { 'name:he': 'פארק כפר סבא', name: 'Kfar Saba Park', leisure: 'park' } },
  { id: -16002, lat: 32.1800, lng: 34.9100, name: 'שמורת קיסריה כפר סבא', type: 'nature', tags: { 'name:he': 'שמורת קיסריה', name: 'Caesarea Reserve Kfar Saba', leisure: 'nature_reserve' } },

  // ── גבעתיים ───────────────────────────────────────────────────────────────
  { id: -17001, lat: 32.0722, lng: 34.8100, name: 'פארק גבעתיים', type: 'park', tags: { 'name:he': 'פארק גבעתיים', name: 'Givatayim Park', leisure: 'park' } },
  { id: -17002, lat: 32.0740, lng: 34.8120, name: 'תיאטרון גבעתיים', type: 'attraction', tags: { 'name:he': 'תיאטרון גבעתיים', name: 'Givatayim Theater', tourism: 'attraction' } },

  // ── אשדוד (extra venues) ──────────────────────────────────────────────────
  { id: -11006, lat: 31.8070, lng: 34.6580, name: 'טיילת אשדוד', type: 'promenade', tags: { 'name:he': 'טיילת אשדוד', name: 'Ashdod Promenade', highway: 'pedestrian' } },

  // ── ראשון לציון (extra venues) ────────────────────────────────────────────
  { id: -8006, lat: 31.9710, lng: 34.7895, name: 'פארק נס ציונה ליד ראשון', type: 'park', tags: { 'name:he': 'פארק ראשל"צ', name: 'Rishon LeZion Park', leisure: 'park' } },

  // ── ירושלים — מקומות נוספים ───────────────────────────────────────────────
  { id: -2019, lat: 31.7766, lng: 35.2464, name: 'הר הזיתים', type: 'viewpoint', tags: { 'name:he': 'הר הזיתים', name: 'Mount of Olives', tourism: 'viewpoint' } },
  { id: -2020, lat: 31.7721, lng: 35.2268, name: 'גן בלומפילד', type: 'garden', tags: { 'name:he': 'גן בלומפילד', name: 'Bloomfield Garden', leisure: 'garden' } },
  { id: -2021, lat: 31.7602, lng: 35.2159, name: 'רחוב עמק רפאים', type: 'promenade', tags: { 'name:he': 'רחוב עמק רפאים', name: 'Emek Refaim Street', highway: 'pedestrian' } },
  { id: -2022, lat: 31.7782, lng: 35.2222, name: 'ממילא', type: 'promenade', tags: { 'name:he': 'ממילא', name: 'Mamilla Mall', highway: 'pedestrian' } },
  { id: -2023, lat: 31.7445, lng: 35.1742, name: 'גן החיות התנ"כי', type: 'attraction', tags: { 'name:he': 'גן החיות התנ"כי', name: 'Jerusalem Biblical Zoo', tourism: 'attraction' } },
  { id: -2024, lat: 31.7803, lng: 35.2160, name: 'פארק טדי', type: 'park', tags: { 'name:he': 'פארק טדי', name: 'Teddy Park Jerusalem', leisure: 'park' } },
  { id: -2025, lat: 31.7720, lng: 35.2256, name: 'גיא בן הינום', type: 'walk', tags: { 'name:he': 'גיא בן הינום', name: 'Valley of Hinnom', route: 'hiking' } },
  { id: -2026, lat: 31.7485, lng: 35.2354, name: 'גנים שרובר', type: 'viewpoint', tags: { 'name:he': 'גנים שרובר', name: 'Sherover Gardens', tourism: 'viewpoint' } },
  { id: -2027, lat: 31.7716, lng: 35.2027, name: 'מנזר הצלב', type: 'attraction', tags: { 'name:he': 'מנזר הצלב', name: 'Monastery of the Cross', tourism: 'attraction' } },
  { id: -2028, lat: 31.7580, lng: 35.2180, name: 'מושבה גרמנית ירושלים', type: 'promenade', tags: { 'name:he': 'מושבה גרמנית', name: 'German Colony Jerusalem', highway: 'pedestrian' } },
  { id: -2029, lat: 31.7834, lng: 35.2050, name: 'מוזיאון המדע בלומפילד', type: 'museum', tags: { 'name:he': 'מוזיאון המדע', name: 'Bloomfield Science Museum', tourism: 'museum' } },
  { id: -2030, lat: 31.7749, lng: 35.2187, name: 'שכונת טלביה', type: 'walk', tags: { 'name:he': 'שכונת טלביה', name: 'Talbiyeh Neighborhood', route: 'hiking' } },

  // ── שומרון — אריאל ואזור ─────────────────────────────────────────────────
  { id: -20001, lat: 32.0954, lng: 35.0521, name: 'יקב ברקן', type: 'bar', tags: { 'name:he': 'יקב ברקן', name: 'Barkan Winery', amenity: 'winery' } },
  { id: -20002, lat: 32.1400, lng: 35.0450, name: 'שמורת נחל קנה', type: 'nature', tags: { 'name:he': 'שמורת נחל קנה', name: 'Nahal Kaneh Reserve', leisure: 'nature_reserve' } },
  { id: -20003, lat: 32.1057, lng: 35.1720, name: 'פארק אריאל', type: 'park', tags: { 'name:he': 'פארק אריאל', name: 'Ariel Park', leisure: 'park' } },
  { id: -20004, lat: 32.1668, lng: 35.0304, name: 'תצפית אלפי מנשה', type: 'viewpoint', tags: { 'name:he': 'תצפית אלפי מנשה', name: 'Alfei Menashe Viewpoint', tourism: 'viewpoint' } },
  { id: -20005, lat: 32.1718, lng: 35.1232, name: 'תצפית קרני שומרון', type: 'viewpoint', tags: { 'name:he': 'תצפית קרני שומרון', name: 'Karnei Shomron Viewpoint', tourism: 'viewpoint' } },
  { id: -20006, lat: 32.0539, lng: 35.2975, name: 'תל שילה', type: 'attraction', tags: { 'name:he': 'תל שילה', name: 'Tel Shiloh', tourism: 'attraction' } },
  { id: -20007, lat: 32.0480, lng: 35.2870, name: 'יקב שילה', type: 'bar', tags: { 'name:he': 'יקב שילה', name: 'Shiloh Winery', amenity: 'winery' } },
  { id: -20008, lat: 31.9454, lng: 35.2258, name: 'יקב פסגות', type: 'bar', tags: { 'name:he': 'יקב פסגות', name: 'Psagot Winery', amenity: 'winery' } },

  // ── גוש עציון ואפרת ────────────────────────────────────────────────────────
  { id: -21001, lat: 31.6420, lng: 35.1097, name: 'מוזיאון כפר עציון', type: 'museum', tags: { 'name:he': 'מוזיאון כפר עציון', name: 'Kfar Etzion Heritage Site', tourism: 'museum' } },
  { id: -21002, lat: 31.6388, lng: 35.1075, name: 'יקב גוש עציון', type: 'bar', tags: { 'name:he': 'יקב גוש עציון', name: 'Gush Etzion Winery', amenity: 'winery' } },
  { id: -21003, lat: 31.6558, lng: 35.1486, name: 'מדרחוב אפרת', type: 'promenade', tags: { 'name:he': 'מדרחוב אפרת', name: 'Efrat Promenade', highway: 'pedestrian' } },
  { id: -21004, lat: 31.6500, lng: 35.1200, name: 'עמק האלה', type: 'nature', tags: { 'name:he': 'עמק האלה', name: 'Elah Valley', leisure: 'nature_reserve' } },
  { id: -21005, lat: 31.6950, lng: 35.0930, name: 'יקב בית ח"ל', type: 'bar', tags: { 'name:he': 'יקב בית ח"ל', name: 'Beit Halevi Winery', amenity: 'winery' } },

  // ── מעלה אדומים ────────────────────────────────────────────────────────────
  { id: -22001, lat: 31.7764, lng: 35.2989, name: 'פארק מעלה אדומים', type: 'park', tags: { 'name:he': 'פארק מעלה אדומים', name: "Ma'ale Adumim Park", leisure: 'park' } },
  { id: -22002, lat: 31.7900, lng: 35.3200, name: 'תצפית מדבר יהודה', type: 'viewpoint', tags: { 'name:he': 'תצפית מדבר יהודה', name: 'Judean Desert Viewpoint', tourism: 'viewpoint' } },

  // ── מעיינות שומרון ────────────────────────────────────────────────────────
  { id: -70001, lat: 32.1780, lng: 35.1400, name: 'עין קנה', type: 'nature', tags: { 'name:he': 'עין קנה', name: 'Ein Kaneh Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },
  { id: -70002, lat: 32.0850, lng: 35.2200, name: 'עין שילה', type: 'nature', tags: { 'name:he': 'עין שילה', name: 'Ein Shiloh Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },
  { id: -70003, lat: 32.1120, lng: 35.0680, name: 'עין סמיה', type: 'nature', tags: { 'name:he': 'עין סמיה', name: 'Ein Samia Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },
  { id: -70004, lat: 32.0600, lng: 35.1600, name: 'עין חרמון השומרוני', type: 'nature', tags: { 'name:he': 'עין חרמון', name: 'Ein Kharmon Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },
  { id: -70005, lat: 32.1480, lng: 35.1050, name: 'עין יברוד', type: 'nature', tags: { 'name:he': 'עין יברוד', name: 'Ein Yabroud Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },
  { id: -70006, lat: 32.0430, lng: 35.2500, name: 'עין תירצה', type: 'nature', tags: { 'name:he': 'עין תירצה', name: 'Ein Tirzah Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },
  { id: -70007, lat: 32.2000, lng: 35.1500, name: 'עין קבלן', type: 'nature', tags: { 'name:he': 'עין קבלן', name: 'Ein Kablan Spring', leisure: 'nature_reserve', 'date:water': 'yes', 'date:offroad': 'yes' } },

  // ── מצפים מיוחדים — שומרון ──────────────────────────────────────────────
  { id: -70010, lat: 32.2630, lng: 35.1780, name: 'מצפה בעל חצור', type: 'viewpoint', tags: { 'name:he': 'מצפה בעל חצור', name: 'Baal Hatzor Viewpoint', tourism: 'viewpoint' } },
  { id: -70011, lat: 32.1950, lng: 35.2800, name: 'מצפה לבונה', type: 'viewpoint', tags: { 'name:he': 'מצפה לבונה', name: 'Levona Valley Viewpoint', tourism: 'viewpoint' } },
  { id: -70012, lat: 32.1020, lng: 35.3550, name: 'מצפה עמק יריחו', type: 'viewpoint', tags: { 'name:he': 'מצפה עמק יריחו', name: 'Jericho Valley Viewpoint', tourism: 'viewpoint', 'date:offroad': 'yes' } },
  { id: -70013, lat: 32.0700, lng: 35.0500, name: 'מצפה נחל עורה', type: 'viewpoint', tags: { 'name:he': 'מצפה נחל עורה', name: 'Nahal Ora Viewpoint', tourism: 'viewpoint', 'date:offroad': 'yes' } },
  { id: -70014, lat: 32.1350, lng: 35.3100, name: 'מצפה נחל חרמש', type: 'viewpoint', tags: { 'name:he': 'מצפה נחל חרמש', name: 'Nahal Harish Viewpoint', tourism: 'viewpoint', 'date:offroad': 'yes' } },
  { id: -70015, lat: 32.0180, lng: 35.1920, name: 'תצפית דרך האבות', type: 'viewpoint', tags: { 'name:he': 'תצפית דרך האבות', name: 'Ridge Road Viewpoint', tourism: 'viewpoint' } },
  { id: -70016, lat: 32.0950, lng: 35.2050, name: 'גבעת הברושים עופרה', type: 'viewpoint', tags: { 'name:he': 'גבעת הברושים', name: 'Cypress Hill Viewpoint', tourism: 'viewpoint' } },
  { id: -70017, lat: 32.1600, lng: 35.2400, name: 'מצפה בית אל', type: 'viewpoint', tags: { 'name:he': 'מצפה בית אל', name: 'Beit El Viewpoint', tourism: 'viewpoint' } },
];

function venueKey(v: OsmVenue): string {
  const city = v.tags['addr:city'] ?? v.address ?? '';
  return `${city}::${v.name}`;
}

const curatedKeys = new Set(CURATED_VENUES.map(venueKey));
/** Curated first; minimal BASE only when not already covered */
const SEED: OsmVenue[] = [
  ...CURATED_VENUES,
  ...BASE_SEED.filter(v => !curatedKeys.has(venueKey(v))),
];

const { grid: SEED_GRID } = buildVenueIndexes(SEED);
// Re-map grid indices to SEED array (buildVenueIndexes uses flat indices — same order)
const SEED_GRID_INDEXED: Map<string, number[]> = new Map();
for (const [key, indices] of SEED_GRID) {
  SEED_GRID_INDEXED.set(key, indices);
}

/** Fast candidate retrieval: only look in grid cells that could overlap the radius. */
function getSpatialCandidates(lat: number, lng: number, radiusKm: number): OsmVenue[] {
  // 0.5° ≈ 55 km at equator / ~50 km at Israel's lat. 1 cell covers ~50 km.
  const cellSpanLat = Math.ceil(radiusKm / 50) + 1;
  const cellSpanLng = Math.ceil(radiusKm / 40) + 1;
  const baseLat = Math.round(lat * 2);
  const baseLng = Math.round(lng * 2);
  const seen = new Set<number>();
  const candidates: OsmVenue[] = [];
  for (let dlat = -cellSpanLat; dlat <= cellSpanLat; dlat++) {
    for (let dlng = -cellSpanLng; dlng <= cellSpanLng; dlng++) {
      const key = `${baseLat + dlat},${baseLng + dlng}`;
      const idxs = SEED_GRID_INDEXED.get(key);
      if (idxs) {
        for (const idx of idxs) {
          if (!seen.has(idx)) { seen.add(idx); candidates.push(SEED[idx]); }
        }
      }
    }
  }
  return candidates;
}

// Returns seed venues near given coords, or null if none within range (so API fetch proceeds).
// Returns null when fewer than 3 venues match — signals the caller to continue with API fetch.
export function getSeedVenues(lat: number, lng: number, radiusKm: number, types: string[]): OsmVenue[] | null {
  const searchRadius = Math.max(radiusKm * 1.5, 20);
  const typeSet = new Set(types);
  const candidates = searchRadius >= 30
    ? SEED // wide search — use all venues (still fast, ~500 items)
    : getSpatialCandidates(lat, lng, searchRadius);
  const results = candidates
    .filter(v => typeSet.has(v.type))
    .map(v => ({ ...v, distanceKm: haversineKm(lat, lng, v.lat, v.lng) }))
    .filter(v => (v.distanceKm ?? 999) <= searchRadius)
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  return results.length >= 3 ? results : null;
}

/**
 * Like getSeedVenues but ALWAYS returns an array (never null).
 * When no venues exist within the radius, expands the search globally across
 * all seed data and returns the closest ones. Guarantees plan generation always
 * has material to work with even when Overpass is completely unavailable.
 */
export function getSeedVenuesAlways(lat: number, lng: number, radiusKm: number, types: string[]): OsmVenue[] {
  const typeSet = new Set(types);
  const withDistance = SEED
    .filter(v => typeSet.has(v.type))
    .map(v => ({ ...v, distanceKm: haversineKm(lat, lng, v.lat, v.lng) }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  // Try within the requested radius first (with generous 1.5× flex)
  const inRadius = withDistance.filter(v => (v.distanceKm ?? 999) <= Math.max(radiusKm * 1.5, 20));
  if (inRadius.length >= 3) return inRadius;

  // Fallback: return the closest venues across ALL seed data (any city),
  // capped at 30 so plan generation isn't overwhelmed.
  return withDistance.slice(0, 30);
}
