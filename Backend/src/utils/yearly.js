/**
 * The yearly pages (rashifal by topic, gochar, muhurat, eclipses, retrograde, numerology, Chinese, KP, Varshphal).
 * Everything is worked out here with `astronomy-engine`; no outside service. Times are India time, place New Delhi.
 * Every result has one shape, so the app needs one screen: { title, note, sections: [{ heading, text, rows: [{ title, sub, badge, tone }] }] }.
 */
import * as Astronomy from 'astronomy-engine';
import { SIGNS, ayanamsa } from './jyotish.js';
import { NAKSHATRAS, buildKundli, parseBirth, ascendant } from './kundli.js';

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const DELHI = new Astronomy.Observer(28.6139, 77.209, 216);
const norm = (d) => ((d % 360) + 360) % 360;
const ist = (date) => new Date(date.getTime() + IST);
const fmt = (date, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => ist(date).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
const clock = (date) => ist(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' });
const noon = (y, m, d) => new Date(Date.UTC(y, m, d, 6, 30));
const daysOf = (year) => Array.from({ length: (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY }, (_, i) => noon(year, 0, i + 1));

const tropical = (name, date) => {
  if (name === 'Sun') return Astronomy.SunPosition(date).elon;
  if (name === 'Moon') return Astronomy.EclipticGeoMoon(date).lon;
  if (name === 'Rahu' || name === 'Ketu') {
    const T = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);
    return norm(125.04452 - 1934.136261 * T + (name === 'Ketu' ? 180 : 0));
  }
  return Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body[name], date, true)).elon;
};
const sidereal = (name, date) => norm(tropical(name, date) - ayanamsa(date));
const signOf = (name, date) => Math.floor(sidereal(name, date) / 30);
const houseOf = (name, signIdx, date) => ((signOf(name, date) - signIdx + 12) % 12) + 1;

const memo = new Map();
const once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); };

// ---------- gochar ----------
const GOCHAR_TEXT = {
  Jupiter: ['growth of self and confidence', 'money, family and speech', 'effort and courage', 'home and property', 'children, study and love', 'health, debts and rivals', 'marriage and partnership', 'sudden changes and research', 'luck, dharma and travel', 'career and status', 'income and gains', 'expenses and foreign matters'],
};
const HOUSE_AREA = GOCHAR_TEXT.Jupiter;
const GOOD = { Jupiter: [2, 5, 7, 9, 11], Saturn: [3, 6, 11], Rahu: [3, 6, 10, 11], Ketu: [3, 6, 11] };

/** Every sign change of a planet in the year. */
const ingresses = (planet, year) => once(`in:${planet}:${year}`, () => {
  const out = [];
  let prev = signOf(planet, noon(year - 1, 11, 31));
  for (const d of daysOf(year)) {
    const s = signOf(planet, d);
    if (s !== prev) out.push({ date: d, from: prev, to: s });
    prev = s;
  }
  return out;
});

function gochar(planet, year, signIdx) {
  const moves = ingresses(planet, year);
  const start = signOf(planet, noon(year, 0, 1));
  const list = [{ date: noon(year, 0, 1), to: start }, ...moves];
  return {
    title: `${planet} Gochar ${year}`,
    sections: [{
      heading: signIdx == null ? 'Movement through the signs' : `Effect on ${SIGNS[signIdx]} (Moon sign)`,
      rows: list.map((m, i) => {
        const house = signIdx == null ? null : ((m.to - signIdx + 12) % 12) + 1;
        const good = house && GOOD[planet].includes(house);
        return {
          title: `${i === 0 && !m.from ? 'From 1 Jan' : fmt(m.date)} · ${planet} in ${SIGNS[m.to]}`,
          sub: house ? `House ${house} from your sign: ${HOUSE_AREA[house - 1]}.` : '',
          badge: house ? (good ? 'Favourable' : 'Go carefully') : '',
          tone: good ? 'good' : 'warn',
        };
      }),
    }],
    note: moves.length ? '' : `${planet} stays in ${SIGNS[start]} for the whole of ${year}.`,
  };
}

