/**
 * The figures of the detailed Kundli report: avakhada, divisional charts, ashtakavarga, dashas, sade sati, friendship,
 * year chart and today's transits. All from buildKundli() and `astronomy-engine`; signs are 0 (Mesh) to 11 (Meen).
 */
import * as Astronomy from 'astronomy-engine';
import { ayanamsa } from './jyotish.js';
import { buildKundli } from './kundli.js';

const DAY = 86_400_000;
const YEAR = 365.25 * DAY;
const IST = 5.5 * 3_600_000;
const norm = (d) => ((d % 360) + 360) % 360;
const ist = (d) => new Date(d.getTime() + IST);
export const dmy = (d) => { const x = ist(new Date(d)); return `${String(x.getUTCDate()).padStart(2, '0')}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${x.getUTCFullYear()}`; };
const hm = (d) => ist(d).toISOString().slice(11, 16);

export const PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
export const SIGN_LORDS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];

const sidLon = (name, date) => {
  const trop = name === 'Sun' ? Astronomy.SunPosition(date).elon : name === 'Moon' ? Astronomy.EclipticGeoMoon(date).lon
    : Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body[name], date, true)).elon;
  return norm(trop - ayanamsa(date));
};

// ---------- panchang and avakhada ----------
const YOGAS = ['विष्कुम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान', 'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'इन्द्र', 'वैधृति'];
const MOVABLE_KARANA = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)'];
const TITHIS = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];
const WEEKDAYS = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];

export function panchang(born, place) {
  const moonSun = norm(Astronomy.MoonPhase(born));
  const t = Math.floor(moonSun / 12);
  const k = Math.floor(moonSun / 6);
  const out = {
    weekday: WEEKDAYS[ist(born).getUTCDay()],
    paksha: t < 15 ? 'शुक्ल' : 'कृष्ण',
    tithi: t === 14 ? 'पूर्णिमा' : t === 29 ? 'अमावस्या' : TITHIS[t % 15],
    yoga: YOGAS[Math.floor(norm(sidLon('Sun', born) + sidLon('Moon', born)) / (360 / 27)) % 27],
    karana: k === 0 ? 'किंस्तुघ्न' : k >= 57 ? ['शकुनि', 'चतुष्पद', 'नाग'][k - 57] : MOVABLE_KARANA[(k - 1) % 7],
  };
  if (place) {
    const at = new Astronomy.Observer(place.lat, place.lon ?? place.lng, 0);
    const start = new Date(Date.parse(`${ist(born).toISOString().slice(0, 10)}T00:00:00+05:30`));
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, at, 1, start, 1)?.date;
    const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, at, -1, start, 1)?.date;
    if (rise && set) { out.sunrise = hm(rise); out.sunset = hm(set); }
  }
  return out;
}

// ---------- divisional charts ----------
const odd = (s) => s % 2 === 0; // Mesh (0) is an odd sign
const mode = (s) => s % 3; // 0 movable, 1 fixed, 2 dual
export const VARGAS = [
  [1, 'लग्न (जीवन)'], [2, 'होरा (धन)'], [3, 'द्रेष्काण (भाई-बहन)'], [4, 'चतुर्थांश (भाग्य)'], [7, 'सप्तमांश (संतान)'], [9, 'नवमांश (जीवनसाथी)'],
  [10, 'दशमांश (व्यवसाय)'], [12, 'द्वादशांश (माता-पिता)'], [16, 'षोडशांश (वाहन)'], [20, 'विंशांश (धर्म)'], [24, 'चतुर्विंशांश (शिक्षा)'], [27, 'सप्तविंशांश (बल)'],
  [30, 'त्रिंशांश (कष्ट)'], [40, 'खवेदांश (शुभ फल)'], [45, 'अक्षवेदांश'], [60, 'षष्ट्यंश'],
];
export function vargaSign(lon, n) {
  const s = Math.floor(lon / 30), deg = lon % 30;
  const p = Math.floor(deg / (30 / n));
  const from = (x) => (x + p) % 12;
  switch (n) {
    case 1: return s;
    case 2: return (p === 0) === odd(s) ? 4 : 3;
    case 3: return (s + p * 4) % 12;
    case 4: return (s + p * 3) % 12;
    case 7: return from(odd(s) ? s : s + 6);
    case 9: return Math.floor(lon / (30 / 9)) % 12;
    case 10: return from(odd(s) ? s : s + 8);
    case 12: case 60: return from(s);
    case 16: return from([0, 4, 8][mode(s)]);
    case 20: return from([0, 8, 4][mode(s)]);
    case 24: return from(odd(s) ? 4 : 3);
    case 27: return from([0, 3, 6, 9][s % 4]);
    case 30: {
      const parts = odd(s) ? [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]] : [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]];
      return parts.find(([end]) => deg < end)[1];
    }
    case 40: return from(odd(s) ? 0 : 6);
    default: return from([0, 4, 8][mode(s)]); // 45
  }
}

