/**
 * Birth chart (kundli) and Ashtakoota matching (kundli milan), worked out on our own server with `astronomy-engine`.
 * Vedic: sidereal (Lahiri), whole-sign houses, mean Rahu/Ketu, Vimshottari dasha. Birth times are read as India time.
 */
import * as Astronomy from 'astronomy-engine';
import { SIGNS, ayanamsa } from './jyotish.js';

const norm = (d) => ((d % 360) + 360) % 360;
const RAD = Math.PI / 180;

export const NAKSHATRAS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
export const SIGN_HI = ['Mesh', 'Vrishabh', 'Mithun', 'Kark', 'Simha', 'Kanya', 'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbh', 'Meen'];
export const SIGN_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];

const BODIES = [['Sun', Astronomy.Body.Sun], ['Moon', Astronomy.Body.Moon], ['Mars', Astronomy.Body.Mars], ['Mercury', Astronomy.Body.Mercury], ['Jupiter', Astronomy.Body.Jupiter], ['Venus', Astronomy.Body.Venus], ['Saturn', Astronomy.Body.Saturn]];

/** Tropical (true equinox of date) ecliptic longitude of a planet as seen from the Earth. */
const tropicalLon = (name, body, date) => {
  if (name === 'Sun') return Astronomy.SunPosition(date).elon;
  if (name === 'Moon') return Astronomy.EclipticGeoMoon(date).lon;
  return Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon;
};

const meanNode = (date) => {
  const T = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86_400_000);
  return norm(125.04452 - 1934.136261 * T);
};

/** Rising sign longitude (tropical) for a place and moment. */
export const ascendant = (date, lat, lon) => {
  const T = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86_400_000);
  const eps = (23.4392911 - 0.0130042 * T) * RAD;
  const ramc = norm(Astronomy.SiderealTime(date) * 15 + lon) * RAD;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat * RAD) * Math.sin(eps))) / RAD;
  return norm(asc);
};

export const parseBirth = (dob, time, future = false) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dob || ''))) return null;
  const t = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || '')) ? time : null;
  const born = new Date(`${dob}T${t || '12:00'}:00+05:30`);
  // "31 February" would silently roll over into March
  if (Number.isNaN(born.getTime()) || !new Date(`${dob}T00:00:00Z`).toISOString().startsWith(dob) || born.getUTCFullYear() < 1900 || (!future && born > new Date())) return null;
  return { born, timeKnown: Boolean(t) };
};

export const DASHA = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
const YEAR_MS = 365.25 * 86_400_000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Vimshottari mahadashas (with antardashas for the one running now) from the Moon's longitude. */
const dashas = (moonLon, born, now = new Date()) => {
  const span = 360 / 27;
  const n = Math.floor(moonLon / span);
  const left = 1 - (moonLon % span) / span;
  let start = born.getTime();
  const list = [];
  for (let i = 0; i < 9 + 1; i++) {
    const [lord, yrs] = DASHA[(n + i) % 9 ? (n + i) % 9 : 0];
    const years = i === 0 ? yrs * left : yrs;
    const begin = i === 0 ? start - (yrs - years) * YEAR_MS : start;
    const end = start + years * YEAR_MS;
    list.push({ lord, years: yrs, from: iso(begin), to: iso(end), _b: begin, _e: end });
    start = end;
    if (list.length === 9) break;
  }
  const t = now.getTime();
  const cur = list.find((d) => t >= d._b && t < d._e) || null;
  let antar = [];
  if (cur) {
    const startIdx = DASHA.findIndex(([l]) => l === cur.lord);
    let at = cur._b;
    antar = Array.from({ length: 9 }, (_, i) => {
      const [lord, yrs] = DASHA[(startIdx + i) % 9];
      const len = (cur.years * yrs / 120) * YEAR_MS;
      const row = { lord, from: iso(at), to: iso(at + len), current: t >= at && t < at + len };
      at += len;
      return row;
    });
  }
  return { list: list.map(({ _b, _e, ...d }) => ({ ...d, current: cur ? d.lord === cur.lord && d.from === iso(cur._b) : false })), antar };
};

const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];

