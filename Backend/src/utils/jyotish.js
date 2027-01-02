/**
 * Vedic (sidereal, Lahiri) rashi and daily prediction, calculated on our own server with the `astronomy-engine` library.
 * No outside API is called and no birth details leave the server. Birth times are read as India time.
 */
import * as Astronomy from 'astronomy-engine';
import { GOCHAR_EN, DAYS_EN } from './rashifalEnglish.js';
import { GOCHAR_HI, DAYS_HI } from './rashifalHindi.js';

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

/** How far the sidereal zodiac sits behind the tropical one (Lahiri), in degrees. */
export const ayanamsa = (date) => 23.853 + 0.013969 * ((date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86_400_000));
const signIndex = (tropicalLongitude, date) => Math.floor((((tropicalLongitude - ayanamsa(date)) % 360) + 360) % 360 / 30);

export const moonSignAt = (date) => SIGNS[signIndex(Astronomy.EclipticGeoMoon(date).lon, date)];
export const sunSignAt = (date) => SIGNS[signIndex(Astronomy.SunPosition(date).elon, date)];

/**
 * The person's chandra rashi: the sign the Moon was in at birth. Without a birth time noon is assumed (the Moon changes
 * sign about every 2.25 days, so this can be off only for people born on a changeover day). Null without a valid date.
 */
export const moonSign = (dob, birthTime = '') => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dob || ''))) return null;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime) ? birthTime : '12:00';
  const born = new Date(`${dob}T${time}:00+05:30`);
  return Number.isNaN(born.getTime()) ? null : moonSignAt(born);
};

// Chandra gochar: today's Moon counted from the person's rashi (1st to 12th house), two wordings each.
const GOCHAR = [
  ['Chandrama aapki hi rashi mein hai. Man prasann rahega aur aapki baat suni jayegi. 😊', 'Aaj aatmavishwas accha rahega. Apne liye thoda waqt nikaalein. ✨'],
  ['Paise aur parivaar par dhyan dein. Bina soche kharch se bachein. 💰', 'Vaani mein mithas rakhein, ghar ki baatein pyaar se suljhengi. 🏠'],
  ['Himmat aur mehnat rang layegi. Ruka hua kaam shuru karne ka accha din hai. 💪', 'Bhai-behen ya saathiyon se madad mil sakti hai. Pehal aap karein. 🤝'],
  ['Man thoda bechain ho sakta hai. Bade faisle kal par chhodein aur aaram karein. 🧘', 'Ghar aur maa ki taraf dhyan dein. Vaahan dheere chalayein. 🏡'],
  ['Soch vichaar mein uljhan ho sakti hai. Jaldbazi mein nivesh na karein. 🤔', 'Bachchon aur padhai par dhyan dein. Dhairya se baat banegi. 📚'],
  ['Rukavatein door hongi aur virodhi shaant rahenge. Atke kaam nipta lein. 🏆', 'Sehat aur kaam dono mein sudhar ke yog hain. Mehnat jaari rakhein. 🌿'],
  ['Saathi aur sajhedari ke liye shubh din. Dil ki baat kahein. 💖', 'Logon se milna faydemand rahega. Naya sampark kaam aayega. 🌟'],
  ['Aaj sambhal kar chalein. Jokhim wale kaam aur behas taal dein. 🛡️', 'Sehat ka khayal rakhein aur shaant rahein. Mahamrityunjay jaap se man ko bal milega. 🙏'],
  ['Kismat par bharosa rakhein, par mehnat na chhodein. Bado ka aashirwad lein. 🪔', 'Koi yojana dheere aage badhegi. Mandir ya daan se man ko sukoon milega. 🛕'],
  ['Kaam-kaaj mein pehchaan milne ke yog hain. Zimmedari aage badhkar lein. 💼', 'Aaj ki mehnat aage faayda degi. Adhikari aapse khush reh sakte hain. 📈'],
  ['Laabh ke yog hain. Doston se accha samachar mil sakta hai. 🎉', 'Ichchha poori hone ki taraf ek kadam badhega. Mauka haath se na jaane dein. 💎'],
  ['Kharch badh sakta hai aur thakan rah sakti hai. Neend poori lein. 😴', 'Fizool kharch se bachein. Dhyan aur prarthana se man halka hoga. 🕯️'],
];
// by weekday (Sunday first): the day's lord gives the colour and a small remedy
const DAYS = [
  ['Narangi 🧡', 'Surya ko jal chadhayein.'], ['Safed 🤍', 'Shiv ji ko jal chadhayein.'], ['Laal ❤️', 'Hanuman Chalisa padhein.'],
  ['Hara 💚', 'Ganesh ji ko doorva chadhayein.'], ['Peela 💛', 'Vishnu ji ka smaran karein.'], ['Gulabi 🩷', 'Lakshmi ji ke saamne deep jalayein.'], ['Neela 💙', 'Shani dev ke liye zarooratmand ko daan dein.'],
];

const istDay = (now) => new Date(now.getTime() + 5.5 * 3_600_000);

/** Today's prediction for one rashi (`text` in Hinglish, `textEn` in English, `textHi` in Hindi), from where the Moon is at noon (India) today. */
export const predictionFor = (sign, now = new Date()) => {
  const d = istDay(now);
  const noon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 6, 30));
  const moon = moonSignAt(noon);
  const house = (SIGNS.indexOf(moon) - SIGNS.indexOf(sign) + 12) % 12;
  const [colour, remedy] = DAYS[d.getUTCDay()];
  const [colourEn, remedyEn] = DAYS_EN[d.getUTCDay()];
  const [colourHi, remedyHi] = DAYS_HI[d.getUTCDay()];
  const turn = Math.floor(noon.getTime() / 86_400_000) % 2;
  const textEn = `${GOCHAR_EN[house][turn]}\n\n🍀 Lucky colour: ${colourEn}\n🪔 Remedy: ${remedyEn}`;
  const textHi = `${GOCHAR_HI[house][turn]}\n\n🍀 शुभ रंग: ${colourHi}\n🪔 उपाय: ${remedyHi}`;
  const text = `${GOCHAR[house][turn]}\n\n🍀 Shubh rang: ${colour}\n🪔 Upay: ${remedy}`;
  return { sign, moon, house: house + 1, colour, remedy, text, colourEn, remedyEn, textEn, colourHi, remedyHi, textHi };
};