// ---------- retrograde ----------
const retroRanges = (planet, year) => once(`re:${planet}:${year}`, () => {
  const isRetro = (d) => ((tropical(planet, new Date(d.getTime() + DAY)) - tropical(planet, d) + 540) % 360) - 180 < 0;
  const out = [];
  let from = null;
  // a little before and after the year, so a period crossing New Year shows its real dates
  for (let t = noon(year - 1, 7, 1).getTime(); t <= noon(year + 1, 4, 31).getTime(); t += DAY) {
    const d = new Date(t);
    const r = isRetro(d);
    if (r && !from) from = d;
    if (!r && from) { if (ist(d).getUTCFullYear() >= year && ist(from).getUTCFullYear() <= year) out.push({ from, to: d }); from = null; }
  }
  return out;
});

function retrograde(planets, year, title) {
  return {
    title,
    sections: planets.map((p) => {
      const rows = retroRanges(p, year).map((r) => ({
        title: `${fmt(r.from)} → ${fmt(r.to)}`,
        sub: `Starts in ${SIGNS[signOf(p, r.from)]}, ends in ${SIGNS[signOf(p, r.to)]}`,
        badge: `${Math.round((r.to - r.from) / DAY)} days`,
        tone: 'warn',
      }));
      return { heading: `${p} retrograde (Vakri)`, rows, text: rows.length ? '' : `${p} is not retrograde in ${year}.` };
    }),
  };
}

// ---------- eclipses ----------
const altitude = (body, date) => {
  const eq = Astronomy.Equator(body, date, DELHI, true, true);
  return Astronomy.Horizon(date, DELHI, eq.ra, eq.dec, 'normal').altitude;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function lunarEclipses(year) {
  const rows = [];
  let e = Astronomy.SearchLunarEclipse(noon(year, 0, 1));
  while (ist(e.peak.date).getUTCFullYear() === year) {
    const peak = e.peak.date;
    const half = (e.sd_total || e.sd_partial || e.sd_penum) * 60_000;
    const [a, b] = [new Date(peak.getTime() - half), new Date(peak.getTime() + half)];
    const seen = [a, peak, b].some((d) => altitude(Astronomy.Body.Moon, d) > 0);
    const faint = e.kind === 'penumbral';
    rows.push({
      title: `${fmt(peak)} · ${cap(e.kind)} lunar eclipse`,
      sub: `Peak ${clock(peak)} IST, Moon in ${SIGNS[signOf('Moon', peak)]}. ${faint ? 'A penumbral eclipse has no Sutak.' : seen ? 'Sutak begins 9 hours before it.' : 'Not seen from India, so no Sutak here.'}`,
      badge: seen ? 'Visible in India' : 'Not visible',
      tone: seen && !faint ? 'warn' : 'good',
    });
    e = Astronomy.NextLunarEclipse(e.peak);
  }
  return { title: `Chandra Grahan ${year}`, sections: [{ heading: 'Lunar eclipses', rows }] };
}

function solarEclipses(year) {
  const rows = [];
  let e = Astronomy.SearchGlobalSolarEclipse(noon(year, 0, 1));
  while (ist(e.peak.date).getUTCFullYear() === year) {
    const peak = e.peak.date;
    const local = Astronomy.SearchLocalSolarEclipse(new Date(peak.getTime() - 2 * DAY), DELHI);
    const same = Math.abs(local.peak.time.date - peak) < DAY;
    const seen = same && [local.partial_begin, local.peak, local.partial_end].some((p) => p.altitude > 0);
    rows.push({
      title: `${fmt(peak)} · ${cap(e.kind)} solar eclipse`,
      sub: seen
        ? `Delhi: ${clock(local.partial_begin.time.date)} to ${clock(local.partial_end.time.date)} IST. Sutak begins 12 hours before it.`
        : 'Not seen from Delhi, so no Sutak here.',
      badge: seen ? 'Visible in India' : 'Not visible',
      tone: seen ? 'warn' : 'good',
    });
    e = Astronomy.NextGlobalSolarEclipse(e.peak);
  }
  return { title: `Surya Grahan ${year}`, sections: [{ heading: 'Solar eclipses', rows }] };
}

// ---------- muhurat ----------
const nak = (...names) => names.map((n) => NAKSHATRAS.indexOf(n));
const WEEK = [1, 3, 4, 5]; // Monday, Wednesday, Thursday, Friday
const UTTARAYAN = [9, 10, 0, 1, 2]; // Sun in Makar .. Mithun (Meena is left out: kharmas)
const PHALGUNI = ['Uttara Phalguni', 'Uttara Ashadha', 'Uttara Bhadrapada'];
const MUHURAT = {
  vivah: { name: 'Vivah', tithi: [2, 3, 5, 7, 10, 11, 12, 13], days: WEEK, sun: [0, 1, 2, 7, 9, 10], asta: true, nak: nak('Rohini', 'Mrigashira', 'Magha', 'Hasta', 'Swati', 'Anuradha', 'Mula', 'Revati', ...PHALGUNI) },
  mundan: { name: 'Mundan', tithi: [2, 3, 5, 7, 10, 11, 13], days: WEEK, sun: UTTARAYAN, asta: true, nak: nak('Ashwini', 'Mrigashira', 'Punarvasu', 'Pushya', 'Hasta', 'Chitra', 'Swati', 'Jyeshtha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Revati') },
  grihapravesh: { name: 'Griha Pravesh', tithi: [2, 3, 5, 7, 10, 11, 13], days: WEEK, sun: [9, 10, 0, 1], asta: true, nak: nak('Rohini', 'Mrigashira', 'Chitra', 'Anuradha', 'Revati', 'Dhanishta', 'Shatabhisha', ...PHALGUNI) },
  namkaran: { name: 'Namkaran', tithi: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13], days: WEEK, nak: nak('Ashwini', 'Rohini', 'Mrigashira', 'Punarvasu', 'Pushya', 'Hasta', 'Swati', 'Anuradha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Revati', ...PHALGUNI) },
  annaprashan: { name: 'Annaprashan', tithi: [2, 3, 5, 7, 10, 13, 15], days: WEEK, nak: nak('Ashwini', 'Rohini', 'Mrigashira', 'Punarvasu', 'Pushya', 'Hasta', 'Chitra', 'Swati', 'Anuradha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Revati', ...PHALGUNI) },
  karnavedh: { name: 'Karnavedh', tithi: [2, 3, 5, 6, 7, 10, 11, 12, 13], days: WEEK, nak: nak('Ashwini', 'Mrigashira', 'Punarvasu', 'Pushya', 'Hasta', 'Chitra', 'Anuradha', 'Shravana', 'Dhanishta', 'Revati') },
  vidyarambh: { name: 'Vidyarambh', tithi: [2, 3, 5, 6, 10, 11, 12], days: [0, ...WEEK], sun: UTTARAYAN, asta: true, nak: nak('Ashwini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Hasta', 'Chitra', 'Swati', 'Shravana', 'Dhanishta', 'Revati') },
};

