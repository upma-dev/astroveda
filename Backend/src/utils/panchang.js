/**
 * Panchang, muhurat times, vrat and tyohar. Everything is worked out on our own server with `astronomy-engine`
 * (no outside service): sidereal (Lahiri) Moon and Sun, sunrise and sunset for the place, India time.
 * Every page has the same shape as the yearly pages: { title, note, sections: [{ heading, text, rows: [{ title, sub, badge, tone }] }] }.
 * Dates of festivals follow the tithi at a set time of day; a local panchang can differ by a day, and the pages say so.
 */
import * as Astronomy from 'astronomy-engine';
import { SIGNS, ayanamsa } from './jyotish.js';
import { NAKSHATRAS, ascendant, parseBirth } from './kundli.js';

const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const IST = 5.5 * HOUR;
export const DELHI = { name: 'New Delhi', lat: 28.6139, lon: 77.209 };
const norm = (d) => ((d % 360) + 360) % 360;
const ist = (d) => new Date(d.getTime() + IST);
const iso = (d) => ist(d).toISOString().slice(0, 10);
const fmt = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => ist(d).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
const clock = (d) => ist(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' });
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const memo = new Map();
const once = (key, make) => { if (!memo.has(key)) { if (memo.size > 200) memo.clear(); memo.set(key, make()); } return memo.get(key); };

// ---------- sky ----------
const sidMoon = (d) => norm(Astronomy.EclipticGeoMoon(d).lon - ayanamsa(d));
const sidSun = (d) => norm(Astronomy.SunPosition(d).elon - ayanamsa(d));
const NAK = 360 / 27;
const tithiAt = (d) => Math.floor(Astronomy.MoonPhase(d) / 12); // 0..29
const nakAt = (d) => Math.floor(sidMoon(d) / NAK);
const yogaAt = (d) => Math.floor(norm(sidSun(d) + sidMoon(d)) / NAK);
const karanaAt = (d) => Math.floor(Astronomy.MoonPhase(d) / 6); // 0..59
const moonSignAt = (d) => Math.floor(sidMoon(d) / 30);
const sunSignAt = (d) => Math.floor(sidSun(d) / 30);

/** The moment `fn` (an index that only goes up in time) next changes after `from`, to within 30 seconds. */
function endOf(fn, from) {
  const v = fn(from);
  let a = from.getTime();
  for (let i = 0; i < 200; i++) {
    const b = a + 30 * MIN;
    if (fn(new Date(b)) !== v) {
      let lo = a;
      let hi = b;
      while (hi - lo > 30_000) { const mid = (lo + hi) / 2; if (fn(new Date(mid)) === v) lo = mid; else hi = mid; }
      return new Date(hi);
    }
    a = b;
  }
  return null;
}

const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
/** i is 0..29 */
const tithiName = (i) => (i % 15 === 14 ? (i < 15 ? 'Purnima' : 'Amavasya') : TITHI[i % 15]);
const paksha = (i) => (i < 15 ? 'Shukla' : 'Krishna');
const YOGA = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const KARANA = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];
const karanaName = (k) => (k === 0 ? 'Kimstughna' : k === 57 ? 'Shakuni' : k === 58 ? 'Chatushpada' : k === 59 ? 'Naga' : KARANA[(k - 1) % 7]);
const MONTHS = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartik', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
const SIGN_HI = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];

// ---------- one day ----------
const parseDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
/** India midnight at the start of a day (given as a "YYYY-MM-DD" string). */
const midnight = (s) => { const [y, m, d] = parseDate(s); return new Date(Date.UTC(y, m - 1, d) - IST); };
const observerOf = (p) => new Astronomy.Observer(p.lat, p.lon ?? p.lng, 0);

/** Sunrise, sunset, next sunrise, moonrise and moonset of a day at a place. Null if the Sun does not rise there. */
function sunTimes(dateStr, place) {
  const obs = observerOf(place);
  const start = midnight(dateStr);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, 1, start, 1)?.date;
  const set = rise && Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, rise, 1)?.date;
  const next = rise && Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, 1, new Date(rise.getTime() + 6 * HOUR), 1)?.date;
  if (!rise || !set || !next) return null;
  const moonrise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, 1, start, 1)?.date || null;
  const moonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, start, 1)?.date || null;
  return { rise, set, next, moonrise, moonset, weekday: ist(new Date(start.getTime() + 12 * HOUR)).getUTCDay() };
}

const upTo = (end, base) => `${clock(end)}${iso(end) === iso(base) ? '' : `, ${fmt(end, { day: 'numeric', month: 'short' })}`}`;

/** The five limbs of the day at sunrise, each with when it ends and what follows. */
function limbs(rise) {
  const one = (fn, names) => {
    const i = fn(rise);
    const end = endOf(fn, rise);
    const next = end ? fn(new Date(end.getTime() + MIN)) : null;
    return { name: names(i), end, next: next == null ? null : names(next), index: i };
  };
  return {
    tithi: one(tithiAt, (i) => `${paksha(i)} ${tithiName(i)}`),
    nak: one(nakAt, (i) => NAKSHATRAS[i]),
    yoga: one(yogaAt, (i) => YOGA[i % 27]),
    karana: one(karanaAt, karanaName),
  };
}

// Rahu Kaal, Yamaganda and Gulika Kaal: the 8th part of the day counted from sunrise, by weekday (Sunday first)
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];
const part = (rise, set, n) => { const len = (set - rise) / 8; return [new Date(rise.getTime() + (n - 1) * len), new Date(rise.getTime() + n * len)]; };
const span = ([a, b]) => `${clock(a)} to ${clock(b)}`;