export function buildKundli({ dob, time, place, future = false }) {
  const b = parseBirth(dob, time, future);
  if (!b) return null;
  const { born } = b;
  if (place && place.lon === undefined) place = { ...place, lon: place.lng };
  const ay = ayanamsa(born);
  const sid = (trop) => norm(trop - ay);
  const hasPlace = place && Number.isFinite(place.lat);
  // the Lagna moves a sign every two hours: without the birth time it would only be a guess
  const ascLon = hasPlace && b.timeKnown ? sid(ascendant(born, place.lat, place.lon)) : null;
  const lagna = ascLon == null ? null : Math.floor(ascLon / 30);

  const grahas = BODIES.map(([name, body]) => {
    const lon = sid(tropicalLon(name, body, born));
    let retro = false;
    if (!['Sun', 'Moon'].includes(name)) {
      const next = sid(tropicalLon(name, body, new Date(born.getTime() + 86_400_000)));
      retro = ((next - lon + 540) % 360) - 180 < 0;
    }
    return { name, lon, retro };
  });
  const rahu = sid(meanNode(born));
  grahas.push({ name: 'Rahu', lon: rahu, retro: true }, { name: 'Ketu', lon: norm(rahu + 180), retro: true });

  const planets = grahas.map((g) => {
    const sign = Math.floor(g.lon / 30);
    const nak = Math.floor(g.lon / (360 / 27));
    return {
      name: g.name, retro: g.retro, longitude: +g.lon.toFixed(4), degree: +(g.lon % 30).toFixed(2),
      sign: SIGNS[sign], signHi: SIGN_HI[sign], signNo: sign + 1, nakshatra: NAKSHATRAS[nak], pada: Math.floor((g.lon % (360 / 27)) / (360 / 108)) + 1,
      house: lagna == null ? null : ((sign - lagna + 12) % 12) + 1,
    };
  });
  const moon = planets.find((p) => p.name === 'Moon');
  const mars = planets.find((p) => p.name === 'Mars');
  const moonIdx = moon.signNo - 1;

  const houses = lagna == null ? null : Array.from({ length: 12 }, (_, i) => {
    const s = (lagna + i) % 12;
    return { house: i + 1, sign: SIGNS[s], signHi: SIGN_HI[s], signNo: s + 1, lord: SIGN_LORD[s], planets: planets.filter((p) => p.signNo === s + 1).map((p) => p.name) };
  });
  const signsChart = Array.from({ length: 12 }, (_, s) => ({ signNo: s + 1, planets: planets.filter((p) => p.signNo === s + 1).map((p) => p.name) }));

  const manglikLagna = lagna != null && MANGLIK_HOUSES.includes(mars.house);
  const manglikMoon = MANGLIK_HOUSES.includes(((mars.signNo - 1 - moonIdx + 12) % 12) + 1);
  const dasha = dashas(grahas[1].lon, born);

  return {
    birth: { dob, time: b.timeKnown ? time : null, timeKnown: b.timeKnown, place: hasPlace ? place.name : null },
    ayanamsa: +ay.toFixed(3),
    lagna: lagna == null ? null : { sign: SIGNS[lagna], signHi: SIGN_HI[lagna], signNo: lagna + 1, degree: +(ascLon % 30).toFixed(2), lord: SIGN_LORD[lagna] },
    moonSign: { sign: moon.sign, signHi: moon.signHi, lord: SIGN_LORD[moonIdx] },
    sunSign: planets[0].sign,
    nakshatra: { name: moon.nakshatra, pada: moon.pada, lord: DASHA[Math.floor(moon.longitude / (360 / 27)) % 9][0] },
    planets, houses, signsChart,
    manglik: { lagna: manglikLagna, moon: manglikMoon, isManglik: manglikLagna },
    dasha,
    avakhada: avakhada({ planets, lagna, moonIdx, dasha, dob, ay }),
    lucky: lucky({ moonIdx, dob }),
    yogas: yogas({ planets, lagna, moonIdx }),
  };
}