/** Tithi, nakshatra and so on at sunrise, for every day of the year. */
const almanac = (year) => once(`al:${year}`, () => daysOf(year).map((d) => {
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, DELHI, 1, new Date(d.getTime() - 12 * 3_600_000), 1).date;
  const phase = Astronomy.MoonPhase(rise);
  const sun = Astronomy.SunPosition(rise).elon;
  const gap = (body) => Math.abs(((tropical(body, rise) - sun + 540) % 360) - 180);
  return {
    date: d, rise, weekday: ist(d).getUTCDay(),
    tithi: Math.floor(phase / 12) + 1, // 1..15 waxing, 16..30 waning
    nak: Math.floor(sidereal('Moon', rise) / (360 / 27)),
    sun: signOf('Sun', rise),
    asta: gap('Jupiter') < 11 || gap('Venus') < 9, // Guru or Shukra hidden by the Sun
  };
}));

// Bhadra is the Vishti karana; no shubh work is done while it runs
const isBhadra = (date) => { const k = Math.floor(Astronomy.MoonPhase(date) / 6); return k >= 1 && k <= 56 && k % 7 === 0; };
/** Vyatipata and Vaidhriti: the two yogas that rule a day out. */
const badYoga = (date) => [16, 26].includes(Math.floor(norm(sidereal('Sun', date) + sidereal('Moon', date)) / (360 / 27)) % 27);
const SHUBH_LAGNA = [1, 2, 5, 6, 8, 11]; // Vrishabh, Mithun, Kanya, Tula, Dhanu, Meen
const STEP = 10 * 60_000;

