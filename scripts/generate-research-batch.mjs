import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const venueDataDir = path.join(__dirname, 'venue-data');
const outFile = path.join(venueDataDir, 'research-batch-may2026.json');
const overpassEndpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const bbox = {
  north: '32.40,34.85,33.35,35.85',
  jerusalem: '31.63,35.00,31.90,35.36',
  shomron: '31.65,35.05,32.32,35.45',
  centerFun: '31.85,34.65,32.35,35.05',
  northFun: '32.35,34.85,33.35,35.85',
  jerusalemFun: '31.63,35.00,31.90,35.36',
  southFun: '29.40,34.20,31.50,35.35',
  israel: '29.40,34.20,33.60,35.95',
};

const targets = {
  north: { count: 220, startId: -70001 },
  jerusalem: { count: 120, startId: -80471 },
  shomron: { count: 140, startId: -80650 },
  fun: { count: 90, startId: -81076 },
};

const cities = {
  north: [
    { name: 'חיפה', lat: 32.794, lng: 34.989 },
    { name: 'עכו', lat: 32.924, lng: 35.082 },
    { name: 'נהריה', lat: 33.006, lng: 35.095 },
    { name: 'צפת', lat: 32.965, lng: 35.496 },
    { name: 'טבריה', lat: 32.794, lng: 35.531 },
    { name: 'קצרין', lat: 32.992, lng: 35.689 },
    { name: 'מטולה', lat: 33.279, lng: 35.576 },
    { name: 'כרמיאל', lat: 32.918, lng: 35.305 },
    { name: 'נצרת', lat: 32.699, lng: 35.304 },
    { name: 'בית שאן', lat: 32.497, lng: 35.498 },
    { name: 'חוף הכרמל', lat: 32.615, lng: 34.921 },
    { name: 'זכרון יעקב', lat: 32.571, lng: 34.953 },
    { name: 'אטלית', lat: 32.694, lng: 34.942 },
    { name: 'כרמל', lat: 32.672, lng: 35.001 },
    { name: 'ראש הנקרה', lat: 33.086, lng: 35.108 },
    { name: 'גליל עליון', lat: 33.020, lng: 35.450 },
    { name: 'כנרת', lat: 32.790, lng: 35.540 },
  ],
  jerusalem: [
    { name: 'ירושלים', lat: 31.778, lng: 35.225 },
    { name: 'מבשרת ציון', lat: 31.804, lng: 35.151 },
    { name: 'הר אדר', lat: 31.827, lng: 35.130 },
    { name: 'מדבר יהודה', lat: 31.746, lng: 35.307 },
    { name: 'אבו גוש', lat: 31.806, lng: 35.109 },
    { name: 'עין כרם', lat: 31.770, lng: 35.161 },
    { name: 'מעלה אדומים', lat: 31.782, lng: 35.298 },
    { name: 'בית זית', lat: 31.783, lng: 35.118 },
    { name: 'לטרון', lat: 31.833, lng: 34.979 },
    { name: 'הר גילה', lat: 31.717, lng: 35.181 },
  ],
  shomron: [
    { name: 'שומרון', lat: 32.108, lng: 35.182 },
    { name: 'אריאל', lat: 32.104, lng: 35.179 },
    { name: 'שילה', lat: 32.053, lng: 35.292 },
    { name: 'גוש עציון', lat: 31.651, lng: 35.141 },
    { name: 'שכם', lat: 32.221, lng: 35.254 },
    { name: 'קרני שומרון', lat: 32.172, lng: 35.097 },
    { name: 'הר ברכה', lat: 32.166, lng: 35.261 },
    { name: 'אלון מורה', lat: 32.220, lng: 35.320 },
    { name: 'בית אל', lat: 31.941, lng: 35.224 },
    { name: 'עפרה', lat: 31.951, lng: 35.262 },
    { name: 'בקעת הירדן', lat: 32.041, lng: 35.435 },
    { name: 'ברקן', lat: 32.115, lng: 35.038 },
    { name: 'פדואל', lat: 32.045, lng: 35.051 },
    { name: 'דולב', lat: 31.928, lng: 35.146 },
  ],
  fun: [
    { name: 'תל אביב', lat: 32.080, lng: 34.780 },
    { name: 'ירושלים', lat: 31.778, lng: 35.225 },
    { name: 'חיפה', lat: 32.794, lng: 34.989 },
    { name: 'באר שבע', lat: 31.251, lng: 34.791 },
    { name: 'ראשון לציון', lat: 31.971, lng: 34.789 },
    { name: 'נתניה', lat: 32.321, lng: 34.853 },
    { name: 'הרצליה', lat: 32.166, lng: 34.844 },
    { name: 'רעננה', lat: 32.184, lng: 34.871 },
    { name: 'רמת גן', lat: 32.082, lng: 34.810 },
    { name: 'פתח תקווה', lat: 32.084, lng: 34.887 },
    { name: 'חולון', lat: 32.015, lng: 34.779 },
    { name: 'אילת', lat: 29.558, lng: 34.950 },
    { name: 'כפר סבא', lat: 32.175, lng: 34.907 },
    { name: 'מודיעין', lat: 31.899, lng: 35.010 },
    { name: 'אשדוד', lat: 31.801, lng: 34.643 },
    { name: 'אשקלון', lat: 31.669, lng: 34.571 },
    { name: 'רחובות', lat: 31.894, lng: 34.811 },
  ],
};