// ---------- Ashtakoota (36 gunas) ----------
const VARNA = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]; // by moon sign: 4 Brahmin, 3 Kshatriya, 2 Vaishya, 1 Shudra
const VARNA_NAME = { 4: 'Brahmin', 3: 'Kshatriya', 2: 'Vaishya', 1: 'Shudra' };
const VASHYA_NAME = ['Chatushpad', 'Manav', 'Jalchar', 'Vanchar', 'Keet'];
const VASHYA_TABLE = [[2, 1, 1, 0.5, 1], [1, 2, 1.5, 0.5, 1], [1, 1.5, 2, 1, 1], [0.5, 0.5, 1, 2, 0], [1, 1, 1, 0, 2]];
const vashyaOf = (lon) => {
  const s = Math.floor(lon / 30), inSign = lon % 30;
  if ([0, 1].includes(s)) return 0;
  if ([2, 5, 6, 10].includes(s)) return 1;
  if ([3, 11].includes(s)) return 2;
  if (s === 4) return 3;
  if (s === 7) return 4;
  if (s === 8) return inSign < 15 ? 1 : 0;
  return inSign < 15 ? 0 : 2; // Capricorn
};
const YONI = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'];
const YONI_OF = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
const YONI_TABLE = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2], [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];
const FRIEND = {
  Sun: { f: ['Moon', 'Mars', 'Jupiter'], e: ['Venus', 'Saturn'] }, Moon: { f: ['Sun', 'Mercury'], e: [] }, Mars: { f: ['Sun', 'Moon', 'Jupiter'], e: ['Mercury'] },
  Mercury: { f: ['Sun', 'Venus'], e: ['Moon'] }, Jupiter: { f: ['Sun', 'Moon', 'Mars'], e: ['Mercury', 'Venus'] }, Venus: { f: ['Mercury', 'Saturn'], e: ['Sun', 'Moon'] },
  Saturn: { f: ['Mercury', 'Venus'], e: ['Sun', 'Moon', 'Mars'] },
};
const rel = (a, b) => (FRIEND[a].f.includes(b) ? 2 : FRIEND[a].e.includes(b) ? 0 : 1);
const maitri = (la, lb) => {
  if (la === lb) return 5;
  const [x, y] = [rel(la, lb), rel(lb, la)].sort((p, q) => q - p);
  return { '2,2': 5, '2,1': 4, '1,1': 3, '2,0': 1, '1,0': 0.5, '0,0': 0 }[`${x},${y}`];
};
const GANA = ['Deva', 'Manushya', 'Rakshasa'];
const GANA_OF = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
const GANA_TABLE = [[6, 6, 1], [5, 6, 0], [0, 0, 6]]; // [boy][girl]
const NADI = ['Adi', 'Madhya', 'Antya'];
const nadiOf = (n) => [0, 1, 2, 2, 1, 0][n % 6];

const moonPoint = (p) => {
  const b = parseBirth(p.dob, p.time);
  if (!b) return null;
  const lon = norm(tropicalLon('Moon', null, b.born) - ayanamsa(b.born));
  const nak = Math.floor(lon / (360 / 27));
  return { lon, sign: Math.floor(lon / 30), nak, timeKnown: b.timeKnown, born: b.born };
};

