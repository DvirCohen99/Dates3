/** Geocode venue names via Nominatim. Usage: node scripts/geocode.mjs "Montfort Castle Israel" */
const q = process.argv.slice(2).join(' ');
if (!q) {
  console.error('Usage: node scripts/geocode.mjs "query"');
  process.exit(1);
}
const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=il`;
const res = await fetch(url, {
  headers: { 'User-Agent': 'dates2-app/1.0 (curated-venues)' },
});
const data = await res.json();
if (!data[0]) {
  console.log('NOT_FOUND');
  process.exit(2);
}
console.log(`${data[0].lat},${data[0].lon}`);