/** The weekday's lords, in the order the Hora follows: Sun, Venus, Mercury, Moon, Saturn, Jupiter, Mars. */
const CHALDEAN = ['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars'];
const DAY_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const HORA_USE = {
  Sun: ['Government work, authority, health and meeting senior people.', 'good'], Moon: ['Travel, creative work, buying and anything to do with the mind and home.', 'good'],
  Mars: ['Courage, sports and property. Avoid quarrels and money loans.', 'warn'], Mercury: ['Business, study, writing, contracts and communication.', 'good'],
  Jupiter: ['Learning, prayer, advice, marriage talks and new beginnings.', 'good'], Venus: ['Love, art, purchases, luxury and partnerships.', 'good'],
  Saturn: ['Hard and steady work, service, iron and oil. Avoid new ventures.', 'warn'],
};
const CHOGHADIYA = ['Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
const CHOG_DAY = [0, 3, 6, 2, 5, 1, 4]; // first one by weekday
const CHOG_NIGHT = [5, 1, 4, 0, 3, 6, 2];
const CHOG_NOTE = { Amrit: ['Best for everything', 'good'], Shubh: ['Good for auspicious work', 'good'], Labh: ['Good for business and gain', 'good'], Chal: ['Fair, good for travel', 'warn'], Udveg: ['Avoid; good for government work only', 'warn'], Rog: ['Avoid new work', 'warn'], Kaal: ['Avoid new work', 'warn'] };
const DAY_MUHURTA = ['Rudra', 'Ahi', 'Mitra', 'Pitru', 'Vasu', 'Vara', 'Vishvedeva', 'Abhijit', 'Satamukhi', 'Puruhuta', 'Vahini', 'Naktanakara', 'Varuna', 'Aryaman', 'Bhaga'];
const NIGHT_MUHURTA = ['Shiva', 'Ajapada', 'Ahirbudhnya', 'Pusha', 'Ashvini', 'Yama', 'Agni', 'Vidhatru', 'Kanda', 'Aditi', 'Jiva', 'Vishnu', 'Dyumadgadyuti', 'Brahma', 'Samudra'];

const placeNote = (place, extra = '') => `Timings for ${place.name}${place.state ? `, ${place.state}` : ''} in India time. ${extra}`.trim();
const longDate = (d) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// ---------- lunar month ----------
/** The new moons from before the date to after it: the month starts at one and the Sun's sign then names it. */
const newMoons = (year) => once(`nm:${year}`, () => {
  const out = [];
  let t = new Date(Date.UTC(year - 1, 10, 1));
  const stop = Date.UTC(year + 1, 2, 1);
  while (t.getTime() < stop) {
    const n = Astronomy.SearchMoonPhase(0, t, 40).date;
    out.push({ at: n, sun: sunSignAt(n) });
    t = new Date(n.getTime() + 10 * DAY);
  }
  return out;
});
/** Amanta month of a moment: name, whether it is the extra (Adhik) month, and the days since it started. */
function lunarMonth(date) {
  const year = ist(date).getUTCFullYear();
  const list = newMoons(year);
  let i = list.findIndex((n, k) => date >= n.at && k + 1 < list.length && date < list[k + 1].at);
  if (i < 0) i = 0;
  const adhik = list[i].sun === list[i + 1].sun;
  return { index: (list[i].sun + 1) % 12, name: MONTHS[(list[i].sun + 1) % 12], adhik, start: list[i].at };
}
const purnimanta = (m, tithi0) => (tithi0 >= 15 ? MONTHS[(m.index + 1) % 12] : m.name);

// ---------- Panchang of one day ----------
export function panchangPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const { rise, set } = t;
  const l = limbs(rise);
  const mid = new Date((rise.getTime() + set.getTime()) / 2);
  const month = lunarMonth(rise);
  const row = (title, x) => ({ title, sub: `${x.name}${x.end ? ` till ${upTo(x.end, rise)}${x.next ? `, then ${x.next}` : ''}` : ''}` });
  const kar2 = l.karana;
  const times = (title, [a, b], badge, tone) => ({ title, sub: `${clock(a)} to ${clock(b)}`, badge, tone });
  const brahma = [new Date(rise.getTime() - 96 * MIN), new Date(rise.getTime() - 48 * MIN)];
  const abhijit = [new Date(mid.getTime() - 24 * MIN), new Date(mid.getTime() + 24 * MIN)];
  const godhuli = [new Date(set.getTime() - 12 * MIN), new Date(set.getTime() + 24 * MIN)];
  const night = [new Date((set.getTime() + t.next.getTime()) / 2 - 24 * MIN), new Date((set.getTime() + t.next.getTime()) / 2 + 24 * MIN)];
  const wd = t.weekday;
  return {
    title: `Panchang · ${longDate(rise)}`,
    note: placeNote(place, 'The tithi, nakshatra, yoga and karana are the ones running at sunrise.'),
    sections: [
      { heading: 'Panchang', rows: [{ title: 'Vaar (day)', sub: `${WEEKDAYS[wd]}, ruled by ${DAY_LORD[wd]}` }, row('Tithi', l.tithi), row('Nakshatra', l.nak), row('Yoga', l.yoga), row('Karana', kar2)] },
      {
        heading: 'Sun and Moon', rows: [
          { title: 'Sunrise · Sunset', sub: `${clock(rise)} · ${clock(set)}`, badge: `${Math.floor((set - rise) / HOUR)}h ${Math.round(((set - rise) % HOUR) / MIN)}m day` },
          { title: 'Moonrise · Moonset', sub: `${t.moonrise ? clock(t.moonrise) : 'none today'} · ${t.moonset ? clock(t.moonset) : 'none today'}` },
          { title: 'Sun sign (sidereal)', sub: `${SIGNS[sunSignAt(rise)]} (${SIGN_HI[sunSignAt(rise)]})` },
          { title: 'Moon sign (sidereal)', sub: `${SIGNS[moonSignAt(rise)]} (${SIGN_HI[moonSignAt(rise)]})` },
        ],
      },
      {
        heading: 'Hindu calendar', rows: [
          { title: 'Month', sub: `${month.adhik ? 'Adhik ' : ''}${month.name} (amanta) · ${purnimanta(month, tithiAt(rise))} (purnimanta)` },
          { title: 'Paksha', sub: `${paksha(tithiAt(rise))} paksha` },
          { title: 'Samvat', sub: `Vikram ${vikram(rise, month)} · Shaka ${shaka(rise, month)}` },
        ],
      },
      { heading: 'Auspicious times', rows: [times('Brahma Muhurta', brahma, 'Shubh', 'good'), times('Abhijit Muhurta', abhijit, 'Shubh', 'good'), times('Godhuli (dusk)', godhuli, 'Shubh', 'good'), times('Nishita (midnight)', night, 'Prayer', 'good')] },
      { heading: 'Inauspicious times', rows: [times('Rahu Kaal', part(rise, set, RAHU[wd]), 'Avoid', 'warn'), times('Yamaganda', part(rise, set, YAMA[wd]), 'Avoid', 'warn'), times('Gulika Kaal', part(rise, set, GULIKA[wd]), 'Avoid', 'warn')] },
    ],
  };
}

