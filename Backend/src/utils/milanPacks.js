/** Long Kundli Milan reading for every report language except Hindi and English (see milanText.js, milanTextEn.js). */
import a from './milanPacks1.js';
import b from './milanPacks2.js';
import c from './milanPacks3.js';

export const PACKS = { ...a, ...b, ...c };
const KEYS = ['varna', 'vashya', 'tara', 'yoni', 'maitri', 'gana', 'bhakoot', 'nadi'];
const LEVELS = ['excellent', 'veryGood', 'average', 'low'];

/** The same shape milanText.js has, built from a pack and the report's own `tr` (which turns a Hindi word into the language). */
export function build(pack, tr) {
  const about = {}, area = {}, tier = {};
  KEYS.forEach((k, i) => { about[k] = pack.about[i]; area[k] = pack.areas[i]; tier[k] = pack.tier[i]; });
  const one = tr('केवल एक कुंडली में मंगल दोष है। विवाह से पहले उपाय और परिहार जान लें।');
  return {
    LIFE_AREA: area, KOOTA_ABOUT: about, TIPS: pack.tips,
    SUMMARY: Object.fromEntries(LEVELS.map((l, i) => [l, pack.summary[i]])),
    explain(r, { b, g, val }) {
      const list = tier[r.key];
      const at = list.length === 2 ? (r.got >= r.max * 0.75 ? 1 : 0) : r.got >= r.max * 0.75 ? 2 : r.got >= r.max * 0.4 ? 1 : 0;
      return `${b}: ${val(r.boy)}   |   ${g}: ${val(r.girl)}\n${list[at]}`;
    },
    L: {
      group: pack.group, cols: [tr('कूट'), tr('अधिकतम'), tr('प्राप्त'), pack.areaHdr], verdict: pack.verdict,
      line: (name, got, max) => `${name}: ${got} / ${max}`,
      mangalHead: tr('मंगल दोष'),
      mangalWho: (bn, gn, mb, mg) => `${tr('चन्द्र से मंगल दोष')}: ${bn} — ${tr(mb ? 'है' : 'नहीं')}; ${gn} — ${tr(mg ? 'है' : 'नहीं')}`,
      mangalBoth: '', mangalNone: '', mangalOne: one,
      tipsHead: pack.tipsHead, groom: tr('दूल्हा'), bride: tr('दुल्हन'),
    },
  };
}