/** The times of the day when a good sign is rising and Bhadra is not running. Vivah may go on into the night. */
const lagnaWindows = (rise, night) => {
  const end = night ? rise.getTime() + 20 * 3_600_000 : Astronomy.SearchRiseSet(Astronomy.Body.Sun, DELHI, -1, rise, 1).date.getTime();
  const out = [];
  let open = null;
  for (let t = rise.getTime(); t <= end + STEP; t += STEP) {
    const d = new Date(t);
    const sign = Math.floor(norm(ascendant(d, DELHI.latitude, DELHI.longitude) - ayanamsa(d)) / 30);
    const fine = t <= end && SHUBH_LAGNA.includes(sign) && !isBhadra(d);
    if (open && (!fine || open.sign !== sign)) { out.push(open); open = null; }
    if (fine) open = open ? { ...open, to: d } : { sign, from: d, to: d };
  }
  return out.filter((w) => w.to - w.from >= 3 * STEP);
};

const muhuratRow = (a, windows) => ({
  date: ist(a.date).toISOString().slice(0, 10),
  title: fmt(a.date, { weekday: 'long', day: 'numeric', month: 'short' }),
  sub: [
    `${NAKSHATRAS[a.nak]} · ${a.tithi === 30 ? 'Amavasya' : `${a.tithi <= 15 ? 'Shukla' : 'Krishna'} ${a.tithi === 15 ? 'Purnima' : `tithi ${((a.tithi - 1) % 15) + 1}`}`} · sunrise ${clock(a.rise)}`,
    windows.length ? `Shubh lagna: ${windows.slice(0, 3).map((w) => `${SIGNS[w.sign]} ${clock(w.from)} to ${clock(w.to)}`).join(', ')}` : '',
  ].filter(Boolean).join('. '),
  badge: 'Shubh', tone: 'good',
});

const byMonth = (year, rows) => Array.from({ length: 12 }, (_, m) => ({
  heading: fmt(noon(year, m, 15), { month: 'long', year: 'numeric' }),
  rows: rows.filter((r) => Number(r.date.slice(5, 7)) === m + 1),
})).filter((s) => s.rows.length);

function muhurat(key, year) {
  const rule = MUHURAT[key];
  const rows = almanac(year).filter((a) => {
    const t = a.tithi === 30 ? 30 : ((a.tithi - 1) % 15) + 1;
    return rule.tithi.includes(t) && a.tithi !== 30 && rule.days.includes(a.weekday) && rule.nak.includes(a.nak)
      && (!rule.sun || rule.sun.includes(a.sun)) && !(rule.asta && a.asta) && !badYoga(a.rise);
  }).flatMap((a) => {
    const windows = lagnaWindows(a.rise, key === 'vivah');
    return windows.length ? [muhuratRow(a, windows)] : [];
  });
  return {
    title: `${rule.name} Muhurat ${year}`,
    note: 'Indicative dates and timings for New Delhi, from the tithi, nakshatra, weekday, Sun sign, yoga, Bhadra and lagna. Please confirm with an astrologer for your family.',
    sections: byMonth(year, rows),
  };
}

export const isMuhurat = (topic) => Boolean(MUHURAT[topic]);
/** The calculated list with the astrologer's own changes: dates taken out, dates added, and a note on either. */
export function editMuhurat(page, key, year, edits) {
  const changes = edits.filter((e) => e.date.startsWith(`${year}-`));
  if (!changes.length) return page;
  const rows = new Map(page.sections.flatMap((s) => s.rows).map((r) => [r.date, r]));
  for (const e of changes) {
    if (e.action === 'remove') { rows.delete(e.date); continue; }
    const a = almanac(year).find((x) => ist(x.date).toISOString().slice(0, 10) === e.date);
    if (!a) continue; // not a real date
    const row = rows.get(e.date) || muhuratRow(a, lagnaWindows(a.rise, key === 'vivah'));
    rows.set(e.date, { ...row, sub: e.note ? `${row.sub}. ${e.note}` : row.sub });
  }
  return { ...page, sections: byMonth(year, [...rows.values()].sort((a, b) => a.date.localeCompare(b.date))) };
}

