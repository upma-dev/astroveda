/**
 * The extra parts of the "Smart Life" plan: four meters, a lucky direction, a mantra and a motivation line for the rashi.
 * The meters come from the planets' real places today, counted from the person's rashi (gochar), not from chance.
 */
import { SIGNS } from './jyotish.js';
import { SIGN_LORD } from './kundli.js';
import { houseOf, sidereal } from './yearly.js';
import { METER_EN, NATURE_EN, TODAY_EN } from './rashifalEnglish.js';
import { METER_HI, NATURE_HI, TODAY_HI } from './rashifalHindi.js';

// houses from the rashi in which each planet's gochar is favourable
const GOOD = { Sun: [3, 6, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11], Jupiter: [2, 5, 7, 9, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Saturn: [3, 6, 11] };

// planets: what moves the meter slowly; best / low: the Moon's houses that lift or lower it today; says: for a high, middle and low day
const METERS = [
  { key: 'love', title: 'आज का Love Meter ❤️', titleEn: 'Love Meter ❤️', planets: ['Venus', 'Jupiter'], best: [1, 5, 7, 11], low: [6, 8, 12], says: ['Rishton mein mithas rahegi, dil ki baat keh dein.', 'Thoda waqt saath bitayein, nazdeeki badhegi.', 'Aaj behas se bachein aur saamne wale ko sunein.'] },
  { key: 'career', title: 'आज का Career Meter 💼', titleEn: 'Career Meter 💼', planets: ['Sun', 'Saturn', 'Mercury'], best: [3, 6, 10, 11], low: [4, 8, 12], says: ['Kaam mein pehchaan mil sakti hai, pehal karein.', 'Niyamit mehnat se kaam aage badhega.', 'Naya kaam shuru karne se pehle puraane nipta lein.'] },
  { key: 'money', title: 'आज का Money Meter 💰', titleEn: 'Money Meter 💰', planets: ['Jupiter', 'Venus', 'Mercury'], best: [2, 5, 9, 11], low: [6, 8, 12], says: ['Dhan ke liye accha din, hisaab saaf rakhein.', 'Aay aur kharch mein santulan rakhein.', 'Bade kharch aur udhaar aaj taal dein.'] },
  { key: 'energy', title: 'आज का Health & Energy Meter', titleEn: 'Health & Energy Meter', planets: ['Mars', 'Sun'], best: [1, 3, 6, 10, 11], low: [4, 8, 12], says: ['Urja acchi rahegi, zaroori kaam aaj karein.', 'Kaam aur aaram mein santulan rakhein.', 'Aaram ko samay dein aur neend poori lein.'] },
];

const DAY_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const DIRECTION = { Sun: 'पूर्व (East)', Venus: 'दक्षिण-पूर्व (South-East)', Mars: 'दक्षिण (South)', Saturn: 'पश्चिम (West)', Moon: 'उत्तर-पश्चिम (North-West)', Mercury: 'उत्तर (North)', Jupiter: 'उत्तर-पूर्व (North-East)' };
// disha shool: the direction not used for journeys on a weekday (Sunday first), as the planet that rules it
const SHOOL = ['Saturn', 'Sun', 'Mercury', 'Mercury', 'Mars', 'Saturn', 'Sun'];
const MANTRA = { Sun: 'ॐ सूर्याय नमः', Moon: 'ॐ सोमाय नमः', Mars: 'ॐ भौमाय नमः', Mercury: 'ॐ बुधाय नमः', Jupiter: 'ॐ बृहस्पतये नमः', Venus: 'ॐ शुक्राय नमः', Saturn: 'ॐ शनैश्चराय नमः' };

// by rashi: three lines that speak to its nature, followed by one line of the weekday, so three weeks pass before a repeat
const NATURE = {
  Aries: ['Aapka saahas hi aapki pehchaan hai.', 'Jo pehal karta hai wahi raasta banata hai, aur pehal aapka swabhav hai.', 'Aapki urja ko ek hi lakshya dein, jeet paas hai.'],
  Taurus: ['Aapka dhairya aapki sabse badi taqat hai.', 'Dheere chaliye par rukiye mat, aapki neev mazboot hai.', 'Jo aap theher kar banate hain woh lambe samay tak tikta hai.'],
  Gemini: ['Aapke shabd darwaze khol sakte hain.', 'Aapki jigyasa aapko roz naya sikhati hai.', 'Ek samay par ek kaam, aur aapki buddhi kamaal karegi.'],
  Cancer: ['Aapki samvedna kamzori nahi, shakti hai.', 'Jinka aap khayal rakhte hain unki dua aapke saath hai.', 'Aaj thoda khayal apna bhi rakhein.'],
  Leo: ['Aapka tej doosron ko bhi roshni deta hai.', 'Netritva aapke swabhav mein hai, vinamrata use sundar banati hai.', 'Dil bada rakhein, samman apne aap milega.'],
  Virgo: ['Aapki baareeki saadharan kaam ko khaas banati hai.', 'Sab kuch perfect hona zaroori nahi, poora hona zaroori hai.', 'Aapki seva aur lagan kabhi bekaar nahi jaati.'],
  Libra: ['Santulan aapka sabse sundar gun hai.', 'Faisla lein aur us par bharosa karein.', 'Aap jahan hote hain wahan shaanti aati hai.'],
  Scorpio: ['Aapki gehraai aapko har mushkil se nikaal sakti hai.', 'Jo aap thaan lete hain use poora karte hain.', 'Purani baat chhodein, naya roop aapka intezaar kar raha hai.'],
  Sagittarius: ['Aapki ummeed aapka sabse accha saathi hai.', 'Teer ko nishana dein, aapki door ki nazar kaam aayegi.', 'Seekhte rahiye, bhagya aapke saath chalega.'],
  Capricorn: ['Aapki mehnat ki har seedhi aapko upar le ja rahi hai.', 'Anushasan aapko wahan pahunchata hai jahan bahaane nahi pahunchte.', 'Apni ab tak ki yatra par bhi garv karein.'],
  Aquarius: ['Aapki alag soch hi aapki khoobi hai.', 'Naye vichaar ko aaj ek chhota kadam dein.', 'Aap jab logon ke liye sochte hain, raaste khulte hain.'],
  Pisces: ['Aapki kalpana mein sach banne ki taqat hai.', 'Apne antarman ki awaaz sunein, woh sahi raah dikhati hai.', 'Komal hriday hi sabse mazboot hota hai.'],
};
const TODAY = ['Aaj apni roshni khud banein.', 'Aaj shaant mann se shuruaat karein.', 'Aaj ek ruka hua kaam himmat se poora karein.', 'Aaj kuch naya seekhein.', 'Aaj kisi ko dhanyavaad kahein.', 'Aaj khushi ko bhi samay dein.', 'Aaj ek accha niyam shuru karein.'];

const at = (list, n) => list[n % list.length];

/** `lang`: 'en', 'hi' (Devanagari) or 'hinglish' (notifications). `day` is "YYYY-MM-DD" in India. */
export const smartLife = ({ sign, day, lang = 'hinglish' }) => {
  const pick = (en, hi, hinglish) => (lang === 'en' ? en : lang === 'hi' ? hi : hinglish);
  const noon = new Date(`${day}T06:30:00Z`);
  const s = SIGNS.indexOf(sign);
  const weekday = noon.getUTCDay();
  const dayNo = Math.floor(noon.getTime() / 86_400_000);
  const moon = houseOf('Moon', s, noon);
  const drift = Math.round((sidereal('Moon', noon) % 30) / 5); // 0 to 6: the Moon moving through its sign
  const meters = METERS.map(({ key, title, titleEn, planets, best, low, says }) => {
    const good = planets.filter((p) => GOOD[p].includes(houseOf(p, s, noon))).length / planets.length;
    const value = Math.min(95, Math.round(42 + 24 * good + (best.includes(moon) ? 24 : low.includes(moon) ? -8 : 10) + drift));
    return { key, title: lang === 'en' ? titleEn : title, value, text: pick(METER_EN[key], METER_HI[key], says)[value >= 75 ? 0 : value >= 55 ? 1 : 2] };
  });
  const lords = [SIGN_LORD[s], SIGN_LORD[(s + moon - 1) % 12], DAY_LORD[weekday]].filter((p) => p !== SHOOL[weekday]); // may leave none: then north-east, which is never avoided
  const direction = DIRECTION[lords.length ? at(lords, dayNo) : 'Jupiter'];
  return { meters, direction: pick(direction.match(/\((.+)\)/)[1], direction.split(' (')[0], direction), mantra: MANTRA[DAY_LORD[weekday]], motivation: `${at(pick(NATURE_EN, NATURE_HI, NATURE)[sign], dayNo)} ${pick(TODAY_EN, TODAY_HI, TODAY)[weekday]}` };
};

/** The same parts as notification text. */
export const smartLifeText = (x, lang = 'hinglish') => [
  ...x.meters.map((m) => `${m.title}: ${m.value}%\n${m.text}`),
  `🧭 ${lang === 'en' ? '' : 'आज का '}Lucky Direction\n${x.direction}`,
  `📿 ${lang === 'en' ? '' : 'आज का '}Lucky Mantra\n${x.mantra}`,
  `🔥 ${lang === 'hi' ? 'आज की प्रेरणा' : 'Daily Motivation'}\n${x.motivation}`,
].join('\n\n');
