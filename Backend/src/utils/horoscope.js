/**
 * Weekly and monthly rashifal from the planets' real sidereal positions (astronomy-engine), worked out on our own server.
 * The daily one comes from the Moon (see jyotish.js). Houses are counted from the sign being read.
 */
import * as Astronomy from 'astronomy-engine';
import { SIGNS, ayanamsa, predictionFor } from './jyotish.js';
import { WORK_EN, LOVE_EN, MONTH_EN, GURU_EN } from './rashifalEnglish.js';

const houseOf = (body, sign, date) => {
  const lon = Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon;
  const index = Math.floor(((((lon - ayanamsa(date)) % 360) + 360) % 360) / 30);
  return (index - SIGNS.indexOf(sign) + 12) % 12;
};

// Budh (weekly): work, money and talk, by house 1-12
const WORK = [
  'Is hafte aapki soch saaf rahegi, apni baat khul kar rakhein.', 'Paison ka hisaab theek karne ka accha samay hai.',
  'Baatcheet aur chhoti yatra se kaam banega.', 'Ghar se jude kaagzi kaam nipta lein.',
  'Naye ideas aayenge, padhai aur planning mein mann lagega.', 'Ruke hue kaam dhyan se poore honge, jaankari dobara jaanch lein.',
  'Sajhedari ki baatein aage badhengi.', 'Koi bhi sauda ya dastakhat soch samajh kar karein.',
  'Seekhne aur salah lene se raasta khulega.', 'Daftar mein aapki samajhdari ki tareef ho sakti hai.',
  'Doston aur jaan-pehchaan se faayda mil sakta hai.', 'Kharch par nazar rakhein aur galatfehmi se bachein.',
];
// Shukra (weekly): relations and comfort
const LOVE = [
  'Rishton mein aapka aakarshan aur garmahat badhegi.', 'Parivaar ke saath meetha samay bitega.',
  'Bhai-behen aur doston se nazdeeki badhegi.', 'Ghar mein sukh aur aaram ka mahaul rahega.',
  'Prem aur bachchon se khushi milegi.', 'Chhoti baaton par behas taalein.',
  'Jeevansaathi ke saath talmel accha rahega.', 'Dil ki baat jaldbazi mein na kahein.',
  'Rishton mein bharosa aur samman badhega.', 'Kaam ke beech apnon ke liye waqt nikaalein.',
  'Naye dost ban sakte hain aur purani ichchha poori ho sakti hai.', 'Akele thoda waqt bitana mann ko sukoon dega.',
];
// Surya (monthly): where the month's energy goes
const MONTH = [
  'Is mahine aap khud par aur apni sehat par dhyan dein. Aatmavishwas badhega.', 'Is mahine dhan aur parivaar mukhya rahenge. Bachat par zor dein.',
  'Is mahine himmat saath degi. Nayi shuruaat ke liye pehal karein.', 'Is mahine ghar, maa aur sampatti se jude vishay saamne aayenge.',
  'Is mahine padhai, santaan aur rachnatmak kaam par dhyan rahega.', 'Is mahine mehnat se rukavatein aur purane karz kam honge.',
  'Is mahine saathi aur vyapaar ki sajhedari par dhyan dein.', 'Is mahine sabr rakhein, jokhim aur jaldbazi se bachein.',
  'Is mahine bhagya, yatra aur dharm-karm mein ruchi badhegi.', 'Is mahine career mein pehchaan aur zimmedari mil sakti hai.',
  'Is mahine aay aur laabh ke mauke banenge.', 'Is mahine kharch aur thakan par niyantran rakhein.',
];
// Guru (monthly): Jupiter's support
const GURU = [
  'Guru ki kripa se soch sakaratmak rahegi.', 'Guru dhan aur vaani ko bal de rahe hain.', 'Mehnat zyada lagegi, par santulan rakhne se phal milega.',
  'Ghar ke faisle dhairya se lein.', 'Guru gyaan, prem aur santaan sukh mein sahyog denge.', 'Sehat aur khaan-paan mein anushasan rakhein.',
  'Guru rishton aur sajhedari mein shubhta la rahe hain.', 'Guru ka sanket hai ki gehri soch se hi aage badhein.', 'Guru ka saath bhagya ko mazboot karega.',
  'Kaam mein badlav soch kar karein.', 'Guru laabh aur ichchha poorti ke yog bana rahe hain.', 'Daan aur dhyan se mann ko shanti milegi.',
];

const DAY = 86_400_000;
const noonOf = (day) => new Date(`${day}T06:30:00Z`); // 12:00 in India
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** The date each period is filed under (India time): today, this week's Monday, the 1st of this month. */
export const periodDates = (now = new Date()) => {
  const today = iso(now.getTime() + 5.5 * 3_600_000);
  const noon = noonOf(today);
  return { daily: today, weekly: iso(noon.getTime() - ((noon.getUTCDay() + 6) % 7) * DAY), monthly: `${today.slice(0, 7)}-01` };
};

/** The calculated text of a period, in Hinglish or (`english`) in English. */
export const horoscopeText = (sign, period, date, english = false) => {
  const [work, love, month, guru] = english ? [WORK_EN, LOVE_EN, MONTH_EN, GURU_EN] : [WORK, LOVE, MONTH, GURU];
  if (period === 'daily') return predictionFor(sign, noonOf(date))[english ? 'textEn' : 'text'];
  if (period === 'weekly') {
    const mid = new Date(noonOf(date).getTime() + 3 * DAY);
    return `${work[houseOf(Astronomy.Body.Mercury, sign, mid)]} ${love[houseOf(Astronomy.Body.Venus, sign, mid)]}`;
  }
  const mid = new Date(noonOf(date).getTime() + 14 * DAY);
  return `${month[houseOf(Astronomy.Body.Sun, sign, mid)]} ${guru[houseOf(Astronomy.Body.Jupiter, sign, mid)]}`;
};