// ---------- ashtakavarga (Parashara): houses counted from each giver that get a point ----------
const AV = {
  Sun: ['1 2 4 7 8 9 10 11', '3 6 10 11', '1 2 4 7 8 9 10 11', '3 5 6 9 10 11 12', '5 6 9 11', '6 7 12', '1 2 4 7 8 9 10 11', '3 4 6 10 11 12'],
  Moon: ['3 6 7 8 10 11', '1 3 6 7 10 11', '2 3 5 6 9 10 11', '1 3 4 5 7 8 10 11', '1 4 7 8 10 11 12', '3 4 5 7 9 10 11', '3 5 6 11', '3 6 10 11'],
  Mars: ['3 5 6 10 11', '3 6 11', '1 2 4 7 8 10 11', '3 5 6 11', '6 10 11 12', '6 8 11 12', '1 4 7 8 9 10 11', '1 3 6 10 11'],
  Mercury: ['5 6 9 11 12', '2 4 6 8 10 11', '1 2 4 7 8 9 10 11', '1 3 5 6 9 10 11 12', '6 8 11 12', '1 2 3 4 5 8 9 11', '1 2 4 7 8 9 10 11', '1 2 4 6 8 10 11'],
  Jupiter: ['1 2 3 4 7 8 9 10 11', '2 5 7 9 11', '1 2 4 7 8 10 11', '1 2 4 5 6 9 10 11', '1 2 3 4 7 8 10 11', '2 5 6 9 10 11', '3 5 6 12', '1 2 4 5 6 7 9 10 11'],
  Venus: ['8 11 12', '1 2 3 4 5 8 9 11 12', '3 5 6 9 11 12', '3 5 6 9 11', '5 8 9 10 11', '1 2 3 4 5 8 9 10 11', '3 4 5 8 9 10 11', '1 2 3 4 5 8 9 11'],
  Saturn: ['1 2 4 7 8 10 11', '3 6 11', '3 5 6 10 11 12', '6 8 9 10 11 12', '5 6 11 12', '6 11 12', '3 5 6 11', '1 3 4 6 10 11'],
};
export function ashtakavarga(signs, lagna) {
  const givers = [...PLANETS.slice(0, 7).map((p) => signs[p]), lagna];
  const rows = Object.entries(AV).map(([planet, lists]) => {
    const points = Array(12).fill(0);
    lists.forEach((list, g) => list.split(' ').forEach((h) => { points[(givers[g] + Number(h) - 1) % 12] += 1; }));
    return { planet, points };
  });
  return { rows, total: Array.from({ length: 12 }, (_, s) => rows.reduce((sum, r) => sum + r.points[s], 0)) };
}

// ---------- dashas ----------
const VIM = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
/** Every antardasha of one mahadasha. */
export const antardashas = (maha, born) => {
  const start = VIM.findIndex(([l]) => l === maha.lord);
  let at = Date.parse(maha.from);
  return Array.from({ length: 9 }, (_, i) => {
    const [lord, yrs] = VIM[(start + i) % 9];
    const to = at + (maha.years * yrs / 120) * YEAR;
    const row = { lord, from: at, to };
    at = to;
    return row;
  }).filter((r) => r.to > born.getTime());
};

export const YOGINIS = [['मंगला', 1], ['पिंगला', 2], ['धान्या', 3], ['भ्रामरी', 4], ['भद्रिका', 5], ['उल्का', 6], ['सिद्धा', 7], ['संकटा', 8]];
export function yogini(moonLon, born, years = 72) {
  const span = 360 / 27;
  let i = (Math.floor(moonLon / span) + 1 + 3 - 1) % 8;
  let at = born.getTime() - ((moonLon % span) / span) * YOGINIS[i][1] * YEAR;
  const out = [];
  while (at < born.getTime() + years * YEAR) {
    const [name, yrs] = YOGINIS[i];
    const to = at + yrs * YEAR;
    out.push({ name, years: yrs, from: Math.max(at, born.getTime()), to });
    at = to; i = (i + 1) % 8;
  }
  return out;
}

