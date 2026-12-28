/**
 * Birth reports (life, daily, monthly, Sade Sati, Lagna, doshas, Lal Kitab, name letters, gemstones, planets).
 * All of them are read from the person's own chart, worked out on our server (see kundli.js); no outside service.
 * Same page shape as the yearly pages: { title, note, sections: [{ heading, text, rows: [{ title, sub, badge, tone }] }] }.
 * They are guidance from classical rules, written in plain words, and say so.
 */
import * as Astronomy from 'astronomy-engine';
import { SIGNS, predictionFor, moonSignAt, ayanamsa } from './jyotish.js';
import { buildKundli, parseBirth, NAKSHATRAS, LAGNA_TXT, DASHA_TXT, SIGN_LORD, NAME_LETTERS, PLANET_GEM, PLANET_DAY } from './kundli.js';
import { signOf, houseOf, noon, fmt, HOUSE_AREA, GOOD } from './yearly.js';

const DAY = 86_400_000;
const NOTE = 'Read from your birth chart by classical rules. Astrology is guidance, not a guarantee; for important decisions please talk to an astrologer.';
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const area = (h) => cap(HOUSE_AREA[h - 1]);
const row = (title, sub, badge, tone) => ({ title, sub, ...(badge && { badge, tone }) });
const good = (title, sub, badge = 'Good') => row(title, sub, badge, 'good');
const care = (title, sub, badge = 'Careful') => row(title, sub, badge, 'warn');

const KARAKA = {
  Sun: 'soul, father, authority and health', Moon: 'mind, mother and emotions', Mars: 'energy, courage, property and brothers', Mercury: 'intellect, speech and business',
  Jupiter: 'wisdom, children, wealth and fortune', Venus: 'love, marriage, comforts and the arts', Saturn: 'discipline, karma, service and delay',
  Rahu: 'ambition, foreign matters and the unusual', Ketu: 'detachment, spirituality and past karma',
};
const EXALT = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6, Rahu: 1, Ketu: 7 };
const OWN = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10] };
/** Exalted, own sign or debilitated (signNo is 1 to 12). */
const dignity = (name, signNo) => {
  const s = signNo - 1;
  if (EXALT[name] === s) return 'exalted';
  if (OWN[name]?.includes(s)) return 'in its own sign';
  if (name !== 'Rahu' && name !== 'Ketu' && (EXALT[name] + 6) % 12 === s) return 'debilitated';
  return '';
};
const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

/** The chart and how to count houses from it: from the Lagna, or from the Moon when the birth place or time is not known. */
function view(person) {
  const k = buildKundli(person);
  if (!k) return null;
  const moon = k.planets[1];
  const fromLagna = k.lagna != null;
  const base = fromLagna ? k.lagna.signNo - 1 : moon.signNo - 1;
  const at = (signNo) => ((signNo - 1 - base + 12) % 12) + 1;
  const planet = (name) => k.planets.find((p) => p.name === name);
  const houseOfPlanet = (name) => at(planet(name).signNo);
  const lordOf = (h) => SIGN_LORD[(base + h - 1) % 12];
  const signOfHouse = (h) => SIGNS[(base + h - 1) % 12];
  const note = fromLagna ? '' : 'The birth place or time was not given, so houses are counted from your Moon sign. Add both for a reading from the Lagna.';
  return { k, moon, fromLagna, base, at, planet, houseOfPlanet, lordOf, signOfHouse, note, moonIdx: moon.signNo - 1 };
}
const nowIso = () => new Date();

const page = (title, v, sections, extra = '') => ({ title, note: [v?.note, extra, NOTE].filter(Boolean).join(' '), sections });

/**
 * Every planet gets one of three words. Good: exalted, in its own sign, or in a house that suits it. Bad: debilitated,
 * or in the 6th, 8th or 12th without that strength. Average: the rest.
 */
const verdict = (title, sub, strong, weak) => (strong ? good(title, sub) : weak ? row(title, sub, 'Bad', 'bad') : row(title, sub, 'Average', 'warn'));