// ---------- yearly rashifal by topic ----------
// for each topic: the quick planet that marks its good months, the houses it likes, and what to say
const TOPICS = {
  rashifal: { name: 'Rashifal', planet: 'Sun', houses: [3, 6, 10, 11], good: 'A supportive year overall. Start what you have been putting off.', mixed: 'A mixed year: steady effort brings results, haste does not.', care: 'A year to build patiently. Look after health and savings.' },
  love: { name: 'Love Rashifal', planet: 'Venus', houses: [1, 2, 3, 4, 5, 8, 9, 11, 12], good: 'Warmth grows in relationships. A good time to express your feelings or plan marriage.', mixed: 'Love stays steady if you give it time and talk openly.', care: 'Avoid ego clashes and doubts. Patience protects the relationship.' },
  career: { name: 'Career Rashifal', planet: 'Sun', houses: [3, 6, 10, 11], good: 'Recognition, new roles or business growth are well supported.', mixed: 'Work moves at a normal pace. Improve a skill and finish what is pending.', care: 'Do not change jobs or take business risks in a hurry.' },
  education: { name: 'Education Rashifal', planet: 'Mercury', houses: [2, 4, 6, 8, 10, 11], good: 'Concentration is strong. Good results in exams and admissions are likely with regular study.', mixed: 'Results follow your routine. Revise often.', care: 'Distractions are likely. Keep a timetable and ask teachers for help early.' },
  finance: { name: 'Finance Rashifal', planet: 'Venus', houses: [1, 2, 4, 5, 9, 11], good: 'Income and savings can grow. A good year for planned investment.', mixed: 'Money comes and goes. Budget before large purchases.', care: 'Avoid loans, lending and speculation. Keep an emergency fund.' },
  lalkitab: { name: 'Lal Kitab Rashifal', planet: 'Sun', houses: [3, 6, 10, 11], good: 'The year favours you. Keep your word and respect elders.', mixed: 'Small, regular remedies keep things smooth.', care: 'Move carefully and do the remedies below regularly.' },
};
const UPAY = [
  'Apply a saffron or turmeric tilak each morning.', 'Offer yellow sweets at a temple on Thursdays.', 'Respect your sisters and give green fodder to a cow.',
  'Serve your mother and keep water in a silver vessel.', 'Feed children and keep your promises.', 'Feed stray dogs and clear small debts.',
  'Share sweets with your partner and avoid quarrels at home.', 'Donate black sesame on Saturdays.', 'Seek the blessings of elders before new work.',
  'Offer water to the rising Sun.', 'Donate food to the needy once a month.', 'Keep the bedroom clean and light a lamp in the evening.',
];

function yearly(key, year, signIdx) {
  const t = TOPICS[key];
  const mid = noon(year, 6, 1);
  const houses = ['Jupiter', 'Saturn', 'Rahu'].map((p) => ({ p, house: houseOf(p, signIdx, mid) }));
  const score = houses.filter((h) => GOOD[h.p].includes(h.house)).length;
  const months = Array.from({ length: 12 }, (_, m) => {
    const good = t.houses.includes(houseOf(t.planet, signIdx, noon(year, m, 15)));
    return { title: fmt(noon(year, m, 15), { month: 'long' }), sub: `${t.planet} in house ${houseOf(t.planet, signIdx, noon(year, m, 15))}`, badge: good ? 'Good' : 'Take care', tone: good ? 'good' : 'warn' };
  });
  const sections = [
    { heading: `${SIGNS[signIdx]} in ${year}`, text: score >= 2 ? t.good : score === 1 ? t.mixed : t.care },
    { heading: 'Main planets this year', rows: houses.map(({ p, house }) => ({ title: `${p} in house ${house}`, sub: cap(`${HOUSE_AREA[house - 1]}.`), badge: GOOD[p].includes(house) ? 'Favourable' : 'Go carefully', tone: GOOD[p].includes(house) ? 'good' : 'warn' })) },
    { heading: 'Month by month', rows: months },
  ];
  if (key === 'lalkitab') sections.push({ heading: 'Lal Kitab upay', rows: houses.map(({ p, house }) => ({ title: `For ${p}`, sub: UPAY[house - 1] })) });
  return { title: `${t.name} ${year}`, note: 'Read by Moon sign (chandra rashi), from the planets’ positions. Astrology is guidance, not a guarantee.', sections };
}

