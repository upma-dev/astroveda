/**
 * The words of the reports as a map: Hindi line -> the same line in another language. The report is written in Hindi.
 * No AI and no database: a language is either a file like en.js (the same lists in the same order, added to FILES) or
 * a words/<lang>.json file ({ Hindi line: translation }). A new or changed Hindi line has to be added to each of them.
 */
import fs from 'node:fs';
import * as t from '../../../utils/reportText.js';
import * as d from '../../../utils/reportData.js';
import en from './en.js';
import mr from './mr.js';
import ml from './ml.js';
import pa from './pa.js';
import or from './or.js';
import as_ from './as.js';
import ne from './ne.js';

const FILES = { en, mr, ml, pa, or, as: as_, ne };

/** Every fixed line of the two reports, in Hindi. {0}, {1} … are filled in when the report is drawn. */
export const LINES = [
  'पृष्ठ {0}', '॥ श्री गणेशाय नमः ॥', 'विस्तृत जन्म कुंडली', 'जन्म: {0}', ' (समय ज्ञात नहीं)', 'स्थान: {0}', 'रिपोर्ट दिनांक: {0}',
  'जन्म विवरण', 'विवरण', 'मान', 'नाम', 'जन्म दिनांक', 'जन्म समय', 'जन्म स्थान', 'ज्ञात नहीं (दोपहर 12:00 लिया गया)', 'नहीं दिया गया', 'वार', 'तिथि', 'योग', 'करण', 'सूर्योदय / सूर्यास्त', 'अयनांश (लाहिरी)',
  'अवकहड़ा चक्र', 'लग्न', 'जन्म स्थान आवश्यक', 'राशि / स्वामी', 'नक्षत्र / चरण', 'नक्षत्र स्वामी', 'सूर्य राशि',
  'लग्न चक्र', 'चन्द्र चक्र', '{0} और नवमांश', 'नवमांश चक्र', 'ग्रह स्थिति', 'ग्रह', 'राशि', 'अंश', 'नक्षत्र', 'चरण', 'भाव', 'वक्री', 'हाँ',
  'आपका व्यक्तित्व', '{0} लग्न', '{0} राशि', '{0} नक्षत्र',
  'ग्रह फल (लग्न से)', 'ग्रह फल (चन्द्र राशि से)', '{0} — {1}, भाव {2}',
  '{0} आपके {1}वें भाव में है। {2} का प्रभाव {3} पर पड़ता है। {4}',
  ...t.EFFECTS,
  'दोष विचार', 'मंगल दोष', 'मंगल लग्न से {0}वें भाव में और चन्द्र से {1}वें भाव में है।', 'मंगल चन्द्र से {0}वें भाव में है।',
  'लग्न कुंडली में मंगल दोष उपस्थित है।', 'लग्न कुंडली में मंगल दोष नहीं है।', 'चन्द्र कुंडली में मंगल दोष का विचार बनता है।', 'चन्द्र कुंडली में मंगल दोष नहीं है।',
  'उपाय: {0} विवाह से पहले दोनों कुंडलियों का मिलान कराएँ।',
  'कालसर्प योग', 'सभी ग्रह राहु-केतु के एक ओर हैं, इसलिए कालसर्प योग बनता है। केवल इससे घबराएँ नहीं; पूरी कुंडली देखकर ही निष्कर्ष निकालें।', 'आपकी कुंडली कालसर्प योग से मुक्त है।',
  'शनि साढ़े साती और ढैया', 'प्रकार', 'शनि राशि', 'आरंभ', 'समाप्ति', 'अवस्था', '{0} चरण',
  'विंशोत्तरी महादशा', '{0} महादशा: {1} से {2}', '{0} महादशा: {1} से {2} (वर्तमान)', '{0} भाव {1} में है, इसलिए {2} से जुड़े विषय सक्रिय रहेंगे।', 'अन्तर्दशा',
  'योगिनी दशा', 'योगिनी', 'वर्ष',
  'वर्षफल {0}', 'वर्ष प्रवेश: {0}, {1}। आयु का वर्ष क्रमांक {2}। वर्ष लग्न: {3}।', 'मुन्था {0} राशि, भाव {1} में है; इस वर्ष {2} पर विशेष ध्यान रहेगा।', 'वर्ष कुंडली',
  'गोचर फल ({0})', '{0} — {1}, चन्द्र से भाव {2}', '{0} से जुड़े विषयों में अनुकूलता है; रुके काम आगे बढ़ाएँ।', '{0} से जुड़े विषयों में सावधानी रखें; बड़े निर्णय सोच-समझकर लें।',
  'उपाय और लाल किताब टोटके', 'जो ग्रह 6, 8 या 12वें भाव में हैं या वर्तमान दशा चला रहे हैं, उनके सरल उपाय:', 'उपाय',
  'षोडशवर्ग कुंडलियाँ',
  'अष्टकवर्ग', 'ग्रह / राशि', 'कुल', 'सर्वाष्टक', 'जिस राशि में सर्वाष्टक के 28 से अधिक अंक हैं, वहाँ से गोचर करने वाले ग्रह सामान्यतः अच्छा फल देते हैं।', 'अष्टकवर्ग के लिए जन्म स्थान और समय आवश्यक है।',
  'पंचधा मैत्री चक्र',
  t.DISCLAIMER,
  'कुंडली मिलान रिपोर्ट', 'दूल्हा', 'दुल्हन', '{0} एवं {1}', 'कुल गुण: {0} / {1}', 'दूल्हा और दुल्हन का विवरण', 'ज्ञात नहीं', 'चन्द्र से मंगल दोष', 'अष्टकूट गुण मिलान', 'कूट', 'प्राप्त', 'अधिकतम', 'कुल योग',
  'इस पक्ष में मेल अच्छा है।', 'इस पक्ष में मेल सामान्य है; आपसी समझ से अच्छा निभता है।', 'इस पक्ष में मेल कमज़ोर है; खुलकर बातचीत और ज्योतिषी की सलाह उपयोगी होगी।',
  'निष्कर्ष', '{0} गुण मिलते हैं। यह बहुत अच्छा मिलान माना जाता है।', '{0} गुण मिलते हैं। 18 या अधिक गुण होने पर मिलान स्वीकार्य माना जाता है।', '{0} गुण मिलते हैं, जो 18 से कम हैं। निर्णय से पहले अनुभवी ज्योतिषी से पूरी कुंडली दिखाएँ।',
  'नाड़ी दोष: दोनों की नाड़ी एक है। इसके परिहार के लिए ज्योतिषी से सलाह लें।', 'भकूट दोष: दोनों की चन्द्र राशियों का संबंध अनुकूल नहीं है।', 'केवल एक कुंडली में मंगल दोष है। विवाह से पहले उपाय और परिहार जान लें।',
  'चन्द्र कुंडली', 'कुंडली', 'है', 'नहीं',
  'विद्वान ज्योतिषियों से बात करें', '{0} ऐप पर चैट, कॉल या वीडियो से परामर्श लें।', 'कुंडली मिलान करें', 'विवाह से पहले {0} ऐप पर 36 गुण मिलाएँ।', 'पूजा सामग्री घर मँगाएँ', '{0} स्टोर से पूजा की सामग्री मँगाएँ।', 'रत्न और रुद्राक्ष', '{0} स्टोर से अपनी पसंद चुनें।', '{0} ऐप खोलें', 'पूरी रिपोर्ट के लिए PDF डाउनलोड करें', 'आगे के सभी पन्ने डाउनलोड करने पर मिलेंगे।',
];