// ---------- Rahu Kaal ----------
export function rahuKaalPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const wd = t.weekday;
  const abhijit = [new Date((t.rise.getTime() + t.set.getTime()) / 2 - 24 * MIN), new Date((t.rise.getTime() + t.set.getTime()) / 2 + 24 * MIN)];
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = iso(new Date(midnight(dateStr).getTime() + i * DAY + 12 * HOUR));
    const x = i === 0 ? t : sunTimes(d, place);
    return { title: fmt(x.rise, { weekday: 'long', day: 'numeric', month: 'short' }), sub: `Rahu Kaal ${span(part(x.rise, x.set, RAHU[x.weekday]))}`, badge: i === 0 ? 'Today' : '', tone: 'warn' };
  });
  return {
    title: `Rahu Kaal · ${longDate(t.rise)}`,
    note: placeNote(place, 'Do not start new or auspicious work in these periods.'),
    sections: [
      { heading: 'Today', rows: [{ title: 'Rahu Kaal', sub: span(part(t.rise, t.set, RAHU[wd])), badge: 'Avoid', tone: 'warn' }, { title: 'Yamaganda', sub: span(part(t.rise, t.set, YAMA[wd])), badge: 'Avoid', tone: 'warn' }, { title: 'Gulika Kaal', sub: span(part(t.rise, t.set, GULIKA[wd])), badge: 'Avoid', tone: 'warn' }, { title: 'Abhijit Muhurta (shubh)', sub: span(abhijit), badge: 'Shubh', tone: 'good' }] },
      { heading: 'Rahu Kaal for the next 7 days', rows: week },
    ],
  };
}

// ---------- Choghadiya ----------
export function choghadiyaPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const build = (from, to, first) => Array.from({ length: 8 }, (_, i) => {
    const a = new Date(from.getTime() + ((to - from) / 8) * i);
    const b = new Date(from.getTime() + ((to - from) / 8) * (i + 1));
    const name = CHOGHADIYA[(first + i) % 7];
    const [use, tone] = CHOG_NOTE[name];
    return { title: `${name} · ${clock(a)} to ${clock(b)}`, sub: use, badge: tone === 'good' ? 'Good' : name === 'Chal' ? 'Fair' : 'Avoid', tone };
  });
  return {
    title: `Choghadiya · ${longDate(t.rise)}`,
    note: placeNote(place, 'Amrit, Shubh and Labh are the good ones; Udveg, Rog and Kaal are best avoided for new work.'),
    sections: [{ heading: 'Day Choghadiya', rows: build(t.rise, t.set, CHOG_DAY[t.weekday]) }, { heading: 'Night Choghadiya', rows: build(t.set, t.next, CHOG_NIGHT[t.weekday]) }],
  };
}

/** The day's Abhijit Muhurta (not on Wednesdays) and up to two good Choghadiyas that stay clear of Rahu Kaal, and Rahu Kaal itself. */
export function goodTimes(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return { good: [], avoid: '' };
  const rahu = part(t.rise, t.set, RAHU[t.weekday]);
  const mid = (t.rise.getTime() + t.set.getTime()) / 2;
  const good = t.weekday === 3 ? [] : [{ name: 'Abhijit Muhurta', time: span([new Date(mid - 24 * MIN), new Date(mid + 24 * MIN)]) }];
  // Choghadiya and Rahu Kaal both divide the day into the same eight parts
  for (let i = 0, n = 0; i < 8 && n < 2; i++) {
    const name = CHOGHADIYA[(CHOG_DAY[t.weekday] + i) % 7];
    if (CHOG_NOTE[name][1] !== 'good' || i + 1 === RAHU[t.weekday]) continue;
    good.push({ name: `${name} Choghadiya`, time: span(part(t.rise, t.set, i + 1)) });
    n += 1;
  }
  return { good, avoid: span(rahu) };
}

// ---------- Hora ----------
export function horaPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const first = CHALDEAN.indexOf(DAY_LORD[t.weekday]);
  const build = (from, to, offset) => Array.from({ length: 12 }, (_, i) => {
    const a = new Date(from.getTime() + ((to - from) / 12) * i);
    const b = new Date(from.getTime() + ((to - from) / 12) * (i + 1));
    const lord = CHALDEAN[(first + offset + i) % 7];
    const [use, tone] = HORA_USE[lord];
    return { title: `${lord} Hora · ${clock(a)} to ${clock(b)}`, sub: use, badge: tone === 'good' ? 'Good' : 'Careful', tone };
  });
  return {
    title: `Hora · ${longDate(t.rise)}`,
    note: placeNote(place, 'Each hora is about an hour, from sunrise. The first one belongs to the lord of the weekday.'),
    sections: [{ heading: 'Day horas', rows: build(t.rise, t.set, 0) }, { heading: 'Night horas', rows: build(t.set, t.next, 12) }],
  };
}

// ---------- Do Ghati (the 30 muhurtas) ----------
export function doghatiPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const build = (from, to, names) => names.map((name, i) => {
    const a = new Date(from.getTime() + ((to - from) / 15) * i);
    const b = new Date(from.getTime() + ((to - from) / 15) * (i + 1));
    return { title: `${i + 1}. ${name} · ${clock(a)} to ${clock(b)}`, sub: name === 'Abhijit' ? 'The most auspicious muhurta of the day.' : '', badge: name === 'Abhijit' ? 'Shubh' : '', tone: 'good' };
  });
  return {
    title: `Do Ghati Muhurat · ${longDate(t.rise)}`,
    note: placeNote(place, 'The day and the night are each divided into 15 muhurtas, about 48 minutes each on an equal day.'),
    sections: [{ heading: 'Day muhurtas', rows: build(t.rise, t.set, DAY_MUHURTA) }, { heading: 'Night muhurtas', rows: build(t.set, t.next, NIGHT_MUHURTA) }],
  };
}

