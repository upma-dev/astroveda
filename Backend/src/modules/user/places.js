/**
 * Birth place search while the user types. Google Places when GOOGLE_MAPS_API_KEY is set, otherwise the free
 * OpenStreetMap based Photon service. Only the typed place text is sent. Each place shown is remembered with its
 * position, so the kundli can use it later.
 */
import mongoose from 'mongoose';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';
import { findCity, CITY_LIST } from '../../utils/cities.js';

const Place = mongoose.model('Place', new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  name: String, state: String, lat: Number, lng: Number,
}));

const keyOf = (t) => String(t || '').trim().toLowerCase().replace(/\s+/g, ' ');
const label = (p) => [p.name, p.state].filter(Boolean).join(', ').slice(0, 120);
const found = new Map(); // recent searches, so typing the same letters again costs nothing

const fromGoogle = async (q, key) => {
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST', signal: AbortSignal.timeout(6000),
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location' },
    body: JSON.stringify({ textQuery: q, regionCode: 'IN', pageSize: 6 }),
  });
  if (!r.ok) throw new Error(`Google Places ${r.status}`);
  return ((await r.json()).places || []).map((p) => ({ name: p.displayName?.text, state: String(p.formattedAddress || '').split(',').slice(1, -1).join(',').replace(/\d{6}/, '').trim(), lat: p.location?.latitude, lng: p.location?.longitude }));
};
const fromPhoton = async (q) => {
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en&bbox=68,6,98,37`, { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'astro-app-place-search' } });
  if (!r.ok) throw new Error(`Photon ${r.status}`);
  return ((await r.json()).features || [])
    .filter((f) => f.properties.osm_key === 'place') // towns and villages, not shops or roads
    .map((f) => ({ name: f.properties.name, state: f.properties.state || f.properties.county || '', lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }));
};

export const searchPlaces = asyncHandler(async (req, res) => {
  const q = keyOf(req.query.q).slice(0, 60);
  if (q.length < 3) return sendResponse(res, 200, 'OK', []);
  if (found.has(q)) return sendResponse(res, 200, 'OK', found.get(q));
  let rows = [];
  try {
    const key = process.env.GOOGLE_MAPS_API_KEY;
    rows = key ? await fromGoogle(q, key).catch((e) => { console.error(e.message); return fromPhoton(q); }) : await fromPhoton(q);
  } catch (e) {
    console.error('place search failed:', e.message);
  }
  // our own city list always works, also when the outside service does not answer
  const own = CITY_LIST.filter((c) => c.name.toLowerCase().startsWith(q));
  const unique = new Map();
  for (const p of [...own, ...rows]) if (p.name && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !unique.has(keyOf(label(p)))) unique.set(keyOf(label(p)), p);
  const list = [...unique].slice(0, 6);
  if (list.length) await Place.bulkWrite(list.map(([key, p]) => ({ updateOne: { filter: { key }, update: { $set: { name: p.name, state: p.state || '', lat: p.lat, lng: p.lng } }, upsert: true } }))).catch(() => {});
  const out = list.map(([, p]) => ({ label: label(p) }));
  if (rows.length) { found.set(q, out); if (found.size > 500) found.delete(found.keys().next().value); }
  return sendResponse(res, 200, 'OK', out);
});

/** The position of a place text: from our city list, or one found by the search earlier. Null when unknown. */
export const resolvePlace = async (text) => {
  if (!String(text || '').trim()) return null;
  const city = findCity(text);
  if (city) return city;
  // searched places are stored with `lng`; the charts read `lon`, as in our own city list
  const p = await Place.findOne({ key: keyOf(text) }).select('name state lat lng -_id').lean();
  return p && { name: p.name, state: p.state, lat: p.lat, lon: p.lng };
};