// ---------- life ----------
const AREAS = [[1, 'Self and health'], [2, 'Wealth and family'], [4, 'Home and peace of mind'], [5, 'Children and education'], [7, 'Marriage and partnership'], [10, 'Career and status'], [11, 'Gains and friends']];
function life(v) {
  const { k } = v;
  const cur = k.dasha.list.find((d) => d.current);
  const antar = k.dasha.antar.find((d) => d.current);
  const areas = AREAS.map(([h, label]) => {
    const lord = v.lordOf(h);
    const where = v.houseOfPlanet(lord);
    const strong = [1, 4, 5, 7, 9, 10].includes(where);
    const mid = [2, 3, 11].includes(where);
    const inside = k.planets.filter((p) => v.at(p.signNo) === h).map((p) => p.name);
    const sub = `${v.signOfHouse(h)} rules this house; its lord ${lord} sits in house ${where} (${HOUSE_AREA[where - 1]}).${inside.length ? ` ${inside.join(', ')} ${inside.length > 1 ? 'are' : 'is'} placed here.` : ''}`;
    return strong ? good(label, sub, 'Strong') : mid ? good(label, sub, 'Supportive') : care(label, sub, 'Needs effort');
  });
  return page('Life Report', v, [
    { heading: 'Your chart at a glance', rows: [
      ...(k.lagna ? [row('Ascendant (Lagna)', `${k.lagna.sign}, lord ${k.lagna.lord}`)] : []),
      row('Moon sign (Rashi)', `${k.moonSign.sign}, lord ${k.moonSign.lord}`), row('Nakshatra', `${k.nakshatra.name}, pada ${k.nakshatra.pada}, lord ${k.nakshatra.lord}`), row('Sun sign', k.sunSign),
    ] },
    { heading: 'Your nature', text: k.lagna ? LAGNA_TXT[k.lagna.signNo - 1] : `Your mind and emotions follow the nature of ${k.moonSign.sign}.` },
    { heading: 'Life areas', rows: areas },
    ...(cur ? [{ heading: 'The period you are in now', text: `Mahadasha of ${cur.lord} (${cur.from} to ${cur.to})${antar ? `, Antardasha of ${antar.lord} until ${antar.to}` : ''}.\n${DASHA_TXT[cur.lord]}` }] : []),
    { heading: 'Doshas', rows: [k.manglik.isManglik ? care('Mangal Dosha', 'Present from the Lagna. See the Mangal Dosh report.', 'Present') : good('Mangal Dosha', 'Not present from the Lagna.', 'None')] },
  ]);
}