const regionQueries = {
  north: [
    { tag: 'tourism', value: 'viewpoint', type: 'viewpoint' },
    { tag: 'tourism', value: 'attraction', type: 'attraction' },
    { tag: 'tourism', value: 'museum', type: 'museum' },
    { tag: 'natural', value: 'beach', type: 'beach' },
    { tag: 'leisure', value: 'nature_reserve', type: 'nature' },
    { tag: 'leisure', value: 'park', type: 'park' },
    { tag: 'leisure', value: 'garden', type: 'garden' },
    { tag: 'historic', value: 'castle', type: 'attraction' },
    { tag: 'historic', value: 'archaeological_site', type: 'attraction' },
  ],
  jerusalem: [
    { tag: 'tourism', value: 'attraction', type: 'attraction' },
    { tag: 'tourism', value: 'viewpoint', type: 'viewpoint' },
    { tag: 'tourism', value: 'museum', type: 'museum' },
    { tag: 'leisure', value: 'park', type: 'park' },
    { tag: 'leisure', value: 'garden', type: 'garden' },
    { tag: 'natural', value: 'spring', type: 'nature' },
    { tag: 'historic', value: 'archaeological_site', type: 'attraction' },
    { tag: 'historic', value: 'memorial', type: 'attraction' },
  ],
  shomron: [
    { tag: 'tourism', value: 'viewpoint', type: 'viewpoint' },
    { tag: 'tourism', value: 'attraction', type: 'attraction' },
    { tag: 'tourism', value: 'museum', type: 'museum' },
    { tag: 'natural', value: 'spring', type: 'nature' },
    { tag: 'historic', value: 'archaeological_site', type: 'attraction' },
    { tag: 'leisure', value: 'nature_reserve', type: 'nature' },
    { tag: 'leisure', value: 'park', type: 'park' },
    { tag: 'leisure', value: 'garden', type: 'garden' },
    { tag: 'historic', value: 'memorial', type: 'attraction' },
  ],
  fun: [
    { tag: 'amenity', value: 'cinema', type: 'cinema', bbox: bbox.centerFun },
    { tag: 'shop', value: 'mall', type: 'shop', bbox: bbox.centerFun },
    { tag: 'amenity', value: 'cinema', type: 'cinema', bbox: bbox.northFun },
    { tag: 'shop', value: 'mall', type: 'shop', bbox: bbox.northFun },
    { tag: 'amenity', value: 'cinema', type: 'cinema', bbox: bbox.jerusalemFun },
    { tag: 'shop', value: 'mall', type: 'shop', bbox: bbox.jerusalemFun },
    { tag: 'amenity', value: 'cinema', type: 'cinema', bbox: bbox.southFun },
    { tag: 'shop', value: 'mall', type: 'shop', bbox: bbox.southFun },
    { tag: 'amenity', value: 'nightclub', type: 'nightclub', bbox: bbox.israel },
    { tag: 'leisure', value: 'bowling_alley', type: 'sports', bbox: bbox.israel },
  ],
};

