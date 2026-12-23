/** The detailed Hindi Kundli report and the Kundli Milan report, drawn with pdfkit. */
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'node:url';
import { reportLanguage, fontsFor } from './reportLang.js';
import { dictionary } from './i18n/index.js';
import { NAKSHATRAS, parseBirth, matchKundli } from '../../utils/kundli.js';
import * as d from '../../utils/reportData.js';
import { SIGNS } from '../../utils/jyotish.js';
import * as t from '../../utils/reportText.js';
import * as mt from '../../utils/milanText.js';
import * as mte from '../../utils/milanTextEn.js';
import { PACKS, build as buildPack } from '../../utils/milanPacks.js';

const M = 40;
const W = 595.28 - 2 * M;
const BOTTOM = 790;
const INK = '#1e1b4b';
const TEXT = '#334155';
const GOLD = '#b45309';

// pictures: the app's logo and free Unsplash photos (assets/pdf/CREDITS.md)
const picture = (name) => fileURLToPath(new URL(`../../../assets/pdf/${name}.jpg`, import.meta.url));
/** The app's own advertisements, drawn in the empty space where a part of the report ends. */
const PROMOS = [
  ['consult', 'विद्वान ज्योतिषियों से बात करें', '{0} ऐप पर चैट, कॉल या वीडियो से परामर्श लें।'],
  ['match', 'कुंडली मिलान करें', 'विवाह से पहले {0} ऐप पर 36 गुण मिलाएँ।'],
  ['puja', 'पूजा सामग्री घर मँगाएँ', '{0} स्टोर से पूजा की सामग्री मँगाएँ।'],
  ['gems', 'रत्न और रुद्राक्ष', '{0} स्टोर से अपनी पसंद चुनें।'],
];
const PROMO_H = 132;
const STOP = Symbol('preview ends here');

/** Draws the report. `words` maps Hindi lines to the chosen language; `tr` also fills a line's {0}, {1} …. */
function render({ business, subject, draw, fonts, words, limit }) {
  const word = (v) => words?.get(v) ?? v;
  const tr = (line, ...args) => word(line).replace(/\{(\d)\}/g, (_, i) => word(args[i]));
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: M, bufferPages: true });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.registerFont('r', fonts.regular).registerFont('b', fonts.bold);
    // every whole line or word that is in the map is swapped as it is drawn
    for (const method of ['text', 'heightOfString']) {
      const real = doc[method].bind(doc);
      doc[method] = (value, ...rest) => real(word(String(value)), ...rest);
    }
    try {
      const tools = kit(doc, business, tr);
      // a preview is cut off while drawing, so the locked pages are not in the file at all
      const addPage = doc.addPage;
      let pages = 1;
      if (limit) doc.addPage = (...a) => { if (pages >= limit) throw STOP; pages += 1; return addPage.apply(doc, a); };
      try {
        draw({ ...tools, tr });
      } catch (e) {
        if (e !== STOP) throw e;
        doc.addPage = addPage;
        tools.locked();
      }
      // the running head and page number go on every page, once all pages exist
      const { start, count } = doc.bufferedPageRange();
      for (let i = start + 1; i < start + count; i++) {
        doc.switchToPage(i);
        doc.page.margins.bottom = 0;
        doc.font('r').fontSize(8).fillColor('#64748b');
        doc.text(typeof subject === 'function' ? subject(tr) : subject, M, 16, { width: W / 2, lineBreak: false });
        doc.text(business.name, M + W / 2, 16, { width: W / 2, align: 'right', lineBreak: false });
        doc.moveTo(M, 32).lineTo(M + W, 32).strokeColor('#fcd34d').stroke();
        doc.text([business.name, business.phone, tr('पृष्ठ {0}', i + 1)].filter(Boolean).join('  |  '), M, 812, { width: W, align: 'center', lineBreak: false });
      }
    } catch (e) { reject(e); return; }
    doc.end();
  });
}

/** Every language comes from a fixed word file: no AI. */
async function make(business, subject, draw, lang, limit) {
  const code = reportLanguage(lang);
  const words = code === 'hi' ? null : dictionary(code);
  if (code !== 'hi' && !words) throw new Error(`report words for "${code}" are incomplete`);
  // a Hindi report writes the brand in Devanagari too, so the cover is not half English
  if (code === 'hi') business = { ...business, name: business.name.replace(/Astrology/gi, 'एस्ट्रोलॉजी').replace(/Samadhan/gi, 'समाधान') };
  return render({ business, subject, draw, fonts: fontsFor(code), words, limit });
}