// ---------- Muhurat of the day ----------
export function muhuratDayPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const mid = (t.rise.getTime() + t.set.getTime()) / 2;
  const wd = t.weekday;
  const at = (title, a, b, sub) => ({ title, sub: `${clock(new Date(a))} to ${clock(new Date(b))}${sub ? `. ${sub}` : ''}`, badge: 'Shubh', tone: 'good' });
  const nishita = (t.set.getTime() + t.next.getTime()) / 2;
  const day = (t.set - t.rise) / 15;
  const l = limbs(t.rise);
  const yogaBad = [16, 26].includes(l.yoga.index % 27);
  return {
    title: `Shubh Muhurat · ${longDate(t.rise)}`,
    note: placeNote(place),
    sections: [
      {
        heading: 'Good times', rows: [
          at('Brahma Muhurta', t.rise.getTime() - 96 * MIN, t.rise.getTime() - 48 * MIN, 'For prayer, study and meditation.'),
          at('Abhijit Muhurta', mid - 24 * MIN, mid + 24 * MIN, 'Good for starting almost any work. It is not used on Wednesdays.'),
          at('Vijay Muhurta', t.rise.getTime() + 10 * day, t.rise.getTime() + 11 * day, 'For beginning journeys and contests.'),
          at('Godhuli', t.set.getTime() - 12 * MIN, t.set.getTime() + 24 * MIN, 'Dusk, once thought very good for marriage and puja.'),
          at('Nishita', nishita - 24 * MIN, nishita + 24 * MIN, 'Midnight; for mantra and tantra sadhana.'),
        ],
      },
      {
        heading: 'Avoid', rows: [
          { title: 'Rahu Kaal', sub: span(part(t.rise, t.set, RAHU[wd])), badge: 'Avoid', tone: 'warn' },
          { title: 'Yamaganda', sub: span(part(t.rise, t.set, YAMA[wd])), badge: 'Avoid', tone: 'warn' },
          { title: 'Gulika Kaal', sub: span(part(t.rise, t.set, GULIKA[wd])), badge: 'Avoid', tone: 'warn' },
          ...(yogaBad ? [{ title: `${l.yoga.name} Yoga at sunrise`, sub: 'This yoga is best avoided for new beginnings.', badge: 'Avoid', tone: 'warn' }] : []),
        ],
      },
      { heading: 'Today', rows: [{ title: `${l.tithi.name} · ${l.nak.name}`, sub: `Yoga ${l.yoga.name}, Karana ${l.karana.name}` }] },
    ],
  };
}

// ---------- Lagna table ----------
export function lagnaTablePage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const lon = place.lon ?? place.lng;
  const signAt = (d) => Math.floor(norm(ascendant(d, place.lat, lon) - ayanamsa(d)) / 30);
  const rows = [];
  let open = null;
  for (let ms = t.rise.getTime(); ms <= t.next.getTime(); ms += 2 * MIN) {
    const d = new Date(ms);
    const s = signAt(d);
    if (!open || open.sign !== s) { if (open) rows.push({ ...open, to: d }); open = { sign: s, from: d }; }
  }
  if (open) rows.push({ ...open, to: t.next });
  return {
    title: `Lagna Table · ${longDate(t.rise)}`,
    note: placeNote(place, 'The rising sign (lagna) from one sunrise to the next. Each sign rises for about two hours.'),
    sections: [{ heading: 'Rising sign through the day', rows: rows.map((r) => ({ title: `${SIGNS[r.sign]} (${SIGN_HI[r.sign]}) lagna`, sub: `${clock(r.from)} to ${clock(r.to)}`, badge: `${Math.round((r.to - r.from) / MIN)} min`, tone: 'good' })) }],
  };
}

// ---------- Samvat and other calendars ----------
const vikram = (date, month) => {
  const y = ist(date).getUTCFullYear();
  const chaitra1 = once(`c1:${y}`, () => { const m = newMoons(y).filter((n) => n.sun === 11 && ist(n.at).getUTCFullYear() === y).pop(); return m?.at || new Date(Date.UTC(y, 2, 25)); });
  return y + (date >= chaitra1 ? 57 : 56);
};
const shaka = (date, month) => vikram(date, month) - 135;
const RITU = ['Vasant (spring)', 'Grishma (summer)', 'Varsha (monsoon)', 'Sharad (autumn)', 'Hemant (pre-winter)', 'Shishir (winter)'];