function normalize(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/['"`׳״.,()\-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function distance(aLat, aLng, bLat, bLng) {
  const dx = aLat - bLat;
  const dy = aLng - bLng;
  return dx * dx + dy * dy;
}

function nearestCity(lat, lng, list) {
  return list
    .map((city) => ({ city, score: distance(lat, lng, city.lat, city.lng) }))
    .sort((a, b) => a.score - b.score)[0].city.name;
}

function bestName(tags) {
  const he = tags['name:he'];
  if (he && he.trim()) return he.trim();
  if (tags.name && tags.name.trim()) return tags.name.trim();
  if (tags['name:en'] && tags['name:en'].trim()) return tags['name:en'].trim();
  return null;
}

function bestEnglishName(tags, fallback) {
  return tags['name:en']?.trim() || fallback;
}

function typeMeta(type, name, region) {
  if (type === 'viewpoint') {
    return {
      outdoor: true,
      free: true,
      quality: 4,
      vibe: 'תצפית, נוף',
      bestTime: 'שקיעה',
      why: `${name} הוא מקום אמיתי עם תצפית רחבה ונוף פתוח. מתאים לדייט קצר עם עצירה יפה בדרך או לפיקניק קטן.`,
      tip: 'להגיע באור אחרון ולבדוק תנאי דרך וחניה.',
    };
  }
  if (type === 'nature') {
    const watery = /(עין|spring|brook|stream|pool|falls|water|נחל|מעיין|בריכה|מפל)/i.test(name);
    return {
      outdoor: true,
      water: watery,
      quality: 4,
      vibe: watery ? 'טבע, מים' : 'טבע, שקט',
      bestTime: 'בוקר',
      why: `${name} הוא אתר טבע אמיתי באזור ${region === 'shomron' ? 'השומרון' : region === 'jerusalem' ? 'ירושלים והסביבה' : 'הצפון'}. מתאים לדייט עם הליכה קלה ואוויר פתוח.`,
      tip: watery ? 'להביא מים, מגבת ונעליים נוחות.' : 'להביא מים ונעלי הליכה נוחות.',
    };
  }
  if (type === 'beach') {
    return {
      outdoor: true,
      hot: true,
      quality: 4,
      vibe: 'חוף, בריזה, שקיעה',
      bestTime: 'שקיעה או בוקר',
      why: `${name} הוא חוף אמיתי ונעים שמתאים לדייט קליל עם הליכה, ישיבה מול המים ואווירת חופש.`,
      tip: 'לבדוק מצב ים וחניה לפני היציאה.',
    };
  }
  if (type === 'park' || type === 'garden') {
    return {
      outdoor: true,
      free: true,
      quality: 4,
      vibe: type === 'garden' ? 'גן, ירוק, שקט' : 'פארק, הליכה, ירוק',
      bestTime: 'אחר צהריים',
      why: `${name} הוא מקום אמיתי להליכה רגועה באוויר הפתוח. עובד טוב לדייט לא מחייב בתוך או ליד העיר.`,
      tip: 'כדאי לשלב עם קפה או נקודת עניין קרובה.',
    };
  }
  if (type === 'museum') {
    return {
      indoor: true,
      rainy: true,
      quality: 4,
      vibe: 'תרבות, תערוכה',
      bestTime: 'צהריים',
      why: `${name} הוא מקום אמיתי שמתאים לדייט תרבותי עם תוכן ושיחה טובה, גם ביום חם או גשום.`,
      tip: 'לבדוק שעות פתיחה ותערוכות פעילות.',
    };
  }
  if (type === 'attraction') {
    return {
      outdoor: true,
      quality: 4,
      vibe: 'אתר, היסטוריה, חוויה',
      bestTime: 'בוקר או אחר צהריים',
      why: `${name} הוא אתר אמיתי ומוכר שנותן סיבה טובה לעצור, להסתובב ולחוות את האזור יחד.`,
      tip: 'כדאי לבדוק עומס, נגישות ושעות פתיחה.',
    };
  }
  if (type === 'cinema') {
    return {
      indoor: true,
      rainy: true,
      quality: 4,
      vibe: 'קולנוע, בילוי',
      bestTime: 'ערב',
      why: `${name} הוא מתחם קולנוע אמיתי שמתאים לדייט ערב קלאסי ונוח.`,
      tip: 'להזמין כרטיסים מראש לסופי שבוע.',
    };
  }
  if (type === 'nightclub') {
    return {
      indoor: true,
      quality: 4,
      vibe: 'לילה, מוזיקה',
      bestTime: 'לילה',
      why: `${name} הוא מקום בילוי אמיתי לערב זוגי עם אנרגיה גבוהה ואווירת לילה.`,
      tip: 'לבדוק ערב פעילות והזמנת מקום אם צריך.',
    };
  }
  if (type === 'sports') {
    return {
      indoor: true,
      rainy: true,
      quality: 4,
      vibe: 'אקטיבי, משחקי',
      bestTime: 'ערב',
      why: `${name} הוא מקום בילוי אקטיבי אמיתי שמתאים לדייט קליל ומשחקי.`,
      tip: 'לבדוק שעות, מסלולים או זמינות מראש.',
    };
  }
  if (type === 'shop') {
    return {
      indoor: true,
      rainy: true,
      quality: 4,
      vibe: 'קניון, ממוזג',
      bestTime: 'אחר צהריים',
      why: `${name} הוא מרכז קניות אמיתי שמספק דייט קליל, ממוזג ולא מחייב עם אוכל, חנויות והליכה קצרה.`,
      tip: 'לבדוק חניה ושעות פעילות בערב.',
    };
  }
  return {
    quality: 4,
    vibe: 'מקומי',
    bestTime: 'בוקר',
    why: `${name} הוא מקום אמיתי באזור.`,
    tip: 'לבדוק לפני יציאה.',
  };
}

function badName(name) {
  const normalized = normalize(name);
  if (!normalized) return true;
  if (normalized.length < 2) return true;
  if (normalized.includes('unnamed')) return true;
  if (normalized.includes('private')) return true;
  if (normalized.includes('parking')) return true;
  return false;
}

function loadExisting() {
  const usedIds = new Set();
  const usedNames = new Set();
  const usedKeys = new Set();
  for (const file of fs.readdirSync(venueDataDir)) {
    if (!file.endsWith('.json')) continue;
    const items = JSON.parse(fs.readFileSync(path.join(venueDataDir, file), 'utf8'));
    for (const item of items) {
      usedIds.add(item.id);
      usedNames.add(normalize(item.name));
      usedKeys.add(`${normalize(item.city)}::${normalize(item.name)}`);
    }
  }
  return { usedIds, usedNames, usedKeys };
}

async function fetchOverpass(query) {
  let lastError = null;
  for (const endpoint of overpassEndpoints) {
    const url = `${endpoint}?data=${encodeURIComponent(query)}`;
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'CopilotResearch/1.0' } });
      if (!response.ok) {
        lastError = new Error(`Overpass failed: ${response.status}`);
        continue;
      }
      return response.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error('Overpass failed');
}