export function matchKundli(boy, girl) {
  const g = moonPoint(boy), b = moonPoint(girl);
  if (!g || !b) return null;
  const row = (key, name, max, got, boyV, girlV, meaning) => ({ key, name, max, got, boy: boyV, girl: girlV, meaning });

  const gv = VARNA[g.sign], bv = VARNA[b.sign];
  const gvh = vashyaOf(g.lon), bvh = vashyaOf(b.lon);
  const dist = (from, to) => ((to - from + 27) % 27) + 1;
  const tara = (from, to) => ![3, 5, 7].includes(dist(from, to) % 9);
  const taraScore = (tara(b.nak, g.nak) ? 1.5 : 0) + (tara(g.nak, b.nak) ? 1.5 : 0);
  const gy = YONI_OF[g.nak], by = YONI_OF[b.nak];
  const gl = SIGN_LORD[g.sign], bl = SIGN_LORD[b.sign];
  const bh = ((g.sign - b.sign + 12) % 12) + 1;
  const bhBad = [2, 12, 5, 9, 6, 8].includes(bh);
  const gn = nadiOf(g.nak), bn = nadiOf(b.nak);

  const kootas = [
    row('varna', 'Varna', 1, gv >= bv ? 1 : 0, VARNA_NAME[gv], VARNA_NAME[bv], 'Temperament and ego compatibility'),
    row('vashya', 'Vashya', 2, VASHYA_TABLE[gvh][bvh], VASHYA_NAME[gvh], VASHYA_NAME[bvh], 'Mutual influence and control'),
    row('tara', 'Tara', 3, taraScore, NAKSHATRAS[g.nak], NAKSHATRAS[b.nak], 'Destiny and health'),
    row('yoni', 'Yoni', 4, YONI_TABLE[gy][by], YONI[gy], YONI[by], 'Physical and natural compatibility'),
    row('maitri', 'Graha Maitri', 5, maitri(gl, bl), gl, bl, 'Mental affinity, love and friendship'),
    row('gana', 'Gana', 6, GANA_TABLE[GANA_OF[g.nak]][GANA_OF[b.nak]], GANA[GANA_OF[g.nak]], GANA[GANA_OF[b.nak]], 'Nature and behaviour'),
    row('bhakoot', 'Bhakoot', 7, bhBad ? 0 : 7, SIGNS[g.sign], SIGNS[b.sign], 'Family, prosperity and well-being'),
    row('nadi', 'Nadi', 8, gn === bn ? 0 : 8, NADI[gn], NADI[bn], 'Health and progeny'),
  ];
  const total = kootas.reduce((s, k) => s + k.got, 0);
  const mk = (p) => buildKundli({ dob: p.dob, time: p.time, place: null }).manglik;
  const manglik = { boy: mk(boy).moon, girl: mk(girl).moon };
  const verdict = total >= 33 ? 'Excellent' : total >= 25 ? 'Very good' : total >= 18 ? 'Average' : 'Low';
  const notes = [];
  if (gn === bn) notes.push('Nadi Dosha: both partners share the same Nadi. Consult an experienced astrologer before taking a decision.');
  if (bhBad) notes.push('Bhakoot Dosha: the Moon signs of the two charts are not well matched.');
  if (manglik.boy !== manglik.girl) notes.push('Only one chart has Mangal Dosha. Ask an astrologer about remedies.');
  if (!g.timeKnown || !b.timeKnown) notes.push('Birth time was not given, so the Moon nakshatra may be slightly off. Add the exact time for a more accurate result.');
  return {
    total: +total.toFixed(1), max: 36, verdict, kootas, notes,
    boy: { moonSign: SIGNS[g.sign], nakshatra: NAKSHATRAS[g.nak] }, girl: { moonSign: SIGNS[b.sign], nakshatra: NAKSHATRAS[b.nak] },
    manglik,
  };
}

// ---------- plain reading (used when the AI is off or fails) ----------
export const LAGNA_TXT = ['You are courageous, direct and a natural leader.', 'You are calm, dependable and value comfort and stability.', 'You are intelligent, communicative and curious.', 'You are sensitive, caring and closely attached to family.', 'You are confident, generous and born to lead.', 'You are analytical, hardworking and well organised.', 'You are balanced, diplomatic and value relationships.', 'You are intense, determined and private by nature.', 'You are optimistic, philosophical and love to travel and learn.', 'You are disciplined, ambitious and stay focused on your goals.', 'You are original, humanitarian and independent in thought.', 'You are compassionate, imaginative and spiritually inclined.'];
export const DASHA_TXT = { Sun: 'A period of recognition, authority and confidence. Pay attention to your father and to government-related matters.', Moon: 'Home, mother and emotional well-being take centre stage. Keep your emotions balanced.', Mars: 'A period of energy and courage. Keep anger in check and think carefully before property decisions.', Rahu: 'Rapid change and new opportunities. Avoid risks taken without proper checking.', Jupiter: 'Generally favourable for knowledge, marriage, children and wealth.', Saturn: 'Hard work and patience are rewarded. Move ahead with discipline and responsibility.', Mercury: 'Good for business, studies and communication. Keep your accounts clear.', Ketu: 'A turn towards introspection and spirituality. A time to detach from distractions.', Venus: 'Favourable for love, comfort and the arts. Watch your spending.' };

