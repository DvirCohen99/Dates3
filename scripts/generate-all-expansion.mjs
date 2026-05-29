/**
 * Generates all expansion region files from embedded venue catalog.
 * Run: node scripts/generate-all-expansion.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'src/data/curated/regions');

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function toVenueBlock(v) {
  const lines = [
    `  venue({`,
    `    id: ${v.id}, lat: ${v.lat}, lng: ${v.lng}, name: '${esc(v.name)}', en: '${esc(v.en)}'`,
    `    type: '${v.type}', city: '${esc(v.city)}', region: '${v.region}'`,
  ];
  for (const k of ['wikidata', 'website', 'phone', 'address', 'openingHours', 'price', 'kosherNote']) {
    if (v[k]) lines.push(`    ${k}: '${esc(v[k])}'`);
  }
  for (const k of ['outdoor', 'indoor', 'water', 'offroad', 'free', 'rainy', 'hot', 'accessible', 'coffeeCart']) {
    if (v[k]) lines.push(`    ${k}: true`);
  }
  if (v.kosher === true) lines.push(`    kosher: true`);
  if (v.kosher === false) lines.push(`    kosher: false`);
  if (v.quality) lines.push(`    quality: ${v.quality}`);
  if (v.reservation) lines.push(`    reservation: '${v.reservation}'`);
  if (v.romantic) lines.push(`    romantic: ${v.romantic}`);
  lines.push(`    vibe: '${esc(v.vibe)}'`);
  lines.push(`    bestTime: '${esc(v.bestTime)}'`);
  lines.push(`    why: '${esc(v.why)}'`);
  lines.push(`    tip: '${esc(v.tip)}'`);
  lines.push(`  }),`);
  return lines.join('\n');
}

function writeExpansion(file, venues) {
  const header = `import { venue } from '../core';\nimport type { OsmVenue } from '../../../types';\n\nexport const VENUES: OsmVenue[] = [\n`;
  const footer = `];\n`;
  fs.writeFileSync(path.join(outDir, file), header + venues.map(toVenueBlock).join('\n') + '\n' + footer);
  console.log(`${file}: ${venues.length}`);
}

// Read existing north expansion if present and merge - for regen we overwrite expansion files only
const catalog = [];

// Helper to push many
const p = (o) => catalog.push(o);

// ─── NORTH batch 2 (IDs -80031+) ───────────────────────────────────────────
[
  {id:-80031,lat:33.16,lng:35.62,name:'מצפה נחף',en:'Nahaf Lookout',type:'viewpoint',city:'גולן',region:'north',outdoor:true,quality:4,free:true,vibe:'גולן, שקט',bestTime:'שקיעה',why:'תצפית שקטה על עמקים ירוקים בגולן. מרגיש רחוק מהעולם.',tip:'דרך עפר אחרונה קצרה.'},
  {id:-80032,lat:32.88,lng:35.57,name:'עין פלג',en:'Ein Palg Spring',type:'nature',city:'גליל',region:'north',outdoor:true,water:true,quality:4,free:true,vibe:'מעיין, הליכה',bestTime:'בוקר',why:'מעיין קטן ונעים ליד מסלולי גליל. טוב לפיקניק קצר.',tip:'להביא מגבת.'},
  {id:-80033,lat:33.22,lng:35.68,name:'בראשית מצפה',en:'Bereshit Lookout Golan',type:'viewpoint',city:'גולן',region:'north',outdoor:true,quality:4,vibe:'פנורמה, גולן',bestTime:'יום בהיר',why:'נקודת תצפית עם שלטי הסבר על הגולן. חינוכי ורומנטי יחד.',tip:'קפה בצד בחורף.'},
  {id:-80034,lat:32.75,lng:35.45,name:'שביל ישראל — קטע כנרת',en:'Israel Trail Sea of Galilee',type:'walk',city:'כנרת',region:'north',outdoor:true,quality:5,free:true,vibe:'שביל ארוך, נוף',bestTime:'בוקר',why:'קטע מהשביל הארצי עם נוף כנרת מתמשך. לזוגות הולכים.',tip:'להביא מים. לבחור קטע 3-5 ק"מ.'},
  {id:-80035,lat:32.98,lng:35.72,name:'מצפה הר חרמון',en:'Mount Hermon Lower View',type:'viewpoint',city:'גולן',region:'north',outdoor:true,quality:5,vibe:'חרמון, שלג, דרמטי',bestTime:'חורף או אביב',why:'נוף לחרמון המושלג מנקודות דרום הגולן. עוצר נשימה בימי צל.',tip:'לבדוק מזג אוויר. כבישים עקיפים בחורף.'},
].forEach(p);

// ─── CENTER (IDs -80201+) ─────────────────────────────────────────────────
const center = [
  {id:-80201,lat:32.066,lng:34.762,name:'פארק החורשות',en:'HaHurashot Park TLV',type:'park',city:'תל אביב',region:'center',outdoor:true,quality:4,free:true,vibe:'ירוק עירוני',bestTime:'בוקר',why:'פארק שכונתי ירוק בלב דרום ת"א. שקט יחסית.',tip:'לשלב עם נווה צדק.'},
  {id:-80202,lat:32.11,lng:34.8,name:'אגם הפארק ת"א',en:'Park Lake Tel Aviv',type:'park',city:'תל אביב',region:'center',outdoor:true,quality:4,vibe:'אגם, שביל',bestTime:'שקיעה',why:'הליכה סביב אגם בפארק הירקון. רגוע וקרוב.',tip:'שכירת סירה אופציונלי.'},
  {id:-80203,lat:32.085,lng:34.781,name:'מוזיאון העיצוב',en:'Design Museum Holon',type:'museum',city:'חולון',region:'center',indoor:true,rainy:true,quality:5,price:'₪₪',website:'https://www.designmuseum.org.il',vibe:'עיצוב, אדריכלות',bestTime:'אחר צהריים',why:'בניין אייקוני ותערוכות עיצוב. לזוגות אסתטיים.',tip:'כרטיסים אונליין בסופ"ש.'},
  {id:-80204,lat:32.016,lng:34.787,name:'פארק פרס',en:'Peres Park Holon',type:'park',city:'חולון',region:'center',outdoor:true,quality:4,free:true,vibe:'מדע, פארק',bestTime:'ערב',why:'פארק עירוני מודרני עם אמנות ומזרקות. חלופה לחולון מדע.',tip:'חנייה נוחה.'},
  {id:-80205,lat:32.084,lng:34.887,name:'פארק אפק',en:'Afek Park Rosh HaAyin',type:'nature',city:'ראש העין',region:'center',outdoor:true,water:true,quality:5,price:'₪₪',vibe:'מעיינות, היסטוריה',bestTime:'בוקר',why:'שמורת מעיינות ושרידים מרשימים. טבע קרוב למרכז.',tip:'לבוא מוקדם בקיץ.'},
  {id:-80206,lat:32.175,lng:34.906,name:'יער בן שמן',en:'Ben Shemen Forest',type:'nature',city:'מודיעין',region:'center',outdoor:true,quality:4,free:true,vibe:'יער, אופניים',bestTime:'בוקר',why:'יער גדול עם שבילים. טוב לפיקניק או אופניים.',tip:'חניון בכניסה מודיעין.'},
  {id:-80207,lat:32.28,lng:34.88,name:'מצפה חולון',en:'Holon Sand Dunes View',type:'viewpoint',city:'חולון',region:'center',outdoor:true,quality:3,free:true,vibe:'דיונות, ים',bestTime:'שקיעה',why:'נקודה שקטה לשקיעה ליד המרכז. פחות מוכר.',tip:'להיזהר מגבשים חשופים.'},
  {id:-80208,lat:32.09,lng:34.77,name:'כיכר רבין',en:'Rabin Square',type:'attraction',city:'תל אביב',region:'center',outdoor:true,quality:4,free:true,vibe:'היסטוריה, עיר',bestTime:'ערב',why:'לב המunicipal של ת"א. נקודת מפגש אייקונית.',tip:'לשלב עם קפה באזור.'},
  {id:-80209,lat:32.062,lng:34.762,name:'שוק לוינסקי',en:'Levinsky Market',type:'market',city:'תל אביב',region:'center',outdoor:true,quality:4,price:'₪',vibe:'תבלינים, אותנטי',bestTime:'בוקר',why:'שוק תבלינים ומאכלים. חוויה חושית.',tip:'מזומן. לטעום בורקס.'},
  {id:-80210,lat:32.071,lng:34.788,name:'מוזיאון הבית הנע',en:'Bauhaus Center TLV',type:'gallery',city:'תל אביב',region:'center',indoor:true,rainy:true,quality:4,vibe:'באוהאוס, אדריכלות',bestTime:'צהריים',why:'הכרת אדריכלות הלבן. קצר ומעניין.',tip:'לשלב עם רוטשילד.'},
  {id:-80211,lat:32.168,lng:34.828,name:'נחל הירקון — אזור ראש העין',en:'Yarkon Stream Headwaters',type:'walk',city:'ראש העין',region:'center',outdoor:true,water:true,quality:4,vibe:'נחל, ירוק',bestTime:'בוקר',why:'מקור הירקון עם שבילים מוצלים.',tip:'נעלי הליכה.'},
  {id:-80212,lat:32.08,lng:34.835,name:'קניון עזריאלי חולון',en:'Holon Azrieli Mall',type:'shop',city:'חולון',region:'center',indoor:true,rainy:true,quality:4,vibe:'קניון, מזגן',bestTime:'יום גשום',why:'קניון גדול לדייט ממוזג עם קולנוע ואוכל.',tip:'חניה בחינם שעתיים.'},
  {id:-80213,lat:32.073,lng:34.824,name:'מגדל השעון יפו',en:'Jaffa Clock Tower',type:'attraction',city:'תל אביב-יפו',region:'center',outdoor:true,quality:4,free:true,vibe:'יפו, היסטוריה',bestTime:'ערב',why:'מוקד הליכה ביפו העתיקה. נקודת פתיחה מושלמת.',tip:'לרדת לנמל אחרי.'},
  {id:-80214,lat:32.099,lng:34.775,name:'תל קסטל',en:'Castel National Park',type:'nature',city:'מבשרת',region:'center',outdoor:true,quality:4,price:'₪₪',vibe:'היסטוריה, נוף',bestTime:'בוקר',why:'תל עם נוף לירושלים והרי יהודה. קרוב לעיר.',tip:'מסלול שעה.'},
  {id:-80215,lat:32.12,lng:34.84,name:'יער הקדושים',en:'Martyrs Forest',type:'nature',city:'שפלה',region:'center',outdoor:true,quality:4,free:true,vibe:'יער, הנצחה',bestTime:'אביב',why:'יער ירוק עם שבילי הליכה שקטים.',tip:'פיקניק מותר.'},
  {id:-80216,lat:32.04,lng:34.75,name:'חוף אלנה',en:'Alena Beach Bat Yam',type:'beach',city:'בת ים',region:'center',outdoor:true,hot:true,quality:4,vibe:'חוף, דרום גוש דן',bestTime:'שקיעה',why:'חוף רחב בבת ים. פחות תיירותי מת"א.',tip:'חניה בתשלום בקיץ.'},
  {id:-80217,lat:32.082,lng:34.81,name:'פארק אריאל שרון',en:'Ariel Sharon Park',type:'park',city:'רמת גן',region:'center',outdoor:true,quality:5,free:true,vibe:'הר מחזור ירוק',bestTime:'בוקר',why:'פארק אקולוגי ענק עם תצפיות. ייחודי בארץ.',tip:'אופניים מומלץ.'},
  {id:-80218,lat:32.07,lng:34.82,name:'מתחם התחנה ת"א',en:'HaTachana Tel Aviv',type:'promenade',city:'תל אביב',region:'center',outdoor:true,quality:4,price:'₪₪',vibe:'תחנה ישנה, בוטיק',bestTime:'ערב',why:'מתחם תחנת רכבת עותיק עם חנויות ומסעדות.',tip:'לשלב עם נמל.'},
  {id:-80219,lat:32.056,lng:34.77,name:'מוזיאון יפו',en:'Jaffa Museum',type:'museum',city:'תל אביב-יפו',region:'center',indoor:true,rainy:true,quality:4,vibe:'ארכאולוגיה, יפו',bestTime:'צהריים',why:'היסטוריה של יפו בתוך מבנה עתיק.',tip:'סגור יום שני.'},
  {id:-80220,lat:32.088,lng:34.77,name:'גן מאיר',en:'Gan Meir Tel Aviv',type:'garden',city:'תל אביב',region:'center',outdoor:true,quality:4,free:true,vibe:'עירוני, LGBT friendly',bestTime:'אחר צהריים',why:'גן עירוני קטן ואייקוני בלב העיר.',tip:'קפה בכניסה.'},
];
center.forEach(p);

// FOOD - coffee carts and restaurants (IDs -80851+)
const food = [
  {id:-80851,lat:32.68,lng:35.32,name:'קפה מוייז',en:'Cafe Moise Ramot',type:'cafe',city:'רמות',region:'north',coffeeCart:true,outdoor:true,quality:5,vibe:'עגלה, כנרת, נוף',bestTime:'בוקר',why:'עגלת קפה עם נוף לכנרת ומאפים מעולים. אחת המומלצות בצפון.',tip:'למוקם מוקדם בסופ"ש.',kosher:false,kosherNote:'לא מצוין כשר באתר'},
  {id:-80852,lat:31.87,lng:34.77,name:'סטלה עגלה',en:'Stella Coffee Cart',type:'cafe',city:'מגשימים',region:'center',coffeeCart:true,outdoor:true,quality:4,vibe:'עגלה, שדה',bestTime:'בוקר שישי',why:'עגלה כפרית עם חצר מרווחת. אווירה משפחתית-זוגית.',tip:'מזומן מועדף.'},
  {id:-80853,lat:31.82,lng:34.72,name:'קפה פלורה',en:'Flora Coffee Ganei Tal',type:'cafe',city:'גני טל',region:'center',coffeeCart:true,quality:4,vibe:'עגלה, בלוגרים',bestTime:'בוקר',why:'עגלה מדוברת עם כריכים ארטיזניים.',tip:'לבדוק שעות בפייסבוק.'},
  {id:-80854,lat:31.62,lng:34.56,name:'ברבא טבע',en:'Baraba Nature Cart',type:'cafe',city:'טל שחר',region:'center',coffeeCart:true,outdoor:true,quality:4,vibe:'טבע, בראוניז',bestTime:'בוקר',why:'עגלה בין הטבע עם קינוחים חזקים.',tip:'ניווט לווייז.'},
  {id:-80855,lat:31.45,lng:34.5,name:'מורקפה',en:'Morkafe Alumim',type:'cafe',city:'עלומים',region:'south',coffeeCart:true,quality:4,vibe:'עגלה, קינוחים',bestTime:'צהריים',why:'עגלה בנגב עם עוגות יצירתיות.',tip:'שעות מוגבלות.'},
  {id:-80856,lat:31.2,lng:35.08,name:'עצקפה',en:'Etz Coffee Mizpe Dani',type:'cafe',city:'מצפה דני',region:'south',coffeeCart:true,outdoor:true,quality:5,vibe:'ים המלח, נוף',bestTime:'זריחה',why:'עגלה עם נוף מדהים לים המלח.',tip:'דרך מצפה דני.'},
  {id:-80857,lat:32.07,lng:34.78,name:'קפה נחת',en:'Cafe Nahat Tel Aviv',type:'cafe',city:'תל אביב',region:'center',quality:4,vibe:'קלייה, עיר',bestTime:'בוקר',why:'בית קפה עם קלייה משלהם. לחובבי קפה.',tip:'סניף נחת/ארלוזורוב.'},
  {id:-80858,lat:32.064,lng:34.77,name:'קפה אחד העם',en:'Cafe Ahad HaAm',type:'cafe',city:'תל אביב',region:'center',quality:4,vibe:'שכונתי, שקט',bestTime:'בוקר',why:'בית קפה שכונתי אהוב בפלורנטין.',tip:'מושבים מוגבלים.'},
  {id:-80859,lat:32.08,lng:34.78,name:'בית קפה ג'ו',en:'Cafe Joe TLV',type:'cafe',city:'תל אביב',region:'center',quality:3,vibe:'רשת, אמין',bestTime:'כל היום',why:'רשת ישראלית אמינה לקפה מהיר.',tip:'יש כשרות בחלק מהסניפים - לבדוק סניף.'},
  {id:-80860,lat:32.085,lng:34.77,name:'ארומה תל אביב',en:'Aroma Tel Aviv',type:'cafe',city:'תל אביב',region:'center',kosher:true,kosherNote:'רשת עם תעודת כשרות רבנות',quality:3,vibe:'רשת, כשר',bestTime:'בוקר',why:'רשת כשרה נגישה בכל הארץ.',tip:'סניף קרוב לרוטשילד.'},
  {id:-80861,lat:32.07,lng:34.77,name:'מקס ברנר',en:'Max Brenner Rothschild',type:'dessert',city:'תל אביב',region:'center',indoor:true,quality:4,vibe:'שוקולד, מתוק',bestTime:'ערב',why:'חוויית שוקולד לזוגות עם חשק מתוק.',tip:'להזמין מנת שיתוף.',kosher:false},
  {id:-80862,lat:32.08,lng:34.78,name:'אנגלו כיכר דיזנגוף',en:'Anglo Dizengoff',type:'cafe',city:'תל אביב',region:'center',quality:4,vibe:'בריטי, ארוחת בוקר',bestTime:'בוקר',why:'ארוחות בוקר מפוארות. קלאסי לדייט בוקר.',tip:'תור בסופ"ש.',kosher:false},
  {id:-80863,lat:32.066,lng:34.77,name:'הטורקי והיהודי',en:'Turkish and Jewish Jaffa',type:'restaurant',city:'תל אביב-יפו',region:'center',quality:4,vibe:'שוק, אוכל רחוב',bestTime:'צהריים',why:'אוכל רחוב אותנטי בשוק יפו.',tip:'מזומן.'},
  {id:-80864,lat:31.78,lng:35.21,name:'מחניודה',en:'Machneyuda Jerusalem',type:'restaurant',city:'ירושלים',region:'jerusalem',quality:5,price:'₪₪₪',website:'https://www.machneyuda.com',reservation:'required',vibe:'גסטרונומי, עיר',bestTime:'ערב',why:'מסעדת דגל ירושלמית. חוויה קולינרית מלאה.',tip:'הזמנה חובה.',kosher:false},
  {id:-80865,lat:31.78,lng:35.22,name:'מסעדת רחם',en:'Raham Restaurant',type:'restaurant',city:'ירושלים',region:'jerusalem',kosher:true,kosherNote:'כשרות מהדרין מצוינת באתר',quality:4,vibe:'מזרחי, כשר',bestTime:'ערב',why:'מסעדה כשרה איכותית לשבת וערב.',tip:'תור בסופ"ש.'},
  {id:-80866,lat:32.81,lng:34.99,name:'דוזן',en:'Douzan Haifa',type:'restaurant',city:'חיפה',region:'north',quality:4,vibe:'עיר תחתית, ערב',bestTime:'ערב',why:'מסעדה אהובה בוואדי ניסנאס.',tip:'הזמנה מומלצת.',kosher:false},
  {id:-80867,lat:32.08,lng:34.78,name:'הטוסט של אריא',en:'Ari Toast Bar',type:'restaurant',city:'תל אביב',region:'center',quality:4,vibe:'טוסט, קליל',bestTime:'צהריים',why:'טוסטים גורמה. דייט קזואל.',tip:'תור בשעות שיא.'},
  {id:-80868,lat:32.07,lng:34.78,name:'התחתית',en:'HaTachtit Bar Restaurant',type:'restaurant',city:'תל אביב',region:'center',quality:4,vibe:'בistro, עיר',bestTime:'ערב',why:'מסעדה-בר אהובה באזור המרכז.',tip:'הזמנת מקום.',kosher:false},
  {id:-80869,lat:31.25,lng:34.79,name:'מסעדת מלגה',en:'Malga Beer Sheva',type:'restaurant',city:'באר שבע',region:'south',quality:4,vibe:'באר שבע, איכות',bestTime:'ערב',why:'מסעדה מובילה בבאר שבע.',tip:'חניה קלה.',kosher:false},
  {id:-80870,lat:32.17,lng:34.84,name:'מאפיית לחמא',en:'Lehamim Bakery',type:'bakery',city:'רעננה',region:'center',kosher:true,kosherNote:'כשר חלבי - רשת מאפיות',quality:5,vibe:'מאפים, איכות',bestTime:'בוקר',why:'מאפים ברמה גבוהה. מושלם לבוקר זוגי.',tip:'להגיע מוקדם לקרואסונים.'},
];

food.forEach(p);

// FUN (IDs -81051+)
const fun = [
  {id:-81051,lat:32.093,lng:34.775,name:'יס פלאנט איילון',en:'Yes Planet Ayalon',type:'cinema',city:'רמת גן',region:'center',indoor:true,rainy:true,website:'https://www.planetcinema.co.il',quality:5,vibe:'קולנוע, IMAX',bestTime:'ערב',why:'מתחם קולנוע מודרני עם IMAX ו-4DX.',tip:'הזמנה באפליקציה.'},
  {id:-81052,lat:31.78,lng:34.79,name:'יס פלאנט ירושלים',en:'Yes Planet Jerusalem',type:'cinema',city:'ירושלים',region:'jerusalem',indoor:true,website:'https://www.planetcinema.co.il',quality:5,vibe:'קולנוע, עיר',bestTime:'ערב',why:'קולנוע גדול בירושלים. חלופה לסינמטק.',tip:'חניה בקניון.'},
  {id:-81053,lat:32.81,lng:34.96,name:'יס פלאנט חיפה',en:'Yes Planet Haifa',type:'cinema',city:'חיפה',region:'north',indoor:true,website:'https://www.planetcinema.co.il',quality:4,vibe:'קולנוע, צפון',bestTime:'ערב',why:'קולנוע מרכזי בחיפה.',tip:'לשלב עם מדעטק.'},
  {id:-81054,lat:31.97,lng:34.79,name:'יס פלאנט ראשל"צ',en:'Yes Planet Rishon',type:'cinema',city:'ראשון לציון',region:'center',indoor:true,website:'https://www.planetcinema.co.il',quality:5,vibe:'הכי גדול בארץ',bestTime:'ערב',why:'הקומפלקס הגדול בישראל.',tip:'VIP שווה לדייט.'},
  {id:-81055,lat:32.08,lng:34.78,name:'קולנוע לב דיזנגוף',en:'Lev Cinema Dizengoff',type:'cinema',city:'תל אביב',region:'center',indoor:true,website:'https://www.lev.co.il',quality:4,vibe:'אינדי, תרבות',bestTime:'ערב',why:'קולנוע איכותי לסרטים מיוחדים.',tip:'לבדוק פסטיבלים.'},
  {id:-81056,lat:32.07,lng:34.77,name:'קולנוע סינמטק ת"א',en:'Cinematheque Tel Aviv',type:'cinema',city:'תל אביב',region:'center',indoor:true,website:'https://www.cinema.co.il',quality:5,vibe:'אמנות, נוף נמל',bestTime:'ערב',why:'סרטים איכותיים עם נוף לנמל.',tip:'מסעדה במקום.'},
  {id:-81057,lat:32.07,lng:34.77,name:'רב חן דיזנגוף',en:'Rav Chen Dizengoff',type:'cinema',city:'תל אביב',region:'center',indoor:true,quality:4,vibe:'מסחרי, נוח',bestTime:'ערב',why:'קולנוע מרכזי נוח.',tip:'הנחות ימי שלישי.'},
  {id:-81058,lat:32.09,lng:34.77,name:'קניון דיזנגוף סנטר',en:'Dizengoff Center',type:'shop',city:'תל אביב',region:'center',indoor:true,rainy:true,quality:4,vibe:'קניון, עיר',bestTime:'כל היום',why:'קניון אייקוני בתל אביב.',tip:'חניה בתשלום.'},
  {id:-81059,lat:32.074,lng:34.79,name:'קניון עזריאלי',en:'Azrieli Center',type:'shop',city:'תל אביב',region:'center',indoor:true,quality:5,vibe:'מגדלים, נוף',bestTime:'אחר צהריים',why:'מגדלי עזריאלי עם תצפית וקניות.',tip:'תצפית במגדל עגול.'},
  {id:-81060,lat:31.75,lng:35.22,name:'קניון מלחה',en:'Malha Mall Jerusalem',type:'shop',city:'ירושלים',region:'jerusalem',indoor:true,quality:4,vibe:'קניון, ירושלים',bestTime:'ערב',why:'הקניון הגדול בירושלים.',tip:'קולנוע בתוך.'},
  {id:-81061,lat:32.99,lng:35.09,name:'קניון גrand קניון חיפה',en:'Grand Canyon Haifa',type:'shop',city:'חיפה',region:'north',indoor:true,quality:4,vibe:'קניון ענק',bestTime:'כל היום',why:'אחד הקניונים הגדולים בצפון.',tip:'חניה רבה.'},
  {id:-81062,lat:32.01,lng:34.75,name:'קניון חולון',en:'Holon Design Mall Area',type:'shop',city:'חולון',region:'center',indoor:true,quality:3,vibe:'קניון, משפחתי',bestTime:'אחר צהריים',why:'אזור קניות ממוזג בחולון.',tip:'ליד מוזיאון העיצוב.'},
  {id:-81063,lat:32.28,lng:34.86,name:'קניון נתניה',en:'Ir Yamim Mall Netanya',type:'shop',city:'נתניה',region:'center',indoor:true,quality:4,vibe:'ים, קניון',bestTime:'ערב',why:'קניון ליד הים בנתניה.',tip:'שילוב עם טיילת.'},
  {id:-81064,lat:32.08,lng:34.8,name:'באולינג גינה',en:'Gina Bowling Tel Aviv',type:'sports',city:'תל אביב',region:'center',indoor:true,rainy:true,quality:4,vibe:'באולינג, כיף',bestTime:'ערב',why:'דייט פעיל ומשחקי.',tip:'הזמנה מראש בסופ"ש.'},
  {id:-81065,lat:31.97,lng:34.8,name:'סופרבול ראשל"צ',en:'Super Bowl Rishon',type:'sports',city:'ראשון לציון',region:'center',indoor:true,quality:4,vibe:'באולינג, רשת',bestTime:'ערב',why:'באולינג אמין ברשת מוכרת.',tip:'מבצעי זוגות.'},
  {id:-81066,lat:32.01,lng:34.78,name:'אייס פיקס חולון',en:'Ice Peaks Holon',type:'sports',city:'חולון',region:'center',indoor:true,rainy:true,quality:4,vibe:'החלקה, קור',bestTime:'אחר צהריים',why:'החלקה על הקרח. חוויה זוגית מצחיקה.',tip:'גרביים דקים.'},
  {id:-81067,lat:32.08,lng:34.78,name:'אייס פיקס ת"א',en:'Ice Peaks Tel Aviv',type:'sports',city:'תל אביב',region:'center',indoor:true,quality:4,vibe:'קרח, עיר',bestTime:'ערב',why:'החלקה על קרח במרכז.',tip:'שיעור למתחילים.'},
  {id:-81068,lat:29.55,lng:34.95,name:'אייס פיקס אילת',en:'Ice Peaks Eilat',type:'sports',city:'אילת',region:'south',indoor:true,quality:4,vibe:'ממוזג, אילת',bestTime:'צהריים חם',why:'בריחה מהחום להחלקה.',tip:'כרטיס משפחתי.'},
  {id:-81069,lat:32.08,lng:34.78,name:'אסקייפ רום ת"א',en:'Escape Room TLV',type:'sports',city:'תל אביב',region:'center',indoor:true,rainy:true,quality:4,vibe:'חדר בריחה',bestTime:'ערב',why:'חדר בריחה לשיתוף פעולה זוגי.',tip:'לבחור רמה מתאימה.'},
  {id:-81070,lat:32.07,lng:34.78,name:'מיטנה תל אביב',en:'Mitna Trampoline TLV',type:'sports',city:'תל אביב',region:'center',indoor:true,quality:3,vibe:'טרמפולינות',bestTime:'בוקר',why:'דייט פעיל ומצחיק.',tip:'גרביים נדרשים.'},
];

fun.forEach(p);

// Split catalog by target file
const byFile = {
  'expansion-north.ts': catalog.filter(v => v.region === 'north' && v.id <= -80050),
  'expansion-center.ts': catalog.filter(v => v.region === 'center'),
  'expansion-jerusalem.ts': catalog.filter(v => v.region === 'jerusalem'),
  'expansion-south.ts': catalog.filter(v => v.region === 'south'),
  'expansion-shomron.ts': catalog.filter(v => v.region === 'shomron'),
  'expansion-food.ts': catalog.filter(v => v.id >= -80950),
  'expansion-fun.ts': catalog.filter(v => v.id >= -81050),
};

// Merge north with existing expansion-north content - read and append new only
for (const [file, venues] of Object.entries(byFile)) {
  if (venues.length === 0) {
    if (!fs.existsSync(path.join(outDir, file))) {
      writeExpansion(file, []);
    }
    continue;
  }
  const fullPath = path.join(outDir, file);
  if (file === 'expansion-north.ts' && fs.existsSync(fullPath)) {
    // append batch2 to existing
    const existing = fs.readFileSync(fullPath, 'utf8');
    const newBlocks = venues.map(toVenueBlock).join('\n');
    const updated = existing.replace(/\];\s*$/, newBlocks + '\n];\n');
    fs.writeFileSync(fullPath, updated);
    console.log(`${file}: appended ${venues.length}`);
  } else {
    writeExpansion(file, venues);
  }
}

console.log('Total catalog:', catalog.length);