export function otherCalendarPage(dateStr, place = DELHI) {
  const t = sunTimes(dateStr, place);
  if (!t) return null;
  const month = lunarMonth(t.rise);
  const i = tithiAt(t.rise);
  const day = new Date(midnight(dateStr).getTime() + 12 * HOUR);
  const intl = (cal) => { try { return new Intl.DateTimeFormat('en-u-ca-' + cal, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(ist(day)); } catch { return ''; } };
  const sun = sunSignAt(t.rise);
  const year = vikram(t.rise, month);
  const rows = [
    { title: 'Vikram Samvat', sub: String(year) }, { title: 'Shaka Samvat', sub: String(year - 135) }, { title: 'Kali Yuga year', sub: String(year + 3044) },
    { title: 'Hindu month (amanta)', sub: `${month.adhik ? 'Adhik ' : ''}${month.name}` }, { title: 'Hindu month (purnimanta)', sub: purnimanta(month, i) },
    { title: 'Paksha and tithi', sub: `${paksha(i)} ${tithiName(i)}` }, { title: 'Ritu (season)', sub: RITU[Math.floor(((month.index) % 12) / 2)] },
    { title: 'Ayana', sub: sun >= 9 || sun <= 2 ? 'Uttarayana (Sun moving north)' : 'Dakshinayana (Sun moving south)' },
    { title: 'Sun sign (sankranti)', sub: `${SIGNS[sun]} (${SIGN_HI[sun]})` },
  ];
  return {
    title: `Other Calendars · ${longDate(t.rise)}`,
    note: 'The Hindu calendar is worked out for this date; the Hijri and Persian dates come from the browser-standard calendars and may differ by a day with the local moon sighting.',
    sections: [
      { heading: 'Hindu calendars', rows },
      { heading: 'Other calendars', rows: [intl('islamic-umalqura') && { title: 'Hijri (Islamic)', sub: intl('islamic-umalqura') }, intl('persian') && { title: 'Persian (Solar Hijri)', sub: intl('persian') }, intl('hebrew') && { title: 'Hebrew', sub: intl('hebrew') }, { title: 'Gregorian', sub: longDate(t.rise) }].filter(Boolean) },
    ],
  };
}

// ---------- the days of a year (for festivals and the monthly pages) ----------
const dayList = (year, place) => once(`days:${year}:${place.name}`, () => {
  const out = [];
  const total = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY;
  for (let k = 0; k < total; k++) {
    const dateStr = iso(new Date(Date.UTC(year, 0, 1 + k) + 12 * HOUR));
    const t = sunTimes(dateStr, place);
    if (!t) continue;
    const at = (d) => tithiAt(d) + 1; // 1..30
    const eve = new Date(t.set.getTime() + 3 * HOUR);
    out.push({
      date: dateStr, ...t, month: lunarMonth(t.rise),
      tithi: { rise: at(t.rise), mid: at(new Date((t.rise.getTime() + t.set.getTime()) / 2)), set: at(t.set), eve: at(eve), night: at(new Date((t.set.getTime() + t.next.getTime()) / 2)) },
      nak: nakAt(t.rise), sun: sunSignAt(t.rise),
    });
  }
  return out;
});

// month index (Chaitra = 0), tithi 1..30, the time of day the tithi is read at
const FESTIVALS = [
  [0, 1, 'rise', 'Gudi Padwa · Ugadi · Chaitra Navratri begins'], [0, 9, 'mid', 'Ram Navami'], [0, 15, 'rise', 'Hanuman Jayanti'],
  [1, 3, 'rise', 'Akshaya Tritiya'], [1, 15, 'rise', 'Buddha Purnima'], [2, 10, 'rise', 'Ganga Dussehra'], [1, 30, 'rise', 'Vat Savitri Vrat'],
  [3, 2, 'rise', 'Jagannath Rath Yatra'], [3, 15, 'rise', 'Guru Purnima'],
  [4, 3, 'rise', 'Hariyali Teej'], [4, 5, 'rise', 'Nag Panchami'], [4, 15, 'rise', 'Raksha Bandhan'], [4, 23, 'night', 'Krishna Janmashtami'], [3, 30, 'rise', 'Hariyali Amavasya'],
  [5, 3, 'rise', 'Hartalika Teej'], [5, 4, 'mid', 'Ganesh Chaturthi'], [5, 14, 'rise', 'Anant Chaturdashi'], [5, 15, 'rise', 'Pitru Paksha begins (Purnima shraddha)'], [5, 30, 'rise', 'Sarva Pitru Amavasya (Mahalaya)'],
  [6, 1, 'rise', 'Sharad Navratri begins (Ghatasthapana)'], [6, 8, 'mid', 'Durga Ashtami'], [6, 9, 'mid', 'Maha Navami'], [6, 10, 'mid', 'Vijayadashami (Dussehra)'], [6, 15, 'eve', 'Sharad Purnima'],
  [6, 19, 'eve', 'Karwa Chauth'], [6, 23, 'eve', 'Ahoi Ashtami'], [6, 28, 'set', 'Dhanteras'], [6, 29, 'rise', 'Naraka Chaturdashi (Chhoti Diwali)'], [6, 30, 'set', 'Diwali (Lakshmi Puja)'],
  [7, 1, 'rise', 'Govardhan Puja'], [7, 2, 'mid', 'Bhai Dooj'], [7, 6, 'set', 'Chhath Puja'], [7, 9, 'rise', 'Akshaya Navami'], [7, 12, 'set', 'Tulsi Vivah'], [7, 15, 'eve', 'Kartik Purnima (Dev Diwali)'],
  [8, 5, 'rise', 'Vivah Panchami'], [8, 15, 'eve', 'Dattatreya Jayanti'],
  [10, 5, 'mid', 'Vasant Panchami'], [10, 7, 'rise', 'Ratha Saptami'], [10, 15, 'rise', 'Maghi Purnima'],
  [11, 15, 'eve', 'Holika Dahan'], [11, 20, 'rise', 'Rang Panchami'], [10, 29, 'night', 'Maha Shivratri'],
];
const EKADASHI = { shukla: ['Kamada', 'Mohini', 'Nirjala', 'Devshayani', 'Putrada (Shravana)', 'Parivartini', 'Papankusha', 'Devutthana (Prabodhini)', 'Mokshada', 'Putrada (Pausha)', 'Jaya', 'Amalaki'], krishna: ['Varuthini', 'Apara', 'Yogini', 'Kamika', 'Aja', 'Indira', 'Rama', 'Utpanna', 'Saphala', 'Shattila', 'Vijaya', 'Papmochani'] };

/** The first day of the lunar month where the tithi at that time of day is t; if the tithi is skipped, the day it falls in. */
function matchDay(days, m, t, at) {
  const inMonth = days.filter((d) => d.month.index === m && !d.month.adhik);
  const hit = inMonth.find((d) => d.tithi[at] === t);
  if (hit) return hit;
  return inMonth.find((d, i) => d.tithi[at] === t - 1 && inMonth[i + 1]?.tithi[at] === t + 1) || null;
}

const sankrantis = (year) => once(`sk:${year}`, () => {
  const out = [];
  let prev = sunSignAt(new Date(Date.UTC(year - 1, 11, 31, 6, 30)));
  for (let k = 0; k < 366; k++) {
    const d = new Date(Date.UTC(year, 0, 1 + k, 6, 30));
    if (ist(d).getUTCFullYear() !== year) break;
    const s = sunSignAt(d);
    if (s !== prev) {
      let lo = d.getTime() - DAY;
      let hi = d.getTime();
      while (hi - lo > 60_000) { const mid = (lo + hi) / 2; if (sunSignAt(new Date(mid)) === prev) lo = mid; else hi = mid; }
      out.push({ at: new Date(hi), sign: s });
    }
    prev = s;
  }
  return out;
});

/** Every festival and vrat of the year: [{ date, name, kind, note }], sorted by date. */
function allDates(year, place) {
  return once(`fest:${year}:${place.name}`, () => {
    const days = dayList(year, place);
    const out = [];
    const push = (d, name, kind, note) => d && d.date.startsWith(`${year}`) && out.push({ date: d.date, name, kind, note: note || '', day: d });
    for (const [m, t, at, name] of FESTIVALS) {
      let d = matchDay(days, m, t, at);
      // Holika Dahan is not lit while Bhadra covers the evening: it moves to the next day
      if (name === 'Holika Dahan' && d && isVishti(new Date(d.set.getTime() + HOUR)) && isVishti(new Date(d.set.getTime() + 2 * HOUR))) d = days[days.indexOf(d) + 1];
      push(d, name, 'tyohar');
      if (name === 'Holika Dahan' && d) push(days[days.indexOf(d) + 1], 'Holi (Rangwali Holi)', 'tyohar');
    }
    for (const s of sankrantis(year)) {
      const d = days.find((x) => x.date === iso(s.at));
      const eveningIngress = d && s.at > d.set;
      const target = eveningIngress ? days[days.indexOf(d) + 1] : d;
      const name = `${SIGN_HI[s.sign]} Sankranti`;
      push(target, name, 'vrat', `Sun enters ${SIGNS[s.sign]} at ${clock(s.at)} on ${fmt(s.at, { day: 'numeric', month: 'short' })}`);
      if (s.sign === 9) push(target, 'Makar Sankranti · Pongal · Uttarayan', 'tyohar');
      if (s.sign === 0) push(target, 'Baisakhi · Mesha Sankranti', 'tyohar');
    }
    for (const d of days) {
      if (d.month.adhik) continue;
      const m = d.month.index;
      const t = d.tithi;
      if (t.rise === 11) push(d, `${EKADASHI.shukla[m]} Ekadashi`, 'vrat', `Shukla Ekadashi, ${d.month.name}`);
      if (t.rise === 26) push(d, `${EKADASHI.krishna[m]} Ekadashi`, 'vrat', `Krishna Ekadashi, ${d.month.name}`);
      if (t.set === 13) push(d, 'Shukla Pradosh Vrat', 'vrat', 'Trayodashi at sunset');
      if (t.set === 28) push(d, 'Krishna Pradosh Vrat', 'vrat', 'Trayodashi at sunset');
      if (t.eve === 15) push(d, 'Purnima Vrat · Satyanarayan Puja', 'vrat', `${d.month.name} Purnima`);
      if (t.rise === 30) push(d, 'Amavasya', 'vrat', `${d.month.name} Amavasya`);
      if (t.eve === 19) push(d, 'Sankashti Chaturthi', 'vrat', 'Krishna Chaturthi, Moon seen in the evening');
      if (t.mid === 4) push(d, 'Vinayaka Chaturthi', 'vrat', 'Shukla Chaturthi');
      if (t.night === 29) push(d, 'Masik Shivratri', 'vrat', 'Krishna Chaturdashi at midnight');
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  });
}

const monthSections = (year, items, rowOf) => Array.from({ length: 12 }, (_, m) => ({
  heading: fmt(new Date(Date.UTC(year, m, 15)), { month: 'long', year: 'numeric' }),
  rows: items.filter((x) => Number(x.date.slice(5, 7)) === m + 1).map(rowOf),
})).filter((s) => s.rows.length);

export function tyoharPage(year) {
  const list = allDates(year, DELHI).filter((x) => x.kind === 'tyohar');
  return {
    title: `Tyohar ${year}`,
    note: 'Festival dates follow the tithi at the usual time of day for each festival, for New Delhi. A local panchang can differ by a day; please confirm with your priest or astrologer.',
    sections: monthSections(year, list, (x) => ({ date: x.date, title: x.name, sub: `${fmt(x.day.rise, { weekday: 'long', day: 'numeric', month: 'long' })} · ${x.day.month.name} ${x.day.tithi.rise > 15 ? 'Krishna' : 'Shukla'} paksha`, badge: 'Festival', tone: 'good' })),
  };
}

export function vratPage(year) {
  const list = allDates(year, DELHI).filter((x) => x.kind === 'vrat');
  return {
    title: `Vrat Calendar ${year}`,
    note: 'Ekadashi, Pradosh, Purnima, Amavasya, Sankashti and Vinayaka Chaturthi, Masik Shivratri and the twelve Sankrantis, for New Delhi. A local panchang can differ by a day.',
    sections: monthSections(year, list, (x) => ({ date: x.date, title: x.name, sub: `${fmt(x.day.rise, { weekday: 'long', day: 'numeric', month: 'long' })}${x.note ? ` · ${x.note}` : ''}`, badge: x.name.includes('Ekadashi') ? 'Ekadashi' : x.name.includes('Pradosh') ? 'Pradosh' : 'Vrat', tone: 'good' })),
  };
}

// ---------- month pages ----------
function monthDays(monthStr, place) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(monthStr || ''));
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return null;
  const count = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const list = Array.from({ length: count }, (_, i) => `${m[1]}-${m[2]}-${String(i + 1).padStart(2, '0')}`);
  return { y, mo, list };
}
const special = (year, place) => {
  const map = new Map();
  for (const x of allDates(year, place)) map.set(x.date, [...(map.get(x.date) || []), x.name]);
  return map;
};