export function plainReading(k) {
  const cur = k.dasha.list.find((d) => d.current);
  const parts = [];
  if (k.lagna) parts.push(`**Ascendant (Lagna): ${k.lagna.sign}**\n${LAGNA_TXT[k.lagna.signNo - 1]}`);
  parts.push(`**Moon sign: ${k.moonSign.sign}, Nakshatra: ${k.nakshatra.name} (pada ${k.nakshatra.pada})**\nYour mind and emotions follow the nature of ${k.moonSign.sign}.`);
  if (cur) parts.push(`**Current Mahadasha: ${cur.lord} (${cur.from} to ${cur.to})**\n${DASHA_TXT[cur.lord]}`);
  parts.push(k.manglik.isManglik ? '**Mangal Dosha**\nMangal Dosha is present from the Lagna. It is wise to have a marriage match checked by an astrologer.' : '**Mangal Dosha**\nNo Mangal Dosha from the Lagna.');
  if (!k.birth.timeKnown) parts.push('Birth time was not given, so the Lagna and houses are not reliable.');
  return parts.join('\n\n');
}

// ---------- Avakhada and lucky points ----------
/** The same 108 sounds in Devanagari, in the same order, for the Hindi screens. */
export const NAME_LETTERS_HI = [
  ['चू', 'चे', 'चो', 'ला'], ['ली', 'लू', 'ले', 'लो'], ['अ', 'ई', 'उ', 'ए'], ['ओ', 'वा', 'वी', 'वू'], ['वे', 'वो', 'का', 'की'], ['कू', 'घ', 'ङ', 'छ'],
  ['के', 'को', 'हा', 'ही'], ['हू', 'हे', 'हो', 'डा'], ['डी', 'डू', 'डे', 'डो'], ['मा', 'मी', 'मू', 'मे'], ['मो', 'टा', 'टी', 'टू'], ['टे', 'टो', 'पा', 'पी'],
  ['पू', 'ष', 'ण', 'ठ'], ['पे', 'पो', 'रा', 'री'], ['रू', 'रे', 'रो', 'ता'], ['ती', 'तू', 'ते', 'तो'], ['ना', 'नी', 'नू', 'ने'], ['नो', 'या', 'यी', 'यू'],
  ['ये', 'यो', 'भा', 'भी'], ['भू', 'धा', 'फा', 'ढा'], ['भे', 'भो', 'जा', 'जी'], ['खी', 'खू', 'खे', 'खो'], ['गा', 'गी', 'गू', 'गे'], ['गो', 'सा', 'सी', 'सू'],
  ['से', 'सो', 'दा', 'दी'], ['दू', 'थ', 'झ', 'ञ'], ['दे', 'दो', 'चा', 'ची'],
];
/** The first sound of the name for each nakshatra pada (27 x 4). */
export const NAME_LETTERS = [
  ['Chu', 'Che', 'Cho', 'La'], ['Li', 'Lu', 'Le', 'Lo'], ['A', 'I', 'U', 'E'], ['O', 'Va', 'Vi', 'Vu'], ['Ve', 'Vo', 'Ka', 'Ki'], ['Ku', 'Gha', 'Ng', 'Chha'],
  ['Ke', 'Ko', 'Ha', 'Hi'], ['Hu', 'He', 'Ho', 'Da'], ['Di', 'Du', 'De', 'Do'], ['Ma', 'Mi', 'Mu', 'Me'], ['Mo', 'Ta', 'Ti', 'Tu'], ['Te', 'To', 'Pa', 'Pi'],
  ['Pu', 'Sha', 'Na', 'Tha'], ['Pe', 'Po', 'Ra', 'Ri'], ['Ru', 'Re', 'Ro', 'Ta'], ['Ti', 'Tu', 'Te', 'To'], ['Na', 'Ni', 'Nu', 'Ne'], ['No', 'Ya', 'Yi', 'Yu'],
  ['Ye', 'Yo', 'Bha', 'Bhi'], ['Bhu', 'Dha', 'Pha', 'Dha'], ['Bhe', 'Bho', 'Ja', 'Ji'], ['Khi', 'Khu', 'Khe', 'Kho'], ['Ga', 'Gi', 'Gu', 'Ge'], ['Go', 'Sa', 'Si', 'Su'],
  ['Se', 'So', 'Da', 'Di'], ['Du', 'Tha', 'Jha', 'Na'], ['De', 'Do', 'Cha', 'Chi'],
];
const TATVA = ['Agni (fire)', 'Prithvi (earth)', 'Vayu (air)', 'Jal (water)'];
const PAYA = ['Swarna (gold)', 'Rajat (silver)', 'Tamra (copper)', 'Loha (iron)'];
export const PLANET_NUM = { Sun: 1, Moon: 2, Jupiter: 3, Rahu: 4, Mercury: 5, Venus: 6, Ketu: 7, Saturn: 8, Mars: 9 };
export const PLANET_DAY = { Sun: 'Sunday', Moon: 'Monday', Mars: 'Tuesday', Mercury: 'Wednesday', Jupiter: 'Thursday', Venus: 'Friday', Saturn: 'Saturday' };
export const PLANET_GEM = { Sun: ['Ruby (Manik)', 'Gold'], Moon: ['Pearl (Moti)', 'Silver'], Mars: ['Red Coral (Moonga)', 'Copper'], Mercury: ['Emerald (Panna)', 'Bronze'], Jupiter: ['Yellow Sapphire (Pukhraj)', 'Gold'], Venus: ['Diamond (Heera)', 'Silver or platinum'], Saturn: ['Blue Sapphire (Neelam)', 'Iron'] };