function toCombinedQuery(queryDefs, bboxValue) {
  const parts = queryDefs.map(({ tag, value }) => `nwr["${tag}"="${value}"]["name"](${bboxValue});`);
  return `[out:json][timeout:35];(${parts.join('')});out center;`;
}

function extractPoint(element) {
  if (typeof element.lat === 'number' && typeof element.lon === 'number') {
    return { lat: element.lat, lng: element.lon };
  }
  if (element.center && typeof element.center.lat === 'number' && typeof element.center.lon === 'number') {
    return { lat: element.center.lat, lng: element.center.lon };
  }
  return null;
}

async function collectRegion(region, queries, existing) {
  const collected = [];
  const localKeys = new Set();
  const localNames = new Set();

  const groupedQueries = new Map();
  for (const query of queries) {
    const bboxValue = query.bbox || bbox[region];
    if (!groupedQueries.has(bboxValue)) groupedQueries.set(bboxValue, []);
    groupedQueries.get(bboxValue).push(query);
  }

  for (const [bboxValue, queryGroup] of groupedQueries.entries()) {
    const payload = await fetchOverpass(toCombinedQuery(queryGroup, bboxValue));
    for (const element of payload.elements ?? []) {
      const point = extractPoint(element);
      const tags = element.tags ?? {};
      const matched = queryGroup.find(({ tag, value }) => tags[tag] === value);
      const name = bestName(tags);
      if (!matched || !point || !name || badName(name)) continue;
      if (tags.access === 'private') continue;

      const nameKey = normalize(name);
      const city = tags['addr:city']?.trim() || nearestCity(point.lat, point.lng, cities[region]);
      const key = `${normalize(city)}::${nameKey}`;
      if (existing.usedNames.has(nameKey) || existing.usedKeys.has(key) || localNames.has(nameKey) || localKeys.has(key)) {
        continue;
      }

      const meta = typeMeta(matched.type, name, region);
      collected.push({
        name,
        en: bestEnglishName(tags, name),
        type: matched.type,
        city,
        region,
        lat: Number(point.lat.toFixed(6)),
        lng: Number(point.lng.toFixed(6)),
        website: tags.website || undefined,
        phone: tags.phone || undefined,
        wikidata: tags.wikidata || undefined,
        ...meta,
      });
      localNames.add(nameKey);
      localKeys.add(key);
    }
  }

  return collected;
}

