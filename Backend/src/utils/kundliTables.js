/**
 * The extra tables of the Kundli screen: the divisional and Chalit charts, full planet positions, Bhava Chalit,
 * aspects on the house middles, Ashtakavarga, Karakamsha and the
 * friendship chart. Signs are 1 (Mesha) to 12 (Meena) in what is sent to the screen.
 */
import * as Astronomy from 'astronomy-engine';
import { SIGNS, ayanamsa } from './jyotish.js';
import { ascendant, parseBirth, DASHA, SIGN_LORD } from './kundli.js';
import { ashtakavarga, vargaSign, NATURAL } from './reportData.js';
import { withBirthDetails } from './panchang.js';

const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const RAD = Math.PI / 180;
const norm = (d) => ((d % 360) + 360) % 360;
/** A longitude as its sign and the degrees and minutes inside it. */
const point = (lon) => {
  const minutes = Math.floor((norm(lon) % 30) * 60);
  return { sign: SIGNS[Math.floor(norm(lon) / 30)], degree: `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}'` };
};

/** Middle of the tenth house (sidereal). */
const midheaven = (born, lon) => {
  const T = (born.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86_400_000);
  const eps = (23.4392911 - 0.0130042 * T) * RAD;
  const ramc = norm(Astronomy.SiderealTime(born) * 15 + lon) * RAD;
  return norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / RAD - ayanamsa(born));
};

/** Sripati houses: the Ascendant and midheaven are the middles of the 1st and 10th, each quarter between them cut in three. */
function sripati(born, lat, lon) {
  const asc = norm(ascendant(born, lat, lon) - ayanamsa(born));
  const mc = midheaven(born, lon);
  const corners = [asc, norm(mc + 180), norm(asc + 180), mc]; // 1st, 4th, 7th, 10th
  const mids = corners.flatMap((from, q) => {
    const arc = norm(corners[(q + 1) % 4] - from);
    return [0, 1, 2].map((i) => norm(from + (arc * i) / 3));
  });
  const starts = mids.map((mid, i) => { const before = mids[(i + 11) % 12]; return norm(before + norm(mid - before) / 2); });
  return { mids, starts };
}

/** Shown only in the charts and the position table: they take no part in the yogas, dashas or reports. */
const OUTER = [['Uranus', Astronomy.Body.Uranus], ['Neptune', Astronomy.Body.Neptune], ['Pluto', Astronomy.Body.Pluto]];
/** How close to the Sun (degrees) a planet counts as combust (asta); Mercury and Venus have a smaller limit when retrograde. */
const COMBUST = { Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };

const outerPlanets = (born) => OUTER.map(([name, body]) => {
  const lonAt = (date) => norm(Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon - ayanamsa(born));
  const longitude = lonAt(born);
  return { name, longitude, retro: norm(lonAt(new Date(born.getTime() + 86_400_000)) - longitude) > 180 };
});

/** The part of the Vimshottari cycle (counted from `first`) that a fraction 0..1 falls in, and how far into that part. */
const vimshottari = (fraction, first) => {
  let left = fraction * 120;
  for (let i = 0; ; i++) {
    const index = (first + i) % 9;
    const years = DASHA[index][1];
    if (left < years || i === 8) return { index, rest: left / years };
    left -= years;
  }
};

/** Sign, nakshatra, sub and sub-sub lords of a longitude (as in KP astrology). */
export function lordsOf(longitude) {
  const at = norm(longitude) / (360 / 27);
  const star = Math.floor(at) % 9;
  const sub = vimshottari(at - Math.floor(at), star);
  const subSub = vimshottari(sub.rest, sub.index);
  return [SIGN_LORD[Math.floor(norm(longitude) / 30)], DASHA[star][0], DASHA[sub.index][0], DASHA[subSub.index][0]];
}

/** 106.7703 as 106°46'13" */
const dms = (lon) => {
  const s = Math.floor(norm(lon) * 3600);
  return `${String(Math.floor(s / 3600)).padStart(3, '0')}°${String(Math.floor(s / 60) % 60).padStart(2, '0')}'${String(s % 60).padStart(2, '0')}"`;
};

/** Parashara's aspect of a planet on a point, 0 to 60 virupas, with the special aspects of Mars, Jupiter and Saturn. */
function aspect(planet, from, to) {
  const a = norm(to - from);
  let v = 0;
  if (a >= 30 && a < 60) v = (a - 30) / 2;
  else if (a >= 60 && a < 90) v = a - 45;
  else if (a >= 90 && a < 120) v = (120 - a) / 2 + 30;
  else if (a >= 120 && a < 150) v = 150 - a;
  else if (a >= 150 && a < 180) v = (a - 150) * 2;
  else if (a >= 180 && a < 300) v = (300 - a) / 2;
  const within = (x, y) => a >= x && a < y;
  if (planet === 'Saturn' && (within(60, 90) || within(270, 300))) v += 45;
  if (planet === 'Mars' && (within(90, 120) || within(210, 240))) v += 15;
  if (planet === 'Jupiter' && (within(120, 150) || within(240, 270))) v += 30;
  return Math.round(Math.min(60, Math.max(0, v)));
}