/** Julian day number of a calendar date (Gregorian, at noon), e.g. 1998-03-28 -> 2450901. */
const julianDay = (dob) => {
  const [Y, M, D] = String(dob).split('-').map(Number);
  const a = Math.floor((14 - M) / 12);
  const y = Y + 4800 - a;
  const m = M + 12 * a - 3;
  return D + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
};

/** The dasha the person is born in and how much of it was left at birth, as "Mercury 11 Years 11 Months 12 Days". */
const dashaBhogya = (moonLon) => {
  const span = 360 / 27;
  const [lord, yrs] = DASHA[Math.floor(moonLon / span) % 9];
  const left = yrs * (1 - (moonLon % span) / span);
  const years = Math.floor(left);
  const months = Math.floor((left - years) * 12);
  const days = Math.floor(((left - years) * 12 - months) * 30);
  return `${lord} ${years} Years ${months} Months ${days} Days`;
};

function avakhada({ planets, lagna, moonIdx, dasha, dob, ay }) {
  const moon = planets[1];
  const sun = planets[0];
  const nak = Math.floor(moon.longitude / (360 / 27));
  const pada = Math.floor((moon.longitude % (360 / 27)) / (360 / 108));
  const cur = dasha.list.find((d) => d.current);
  const moonHouse = lagna == null ? null : ((moonIdx - lagna + 12) % 12) + 1;
  const paya = moonHouse == null ? '' : PAYA[[0, 1, 2, 3, 1, 0, 2, 3, 1, 2, 0, 3][moonHouse - 1]];
  // same order as the Avakhada screen of the apps people compare us with; the extra rows (Tatva, name letter, running dasha) sit beside it
  return [
    ...(paya ? [['Paya', paya]] : []), ['Varna', VARNA_NAME[VARNA[moonIdx]]], ['Yoni', YONI[YONI_OF[nak]]], ['Gana', GANA[GANA_OF[nak]]],
    ['Vashya', VASHYA_NAME[vashyaOf(moon.longitude)]], ['Nadi', NADI[nadiOf(nak)]], ['Tatva', TATVA[[0, 1, 2, 3][moonIdx % 4]]],
    ['Dasha Bhogya', dashaBhogya(moon.longitude)],
    ...(lagna == null ? [] : [['Ascendant (Lagna)', SIGNS[lagna]], ['Lagna lord', SIGN_LORD[lagna]]]),
    ['Moon sign (Rashi)', SIGNS[moonIdx]], ['Rashi lord', SIGN_LORD[moonIdx]],
    ['Nakshatra', `${NAKSHATRAS[nak]} (pada ${pada + 1})`], ['Nakshatra lord', DASHA[nak % 9][0]], ['Name letter', NAME_LETTERS[nak][pada], NAME_LETTERS_HI[nak][pada]],
    ['Julian day', String(julianDay(dob))],
    ['Sun sign (Hindu)', SIGNS[Math.floor(sun.longitude / 30)]], ['Sun sign (Western)', SIGNS[Math.floor(norm(sun.longitude + ay) / 30)]],
    ...(cur ? [['Running Mahadasha', `${cur.lord} (${cur.from} to ${cur.to})`]] : []),
  ].map(([label, value, hi]) => ({ label, value, ...(hi ? { hi } : {}) }));
}

