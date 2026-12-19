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
// many places share a name, so a suggestion also says which district (or tehsil) and state it is in
const plain = (t) => String(t || '').replace(/(\s+nagar)?\s+(tahsil|tehsil|taluka|taluk|district)$/i, '').trim();
const label = (p) => {
  const district = plain(p.district);
  return [p.name, district.toLowerCase() === String(p.name).toLowerCase() ? '' : district, p.state].filter(Boolean).join(', ').slice(0, 120);
};
const found = new Map(); // recent searches, so typing the same letters again costs nothing

const fromGoogle = async (q, key) => {
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST', signal: AbortSignal.timeout(6000),
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.displayName,places.addressComponents,places.location' },
    body: JSON.stringify({ textQuery: q, regionCode: 'IN', pageSize: 6 }),
  });
  if (!r.ok) throw new Error(`Google Places ${r.status}`);
  return ((await r.json()).places || []).map((p) => {
    // read by type: Google leaves "India" out of the written address, so counting its commas loses the state
    const part = (type) => p.addressComponents?.find((c) => c.types?.includes(type))?.longText || '';
    return { name: p.displayName?.text, district: part('administrative_area_level_3'), state: part('administrative_area_level_1'), lat: p.location?.latitude, lng: p.location?.longitude };
  });
};
const fromPhoton = async (q) => {
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en&bbox=68,6,98,37`, { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'astro-app-place-search' } });
  if (!r.ok) throw new Error(`Photon ${r.status}`);
  return ((await r.json()).features || [])
    .filter((f) => f.properties.osm_key === 'place' && f.properties.countrycode === 'IN') // Indian towns and villages, not shops or roads
    .map((f) => ({ name: f.properties.name, district: f.properties.county || '', state: f.properties.state || '', lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }));
};

/** Google (when there is a key) usually names just the best match; the free map adds the other places of that name. */
async function fromBoth(q, google, free, what) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  const failed = (e) => { console.error(`${what} failed:`, e.message); return []; };
  const [first, more] = await Promise.all([key ? google(q, key).catch(failed) : [], free(q).catch(failed)]);
  return [...first, ...more];
}

// ---------- delivery addresses: streets and areas too, with city and pincode ----------
const address = (line, city, pincode, state, lat, lng) => ({
  label: [...new Set([line, city, state, pincode].filter(Boolean))].join(', '), line, city, pincode, lat, lng,
});
const addressFromGoogle = async (q, key) => {
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST', signal: AbortSignal.timeout(6000),
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.displayName,places.addressComponents,places.location' },
    body: JSON.stringify({ textQuery: q, regionCode: 'IN', pageSize: 6 }),
  });
  if (!r.ok) throw new Error(`Google Places ${r.status}`);
  return ((await r.json()).places || []).map((p) => {
    const part = (type) => p.addressComponents?.find((c) => c.types?.includes(type))?.longText || '';
    const city = part('locality') || part('administrative_area_level_3');
    const line = [...new Set([p.displayName?.text, part('route'), part('sublocality')])].filter((x) => x && x !== city).join(', ');
    return address(line, city, part('postal_code'), part('administrative_area_level_1'), p.location?.latitude, p.location?.longitude);
  });
};
const addressFromPhoton = async (q) => {
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en&bbox=68,6,98,37`, { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'astro-app-place-search' } });
  if (!r.ok) throw new Error(`Photon ${r.status}`);
  return ((await r.json()).features || []).filter((f) => f.properties.countrycode === 'IN').map((f) => {
    const p = f.properties;
    const isTown = p.osm_key === 'place' && ['city', 'town', 'village'].includes(p.osm_value);
    const city = isTown ? p.name : p.city || p.county || p.district || '';
    const line = isTown ? '' : [...new Set([p.name, p.street, p.district])].filter((x) => x && x !== city).join(', ');
    return address(line, city, p.postcode || '', p.state || '', f.geometry.coordinates[1], f.geometry.coordinates[0]);
  });
};
const foundAddresses = new Map();
const searchAddresses = async (q) => {
  if (foundAddresses.has(q)) return foundAddresses.get(q);
  const rows = await fromBoth(q, addressFromGoogle, addressFromPhoton, 'address search');
  const list = [...new Map(rows.filter((p) => p.city || p.line).map((p) => [p.label, p])).values()].slice(0, 8);
  if (list.length) { foundAddresses.set(q, list); if (foundAddresses.size > 500) foundAddresses.delete(foundAddresses.keys().next().value); }
  return list;
};

export const searchPlaces = asyncHandler(async (req, res) => {
  const q = keyOf(req.query.q).slice(0, 60);
  if (q.length < 3) return sendResponse(res, 200, 'OK', []);
  if (req.query.kind === 'address') return sendResponse(res, 200, 'OK', await searchAddresses(q));
  if (found.has(q)) return sendResponse(res, 200, 'OK', found.get(q));
  const rows = await fromBoth(q, fromGoogle, fromPhoton, 'place search');
  // our own city list always works, also when the outside service does not answer
  const own = CITY_LIST.filter((c) => c.name.toLowerCase().startsWith(q));
  const unique = new Map();
  for (const p of [...own, ...rows]) if (p.name && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !unique.has(keyOf(label(p)))) unique.set(keyOf(label(p)), p);
  const list = [...unique].slice(0, 8);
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