// ---------- numerology ----------
const digits = (n) => { let s = n; while (s > 9) s = String(s).split('').reduce((a, c) => a + Number(c), 0); return s; };
const NUMBER = [
  ['New beginnings', 'Take the lead and start something of your own.'], ['Partnership', 'Cooperate, be patient and value relationships.'], ['Expression', 'Creativity and social life flourish.'],
  ['Hard work', 'Build foundations; discipline pays.'], ['Change', 'Travel and new chances arrive. Stay flexible.'], ['Family', 'Responsibility at home, love and service.'],
  ['Reflection', 'Study, research and look within.'], ['Power and money', 'Ambition and career rewards, handled fairly.'], ['Completion', 'Close old chapters and give generously.'],
];
function numerology(year, dob) {
  const [, m, d] = dob.split('-').map(Number);
  const row = (n, label) => ({ title: `${label}: ${n}`, sub: `${NUMBER[n - 1][0]}. ${NUMBER[n - 1][1]}` });
  const personal = digits(digits(d) + digits(m) + digits(year));
  return { title: `Numerology ${year}`, sections: [{ heading: 'Your numbers', rows: [row(personal, 'Personal year'), row(digits(d), 'Moolank (birth number)'), row(digits(Number(dob.replace(/-/g, '').split('').reduce((a, c) => a + Number(c), 0))), 'Bhagyank (destiny number)')] }] };
}

// ---------- Chinese horoscope ----------
const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
/** The new moon between 21 January and 20 February starts the Chinese year. */
const chineseNewYear = (y) => Astronomy.SearchMoonPhase(0, new Date(Date.UTC(y, 0, 20, 16)), 32).date;
const animalOf = (y) => (((y - 4) % 12) + 12) % 12;
function chinese(year, dob) {
  const born = new Date(`${dob}T12:00:00+08:00`);
  const by = born.getUTCFullYear();
  const mine = animalOf(born < chineseNewYear(by) ? by - 1 : by);
  const theirs = animalOf(year);
  const gap = (theirs - mine + 12) % 12;
  const [tone, text] = gap === 6 ? ['warn', 'The year stands opposite your sign: avoid big risks and keep your plans simple.']
    : gap === 0 ? ['warn', 'Your own sign’s year (Ben Ming Nian): changes are likely, so act with care.']
      : [4, 8].includes(gap) ? ['good', 'The year’s animal is your friend: a good time for new plans, work and relationships.']
        : ['good', 'A balanced year: steady effort and good manners bring progress.'];
  return {
    title: `Chinese Rashifal ${year}`,
    sections: [{ heading: `You are a ${ANIMALS[mine]}`, text: `${year} is the year of the ${ANIMALS[theirs]}, starting ${fmt(chineseNewYear(year))}.`, rows: [{ title: `${ANIMALS[mine]} in the year of the ${ANIMALS[theirs]}`, sub: text, badge: tone === 'good' ? 'Favourable' : 'Go carefully', tone }] }],
  };
}

// ---------- KP ----------
const LORDS = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
const SIGN_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const kpLords = (lon) => {
  const span = 360 / 27;
  const star = Math.floor(lon / span) % 9;
  let left = ((lon % span) / span) * 120;
  let i = star;
  while (left >= LORDS[i][1]) { left -= LORDS[i][1]; i = (i + 1) % 9; }
  return { sign: SIGN_LORD[Math.floor(lon / 30)], star: LORDS[star][0], sub: LORDS[i][0] };
};
/** The Krishnamurti ayanamsa is about 5' 48" less than Lahiri. */
const KP_SHIFT = 0.0967;
function kp({ dob, time, place }) {
  const k = buildKundli({ dob, time, place });
  const row = (name, raw) => {
    const lon = norm(raw + KP_SHIFT);
    const l = kpLords(lon);
    return { title: `${name} · ${SIGNS[Math.floor(lon / 30)]} ${(lon % 30).toFixed(2)}°`, sub: `Sign lord ${l.sign} · Star lord ${l.star} · Sub lord ${l.sub}` };
  };
  const rows = k.planets.map((p) => row(p.name, p.longitude));
  if (k.lagna) rows.unshift(row('Ascendant', (k.lagna.signNo - 1) * 30 + k.lagna.degree));
  return { title: 'KP System', note: k.birth.timeKnown ? '' : 'Birth time was not given, so noon is used; sub lords need the exact time.', sections: [{ heading: 'KP planet positions', rows }] };
}