export function monthlyPanchangPage(monthStr, place = DELHI) {
  const md = monthDays(monthStr, place);
  if (!md) return null;
  const sp = special(md.y, place);
  const rows = md.list.map((ds) => {
    const t = sunTimes(ds, place);
    const i = tithiAt(t.rise);
    const names = sp.get(ds) || [];
    return {
      title: `${fmt(t.rise, { weekday: 'short', day: 'numeric', month: 'short' })} · ${paksha(i)} ${tithiName(i)}`,
      sub: `${NAKSHATRAS[nakAt(t.rise)]} · ${YOGA[yogaAt(t.rise) % 27]} · ${karanaName(karanaAt(t.rise))} · Sun ${clock(t.rise)}-${clock(t.set)}${names.length ? ` · ${names.join(', ')}` : ''}`,
      badge: names.length ? 'Special' : '', tone: 'good',
    };
  });
  return {
    title: `Monthly Panchang · ${fmt(new Date(Date.UTC(md.y, md.mo - 1, 15)), { month: 'long', year: 'numeric' })}`,
    note: placeNote(place, 'Tithi, nakshatra, yoga and karana at sunrise; sunrise and sunset times.'),
    sections: [{ heading: 'Day by day', rows }],
  };
}

export function hinduCalendarPage(monthStr, place = DELHI) {
  const md = monthDays(monthStr, place);
  if (!md) return null;
  const sp = special(md.y, place);
  const days = md.list.map((ds) => ({ ds, t: sunTimes(ds, place) }));
  const first = days[0].t;
  const months = [...new Set(days.map(({ t }) => { const lm = lunarMonth(t.rise); return `${lm.adhik ? 'Adhik ' : ''}${lm.name}`; }))];
  const events = md.list.flatMap((ds) => (sp.get(ds) || []).map((name) => ({ ds, name, t: days.find((x) => x.ds === ds).t })));
  const first2 = lunarMonth(first.rise);
  return {
    title: `Hindu Calendar · ${fmt(new Date(Date.UTC(md.y, md.mo - 1, 15)), { month: 'long', year: 'numeric' })}`,
    note: placeNote(place, 'Festival and vrat dates can differ by a day in a local panchang.'),
    sections: [
      { heading: 'This month', text: `Hindu month: ${months.join(' → ')} (amanta). Vikram Samvat ${vikram(first.rise, first2)}, Shaka ${shaka(first.rise, first2)}.` },
      { heading: 'Festivals and vrat', rows: events.map((e) => ({ title: e.name, sub: fmt(e.t.rise, { weekday: 'long', day: 'numeric', month: 'long' }), badge: 'Date', tone: 'good' })), text: events.length ? '' : 'No major festival or vrat this month.' },
      { heading: 'Tithi calendar', rows: days.map(({ t }) => { const i = tithiAt(t.rise); return { title: `${fmt(t.rise, { weekday: 'short', day: 'numeric', month: 'short' })} · ${paksha(i)} ${tithiName(i)}`, sub: `${NAKSHATRAS[nakAt(t.rise)]} · Moon in ${SIGNS[moonSignAt(t.rise)]}` }; }) },
    ],
  };
}