// ---------- Yogas and doshas ----------
const DEBILITATED = { Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0 }; // sign index
const EXALTED = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const DUAL_SIGNS = [2, 5, 8, 11];
const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

/**
 * The yogas and doshas of the chart, by the usual Parashari rules (indicative, not a judgement): one row each with
 * "Present" (and what forms it) or "Absent". Rules that need houses say so when the birth time or place is missing.
 */
function yogas({ planets, lagna, moonIdx, manglik }) {
  const at = Object.fromEntries(planets.map((p) => [p.name, p.signNo - 1]));
  const lonOf = Object.fromEntries(planets.map((p) => [p.name, p.longitude]));
  const has = lagna != null;
  const need = 'Needs birth time and place';
  const yes = (what) => `Present${what ? ` (${what})` : ''}`;
  const lordOfHouse = (h) => SIGN_LORD[(lagna + h - 1) % 12];
  const houseFrom = (from, planet) => ((at[planet] - from + 12) % 12) + 1;
  // two planets are linked when together, in each other's signs, or facing each other (7th aspect)
  const linked = (a, b) => a !== b && (at[a] === at[b] || (SIGN_LORD[at[a]] === b && SIGN_LORD[at[b]] === a) || (at[a] - at[b] + 12) % 12 === 6);
  const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => linked(a, b));
  const row = (label, value) => ({ label, value });

  // Mangal dosha: Mars in 1, 2, 4, 7, 8, 12 from the Lagna and / or from the Moon
  const mars = planets.find((p) => p.name === 'Mars');
  const fromMoon = MANGLIK_HOUSES.includes(houseFrom(moonIdx, 'Mars'));
  const fromLagna = has && MANGLIK_HOUSES.includes(mars.house);
  const mangal = fromLagna && fromMoon ? 'Present (strong)' : fromLagna || fromMoon ? 'Present (mild)' : 'Absent';

  // Kalsarp: the seven planets all on one side of the Rahu-Ketu line
  const side = SEVEN.map((p) => norm(lonOf[p] - lonOf.Rahu) < 180);
  const kalsarp = side.every(Boolean) || side.every((x) => !x);

  const nala = SEVEN.every((p) => DUAL_SIGNS.includes(at[p]));
  const cm = at.Moon === at.Mars;
  const ba = at.Sun === at.Mercury;
  const fromMoonHas = (offset) => ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].filter((p) => at[p] === (moonIdx + offset) % 12);
  const anapha = fromMoonHas(11).length > 0 && fromMoonHas(1).length === 0 ? fromMoonHas(11) : [];
  const voshi = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].filter((p) => at[p] === (at.Sun + 11) % 12);

  // Neecha-bhanga: a debilitated planet whose sign lord, or the planet exalted in that sign, stands in a kendra from the Lagna or the Moon
  const kendra = (from, p) => [1, 4, 7, 10].includes(houseFrom(from, p));
  const exaltedIn = (s) => Object.keys(EXALTED).find((p) => EXALTED[p] === s);
  const neecha = SEVEN.filter((p) => at[p] === DEBILITATED[p]).filter((p) => [SIGN_LORD[at[p]], exaltedIn(at[p])].some((c) => c !== p && ((has && kendra(lagna, c)) || kendra(moonIdx, c))));

  let parashari = [];
  let vimal = false;
  let dhana = [];
  if (has) {
    const kendraLords = [...new Set([1, 4, 7, 10].map(lordOfHouse))];
    const trikonaLords = [...new Set([1, 5, 9].map(lordOfHouse))];
    parashari = kendraLords.flatMap((a) => trikonaLords.filter((b) => linked(a, b)).map((b) => `${a} + ${b}`));
    vimal = [6, 8, 12].includes(houseFrom(lagna, lordOfHouse(12)));
    dhana = pairs([...new Set([2, 5, 9, 11].map(lordOfHouse))]).map(([a, b]) => `${a} + ${b}`);
  }

  return [
    row('Mangal Dosh vivechan', mangal),
    row('Kalsarp Dosh / Yog', kalsarp ? 'Present' : 'Absent'),
    row('Nala Yoga', nala ? yes('all planets in dual signs') : 'Absent'),
    row('Chandra-Mangal Yoga', cm ? yes(`Moon and Mars in ${SIGNS[at.Moon]}`) : 'Absent'),
    row('Budh-Aditya Yoga', ba ? yes(`Sun and Mercury in ${SIGNS[at.Sun]}`) : 'Absent'),
    row('Anapha Yoga', anapha.length ? yes(anapha.join(', ')) : 'Absent'),
    row('Neecha-Bhanga Raj Yoga', neecha.length ? yes(neecha.join(', ')) : 'Absent'),
    row('Parashari Raj Yoga', !has ? need : parashari.length ? yes(parashari[0]) : 'Absent'),
    row('Vimal Viparit Raj Yoga', !has ? need : vimal ? yes(`12th lord ${lordOfHouse(12)} in house ${houseFrom(lagna, lordOfHouse(12))}`) : 'Absent'),
    row('Voshi Yoga', voshi.length ? yes(voshi.join(', ')) : 'Absent'),
    row('Dhan Yoga', !has ? need : dhana.length ? yes(dhana[0]) : 'Absent'),
  ];
}