const HINDI = {
  signs: t.SIGN_HI, planets: Object.values(t.PLANET_HI), short: Object.values(t.SHORT_HI), nakshatras: t.NAK_HI, kootas: Object.values(t.KOOTA_HI), kootaMeaning: Object.values(t.KOOTA_MEANING),
  lagna: t.LAGNA, nakshatra: t.NAKSHATRA, house: t.HOUSE, karaka: Object.values(t.KARAKA), remedy: Object.values(t.REMEDY), dasha: Object.values(t.DASHA), sadeSati: Object.values(t.SADE_SATI),
  ...d.WORDS, lines: LINES,
};

/** Every Hindi line a report can contain. */
export const allWords = () => [...new Set(Object.values(HINDI).flat())];

const built = {};
const wordsFile = (lang) => new URL(`./words/${lang}.json`, import.meta.url);

/** The Hindi -> `lang` map, or null when this language has no complete file. */
export function dictionary(lang) {
  if (!FILES[lang]) {
    if (built[lang]) return built[lang];
    if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(lang) || !fs.existsSync(wordsFile(lang))) return null;
    const map = new Map(Object.entries(JSON.parse(fs.readFileSync(wordsFile(lang), 'utf8'))));
    // a report line added since the file was made: not complete any more
    if (!allWords().every((w) => map.has(w) || !/[\u0900-\u097F]/.test(w))) return null;
    built[lang] = map;
    return map;
  }
  if (!built[lang]) {
    const map = new Map();
    for (const [group, list] of Object.entries(HINDI)) {
      if (FILES[lang][group]?.length !== list.length) throw new Error(`report words: ${lang}.${group} must have ${list.length} items`);
      list.forEach((word, i) => map.set(word, FILES[lang][group][i]));
    }
    built[lang] = map;
  }
  return built[lang];
}
