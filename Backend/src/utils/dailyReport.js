/**
 * What a "Daily Horoscope" subscriber gets each day, in five parts: the rashifal, lucky colour and number, good times,
 * do's and don'ts, and a special message. Worked out on our own server from the Moon's place and the day's sunrise.
 */
import { SIGNS, predictionFor } from './jyotish.js';
import { SIGN_LORD, PLANET_NUM } from './kundli.js';
import { goodTimes } from './panchang.js';
import { ADVICE_EN, MESSAGES_EN } from './rashifalEnglish.js';
import { ADVICE_HI, MESSAGES_HI, spanHi, timeNameHi } from './rashifalHindi.js';

// by the Moon's house from the person's rashi (1st to 12th), the same count as the prediction: [do, do not]
const ADVICE = [
  ['Apne liye waqt nikaalein aur nayi shuruaat ki planning karein.', 'Doosron ki baat ko dil par na lein.'],
  ['Kharch ka hisaab likhein aur parivaar ke saath baithein.', 'Udhaar dene ya lene mein jaldi na karein.'],
  ['Ruka hua kaam shuru karein aur zaroori phone ya message aaj hi karein.', 'Mehnat ka kaam kal par na taalein.'],
  ['Ghar ke kaam nipta lein aur maa ka aashirwad lein.', 'Gusse mein koi bada faisla na lein.'],
  ['Padhai, bachchon aur rachnatmak kaam ko samay dein.', 'Bina jaanch ke nivesh na karein.'],
  ['Atke hue kaam ek ek karke poore karein.', 'Behas aur doosron ke jhagdon mein na padein.'],
  ['Jeevansaathi ya partner se khul kar baat karein.', 'Zid par na adein, saamne wale ki bhi sunein.'],
  ['Zaroori kaagaz dobara padhein aur shaanti se kaam karein.', 'Jokhim wale kaam aur jaldbazi se bachein.'],
  ['Bado ki salah lein aur kuch daan karein.', 'Sirf kismat ke bharose kaam na chhodein.'],
  ['Kaam ki zimmedari aage badhkar lein.', 'Daftar ki baatein idhar udhar na karein.'],
  ['Doston aur purane sampark se baat karein.', 'Mile hue mauke ko halke mein na lein.'],
  ['Aaram karein aur thodi der dhyan ya prarthana karein.', 'Fizool kharch aur der raat tak jaagne se bachein.'],
];
const MESSAGES = [
  'Aaj ka din aapka hai, apne aap par bharosa rakhein.', 'Chhoti bachat bhi kal ki badi taqat banti hai.', 'Pehla kadam aap uthayein, raasta khud banta jayega.',
  'Mann shaant ho to har uljhan chhoti lagti hai.', 'Dhairya rakhein, sahi jawab apne samay par milta hai.', 'Aaj ki mehnat kal ki jeet ki neev hai.',
  'Pyaar se kahi baat sabse door tak jaati hai.', 'Kabhi kabhi rukna bhi aage badhne ka hissa hota hai.', 'Shraddha aur mehnat saath hon to bhagya bhi saath deta hai.',
  'Imaandari se kiya kaam apni pehchaan khud banata hai.', 'Achhe log aapki sabse badi kamai hain.', 'Jo beet gaya use jaane dein, naya savera intezaar mein hai.',
];

/** `lang`: 'en', 'hi' (Devanagari) or 'hinglish' (notifications). `day` is "YYYY-MM-DD" in India; `written` is the day's published horoscope of this sign, if there is one, in the same language as asked for. */
export const dailyReport = ({ sign, day, written = '', lang = 'hinglish' }) => {
  const pick = (en, hi, hinglish) => (lang === 'en' ? en : lang === 'hi' ? hi : hinglish);
  const p = predictionFor(sign, new Date(`${day}T06:30:00Z`));
  const times = goodTimes(day);
  const good = lang === 'hi' ? times.good.map((t) => ({ name: timeNameHi(t.name), time: spanHi(t.time) })) : times.good;
  const avoid = lang === 'hi' ? spanHi(times.avoid) : times.avoid;
  const [todo, notTodo] = pick(ADVICE_EN, ADVICE_HI, ADVICE)[p.house - 1];
  return {
    sign, day, lang,
    // a calculated text already ends with a colour and a remedy; those have their own place here
    prediction: (written || pick(p.textEn, p.textHi, p.text)).split('\n\n🍀')[0].trim(),
    colour: pick(p.colourEn, p.colourHi, p.colour),
    numbers: [...new Set([sign, p.moon].map((s) => PLANET_NUM[SIGN_LORD[SIGNS.indexOf(s)]]))],
    good, avoid,
    todo, notTodo,
    message: pick(MESSAGES_EN, MESSAGES_HI, MESSAGES)[p.house - 1],
    remedy: pick(p.remedyEn, p.remedyHi, p.remedy),
  };
};

/** The same five parts as the text of one notification. */
export const dailyReportText = (r) => (r.lang === 'en' ? [
  `🔮 Daily horoscope\n${r.prediction}`,
  `🍀 Lucky colour and number\n${r.colour} · ${r.numbers.join(', ')}`,
  `⏰ Good times (New Delhi)\n${r.good.map((t) => `${t.name}: ${t.time}`).join('\n')}\nAvoid (Rahu Kaal): ${r.avoid}`,
  `✅ Do\n${r.todo}\n❌ Don't\n${r.notTodo}`,
  `💌 Special message of the day\n${r.message}\n🪔 Remedy: ${r.remedy}`,
] : [
  `🔮 रोज का राशिफल\n${r.prediction}`,
  `🍀 शुभ रंग और शुभ अंक\n${r.colour} · ${r.numbers.join(', ')}`,
  `⏰ शुभ समय (${r.lang === 'hi' ? 'नई दिल्ली' : 'New Delhi'})\n${r.good.map((t) => `${t.name}: ${t.time}`).join('\n')}\n${r.lang === 'hi' ? 'राहु काल (बचें)' : 'Rahu Kaal (bachein)'}: ${r.avoid}`,
  `✅ क्या करें\n${r.todo}\n❌ क्या न करें\n${r.notTodo}`,
  `💌 दिन का विशेष संदेश\n${r.message}\n🪔 ${r.lang === 'hi' ? 'उपाय' : 'Upay'}: ${r.remedy}`,
]).join('\n\n');