/** The few building blocks every page is made of. */
function kit(doc, business, tr) {
  const room = (h) => { if (doc.y + h > BOTTOM) { doc.addPage(); doc.y = 46; } };
  let shown = 0;
  /** One advertisement across the page, its top at `y`. */
  const promo = (y) => {
    const [photo, title, text] = PROMOS[shown++ % PROMOS.length];
    doc.save();
    doc.roundedRect(M, y, W, PROMO_H, 12).clip();
    doc.rect(M, y, W, PROMO_H).fill(doc.linearGradient(M, y, M + W, y + PROMO_H).stop(0, '#1e1b4b').stop(1, '#4c1d95'));
    doc.image(picture(photo), M, y, { width: PROMO_H, height: PROMO_H });
    doc.restore();
    doc.roundedRect(M, y, W, PROMO_H, 12).strokeColor('#f59e0b').lineWidth(1.5).stroke().lineWidth(1);
    const x = M + PROMO_H + 16;
    const width = W - PROMO_H - 32;
    doc.font('b').fontSize(15).fillColor('#fcd34d').text(tr(title), x, y + 14, { width });
    doc.font('r').fontSize(10).fillColor('#ffffff').text(tr(text, business.name), x, doc.y + 2, { width });
    const button = tr('{0} ऐप खोलें', business.name);
    doc.font('b').fontSize(10);
    const bw = Math.min(width, doc.widthOfString(button) + 60);
    doc.roundedRect(x, y + PROMO_H - 34, bw, 22, 11).fill('#f59e0b');
    doc.fillColor(INK).text(button, x, y + PROMO_H - 30, { width: bw, align: 'center', lineBreak: false });
  };
  // where a part ends and enough of the page is empty, an advertisement fills it (never on the cover)
  let covered = false;
  const page = (title) => {
    if (covered && BOTTOM - doc.y > PROMO_H + 24) promo(BOTTOM - PROMO_H);
    covered = true;
    doc.addPage(); doc.y = 46; if (title) head(title);
  };
  const locked = () => {
    doc.addPage();
    doc.image(picture('logo'), M + W / 2 - 90, 80, { width: 180 });
    doc.font('b').fontSize(18).fillColor(INK).text(tr('पूरी रिपोर्ट के लिए PDF डाउनलोड करें'), M, 290, { width: W, align: 'center' });
    doc.font('r').fontSize(12).fillColor(TEXT).text(tr('आगे के सभी पन्ने डाउनलोड करने पर मिलेंगे।'), M, doc.y + 8, { width: W, align: 'center' });
    promo(430);
  };
  const head = (title) => {
    room(60);
    doc.font('b').fontSize(15).fillColor(INK).text(title, M, doc.y + 4, { width: W, align: 'center' });
    doc.moveTo(M + W / 2 - 60, doc.y + 2).lineTo(M + W / 2 + 60, doc.y + 2).strokeColor(GOLD).lineWidth(1.5).stroke().lineWidth(1);
    doc.y += 12;
  };
  const sub = (title) => { room(46); doc.font('b').fontSize(11.5).fillColor(GOLD).text(title, M, doc.y + 4, { width: W }); doc.y += 2; };
  const para = (text) => { doc.font('r').fontSize(10).fillColor(TEXT); room(doc.heightOfString(text, { width: W }) + 6); doc.text(text, M, doc.y, { width: W }); doc.y += 6; };
  /** widths are shares of the given width. `first` is the header row; it repeats on a new page. */
  const table = (rows, widths, { header = true, x = M, width = W, size = 8.5 } = {}) => {
    const sum = widths.reduce((a, b) => a + b, 0);
    const cols = widths.map((w) => (w / sum) * width);
    const line = (row, bold, fill) => {
      doc.font(bold ? 'b' : 'r').fontSize(size);
      const h = Math.max(...row.map((c, i) => doc.heightOfString(String(c ?? ''), { width: cols[i] - 6 }))) + 5;
      if (doc.y + h > BOTTOM) { doc.addPage(); doc.y = 46; if (header && row !== rows[0]) line(rows[0], true, '#fef3c7'); doc.font(bold ? 'b' : 'r').fontSize(size); }
      const y = doc.y;
      let at = x;
      row.forEach((c, i) => {
        if (fill) doc.rect(at, y, cols[i], h).fill(fill);
        doc.rect(at, y, cols[i], h).strokeColor('#e7d3a1').lineWidth(0.6).stroke();
        doc.fillColor(bold ? INK : TEXT).text(String(c ?? ''), at + 3, y + 2, { width: cols[i] - 6 });
        at += cols[i];
      });
      doc.y = y + h;
    };
    rows.forEach((r, i) => line(r, header && i === 0, header && i === 0 ? '#fef3c7' : null));
    doc.y += 8;
  };
  /** North Indian chart: `asc` is the sign in the first house (0-11), `planets` maps sign -> short names. */
  const chart = (x, y, s, title, asc, planets) => {
    doc.font('b').fontSize(9).fillColor(INK).text(title, x, y, { width: s, align: 'center', lineBreak: false });
    const top = y + 15;
    doc.rect(x, top, s, s).strokeColor(GOLD).lineWidth(1).stroke();
    doc.moveTo(x, top).lineTo(x + s, top + s).moveTo(x + s, top).lineTo(x, top + s)
      .moveTo(x + s / 2, top).lineTo(x + s, top + s / 2).lineTo(x + s / 2, top + s).lineTo(x, top + s / 2).lineTo(x + s / 2, top).stroke();
    const POS = [[200, 95], [105, 45], [45, 105], [100, 200], [45, 295], [105, 355], [200, 305], [295, 355], [355, 295], [300, 200], [355, 105], [295, 45]];
    const NUM = [[200, 165], [105, 80], [80, 105], [165, 200], [80, 295], [105, 320], [200, 235], [295, 320], [320, 295], [235, 200], [320, 105], [295, 80]];
    const k = s / 400;
    POS.forEach(([px, py], i) => {
      const sign = (asc + i) % 12;
      doc.font('r').fontSize(Math.max(6, s / 28)).fillColor(GOLD).text(String(sign + 1), x + NUM[i][0] * k - 10, top + NUM[i][1] * k - 6, { width: 20, align: 'center', lineBreak: false });
      const names = planets[sign] || [];
      const size = Math.max(6.5, s / 24);
      names.forEach((n, j) => {
        const rows = Math.ceil(names.length / 3);
        const inRow = Math.min(3, names.length - Math.floor(j / 3) * 3);
        doc.font('b').fontSize(size).fillColor(INK).text(n, x + px * k - 20 + ((j % 3) - (inRow - 1) / 2) * size * 1.8, top + py * k - (rows * size) / 1.5 + Math.floor(j / 3) * size * 1.25, { width: 40, align: 'center' });
      });
    });
    doc.lineWidth(1);
  };
  const cover = (business, title, lines) => {
    doc.rect(0, 0, 595.28, 841.89).fill('#06091a'); // the logo picture's own night sky
    doc.rect(22, 22, 551, 798).strokeColor('#f59e0b').lineWidth(2).stroke().lineWidth(1);
    doc.font('b').fontSize(22).fillColor('#fcd34d').text('॥ श्री गणेशाय नमः ॥', M, 48, { width: W, align: 'center' });
    doc.image(picture('logo'), (595.28 - 420) / 2, 98, { width: 420 });
    // the app's name is written, not part of the picture: it follows the business settings
    const [first, ...rest] = business.name.split(' ');
    doc.font('b').fontSize(40).fillColor('#fff7e6').text(first, M, 400, { width: W, align: 'center' });
    if (rest.length) doc.fillColor('#fcd34d').text(rest.join(' '), M, 446, { width: W, align: 'center' });
    doc.fontSize(24).fillColor('#fcd34d').text(title, M, 560, { width: W, align: 'center' });
    doc.font('r').fontSize(13).fillColor('#ffffff').text(lines.filter(Boolean).join('\n'), M, doc.y + 14, { width: W, align: 'center', lineGap: 4 });
    doc.fontSize(9).fillColor('#c7d2fe').text([business.name, business.address, business.phone].filter(Boolean).join('  |  '), M, 786, { width: W, align: 'center' });
  };
  /** The last page: every advertisement together. */
  const closing = () => { page(); shown = 0; PROMOS.forEach((_, n) => promo(52 + n * (PROMO_H + 18))); };
  return { locked, closing, doc, room, page, head, sub, para, table, chart, cover };
}