// ---------- Panchak and Bhadra for the year ----------
/** Spans of the year where `test` holds, with their edges found to the minute. */
function spans(year, test, step = 2 * HOUR) {
  const out = [];
  const end = Date.UTC(year + 1, 0, 1) - IST + 3 * DAY;
  let from = null;
  let prev = Date.UTC(year, 0, 1) - IST - 3 * DAY;
  const edge = (a, b, want) => { let lo = a; let hi = b; while (hi - lo > MIN) { const mid = (lo + hi) / 2; if (test(new Date(mid)) === want) hi = mid; else lo = mid; } return new Date(hi); };
  let was = test(new Date(prev));
  if (was) from = new Date(prev);
  for (let t = prev + step; t <= end; t += step) {
    const now = test(new Date(t));
    if (now && !was) from = edge(t - step, t, true);
    if (!now && was) { const to = edge(t - step, t, false); if (from) out.push({ from, to }); from = null; }
    was = now;
  }
  return out.filter((s) => ist(s.to).getUTCFullYear() >= year && ist(s.from).getUTCFullYear() <= year);
}

const PANCHAK_KIND = ['Raj Panchak', 'Rog Panchak', 'Agni Panchak', 'No named Panchak', 'No named Panchak', 'Chor Panchak', 'Mrityu Panchak'];
export function panchakPage(year) {
  const list = once(`pk:${year}`, () => spans(year, (d) => sidMoon(d) >= 300, 3 * HOUR));
  return {
    title: `Panchak ${year}`,
    note: 'Panchak is the time the Moon is in Kumbha and Meena (the last five nakshatras, from the second half of Dhanishta to Revati). Avoid starting building roofs, buying wood, travelling south, and making a bed; for a death in Panchak a priest should be asked.',
    sections: monthSections(year, list.map((s) => ({ ...s, date: iso(s.from) })), (s) => ({
      date: s.date, title: `${fmt(s.from, { day: 'numeric', month: 'short' })} ${clock(s.from)} → ${fmt(s.to, { day: 'numeric', month: 'short' })} ${clock(s.to)}`,
      sub: `${PANCHAK_KIND[ist(s.from).getUTCDay()]} (by the starting day, ${WEEKDAYS[ist(s.from).getUTCDay()]})`, badge: `${(Math.round(((s.to - s.from) / DAY) * 10) / 10)} days`, tone: 'warn',
    })),
  };
}

const isVishti = (d) => { const k = karanaAt(d); return k >= 1 && k <= 56 && k % 7 === 0; };
const BHADRA_LOKA = (sign) => ([3, 4, 10, 11].includes(sign) ? ['Earth (Prithvi) - inauspicious', 'warn'] : [0, 1, 2, 7].includes(sign) ? ['Heaven (Swarg) - little effect', 'good'] : ['Netherworld (Patal) - little effect', 'good']);
export function bhadraPage(year) {
  const list = once(`bh:${year}`, () => spans(year, isVishti, HOUR));
  return {
    title: `Bhadra Kaal ${year}`,
    note: 'Bhadra is the Vishti karana. No auspicious work such as Raksha Bandhan, Holika Dahan or marriage is done in it. It is most inauspicious when the Moon is in Kark, Simha, Kumbha or Meena (Bhadra in the earthly world).',
    sections: monthSections(year, list.map((s) => ({ ...s, date: iso(s.from) })), (s) => {
      const [loka, tone] = BHADRA_LOKA(moonSignAt(s.from));
      return { date: s.date, title: `${fmt(s.from, { weekday: 'short', day: 'numeric', month: 'short' })} ${clock(s.from)} → ${fmt(s.to, { day: 'numeric', month: 'short' })} ${clock(s.to)}`, sub: `Moon in ${SIGNS[moonSignAt(s.from)]}: Bhadra in ${loka}`, badge: tone === 'warn' ? 'Avoid' : 'Minor', tone };
    }),
  };
}

// ---------- entry ----------
/** What each of these pages needs: a date, a month, a year, or nothing more than the year. */
const DATE_PAGES = { panchang: panchangPage, 'rahu-kaal': rahuKaalPage, choghadiya: choghadiyaPage, hora: horaPage, 'do-ghati': doghatiPage, 'muhurat-day': muhuratDayPage, 'lagna-table': lagnaTablePage, 'other-calendar': otherCalendarPage };
const MONTH_PAGES = { 'monthly-panchang': monthlyPanchangPage, 'hindu-calendar': hinduCalendarPage };
const YEAR_PAGES = { tyohar: tyoharPage, vrat: vratPage, panchak: panchakPage, bhadra: bhadraPage };

export const panchangInput = (topic) => (DATE_PAGES[topic] ? 'date' : MONTH_PAGES[topic] ? 'month' : YEAR_PAGES[topic] ? 'none' : null);
export function panchangTopic(topic, { date, month, year, place }) {
  if (DATE_PAGES[topic]) return parseDate(date) ? DATE_PAGES[topic](date, place || DELHI) : null;
  if (MONTH_PAGES[topic]) return MONTH_PAGES[topic](month, place || DELHI);
  return YEAR_PAGES[topic](year);
}