// ---------- the current time: daily and monthly ----------
const TARA = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyari', 'Sadhaka', 'Vadha', 'Mitra', 'Ati-Mitra'];
const TARA_GOOD = [false, true, false, true, false, true, false, true, true];
const CHANDRA_GOOD = [1, 3, 6, 7, 10, 11];
function daily(v) {
  const { k } = v;
  const now = nowIso();
  const todayMoon = moonSignAt(noon(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const house = (SIGNS.indexOf(todayMoon) - v.moonIdx + 12) % 12 + 1;
  const nak = NAKSHATRAS.indexOf(k.nakshatra.name);
  const todayNak = Math.floor(moonLongitude(now) / (360 / 27));
  const tara = (todayNak - nak + 27) % 9;
  const p = predictionFor(k.moonSign.sign, now);
  return page(`Daily Report · ${fmt(now, { weekday: 'long', day: 'numeric', month: 'long' })}`, v, [
    { heading: `Today for ${k.moonSign.sign} (your Moon sign)`, text: p.textEn },
    { heading: 'Moon today', rows: [
      row('Moon is in', `${todayMoon}, house ${house} from your Moon sign`),
      CHANDRA_GOOD.includes(house) ? good('Chandra Bala', 'The Moon is well placed for you today.', 'Good') : care('Chandra Bala', 'The Moon is not at its best for you today. Keep plans simple.', 'Average'),
      TARA_GOOD[tara] ? good('Tara Bala', `${TARA[tara]} tara: today's nakshatra supports you.`, 'Good') : care('Tara Bala', `${TARA[tara]} tara: go carefully with new or risky work.`, 'Careful'),
    ] },
  ]);
}
// the Moon's sidereal longitude now
const moonLongitude = (date) => (((Astronomy.EclipticGeoMoon(date).lon - ayanamsa(date)) % 360) + 360) % 360;

const TRANSIT = ['Sun', 'Mars', 'Mercury', 'Venus', 'Jupiter', 'Saturn', 'Rahu'];
const TRANSIT_GOOD = { Sun: [3, 6, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Jupiter: GOOD.Jupiter, Saturn: GOOD.Saturn, Rahu: GOOD.Rahu };
function monthly(v) {
  const now = nowIso();
  const mid = noon(now.getUTCFullYear(), now.getUTCMonth(), 15);
  const rows = TRANSIT.map((p) => {
    const h = houseOf(p, v.moonIdx, mid);
    const ok = TRANSIT_GOOD[p].includes(h);
    return row(`${p} in house ${h}`, `${area(h)}.`, ok ? 'Favourable' : 'Go carefully', ok ? 'good' : 'warn');
  });
  const score = rows.filter((r) => r.tone === 'good').length;
  return page(`Monthly Report · ${fmt(now, { month: 'long', year: 'numeric' })}`, v, [
    { heading: `This month for ${v.k.moonSign.sign}`, text: score >= 5 ? 'A supportive month. Start what you have been putting off and keep up your effort.' : score >= 3 ? 'A mixed month. Steady work brings results; haste does not.' : 'A month to go slowly. Look after health and savings, and avoid big risks.' },
    { heading: 'Planets this month (from your Moon sign)', rows },
  ], 'Planets are counted from your Moon sign (gochar).');
}

// ---------- Sade Sati and Dhaiya ----------
function saturnRuns(v, from, to) {
  const runs = [];
  for (let t = from; t <= to; t += 7 * DAY) {
    const sign = signOf('Saturn', new Date(t));
    if (!runs.length || runs.at(-1).sign !== sign) runs.push({ sign, from: t, to: t });
    else runs.at(-1).to = t;
  }
  // brief back-and-forth steps across a border (retrograde) are not new phases
  const clean = [];
  for (const r of runs) {
    if (clean.length && clean.at(-1).sign === r.sign) { clean.at(-1).to = r.to; continue; }
    if (clean.length && r.to - r.from < 100 * DAY && runs.indexOf(r) < runs.length - 1) { clean.at(-1).to = r.to; continue; }
    clean.push({ ...r });
  }
  return clean.map((r) => ({ ...r, off: (r.sign - v.moonIdx + 12) % 12 }));
}
function sadeSati(v) {
  const now = Date.now();
  const runs = saturnRuns(v, now - 32 * 365.25 * DAY, now + 32 * 365.25 * DAY);
  const KIND = { 11: 'sade', 0: 'sade', 1: 'sade', 3: 'dhaiya4', 7: 'dhaiya8' };
  // Saturn turning back over a border (retrograde) makes one period, not several
  const groups = [];
  for (const r of runs.filter((x) => KIND[x.off])) {
    const g = groups.at(-1);
    if (g && g.kind === KIND[r.off] && r.from - g.to < 400 * DAY) { g.to = r.to; g.runs.push(r); } else groups.push({ kind: KIND[r.off], from: r.from, to: r.to, runs: [r] });
  }
  const month = (t) => fmt(new Date(t), { month: 'short', year: 'numeric' });
  const running = (g) => g.from <= now && now <= g.to + 7 * DAY;
  const WHAT = {
    sade: ['Sade Sati', 'Saturn passes your Moon sign: through the 12th, 1st and 2nd signs from it, about seven and a half years. Health, mind, money and work need patience.'],
    dhaiya4: ['Dhaiya (Saturn 4th from Moon)', 'Peace at home, mother and comfort may be tested. It lasts about two and a half years.'],
    dhaiya8: ['Dhaiya (Ashtama Shani, 8th from Moon)', 'A testing time for health and sudden changes; go slowly. It lasts about two and a half years.'],
  };
  const peak = (g) => { const p = g.runs.filter((r) => r.off === 0); return p.length ? `Peak phase (Saturn over your Moon): ${month(p[0].from)} to ${month(p.at(-1).to)}.` : ''; };
  const cur = groups.find(running);
  const rows = groups.map((g) => ({ ...care(`${month(g.from)} to ${month(g.to)}`, `${WHAT[g.kind][1]} ${g.kind === 'sade' ? peak(g) : ''}`.trim(), WHAT[g.kind][0].split(' (')[0]), ...(running(g) && { badge: 'Running now' }) }));
  return page('Sade Sati Report', v, [
    { heading: 'Where you stand now', text: cur ? `${WHAT[cur.kind][0]} is running.\n${WHAT[cur.kind][1]}\nIt ends around ${month(cur.to)}.` : `You are not under Sade Sati or Dhaiya right now. Saturn is in ${SIGNS[signOf('Saturn', new Date())]} and your Moon sign is ${SIGNS[v.moonIdx]}.` },
    { heading: 'From 32 years ago to 32 years ahead', rows, text: rows.length ? '' : 'None in this period.' },
    { heading: 'What helps', rows: [good('Saturdays', 'Light a sesame-oil lamp under a peepal tree and donate black sesame, urad or mustard oil.', 'Upay'), good('Service', 'Help the poor, the old and workers; keep your word and be punctual.', 'Upay'), good('Mantra', 'Chant "Om Sham Shanaishcharaya Namah" or read Hanuman Chalisa.', 'Upay')] },
  ], 'Dates are approximate to the month.');
}

// ---------- Lagna ----------
const LAGNA_EXTRA = ['Ruled by Mars: energy, courage and speed.', 'Ruled by Venus: comfort, money and steadiness.', 'Ruled by Mercury: mind, speech and trade.', 'Ruled by the Moon: feelings, home and care.', 'Ruled by the Sun: pride, authority and creativity.', 'Ruled by Mercury: analysis, service and health.', 'Ruled by Venus: balance, partnerships and fairness.', 'Ruled by Mars: depth, research and willpower.', 'Ruled by Jupiter: faith, travel and higher learning.', 'Ruled by Saturn: duty, patience and ambition.', 'Ruled by Saturn: ideas, groups and independence.', 'Ruled by Jupiter: compassion, dreams and faith.'];
function lagnaReport(v) {
  const { k } = v;
  if (!k.lagna) return page('Lagna Report', v, [{ heading: 'Birth place and time needed', text: 'The rising sign (Lagna) needs the exact time and place of birth. Please enter both and try again.' }]);
  const lord = k.lagna.lord;
  const lh = v.houseOfPlanet(lord);
  const lp = v.planet(lord);
  const dg = dignity(lord, lp.signNo);
  const inLagna = k.planets.filter((p) => v.at(p.signNo) === 1).map((p) => p.name);
  const strong = [1, 4, 5, 7, 9, 10, 11, 2].includes(lh);
  return page(`Lagna Report · ${k.lagna.sign}`, v, [
    { heading: `${k.lagna.sign} ascendant, ${k.lagna.degree}°`, text: `${LAGNA_TXT[k.lagna.signNo - 1]} ${LAGNA_EXTRA[k.lagna.signNo - 1]}` },
    { heading: 'Lagna lord', rows: [(strong ? good : care)(`${lord} in ${lp.sign} (house ${lh})`, `${dg ? `${cap(lord)} is ${dg}. ` : ''}The lord of your Lagna sits in the house of ${HOUSE_AREA[lh - 1]}. ${strong ? 'This gives support to your health, confidence and path in life.' : 'This asks for extra effort and care of health and confidence.'}`, strong ? 'Supportive' : 'Needs effort')] },
    { heading: 'Planets in the Lagna', text: inLagna.length ? `${inLagna.join(', ')} ${inLagna.length > 1 ? 'are' : 'is'} placed in the first house and colour${inLagna.length > 1 ? '' : 's'} your personality.` : 'No planet is placed in the first house; the Lagna lord decides how your life unfolds.' },
    { heading: 'Lucky for you', rows: [row('Gemstone', PLANET_GEM[lord][0]), row('Metal', PLANET_GEM[lord][1]), row('Day', PLANET_DAY[lord])] },
  ]);
}

// ---------- Mangal Dosh ----------
function mangal(v) {
  const { k } = v;
  const mars = v.planet('Mars');
  const MANG = [1, 2, 4, 7, 8, 12];
  const hMoon = ((mars.signNo - 1 - v.moonIdx + 12) % 12) + 1;
  const venus = v.planet('Venus');
  const hVenus = ((mars.signNo - venus.signNo + 12) % 12) + 1;
  const fromLagna = k.lagna ? mars.house : null;
  const checks = [
    ...(fromLagna ? [[`From the Lagna: Mars in house ${fromLagna}`, MANG.includes(fromLagna)]] : []),
    [`From the Moon: Mars in house ${hMoon}`, MANG.includes(hMoon)],
    [`From Venus: Mars in house ${hVenus}`, MANG.includes(hVenus)],
  ];
  const hits = checks.filter(([, bad]) => bad).length;
  const cancel = [];
  if ([0, 7, 9].includes(mars.signNo - 1)) cancel.push(`Mars is in its own or exalted sign (${mars.sign}).`);
  const same = (name) => v.planet(name).signNo === mars.signNo;
  if (same('Jupiter')) cancel.push('Jupiter is with Mars, which softens the dosha.');
  if (same('Moon')) cancel.push('The Moon is with Mars, which softens the dosha.');
  const level = hits === 0 ? 'None' : cancel.length ? 'Reduced' : hits >= 2 ? 'High' : 'Medium';
  return page('Mangal Dosh Report', v, [
    { heading: 'Result', rows: [(hits ? care : good)(hits ? `Mangal Dosha: ${level}` : 'No Mangal Dosha', hits ? `Mars troubles marriage houses in ${hits} of the ${checks.length} ways it is checked.` : 'Mars is not in a marriage-sensitive house from the Lagna, Moon or Venus.', level)] },
    { heading: 'How it was checked', rows: checks.map(([t, bad]) => (bad ? care(t, 'Mars sits in a sensitive house (1, 2, 4, 7, 8 or 12).', 'Dosha') : good(t, 'Not a sensitive house.', 'Clear'))) },
    ...(hits && cancel.length ? [{ heading: 'Softening factors', rows: cancel.map((c) => good(c, '', 'Relief')) }] : []),
    ...(hits ? [{ heading: 'What helps', rows: [good('Tuesdays', 'Read Hanuman Chalisa, offer red flowers and sindoor to Hanuman, and donate red lentils.', 'Upay'), good('Marriage', 'Marrying another Manglik, or after careful matching, is the usual advice. Match the chart with an astrologer before the wedding.', 'Advice')] }] : []),
  ]);
}

// ---------- Kaalsarp Dosh ----------
const KAAL_NAMES = ['Anant', 'Kulik', 'Vasuki', 'Shankhpal', 'Padma', 'Mahapadma', 'Takshak', 'Karkotak', 'Shankhchud', 'Ghatak', 'Vishdhar', 'Sheshnag'];
function kaalsarp(v) {
  const { k } = v;
  const rahu = v.planet('Rahu').longitude;
  const others = k.planets.filter((p) => !['Rahu', 'Ketu'].includes(p.name));
  const ahead = others.filter((p) => ((((p.longitude - rahu) % 360) + 360) % 360) < 180).length;
  const rh = v.houseOfPlanet('Rahu');
  const kind = ahead === 7 ? 'full' : ahead === 0 ? 'full-reverse' : ahead === 6 || ahead === 1 ? 'partial' : 'none';
  const result = {
    full: [`Kaalsarp Dosha: ${KAAL_NAMES[rh - 1]} Kaalsarp`, 'All seven planets lie between Rahu and Ketu, so the dosha is present (Rahu in house ' + rh + ').', 'Present'],
    'full-reverse': [`Kaalsarp Dosha (reverse): ${KAAL_NAMES[rh - 1]} type`, 'All seven planets lie between Ketu and Rahu. Some astrologers call this the reverse (Ulta) Kaalsarp.', 'Present'],
    partial: ['Partial Kaalsarp (Ardha)', 'One planet is outside the Rahu-Ketu axis, so the dosha is partial and usually considered mild.', 'Partial'],
    none: ['No Kaalsarp Dosha', 'The planets are on both sides of the Rahu-Ketu axis.', 'None'],
  }[kind];
  return page('Kaalsarp Dosh Report', v, [
    { heading: 'Result', rows: [(kind === 'none' ? good : care)(...result.slice(0, 2), result[2])] },
    { heading: 'Rahu and Ketu', rows: [row(`Rahu in ${v.planet('Rahu').sign}`, `House ${rh}: ${area(rh)}.`), row(`Ketu in ${v.planet('Ketu').sign}`, `House ${v.houseOfPlanet('Ketu')}: ${area(v.houseOfPlanet('Ketu'))}.`)] },
    ...(kind !== 'none' ? [{ heading: 'What helps', rows: [good('Nag Panchami and Mondays', 'Offer water and milk to Lord Shiva and chant "Om Namah Shivaya".', 'Upay'), good('Mantra', 'Chant the Maha Mrityunjaya mantra or "Om Namo Bhagavate Vasudevaya".', 'Upay'), good('Charity', 'Feed the poor on Saturdays and care for dogs and birds.', 'Upay')] }] : []),
  ]);
}

// ---------- Moon sign ----------
const RASHI_TXT = ['Energetic, brave and quick to act. You like to lead and dislike waiting.', 'Patient, practical and fond of comfort, beauty and good food. You hold on to what you value.', 'Curious, witty and adaptable. You love to talk, learn and meet people.', 'Caring, sensitive and protective. Home, family and memory matter a great deal to you.', 'Warm, proud and generous. You like to be noticed and you lead with heart.', 'Careful, practical and helpful. You notice details and like to improve things.', 'Fair, charming and balanced. You seek harmony and are good in partnerships.', 'Deep, determined and private. You feel strongly and do not give up easily.', 'Hopeful, honest and free-spirited. You love travel, learning and big ideas.', 'Serious, patient and ambitious. You build slowly and last long.', 'Independent, thoughtful and friendly. You think ahead of your time.', 'Gentle, imaginative and spiritual. You feel for others and trust your intuition.'];
const RASHI_LETTERS = ['Chu Che Cho La Li Lu Le Lo A', 'I U E O Va Vi Vu Ve Vo', 'Ka Ki Ku Gha Ng Chha Ke Ko Ha', 'Hi Hu He Ho Da Di Du De Do', 'Ma Mi Mu Me Mo Ta Ti Tu Te', 'To Pa Pi Pu Sha Na Tha Pe Po', 'Ra Ri Ru Re Ro Ta Ti Tu Te', 'To Na Ni Nu Ne No Ya Yi Yu', 'Ye Yo Bha Bhi Bhu Dha Pha Dha Bhe', 'Bho Ja Ji Khi Khu Khe Kho Ga Gi', 'Gu Ge Go Sa Si Su Se So Da', 'Di Du Tha Jha Na De Do Cha Chi'];
function chandraRashi(v) {
  const { k } = v;
  const i = v.moonIdx;
  const pada = k.nakshatra.pada;
  return page(`Chandra Rashi · ${k.moonSign.sign}`, v, [
    { heading: `Moon sign: ${k.moonSign.sign} (${k.moonSign.signHi})`, text: RASHI_TXT[i], rows: [row('Rashi lord', k.moonSign.lord), row('Moon in', `${k.moonSign.sign} at ${v.moon.degree}°`)] },
    { heading: 'Nakshatra', rows: [row(`${k.nakshatra.name}, pada ${pada}`, `Nakshatra lord ${k.nakshatra.lord}. This lord starts your Vimshottari dasha.`), row('Name starts with', `${NAME_LETTERS[NAKSHATRAS.indexOf(k.nakshatra.name)][pada - 1]} (by nakshatra pada)`)] },
    { heading: 'Letters of your Rashi', text: RASHI_LETTERS[i] },
    { heading: 'Lucky for you', rows: [row('Gemstone', PLANET_GEM[k.moonSign.lord][0]), row('Day', PLANET_DAY[k.moonSign.lord]), row('Metal', PLANET_GEM[k.moonSign.lord][1])] },
  ]);
}

// ---------- Lal Kitab ----------
const PAKKA = { Sun: [1], Moon: [4], Mars: [3, 8], Mercury: [7], Jupiter: [2, 5, 9, 12], Venus: [7], Saturn: [8, 10], Rahu: [12], Ketu: [6] };
const UPAY = {
  Sun: 'Offer water to the rising Sun, put jaggery in flowing water, and respect your father.', Moon: 'Serve your mother, keep milk or water at the head of the bed at night and give it to a tree in the morning, and wear silver.',
  Mars: 'Distribute sweets (like revdi or jaggery) on Tuesdays, serve your brothers and feed monkeys or dogs.', Mercury: 'Feed green fodder to a cow, donate green moong, keep a clean tongue and avoid lying.',
  Jupiter: 'Put a saffron or turmeric tilak, serve your teachers and father, and donate yellow things or chana dal on Thursdays.', Venus: 'Feed a cow on Fridays, donate curd or ghee, keep the house clean and respect your wife.',
  Saturn: 'Donate mustard oil, black urad or an iron item on Saturdays, feed crows and dogs, and help workers.', Rahu: 'Float a coconut or barley in running water, give mustard to the poor, and keep your word.',
  Ketu: 'Feed dogs, donate a blanket, and keep a dog or help one in need.',
};
function lalkitabTeva(v) {
  const { k } = v;
  const rows = k.planets.map((p) => {
    const h = v.at(p.signNo);
    const own = PAKKA[p.name]?.includes(h);
    const dg = dignity(p.name, p.signNo);
    const strong = own || dg === 'exalted' || dg === 'in its own sign';
    return verdict(`${p.name} in house ${h} (${p.sign})`, `${cap(KARAKA[p.name])}. ${area(h)}.${own ? ' This is a pakka ghar of the planet in Lal Kitab, so it is strong.' : ''}${dg ? ` ${cap(p.name)} is ${dg}.` : ''}${p.retro && p.name !== 'Rahu' && p.name !== 'Ketu' ? ' Retrograde.' : ''}`, strong, dg === 'debilitated' || [6, 8, 12].includes(h));
  });
  const empty = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => !k.planets.some((p) => v.at(p.signNo) === h));
  return page('Lal Kitab Teva', v, [
    { heading: 'Your Teva (planets by house)', rows },
    { heading: 'Empty houses', text: empty.length ? `House ${empty.join(', ')} ${empty.length > 1 ? 'have' : 'has'} no planet. In Lal Kitab the lord of an empty house and the planets that look at it decide its results.` : 'Every house has a planet.' },
  ], 'Lal Kitab reads the chart house by house.');
}

function lalkitabRin(v) {
  const h = (name) => v.houseOfPlanet(name);
  const rins = [
    ['Pitri Rin (debt to forefathers)', ['Venus', 'Mercury', 'Rahu'].some((n) => [2, 5, 9, 12].includes(h(n))), 'Venus, Mercury or Rahu in the 2nd, 5th, 9th or 12th house.', 'Feed the poor and crows, look after elders, and donate on Amavasya. Plant a peepal or banyan tree.'],
    ['Matri Rin (debt to mother)', h('Ketu') === 4, 'Ketu in the 4th house.', 'Serve your mother and elder women, and keep the house peaceful.'],
    ['Stri Rin (debt to women)', ['Sun', 'Rahu', 'Ketu'].some((n) => [2, 7].includes(h(n))), 'Sun, Rahu or Ketu in the 2nd or 7th house.', 'Respect women, feed a cow on Fridays and keep your married life peaceful.'],
  ];
  return page('Lal Kitab Rin Report', v, [
    { heading: 'Rin (karmic debts)', rows: rins.map(([name, on, why, fix]) => (on ? care(name, `${why} ${fix}`, 'Present') : good(name, `Not found. (${why})`, 'None'))) },
    { heading: 'Note', text: 'Lal Kitab speaks of debts carried from past actions. They are shown here only as a gentle reminder to do good work and serve family; no one needs to be afraid of them.' },
  ]);
}

function lalkitabUpay(v) {
  const { k } = v;
  const weak = k.planets.filter((p) => [6, 8, 12].includes(v.at(p.signNo)) || dignity(p.name, p.signNo) === 'debilitated');
  const list = weak.length ? weak : k.planets.filter((p) => ['Sun', 'Moon', 'Jupiter'].includes(p.name));
  return page('Lal Kitab Upay', v, [
    { heading: weak.length ? 'Remedies for the planets that need help' : 'No planet is troubled: general remedies', rows: list.map((p) => row(`${p.name} (house ${v.at(p.signNo)}, ${p.sign})`, UPAY[p.name], 'Upay', 'good')) },
    { heading: 'For everyone', rows: [good('Daily', 'Feed a cow or a dog the first roti, offer water to the Sun in the morning and respect your parents.', 'Upay'), good('Weekly', 'Donate food or clothes to someone in need on the day ruled by the planet you want to help.', 'Upay')] },
  ], 'Do remedies quietly, for 40 days at a time, and never to harm anyone.');
}

// ---------- Naamkaran ----------
function naamkaran(v) {
  const { k } = v;
  const nak = NAKSHATRAS.indexOf(k.nakshatra.name);
  const letters = NAME_LETTERS[nak];
  const pada = k.nakshatra.pada;
  return page('Naamkaran (Name Letters)', v, [
    { heading: 'First sound of the name', text: `${letters[pada - 1]}\nFrom the Moon in ${k.nakshatra.name} nakshatra, pada ${pada}.` },
    { heading: 'All four sounds of the nakshatra', rows: letters.map((l, i) => row(`Pada ${i + 1}: ${l}`, i + 1 === pada ? 'Your pada' : '', i + 1 === pada ? 'Best' : '', 'good')) },
    { heading: `Letters of the ${k.moonSign.sign} Rashi`, text: RASHI_LETTERS[v.moonIdx] },
  ], k.birth.timeKnown ? 'Suggestions are for the first sound; choose a name with a good meaning that you like.' : 'The time of birth was not given, so the pada may be off. Add it for a better result.');
}

// ---------- Graha Vichar ----------
function grahaVichar(v) {
  const { k } = v;
  return page('Graha Vichar (Planets)', v, [{
    heading: 'Each planet in your chart',
    rows: k.planets.map((p) => {
      const h = v.at(p.signNo);
      const dg = dignity(p.name, p.signNo);
      const strong = dg === 'exalted' || dg === 'in its own sign' || GOOD[p.name]?.includes(h);
      const weak = dg === 'debilitated' || [6, 8, 12].includes(h);
      const text = `${p.name} in ${p.sign} (${p.degree}°) in house ${h}, the house of ${HOUSE_AREA[h - 1]}. ${p.name} stands for ${KARAKA[p.name]}.${dg ? ` It is ${dg}.` : ''}${p.retro && !['Rahu', 'Ketu'].includes(p.name) ? ' It is retrograde: its results come late and from inside.' : ''} In ${p.nakshatra} nakshatra.`;
      return verdict(p.name, text, strong, weak);
    }),
  }]);
}

// ---------- Ratna (gemstones) ----------
function ratna(v) {
  const { k } = v;
  const planets = k.lagna
    ? [['Life stone (Lagna lord)', v.lordOf(1)], ['Intelligence and children (5th lord)', v.lordOf(5)], ['Fortune (9th lord)', v.lordOf(9)]]
    : [['Moon sign lord', k.moonSign.lord]];
  const seen = new Set();
  const rows = planets.filter(([, p]) => !seen.has(p) && seen.add(p)).map(([label, p]) => good(`${PLANET_GEM[p][0]} · ${label}: ${p}`, `Set in ${PLANET_GEM[p][1].toLowerCase()}, worn on ${PLANET_DAY[p]}. ${FINGER[p]}`, 'Suitable'));
  const avoid = k.lagna ? [...new Set([6, 8, 12].map((h) => v.lordOf(h)))].filter((p) => !seen.has(p)) : [];
  return page('Ratna (Gemstone) Report', v, [
    { heading: 'Gemstones that suit your chart', rows },
    ...(avoid.length ? [{ heading: 'Stones best avoided', rows: avoid.map((p) => care(`${PLANET_GEM[p][0]} (${p})`, `${p} rules a house of trouble (6th, 8th or 12th) for you, so its stone can raise those matters.`, 'Avoid')) }] : []),
    { heading: 'Before you wear one', text: 'A gemstone should be genuine, of good weight, and worn after the right muhurat. Please consult an astrologer first; do not buy a stone only from a report. A prayer and a charity are as helpful as a stone.' },
  ]);
}
const FINGER = { Sun: 'Ring finger of the right hand.', Moon: 'Little finger or ring finger.', Mars: 'Ring finger of the right hand.', Mercury: 'Little finger.', Jupiter: 'Index finger.', Venus: 'Middle or ring finger.', Saturn: 'Middle finger. Try it on for a few days first.' };

// ---------- Pitra Dosh ----------
function pitra(v) {
  const sameSign = (a, b) => v.planet(a).signNo === v.planet(b).signNo;
  const lord9 = v.lordOf(9);
  const found = [];
  if (sameSign('Sun', 'Rahu') || sameSign('Sun', 'Ketu')) found.push('The Sun is with Rahu or Ketu (the father significator is under an eclipse-like influence).');
  if (sameSign('Sun', 'Saturn')) found.push('The Sun and Saturn are together.');
  if (v.houseOfPlanet('Rahu') === 9 || v.houseOfPlanet('Ketu') === 9) found.push('Rahu or Ketu is in the 9th house (the house of forefathers and luck).');
  if (v.houseOfPlanet('Saturn') === 9) found.push('Saturn is in the 9th house.');
  if (v.planet(lord9) && (sameSign(lord9, 'Rahu') || sameSign(lord9, 'Ketu'))) found.push(`The 9th lord ${lord9} is with Rahu or Ketu.`);
  return page('Pitra Dosh Report', v, [
    { heading: 'Result', rows: [(found.length ? care : good)(found.length ? 'Pitra Dosha indications present' : 'No Pitra Dosha indication', found.length ? 'Some classical signs are present in your chart.' : 'None of the classical signs is found in your chart.', found.length ? 'Present' : 'None')] },
    ...(found.length ? [{ heading: 'Signs found', rows: found.map((f) => care(f, '', 'Sign')) }, { heading: 'What helps', rows: [good('Amavasya and Pitru Paksha', 'Do tarpan or shraddha, and feed Brahmins, the poor and crows.', 'Upay'), good('Peepal', 'Water a peepal tree on Saturdays and light a lamp under it in the evening.', 'Upay'), good('Elders', 'Respect and serve elders, and remember forefathers with a small prayer each day.', 'Upay')] }] : []),
  ]);
}

// ---------- Vimshottari dasha ----------
function dashaReport(v) {
  const { k } = v;
  return page('Dasha Report (Vimshottari)', v, [
    { heading: 'Mahadasha periods', rows: k.dasha.list.map((d) => ({ ...(d.current ? good : row)(`${d.lord} · ${d.from} to ${d.to}`, `${d.years} years. ${DASHA_TXT[d.lord]}`), ...(d.current && { badge: 'Running now', tone: 'good' }) })) },
    { heading: 'Antardasha in the running Mahadasha', rows: k.dasha.antar.map((a) => ({ ...(a.current ? good : row)(`${a.lord} · ${a.from} to ${a.to}`, ''), ...(a.current && { badge: 'Running now', tone: 'good' }) })) },
  ]);
}

// ---------- weekly love, by sign ----------
export function loveWeek(signIdx) {
  const now = new Date();
  const start = noon(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const rows = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY);
    const h = ((SIGNS.indexOf(moonSignAt(d)) - signIdx + 12) % 12) + 1;
    const ok = [1, 3, 5, 7, 9, 11].includes(h);
    return row(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }), ok ? 'The Moon is kind to feelings today. A good day to talk from the heart and spend time with your partner.' : 'Feelings may run high. Listen more, speak softly and avoid old arguments.', ok ? 'Warm' : 'Patient', ok ? 'good' : 'warn');
  });
  const venus = houseOf('Venus', signIdx, start);
  const goodVenus = [1, 2, 3, 4, 5, 8, 9, 11, 12].includes(venus);
  return { title: `Weekly Love Rashifal · ${SIGNS[signIdx]}`, note: 'Read from the Moon and Venus as they move this week. Astrology is guidance, not a guarantee.', sections: [{ heading: 'This week', text: goodVenus ? 'Venus, the planet of love, is well placed for you: affection and understanding come easily this week.' : 'Venus is not at its best for you this week: be patient and gentle in love and avoid ego clashes.' }, { heading: 'Day by day', rows }] };
}

// ---------- entry ----------
const REPORTS = { life, daily, monthly, 'sade-sati': sadeSati, lagna: lagnaReport, 'mangal-dosh': mangal, kaalsarp: kaalsarp, 'chandra-rashi': chandraRashi, 'lalkitab-rin': lalkitabRin, 'lalkitab-teva': lalkitabTeva, 'lalkitab-upay': lalkitabUpay, naamkaran, 'graha-vichar': grahaVichar, ratna, 'pitra-dosh': pitra, 'dasha-report': dashaReport };
export const isReport = (topic) => Boolean(REPORTS[topic]);
/** `person` is { dob, time, place }. Null when the date of birth is not valid. */
export function reportPage(topic, person) {
  if (!parseBirth(person.dob, person.time)) return null;
  const v = view(person);
  return v && REPORTS[topic](v);
}