const KARAKAS = [['Atmakaraka', 'आत्मकारक'], ['Amatyakaraka', 'अमात्यकारक'], ['Bhratrukaraka', 'भ्रातृकारक'], ['Matrukaraka', 'मातृकारक'], ['Putrakaraka', 'पुत्रकारक'], ['Gnatikaraka', 'ज्ञातिकारक'], ['Darakaraka', 'दारकारक']];

function tables(k, { time, place }, born, timeKnown) {
  const lat = place?.lat;
  const lon = place?.lon ?? place?.lng;
  const houses = k.lagna && timeKnown && Number.isFinite(lat) && Number.isFinite(lon) ? sripati(born, lat, lon) : null;
  const planet = Object.fromEntries(k.planets.map((p) => [p.name, p]));
  const signs = Object.fromEntries(SEVEN.map((n) => [n, planet[n].signNo - 1]));

  // the house a planet falls in between the Chalit borders
  const chalitHouse = (at) => houses.starts.findIndex((start, i) => norm(at - start) < norm(houses.starts[(i + 1) % 12] - start)) + 1;
  const chalit = houses && {
    houses: houses.mids.map((mid, i) => ({ house: i + 1, signNo: Math.floor(mid / 30) + 1, start: point(houses.starts[i]), mid: point(mid) })),
    planets: k.planets.map((p) => ({ name: p.name, rashiHouse: p.house, chalitHouse: chalitHouse(p.longitude) })),
  };
  const drishti = houses && {
    planets: SEVEN,
    rows: houses.mids.map((mid, i) => ({ house: i + 1, values: SEVEN.map((n) => aspect(n, planet[n].longitude, mid)) })),
  };

  let ashtak = null;
  if (k.lagna) {
    const av = ashtakavarga(signs, k.lagna.signNo - 1);
    ashtak = { planets: av.rows.map((r) => r.planet), rows: SIGNS.map((sign, i) => ({ sign, points: av.rows.map((r) => r.points[i]), total: av.total[i] })) };
  }

  // Jaimini: the seven planets by how far each has gone in its sign; the first is the Atmakaraka
  const ordered = SEVEN.map((n) => planet[n]).sort((a, b) => (b.longitude % 30) - (a.longitude % 30));
  const atma = ordered[0];
  const karakamsha = vargaSign(atma.longitude, 9);
  const karak = {
    atma: atma.name,
    sign: SIGNS[karakamsha],
    signNo: karakamsha + 1,
    karakas: ordered.map((p, i) => ({ karaka: KARAKAS[i][0], karakaHi: KARAKAS[i][1], planet: p.name, ...point(p.longitude) })),
  };

  // friendship: by nature (1, 0, -1), for this chart (2nd to 4th and 10th to 12th signs are friends) and the two together
  const maitri = SEVEN.map((a) => ({
    planet: a,
    others: SEVEN.filter((b) => b !== a).map((b) => {
      const natural = NATURAL[a][0].includes(b) ? 1 : NATURAL[a][1].includes(b) ? -1 : 0;
      const temporary = [1, 2, 3, 9, 10, 11].includes((signs[b] - signs[a] + 12) % 12) ? 1 : -1;
      return { planet: b, natural, temporary, compound: natural + temporary };
    }),
  }));

  // one row for the Lagna and each planet: what the Lagna, Navamsa, Chandra and Chalit charts and the position table are drawn from
  const sun = planet.Sun.longitude;
  const combust = (p) => {
    const limit = COMBUST[p.name]?.[p.retro ? 1 : 0];
    return Boolean(limit) && Math.abs(norm(p.longitude - sun + 180) - 180) <= limit;
  };
  const lagnaPoint = houses ? [{ name: 'Lagna', longitude: houses.mids[0], retro: false }] : [];
  const positions = [...lagnaPoint, ...k.planets, ...outerPlanets(born)].map((p) => ({
    name: p.name,
    degree: dms(p.longitude),
    retro: p.retro,
    combust: combust(p),
    signNo: Math.floor(p.longitude / 30) + 1,
    navamsaNo: vargaSign(p.longitude, 9) + 1,
    chalitHouse: houses ? (p.name === 'Lagna' ? 1 : chalitHouse(p.longitude)) : null,
    lords: lordsOf(p.longitude),
  }));

  return { chalit, drishti, ashtak, karak, maitri, positions };
}

/** Everything the Kundli screens show beyond buildKundli(): birth details and the extra tables. */
export function detailedKundli(k, input = {}) {
  const parsed = k && parseBirth(input.dob, input.time);
  if (!parsed) return k;
  return { ...withBirthDetails(k, input), tables: tables(k, input, parsed.born, parsed.timeKnown) };
}