function assignIds(region, venues, existing) {
  const output = [];
  let nextId = targets[region].startId;
  for (const venue of venues.slice(0, targets[region].count)) {
    while (existing.usedIds.has(nextId)) nextId -= 1;
    output.push({ id: nextId, ...venue });
    existing.usedIds.add(nextId);
    nextId -= 1;
  }
  if (output.length < targets[region].count) {
    throw new Error(`${region}: expected ${targets[region].count} venues, got ${output.length}`);
  }
  return output;
}

async function main() {
  const existing = loadExisting();

  const northRaw = await collectRegion('north', regionQueries.north, existing);
  const jerusalemRaw = await collectRegion('jerusalem', regionQueries.jerusalem, existing);
  const shomronRaw = await collectRegion('shomron', regionQueries.shomron, existing);
  const funRaw = await collectRegion('fun', regionQueries.fun, existing);

  const selected = [
    ...assignIds('north', northRaw, existing),
    ...assignIds('jerusalem', jerusalemRaw, existing),
    ...assignIds('shomron', shomronRaw, existing),
    ...assignIds('fun', funRaw, existing),
  ].sort((a, b) => a.id - b.id);

  fs.writeFileSync(outFile, `${JSON.stringify(selected, null, 2)}\n`);
  console.log(`wrote ${selected.length} venues to ${path.basename(outFile)}`);
  console.log(`north=${selected.filter((item) => item.region === 'north').length}`);
  console.log(`jerusalem=${selected.filter((item) => item.region === 'jerusalem').length}`);
  console.log(`shomron=${selected.filter((item) => item.region === 'shomron').length}`);
  console.log(`fun=${selected.filter((item) => item.type === 'cinema' || item.type === 'shop').length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});