const bySign = (list) => list.reduce((map, [name, sign]) => { (map[sign] ||= []).push(t.SHORT_HI[name]); return map; }, {});
const dateHi = (iso) => iso.split('-').reverse().join('-');
const dm = (p) => `${Math.floor(p.degree)}° ${String(Math.floor((p.degree % 1) * 60)).padStart(2, '0')}'`;

export function detailedKundliPdf({ business: b, kundli: k, name, place, lang = 'hi', limit, now = new Date() }) {
  const born = parseBirth(k.birth.dob, k.birth.time).born;
  const has = Boolean(k.lagna);
  const asc = has ? k.lagna.signNo - 1 : k.moonSign && k.planets[1].signNo - 1;
  const signs = Object.fromEntries(k.planets.map((p) => [p.name, p.signNo - 1]));
  const lons = Object.fromEntries(k.planets.map((p) => [p.name, p.longitude]));
  const moon = signs.Moon;
  const nak = NAKSHATRAS.indexOf(k.nakshatra.name);
  const pan = d.panchang(born, place);
  const match = matchKundli({ dob: k.birth.dob, time: k.birth.time }, { dob: k.birth.dob, time: k.birth.time });
  const koota = (key) => { const v = match.kootas.find((x) => x.key === key).girl; return t.KOOTA_HI[v] || v; };
  const house = (p) => (has ? k.planets.find((x) => x.name === p).house : ((signs[p] - moon + 12) % 12) + 1);
  const chartName = has ? 'लग्न चक्र' : 'चन्द्र चक्र';
  const who = (tr) => name || tr('कुंडली');

  return make(b, who, ({ doc, room, page, head, sub, para, table, chart, cover, closing, tr }) => {
    cover(b, 'विस्तृत जन्म कुंडली', [who(tr), tr('जन्म: {0}', dateHi(k.birth.dob)) + (k.birth.time ? `, ${k.birth.time}` : tr(' (समय ज्ञात नहीं)')), k.birth.place && tr('स्थान: {0}', k.birth.place), tr('रिपोर्ट दिनांक: {0}', d.dmy(now))]);

    page('जन्म विवरण');
    table([['विवरण', 'मान'], ['नाम', who(tr)], ['जन्म दिनांक', dateHi(k.birth.dob)], ['जन्म समय', k.birth.time || 'ज्ञात नहीं (दोपहर 12:00 लिया गया)'], ['जन्म स्थान', k.birth.place || 'नहीं दिया गया'],
      ['वार', pan.weekday], ['तिथि', tr('{0} {1}', pan.paksha, pan.tithi)], ['योग', pan.yoga], ['करण', pan.karana], ...(pan.sunrise ? [['सूर्योदय / सूर्यास्त', `${pan.sunrise} / ${pan.sunset}`]] : []), ['अयनांश (लाहिरी)', `${k.ayanamsa}°`]], [2, 3]);
    head('अवकहड़ा चक्र');
    // the same rows, in the same order, as the Avakhada screen of the apps people compare us with
    const av = (label) => k.avakhada.find((r) => r.label === label)?.value || '';
    const signHi = (name) => t.SIGN_HI[SIGNS.indexOf(name)] || name;
    const bhogya = av('Dasha Bhogya').match(/^(\w+) (\d+) Years (\d+) Months (\d+) Days$/);
    const PAYA_HI = { Swarna: 'स्वर्ण', Rajat: 'रजत', Tamra: 'ताम्र', Loha: 'लौह' };
    table([['विवरण', 'मान'],
      ...(av('Paya') ? [['पाया (नक्षत्र आधारित)', PAYA_HI[av('Paya').split(' ')[0]] || av('Paya')]] : []),
      ['वर्ण', koota('varna')], ['योनि', koota('yoni')], ['गण', koota('gana')], ['वश्य', koota('vashya')], ['नाड़ी', koota('nadi')],
      ...(bhogya ? [['दशा भोग्य', tr('{0} {1} वर्ष {2} माह {3} दिन', t.PLANET_HI[bhogya[1]], bhogya[2], bhogya[3], bhogya[4])]] : []),
      ['लग्न', has ? t.SIGN_HI[asc] : 'जन्म स्थान आवश्यक'], ...(has ? [['लग्न स्वामी', t.PLANET_HI[av('Lagna lord')]]] : []),
      ['राशि', t.SIGN_HI[moon]], ['राशि स्वामी', t.PLANET_HI[d.SIGN_LORDS[moon]]],
      ['नक्षत्र-पद', tr('{0} - {1}', t.NAK_HI[nak], k.nakshatra.pada)], ['नक्षत्र स्वामी', t.PLANET_HI[k.nakshatra.lord]],
      ['जूलियन दिन', av('Julian day')], ['सूर्य राशि (हिन्दू)', signHi(av('Sun sign (Hindu)'))], ['सूर्य राशि (पाश्चात्य)', signHi(av('Sun sign (Western)'))]], [2, 3]);

    page(tr('{0} और नवमांश', chartName));
    const y = doc.y;
    chart(M, y, 245, chartName, asc, bySign(k.planets.map((p) => [p.name, p.signNo - 1])));
    const ascLon = has ? asc * 30 + k.lagna.degree : null;
    chart(M + W - 245, y, 245, 'नवमांश चक्र', d.vargaSign(has ? ascLon : lons.Moon, 9), bySign(k.planets.map((p) => [p.name, d.vargaSign(p.longitude, 9)])));
    doc.y = y + 275;
    sub('ग्रह स्थिति');
    table([['ग्रह', 'राशि', 'अंश', 'नक्षत्र', 'चरण', 'भाव', 'वक्री'],
      ...(has ? [['लग्न', t.SIGN_HI[asc], dm(k.lagna), t.NAK_HI[Math.floor(ascLon / (360 / 27))], Math.floor((ascLon % (360 / 27)) / (360 / 108)) + 1, 1, '']] : []),
      ...k.planets.map((p) => [t.PLANET_HI[p.name], t.SIGN_HI[p.signNo - 1], dm(p), t.NAK_HI[NAKSHATRAS.indexOf(p.nakshatra)], p.pada, house(p.name), p.retro && !['Rahu', 'Ketu'].includes(p.name) ? 'हाँ' : ''])], [2, 2, 1.5, 2.5, 1, 1, 1]);

    page('आपका व्यक्तित्व');
    if (has) { sub(tr('{0} लग्न', t.SIGN_HI[asc])); para(t.LAGNA[asc]); }
    sub(tr('{0} राशि', t.SIGN_HI[moon])); para(t.LAGNA[moon]);
    sub(tr('{0} नक्षत्र', t.NAK_HI[nak])); para(t.NAKSHATRA[nak]);

    head(has ? 'ग्रह फल (लग्न से)' : 'ग्रह फल (चन्द्र राशि से)');
    for (const p of d.PLANETS) { sub(tr('{0} — {1}, भाव {2}', t.PLANET_HI[p], t.SIGN_HI[signs[p]], house(p))); para(t.planetInHouse(p, house(p), tr)); }

    page('दोष विचार');
    const marsMoon = ((signs.Mars - moon + 12) % 12) + 1;
    sub('मंगल दोष');
    para([
      has ? tr('मंगल लग्न से {0}वें भाव में और चन्द्र से {1}वें भाव में है।', house('Mars'), marsMoon) : tr('मंगल चन्द्र से {0}वें भाव में है।', marsMoon),
      has && tr(k.manglik.isManglik ? 'लग्न कुंडली में मंगल दोष उपस्थित है।' : 'लग्न कुंडली में मंगल दोष नहीं है।'),
      tr(k.manglik.moon ? 'चन्द्र कुंडली में मंगल दोष का विचार बनता है।' : 'चन्द्र कुंडली में मंगल दोष नहीं है।'),
    ].filter(Boolean).join(' '));
    if (k.manglik.isManglik || k.manglik.moon) para(tr('उपाय: {0} विवाह से पहले दोनों कुंडलियों का मिलान कराएँ।', t.REMEDY.Mars));
    sub('कालसर्प योग');
    para(d.kalsarp(lons) ? 'सभी ग्रह राहु-केतु के एक ओर हैं, इसलिए कालसर्प योग बनता है। केवल इससे घबराएँ नहीं; पूरी कुंडली देखकर ही निष्कर्ष निकालें।' : 'आपकी कुंडली कालसर्प योग से मुक्त है।');

    head('शनि साढ़े साती और ढैया');
    table([['प्रकार', 'शनि राशि', 'आरंभ', 'समाप्ति', 'अवस्था'], ...d.sadeSati(moon, born).map((r) => [r.type, t.SIGN_HI[r.sign], d.dmy(r.from), d.dmy(r.to), r.phase])], [2, 2, 2, 2, 1.2]);
    for (const [phase, text] of Object.entries(t.SADE_SATI)) { sub(phase === 'ढैया' ? 'ढैया' : tr('{0} चरण', phase)); para(text); }

    page('विंशोत्तरी महादशा');
    for (const m of k.dasha.list) {
      sub(tr(m.current ? '{0} महादशा: {1} से {2} (वर्तमान)' : '{0} महादशा: {1} से {2}', t.PLANET_HI[m.lord], d.dmy(Math.max(Date.parse(m.from), born.getTime())), d.dmy(Date.parse(m.to))));
      para(`${tr(t.DASHA[m.lord])} ${tr('{0} भाव {1} में है, इसलिए {2} से जुड़े विषय सक्रिय रहेंगे।', t.PLANET_HI[m.lord], house(m.lord), t.HOUSE[house(m.lord) - 1])}`);
      const rows = d.antardashas(m, born).map((a) => [t.PLANET_HI[a.lord], d.dmy(Math.max(a.from, born.getTime())), d.dmy(a.to)]);
      room(rows.length * 16 + 24);
      table([['अन्तर्दशा', 'आरंभ', 'समाप्ति'], ...rows], [2, 2, 2]);
    }

    head('योगिनी दशा');
    table([['योगिनी', 'वर्ष', 'आरंभ', 'समाप्ति'], ...d.yogini(lons.Moon, born).map((r) => [r.name, r.years, d.dmy(r.from), d.dmy(r.to)])], [2, 1, 2, 2]);

    if (has) {
      const v = d.yearChart(k, born, place, now.getUTCFullYear() + (now.getUTCMonth() >= 9 ? 1 : 0));
      const vAsc = v.chart.lagna.signNo - 1;
      const munthaHouse = ((v.muntha - vAsc + 12) % 12) + 1;
      page(tr('वर्षफल {0}', new Date(v.at).getUTCFullYear()));
      para(`${tr('वर्ष प्रवेश: {0}, {1}। आयु का वर्ष क्रमांक {2}। वर्ष लग्न: {3}।', d.dmy(v.at), v.time, v.age + 1, t.SIGN_HI[vAsc])} ${tr('मुन्था {0} राशि, भाव {1} में है; इस वर्ष {2} पर विशेष ध्यान रहेगा।', t.SIGN_HI[v.muntha], munthaHouse, t.HOUSE[munthaHouse - 1])}`);
      const top = doc.y;
      chart(M + W / 2 - 130, top, 260, 'वर्ष कुंडली', vAsc, bySign(v.chart.planets.map((p) => [p.name, p.signNo - 1])));
      doc.y = top + 290;
      table([['ग्रह', 'राशि', 'भाव'], ...v.chart.planets.map((p) => [t.PLANET_HI[p.name], t.SIGN_HI[p.signNo - 1], p.house])], [2, 2, 1]);
    }

    page(tr('गोचर फल ({0})', d.dmy(now)));
    for (const g of d.transits(moon, now)) {
      const good = { Sun: [3, 6, 10, 11], Moon: [1, 3, 6, 7, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11], Jupiter: [2, 5, 7, 9, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Saturn: [3, 6, 11], Rahu: [3, 6, 10, 11], Ketu: [3, 6, 11] }[g.name].includes(g.house);
      sub(tr('{0} — {1}, चन्द्र से भाव {2}', t.PLANET_HI[g.name], t.SIGN_HI[g.sign], g.house));
      para(tr(good ? '{0} से जुड़े विषयों में अनुकूलता है; रुके काम आगे बढ़ाएँ।' : '{0} से जुड़े विषयों में सावधानी रखें; बड़े निर्णय सोच-समझकर लें।', t.HOUSE[g.house - 1]));
    }

    page('उपाय और लाल किताब टोटके');
    para('जो ग्रह 6, 8 या 12वें भाव में हैं या वर्तमान दशा चला रहे हैं, उनके सरल उपाय:');
    const current = k.dasha.list.find((m) => m.current)?.lord;
    const need = d.PLANETS.filter((p) => [6, 8, 12].includes(house(p)) || p === current);
    table([['ग्रह', 'उपाय'], ...(need.length ? need : [k.nakshatra.lord]).map((p) => [t.PLANET_HI[p], t.REMEDY[p]])], [1, 5], { size: 9.5 });

    page('षोडशवर्ग कुंडलियाँ');
    const lagnaLon = has ? ascLon : lons.Moon;
    d.VARGAS.forEach(([n, title], i) => {
      const slot = i % 6;
      if (i && !slot) page('षोडशवर्ग कुंडलियाँ');
      const top = 80 + Math.floor(slot / 2) * 235;
      chart(M + (slot % 2) * (W - 205), top, 205, title, d.vargaSign(lagnaLon, n), bySign(k.planets.map((p) => [p.name, d.vargaSign(p.longitude, n)])));
    });

    const signHead = t.SIGN_HI.map((_, i) => i + 1);
    page('अष्टकवर्ग');
    if (has) {
      const av = d.ashtakavarga(signs, asc);
      table([['ग्रह / राशि', ...signHead, 'कुल'], ...av.rows.map((r) => [t.PLANET_HI[r.planet], ...r.points, r.points.reduce((a, c) => a + c, 0)]), ['सर्वाष्टक', ...av.total, av.total.reduce((a, c) => a + c, 0)]], [2.4, ...Array(13).fill(1)]);
      para('जिस राशि में सर्वाष्टक के 28 से अधिक अंक हैं, वहाँ से गोचर करने वाले ग्रह सामान्यतः अच्छा फल देते हैं।');
    } else para('अष्टकवर्ग के लिए जन्म स्थान और समय आवश्यक है।');

    head('पंचधा मैत्री चक्र');
    const seven = d.PLANETS.slice(0, 7).map((p) => t.PLANET_HI[p]);
    table([['', ...seven], ...d.friendship(signs).map((r) => [t.PLANET_HI[r.planet], ...r.to])], [1.3, ...Array(7).fill(1)]);
    doc.y += 8;
    para(t.DISCLAIMER);
    closing();
  }, lang, limit);
}

export function milanPdf({ business: b, match: m, boy, girl, lang = 'hi', limit }) {
  const names = [boy.name || 'दूल्हा', girl.name || 'दुल्हन'];
  return make(b, (tr) => tr('{0} एवं {1}', ...names), ({ doc, page, head, sub, para, table, chart, cover, closing, tr }) => {
    cover(b, 'कुंडली मिलान रिपोर्ट', [tr('{0} एवं {1}', ...names), tr('कुल गुण: {0} / {1}', m.total, m.max), tr('रिपोर्ट दिनांक: {0}', d.dmy(new Date()))]);
    const word = (v) => t.KOOTA_HI[v] || (t.SIGN_HI[SIGN_EN.indexOf(v)] ?? (t.NAK_HI[NAKSHATRAS.indexOf(v)] || t.PLANET_HI[v] || v));
    page('दूल्हा और दुल्हन का विवरण');
    table([['विवरण', 'दूल्हा', 'दुल्हन'], ['नाम', ...names], ['जन्म दिनांक', dateHi(boy.dob), dateHi(girl.dob)], ['जन्म समय', boy.time || 'ज्ञात नहीं', girl.time || 'ज्ञात नहीं'],
      ['राशि', word(m.boy.moonSign), word(m.girl.moonSign)], ['नक्षत्र', word(m.boy.nakshatra), word(m.girl.nakshatra)], ['चन्द्र से मंगल दोष', m.manglik.boy ? 'है' : 'नहीं', m.manglik.girl ? 'है' : 'नहीं']], [2, 2, 2], { size: 10 });
    head('चन्द्र कुंडली');
    const y = doc.y;
    [[boy, 'दूल्हा', M], [girl, 'दुल्हन', M + W - 245]].forEach(([p, title, x]) => {
      const k = d.kundliOf(p);
      chart(x, y, 245, title, k.planets[1].signNo - 1, bySign(k.planets.map((g) => [g.name, g.signNo - 1])));
    });
    doc.y = y + 275;

    head('अष्टकूट गुण मिलान');
    table([['कूट', 'दूल्हा', 'दुल्हन', 'प्राप्त', 'अधिकतम'], ...m.kootas.map((r) => [t.KOOTA_HI[r.name], word(r.boy), word(r.girl), r.got, r.max]), ['कुल योग', '', '', m.total, m.max]], [2.2, 2, 2, 1, 1], { size: 10 });
    const code = reportLanguage(lang);
    if (code === 'hi' || code === 'en' || PACKS[code]) {
      // the long reading: score table by life area, then one explained part per koota (Hindi and English only)
      const hi = code === 'hi';
      const X = hi ? mt : code === 'en' ? mte : buildPack(PACKS[code], tr);
      const out = !hi && code !== 'en'; // another language: names come through `tr`
      const first = (p, fallback) => (p.name || '').trim().split(/\s+/)[0] || fallback;
      const [bn, gn] = [first(boy, X.L.groom), first(girl, X.L.bride)];
      const kname = (r) => (code === 'en' ? r.name : tr(t.KOOTA_HI[r.name]));
      const lvl = m.total >= 33 ? 0 : m.total >= 25 ? 1 : m.total >= 18 ? 2 : 3;
      head(X.L.group);
      table([X.L.cols, ...m.kootas.map((r) => [kname(r), r.max, r.got, X.LIFE_AREA[r.key]])], [2, 1.5, 1.5, 2.5], { size: 10 });
      doc.font('b').fontSize(30).fillColor(INK).text(`${m.total} / ${m.max}`, M, doc.y + 4, { width: W, align: 'center' });
      doc.font('r').fontSize(11).fillColor(GOLD).text(X.L.verdict[lvl], M, doc.y + 2, { width: W, align: 'center' });
      doc.y += 14;
      para(X.SUMMARY[['excellent', 'veryGood', 'average', 'low'][lvl]]);
      for (const r of m.kootas) {
        head(out ? `${kname(r)} (${X.LIFE_AREA[r.key]})` : `${X.KOOTA_TITLE[r.key]} ${X.L.suffix}`);
        para(X.KOOTA_ABOUT[r.key]);
        sub(X.L.line(kname(r), r.got, r.max));
        para(X.explain(r, { b: bn, g: gn, val: code === 'en' ? (v) => v : (v) => tr(word(v)) }));
      }
      head(X.L.mangalHead);
      para(X.L.mangalWho(bn, gn, m.manglik.boy, m.manglik.girl));
      const mg = m.manglik.boy === m.manglik.girl ? (m.manglik.boy ? X.L.mangalBoth : X.L.mangalNone) : X.L.mangalOne;
      if (mg) para(mg);
      head(X.L.tipsHead);
      X.TIPS.forEach((x, i) => para(`${i + 1}. ${x}`));
    } else for (const r of m.kootas) {
      sub(`${tr(t.KOOTA_HI[r.name])} (${r.got}/${r.max}) — ${tr(t.KOOTA_MEANING[r.key])}`);
      para(r.got >= r.max * 0.75 ? 'इस पक्ष में मेल अच्छा है।' : r.got >= r.max * 0.4 ? 'इस पक्ष में मेल सामान्य है; आपसी समझ से अच्छा निभता है।' : 'इस पक्ष में मेल कमज़ोर है; खुलकर बातचीत और ज्योतिषी की सलाह उपयोगी होगी।');
    }
    head('निष्कर्ष');
    para(tr(m.total >= 25 ? '{0} गुण मिलते हैं। यह बहुत अच्छा मिलान माना जाता है।' : m.total >= 18 ? '{0} गुण मिलते हैं। 18 या अधिक गुण होने पर मिलान स्वीकार्य माना जाता है।' : '{0} गुण मिलते हैं, जो 18 से कम हैं। निर्णय से पहले अनुभवी ज्योतिषी से पूरी कुंडली दिखाएँ।', m.total));
    const nadi = m.kootas.find((r) => r.key === 'nadi');
    const bhakoot = m.kootas.find((r) => r.key === 'bhakoot');
    if (!nadi.got) para('नाड़ी दोष: दोनों की नाड़ी एक है। इसके परिहार के लिए ज्योतिषी से सलाह लें।');
    if (!bhakoot.got) para('भकूट दोष: दोनों की चन्द्र राशियों का संबंध अनुकूल नहीं है।');
    if (m.manglik.boy !== m.manglik.girl) para('केवल एक कुंडली में मंगल दोष है। विवाह से पहले उपाय और परिहार जान लें।');
    para(t.DISCLAIMER);
    closing();
  }, lang, limit);
}
const SIGN_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