// ---------- Varshphal (solar return) ----------
function varshphal(year, { dob, time, place }) {
  const natal = buildKundli({ dob, time, place });
  const sun = natal.planets[0].longitude;
  const [by, m, d] = dob.split('-').map(Number);
  const near = new Date(Date.UTC(year, m - 1, d));
  const at = Astronomy.SearchSunLongitude(norm(sun + ayanamsa(near)), new Date(near.getTime() - 6 * DAY), 12).date;
  const local = ist(at).toISOString();
  const chart = buildKundli({ dob: local.slice(0, 10), time: local.slice(11, 16), place, future: true });
  const age = year - by;
  const muntha = (natal.lagna.signNo - 1 + age) % 12;
  const house = ((muntha - (chart.lagna.signNo - 1) + 12) % 12) + 1;
  const good = [1, 2, 3, 5, 9, 10, 11].includes(house);
  return {
    title: `Varshphal ${year}`,
    sections: [
      { heading: `Year ${age + 1} of life`, text: `Varsha Pravesh: ${fmt(at)}, ${clock(at)} IST. Year Ascendant: ${chart.lagna.sign} (lord ${chart.lagna.lord}).` },
      { heading: 'Muntha', rows: [{ title: `${SIGNS[muntha]} · house ${house}`, sub: `Focus: ${HOUSE_AREA[house - 1]}.`, badge: good ? 'Favourable' : 'Go carefully', tone: good ? 'good' : 'warn' }] },
      { heading: 'Planets in the year chart', rows: chart.planets.map((p) => ({ title: `${p.name} in ${p.sign}`, sub: `House ${p.house}: ${HOUSE_AREA[p.house - 1]}` })) },
    ],
  };
}

// ---------- the one entry point ----------
const PLANET_GOCHAR = { guru: 'Jupiter', shani: 'Saturn', rahu: 'Rahu', ketu: 'Ketu' };
/** What each topic needs from the person: a sign, a date of birth, or full birth details. */
export const topicInput = (topic) => (TOPICS[topic] ? 'sign' : PLANET_GOCHAR[topic] ? 'optionalSign' : ['numerology', 'chinese'].includes(topic) ? 'dob' : ['kp', 'varshphal'].includes(topic) ? 'birth'
  : MUHURAT[topic] || ['chandra-grahan', 'surya-grahan', 'vakri', 'budh-vakri'].includes(topic) ? 'none' : null);

export function yearlyPage(topic, year, { signIdx = null, person = null } = {}) {
  if (TOPICS[topic]) return yearly(topic, year, signIdx);
  if (PLANET_GOCHAR[topic]) return gochar(PLANET_GOCHAR[topic], year, signIdx);
  if (MUHURAT[topic]) return once(`mu:${topic}:${year}`, () => muhurat(topic, year));
  if (topic === 'chandra-grahan') return once(`lu:${year}`, () => lunarEclipses(year));
  if (topic === 'surya-grahan') return once(`so:${year}`, () => solarEclipses(year));
  if (topic === 'vakri') return retrograde(['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], year, `Retrograde Planets ${year}`);
  if (topic === 'budh-vakri') return retrograde(['Mercury'], year, `Mercury Retrograde ${year}`);
  if (!person || !parseBirth(person.dob, person.time)) return null;
  if (topic === 'numerology') return numerology(year, person.dob);
  if (topic === 'chinese') return chinese(year, person.dob);
  if (topic === 'kp') return kp(person);
  return varshphal(year, person);
}

// used by the birth reports (reports.js)
export { signOf, houseOf, noon, fmt, clock, HOUSE_AREA, GOOD, sidereal };