// ---------- sade sati ----------
const PHASE = { 12: ['साढ़े साती', 'उदय'], 1: ['साढ़े साती', 'शिखर'], 2: ['साढ़े साती', 'अस्त'], 4: ['ढैया', ''], 8: ['ढैया', ''] };
/** Saturn's stays in the 12th, 1st, 2nd (sade sati) and 4th, 8th (dhaiya) from the Moon, for 90 years from birth. */
export function sadeSati(moonSignIdx, born, years = 90) {
  const out = [];
  let cur = null;
  for (let t = born.getTime(); t < born.getTime() + years * YEAR; t += 3 * DAY) {
    const sign = Math.floor(sidLon('Saturn', new Date(t)) / 30);
    if (cur?.sign === sign) { cur.to = t + 3 * DAY; continue; }
    const phase = PHASE[((sign - moonSignIdx + 12) % 12) + 1];
    cur = phase ? { sign, type: phase[0], phase: phase[1], from: t, to: t + 3 * DAY } : { sign, from: t, to: t };
    if (phase) out.push(cur);
  }
  return out;
}

// ---------- friendship ----------
export const NATURAL = {
  Sun: [['Moon', 'Mars', 'Jupiter'], ['Venus', 'Saturn']], Moon: [['Sun', 'Mercury'], []], Mars: [['Sun', 'Moon', 'Jupiter'], ['Mercury']],
  Mercury: [['Sun', 'Venus'], ['Moon']], Jupiter: [['Sun', 'Moon', 'Mars'], ['Mercury', 'Venus']], Venus: [['Mercury', 'Saturn'], ['Sun', 'Moon']],
  Saturn: [['Mercury', 'Venus'], ['Sun', 'Moon', 'Mars']],
};
const FIVE = { 2: 'अतिमित्र', 1: 'मित्र', 0: 'सम', '-1': 'शत्रु', '-2': 'अतिशत्रु' };
export const friendship = (signs) => PLANETS.slice(0, 7).map((a) => ({
  planet: a,
  to: PLANETS.slice(0, 7).map((b) => {
    if (a === b) return '—';
    const natural = NATURAL[a][0].includes(b) ? 1 : NATURAL[a][1].includes(b) ? -1 : 0;
    const temporary = [1, 2, 3, 9, 10, 11].includes((signs[b] - signs[a] + 12) % 12) ? 1 : -1;
    return FIVE[natural + temporary];
  }),
}));

/** All planets on one side of the Rahu-Ketu line. */
export const kalsarp = (lons) => {
  const side = PLANETS.slice(0, 7).map((p) => norm(lons[p] - lons.Rahu) < 180);
  return side.every(Boolean) || side.every((x) => !x);
};

// ---------- year chart and transits ----------
export function yearChart(k, born, place, year) {
  const [, m, d] = k.birth.dob.split('-').map(Number);
  const near = new Date(Date.UTC(year, m - 1, d));
  const at = Astronomy.SearchSunLongitude(norm(k.planets[0].longitude + ayanamsa(near)), new Date(near.getTime() - 6 * DAY), 12).date;
  const local = ist(at).toISOString();
  const chart = buildKundli({ dob: local.slice(0, 10), time: local.slice(11, 16), place, future: true });
  const age = year - ist(born).getUTCFullYear();
  return { at, time: local.slice(11, 16), age, chart, muntha: (k.lagna.signNo - 1 + age) % 12 };
}

export const transits = (moonSignIdx, now = new Date()) => PLANETS.map((name) => {
  let lon;
  if (name === 'Rahu' || name === 'Ketu') {
    const T = (now.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);
    lon = norm(125.04452 - 1934.136261 * T - ayanamsa(now) + (name === 'Ketu' ? 180 : 0));
  } else lon = sidLon(name, now);
  const sign = Math.floor(lon / 30);
  return { name, sign, house: ((sign - moonSignIdx + 12) % 12) + 1 };
});

/** A person's chart from what the matching form collects (no place). */
export const kundliOf = (p) => buildKundli({ dob: p.dob, time: p.time, place: null });

/** Every word this file can put into a report, by kind: the translation files follow these orders. */
export const WORDS = {
  yogas: YOGAS,
  karanas: [...MOVABLE_KARANA, 'किंस्तुघ्न', 'शकुनि', 'चतुष्पद', 'नाग'],
  tithis: [...TITHIS, 'पूर्णिमा', 'अमावस्या', 'शुक्ल', 'कृष्ण'],
  weekdays: WEEKDAYS,
  vargas: VARGAS.map(([, name]) => name),
  phases: ['साढ़े साती', 'ढैया', 'उदय', 'शिखर', 'अस्त'],
  friends: [2, 1, 0, -1, -2].map((n) => FIVE[n]),
  yoginis: YOGINIS.map(([name]) => name),
};