const digitSum = (n) => { let s = Math.abs(n); while (s > 9) s = String(s).split('').reduce((a, c) => a + Number(c), 0); return s; };

/** Favourable and unfavourable points from the Moon sign: its lord, the lord's friends and enemies. */
function lucky({ moonIdx, dob }) {
  const lord = SIGN_LORD[moonIdx];
  const friends = FRIEND[lord].f;
  const enemies = FRIEND[lord].e;
  const good = [lord, ...friends];
  const signsOf = (planets) => SIGNS.filter((_, i) => planets.includes(SIGN_LORD[i]));
  const d = Number(String(dob).split('-')[2]);
  const [gem, metal] = PLANET_GEM[lord];
  const lines = (arr) => arr.join(', ');
  const rows = (list) => list.map(([label, value]) => ({ label, value }));
  return {
    favourable: rows([
      ['Moolank (birth number)', String(digitSum(d || 0))], ['Bhagyank (destiny number)', String(digitSum(String(dob).replace(/-/g, '').split('').reduce((a, c) => a + Number(c), 0)))],
      ['Lucky numbers', lines(good.map((p) => PLANET_NUM[p]).sort())], ['Lucky days', lines(good.map((p) => PLANET_DAY[p]))], ['Lucky planets', lines(good)],
      ['Friendly signs', lines(signsOf(friends))], ['Lucky Lagna', lines([0, 4, 8].map((i) => SIGNS[(moonIdx + i) % 12]))], ['Lucky metal', metal], ['Lucky gemstone', gem],
    ]),
    unfavourable: rows([
      ['Numbers to avoid', enemies.length ? lines(enemies.map((p) => PLANET_NUM[p]).sort()) : 'None in particular'], ['Days to be careful', enemies.length ? lines(enemies.map((p) => PLANET_DAY[p])) : 'None in particular'],
      ['Planets to be careful with', enemies.length ? lines(enemies) : 'None in particular'], ['Signs to be careful with', enemies.length ? lines(signsOf(enemies)) : 'None in particular'],
    ]),
    note: `Worked out from the Moon sign ${SIGNS[moonIdx]} (lord ${lord}). Indicative only.`,
  };
}