// ---------- birth details, the panchang of the birth moment and personal details (Kundli tabs) ----------
const two = (n) => String(n).padStart(2, '0');
/** 75943 seconds -> "21:05:43" */
const hms = (seconds) => { const s = Math.round(Math.abs(seconds)); return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
const timeOfDay = (d) => ist(d).toISOString().slice(11, 19);
const WEEKDAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const GENDER = { male: ['Male', 'पुरुष'], female: ['Female', 'स्त्री'] };
const NEED_TIME = ['Needs birth time', 'जन्म समय चाहिए'];
const NEED_PLACE = ['Needs birth place', 'जन्म स्थान चाहिए'];

/** Completed years, months and days from the date of birth to today (India). */
function ageOn(dob, today) {
  const [y, m, d] = parseDate(dob);
  const [ty, tm, td] = parseDate(today);
  let years = ty - y;
  let months = tm - m;
  let days = td - d;
  if (days < 0) { months -= 1; days += new Date(Date.UTC(ty, tm - 1, 0)).getUTCDate(); }
  if (months < 0) { years -= 1; months += 12; }
  return [years, months, Math.max(0, days)];
}

/** Adds `details` ({ birth, panchang, person }: rows of { label, labelHi, value, hi }) to a kundli made by buildKundli. */
export function withBirthDetails(k, { name, gender, dob, time, place } = {}) {
  const parsed = k && parseBirth(dob, time);
  if (!parsed) return k;
  const { born, timeKnown } = parsed;
  const lat = place?.lat;
  const lon = place?.lon ?? place?.lng;
  const hasPlace = Number.isFinite(lat) && Number.isFinite(lon);
  const day = hasPlace ? sunTimes(dob, { lat, lon }) : null;

  // the Hindu day runs from sunrise to sunrise: a birth before it belongs to the day before
  const beforeSunrise = Boolean(day && timeKnown && born < day.rise);
  const hinduDay = beforeSunrise ? sunTimes(iso(new Date(midnight(dob).getTime() - 12 * HOUR)), { lat, lon }) : day;
  const weekday = new Date(`${dob}T00:00:00Z`).getUTCDay();
  const hinduWeekday = (weekday + (beforeSunrise ? 6 : 0)) % 7;

  const tithi = tithiAt(born);
  const nak = nakAt(born);
  const pada = Math.floor((sidMoon(born) % NAK) / (NAK / 4)) + 1;

  const row = (label, labelHi, value, hi) => ({ label, labelHi, value, ...(hi && { hi }) });
  const timed = (label, labelHi, make) => (timeKnown ? row(label, labelHi, make()) : row(label, labelHi, ...NEED_TIME));
  const placed = (label, labelHi, make) => (hasPlace && day ? row(label, labelHi, make()) : row(label, labelHi, ...NEED_PLACE));

  const date = dob.split('-').reverse().join('/');
  const sex = GENDER[gender];
  const correction = hasPlace ? (lon - 82.5) * 240 : 0; // seconds between India time and the local mean time
  const clockSeconds = timeKnown ? Number(time.slice(0, 2)) * 3600 + Number(time.slice(3)) * 60 : 0;
  const ay = ayanamsa(born);
  const ayText = `${two(Math.floor(ay))}°${two(Math.floor((ay * 60) % 60))}'${two(Math.floor((ay * 3600) % 60))}"`;
  const [years, months, days] = ageOn(dob, iso(new Date()));
  const manglik = k.yogas.find((r) => r.label === 'Mangal Dosh vivechan')?.value || 'Absent'; // as on the Yoga & Dosha tab
  const bhogya = k.avakhada.find((r) => r.label === 'Dasha Bhogya')?.value || '';

  const tithiRow = row('Tithi', 'तिथि', tithiName(tithi));
  const pakshaRow = row('Paksha', 'पक्ष', paksha(tithi));
  const yogaRow = row('Yoga', 'योग', YOGA[yogaAt(born) % 27]);
  const karanaRow = row('Karana', 'करण', karanaName(karanaAt(born)));
  const hinduDayRow = row('Hindu day', 'हिन्दू दिन', WEEKDAYS[hinduWeekday], WEEKDAYS_HI[hinduWeekday]);
  const sunriseRow = placed('Sunrise', 'सूर्योदय', () => timeOfDay(day.rise));
  const sunsetRow = placed('Sunset', 'सूर्यास्त', () => timeOfDay(day.set));
  const genderRows = sex ? [row('Gender', 'लिंग', ...sex)] : [];
  const birthPlace = hasPlace ? row('Birth place', 'जन्म स्थान', place.name) : row('Birth place', 'जन्म स्थान', ...NEED_PLACE);

  return {
    ...k,
    details: {
      birth: [
        ...(name ? [row('Name', 'नाम', name)] : []),
        row('Date', 'दिनांक', date),
        timed('Time', 'समय', () => `${time}:00`),
        birthPlace,
        ...genderRows,
        row('Ayanamsa', 'अयनांश', `Lahiri (${ayText})`, `लाहिरी (${ayText})`),
        row('DST', 'डीएसटी', '0'),
        row('Mangal Dosh', 'मंगल दोष', manglik),
        row('Rashi', 'राशि', k.moonSign.sign),
        row('Age', 'आयु', `${years} years ${months} months ${days} days`, `${years} वर्ष ${months} माह ${days} दिन`),
        row('Dasha Bhogya', 'दशा भोग्य', bhogya),
      ],
      panchang: [
        pakshaRow, tithiRow,
        row('Nakshatra', 'नक्षत्र', `${NAKSHATRAS[nak]} (${pada})`),
        hinduDayRow,
        row('English day', 'अंग्रेज़ी दिन', WEEKDAYS[weekday], WEEKDAYS_HI[weekday]),
        yogaRow, karanaRow, sunriseRow, sunsetRow,
      ],
      person: [
        ...genderRows,
        row('Birth date', 'जन्म दिनांक', date),
        timed('Birth time', 'जन्म समय', () => `${time}:00`),
        row('Birth day', 'जन्म दिन', WEEKDAYS[weekday], WEEKDAYS_HI[weekday]),
        // time from sunrise in ghati-pal-vipal: 60 ghati make a day, so one ghati is 24 minutes
        !timeKnown ? row('Ishtkaal', 'इष्टकाल', ...NEED_TIME) : placed('Ishtkaal', 'इष्टकाल', () => hms(((born - hinduDay.rise) / 1000) * 2.5).replaceAll(':', '-')),
        birthPlace,
        row('Time zone', 'टाइम ज़ोन', '5.5'),
        placed('Latitude', 'अक्षांश', () => `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}`),
        placed('Longitude', 'रेखांश', () => `${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`),
        placed('Local time correction', 'स्थानीय समय संशोधन', () => `${correction < 0 ? '-' : '+'}${hms(correction)}`),
        row('War time correction', 'युद्ध कालिक संशोधन', '00:00:00'),
        !timeKnown ? row('Local mean time', 'स्थानीय औसत समय', ...NEED_TIME) : placed('Local mean time', 'स्थानीय औसत समय', () => hms((clockSeconds + correction + 86_400) % 86_400)),
        timed('Birth time (GMT)', 'जन्म समय - जीएमटी', () => timeOfDay(new Date(born.getTime() - IST))),
        tithiRow, hinduDayRow, pakshaRow, yogaRow, karanaRow, sunriseRow, sunsetRow,
        placed('Day duration', 'दिन अवधि', () => hms((day.set - day.rise) / 1000)),
      ],
    },
  };
}
