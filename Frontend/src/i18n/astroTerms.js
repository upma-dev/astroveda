/**
 * Names from the chart and the panchang (planets, signs, nakshatras, tithis, yogas and so on) in Hindi. Google's page
 * translator turns some of them and leaves others in English, so a screen showed both languages at once. When the app is
 * in Hindi these are written by hand; other languages are left to the translator.
 */
import { currentLanguage } from './translate'

const list = (names, hi) => Object.fromEntries(names.split('|').map((n, i) => [n, hi.split('|')[i]]))

const HI = {
  ...list('Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu', 'सूर्य|चंद्र|मंगल|बुध|बृहस्पति|शुक्र|शनि|राहु|केतु'),
  Uranus: 'यूरेनस', Neptune: 'नेपच्यून', Pluto: 'प्लूटो',
  ...list('Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces', 'मेष|वृषभ|मिथुन|कर्क|सिंह|कन्या|तुला|वृश्चिक|धनु|मकर|कुंभ|मीन'),
  ...list('Mesha|Vrishabha|Vrishabh|Mithuna|Mithun|Karka|Kark|Simha|Kanya|Tula|Vrishchika|Vrishchik|Dhanu|Makara|Makar|Kumbha|Kumbh|Meena|Meen', 'मेष|वृषभ|वृषभ|मिथुन|मिथुन|कर्क|कर्क|सिंह|कन्या|तुला|वृश्चिक|वृश्चिक|धनु|मकर|मकर|कुंभ|कुंभ|मीन|मीन'),
  ...list('Ashwini|Bharani|Krittika|Rohini|Mrigashira|Ardra|Punarvasu|Pushya|Ashlesha|Magha|Purva Phalguni|Uttara Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|Jyeshtha|Mula|Purva Ashadha|Uttara Ashadha|Shravana|Dhanishta|Shatabhisha|Purva Bhadrapada|Uttara Bhadrapada|Revati',
    'अश्विनी|भरणी|कृत्तिका|रोहिणी|मृगशिरा|आर्द्रा|पुनर्वसु|पुष्य|आश्लेषा|मघा|पूर्व फाल्गुनी|उत्तर फाल्गुनी|हस्त|चित्रा|स्वाति|विशाखा|अनुराधा|ज्येष्ठा|मूल|पूर्वाषाढ़ा|उत्तराषाढ़ा|श्रवण|धनिष्ठा|शतभिषा|पूर्व भाद्रपद|उत्तर भाद्रपद|रेवती'),
  ...list('Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday', 'रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार'),
  ...list('Pratipada|Dwitiya|Tritiya|Chaturthi|Panchami|Shashthi|Saptami|Ashtami|Navami|Dashami|Ekadashi|Dwadashi|Trayodashi|Chaturdashi|Purnima|Amavasya|Shukla|Krishna', 'प्रतिपदा|द्वितीया|तृतीया|चतुर्थी|पंचमी|षष्ठी|सप्तमी|अष्टमी|नवमी|दशमी|एकादशी|द्वादशी|त्रयोदशी|चतुर्दशी|पूर्णिमा|अमावस्या|शुक्ल|कृष्ण'),
  ...list('Vishkambha|Priti|Ayushman|Saubhagya|Shobhana|Atiganda|Sukarma|Dhriti|Shula|Ganda|Vriddhi|Dhruva|Vyaghata|Harshana|Vajra|Siddhi|Vyatipata|Variyana|Parigha|Shiva|Siddha|Sadhya|Shubha|Brahma|Indra|Vaidhriti', 'विष्कंभ|प्रीति|आयुष्मान|सौभाग्य|शोभन|अतिगंड|सुकर्मा|धृति|शूल|गंड|वृद्धि|ध्रुव|व्याघात|हर्षण|वज्र|सिद्धि|व्यतीपात|वरीयान|परिघ|शिव|सिद्ध|साध्य|शुभ|ब्रह्म|ऐंद्र|वैधृति'),
  ...list('Bava|Balava|Kaulava|Taitila|Gara|Vanija|Vishti|Shakuni|Chatushpada|Naga|Kimstughna', 'बव|बालव|कौलव|तैतिल|गर|वणिज|विष्टि (भद्रा)|शकुनि|चतुष्पाद|नाग|किंस्तुघ्न'),
  ...list('Chaitra|Vaishakha|Jyeshtha|Ashadha|Bhadrapada|Ashwin|Kartik|Margashirsha|Pausha|Phalguna', 'चैत्र|वैशाख|ज्येष्ठ|आषाढ़|भाद्रपद|आश्विन|कार्तिक|मार्गशीर्ष|पौष|फाल्गुन'),
  ...list('Brahmin|Kshatriya|Vaishya|Shudra|Chatushpad|Manav|Jalchar|Vanchar|Keet|Deva|Manushya|Rakshasa|Adi|Madhya|Antya', 'ब्राह्मण|क्षत्रिय|वैश्य|शूद्र|चतुष्पद|मानव|जलचर|वनचर|कीट|देव|मनुष्य|राक्षस|आदि|मध्य|अंत्य'),
  ...list('Horse|Elephant|Sheep|Serpent|Dog|Cat|Rat|Cow|Buffalo|Tiger|Deer|Monkey|Mongoose|Lion', 'अश्व (घोड़ा)|गज (हाथी)|मेष (भेड़)|सर्प|श्वान (कुत्ता)|मार्जार (बिल्ली)|मूषक (चूहा)|गौ|महिष (भैंस)|व्याघ्र (बाघ)|मृग (हिरण)|वानर (बंदर)|नकुल (नेवला)|सिंह (शेर)'),
  'Agni (fire)': 'अग्नि', 'Prithvi (earth)': 'पृथ्वी', 'Vayu (air)': 'वायु', 'Jal (water)': 'जल',
  'Swarna (gold)': 'स्वर्ण (सोना)', 'Rajat (silver)': 'रजत (चाँदी)', 'Tamra (copper)': 'ताम्र (तांबा)', 'Loha (iron)': 'लौह (लोहा)',
  'Ruby (Manik)': 'माणिक्य', 'Pearl (Moti)': 'मोती', 'Red Coral (Moonga)': 'मूंगा', 'Emerald (Panna)': 'पन्ना', 'Yellow Sapphire (Pukhraj)': 'पुखराज', 'Diamond (Heera)': 'हीरा', 'Blue Sapphire (Neelam)': 'नीलम',
  'Silver or platinum': 'चाँदी या प्लैटिनम', Gold: 'सोना', Silver: 'चाँदी', Copper: 'तांबा', Bronze: 'कांसा', Iron: 'लोहा',
  'Moon sign (Rashi)': 'चंद्र राशि', 'Rashi lord': 'राशि स्वामी', 'Ascendant (Lagna)': 'लग्न', 'Lagna lord': 'लग्न स्वामी', 'Nakshatra lord': 'नक्षत्र स्वामी', 'Name letter': 'नामाक्षर', 'Running Mahadasha': 'चल रही महादशा',
  'Yoga & Dosha': 'योग और दोष', 'Mangal Dosh vivechan': 'मंगल दोष विवेचन', 'Kalsarp Dosh / Yog': 'कालसर्प दोष / योग', 'Nala Yoga': 'नल योग', 'Chandra-Mangal Yoga': 'चंद्र-मंगल योग', 'Budh-Aditya Yoga': 'बुध-आदित्य योग', 'Anapha Yoga': 'अनफा योग',
  'Neecha-Bhanga Raj Yoga': 'नीच-भंग राज योग', 'Parashari Raj Yoga': 'पाराशरी राज योग', 'Vimal Viparit Raj Yoga': 'विमल विपरीत राज योग', 'Voshi Yoga': 'वोशी योग', 'Dhan Yoga': 'धन योग', Present: 'उपस्थित', Absent: 'अनुपस्थित',
  'Dasha Bhogya': 'दशा भोग्य', 'Julian day': 'जूलियन दिन', 'Sun sign (Hindu)': 'सूर्य राशि (हिन्दू)', 'Sun sign (Western)': 'सूर्य राशि (पाश्चात्य)',
  'Moolank (birth number)': 'मूलांक (जन्म अंक)', 'Bhagyank (destiny number)': 'भाग्यांक (डेस्टिनी नंबर)',
  Varna: 'वर्ण', Vashya: 'वश्य', Yoni: 'योनि', Gana: 'गण', Nadi: 'नाड़ी', Tatva: 'तत्व', Paya: 'पाया', Nakshatra: 'नक्षत्र', Avakhada: 'अवकहड़ा', Mahadasha: 'महादशा', Antardasha: 'अंतर्दशा', Lagna: 'लग्न', Rashi: 'राशि',
  paksha: 'पक्ष', pada: 'पद', tithi: 'तिथि', Vimshottari: 'विंशोत्तरी', Panchang: 'पंचांग', Choghadiya: 'चौघड़िया', Muhurta: 'मुहूर्त', Muhurat: 'मुहूर्त', Hora: 'होरा', Panchak: 'पंचक', Bhadra: 'भद्रा', Amrit: 'अमृत', Labh: 'लाभ', Udveg: 'उद्वेग', Chal: 'चल', Rog: 'रोग', Kaal: 'काल',
  'Rahu Kaal': 'राहु काल', Yamaganda: 'यमगण्ड', 'Gulika Kaal': 'गुलिक काल', Abhijit: 'अभिजित', Godhuli: 'गोधूलि', Nishita: 'निशीथ', 'Brahma Muhurta': 'ब्रह्म मुहूर्त',
  // labels and values of the Shubh & Ashubh and Yoga tables
  'Lucky numbers': 'शुभ अंक', 'Lucky days': 'शुभ दिन', 'Lucky planets': 'शुभ ग्रह', 'Friendly signs': 'मित्र राशियाँ', 'Lucky Lagna': 'शुभ लग्न',
  'Lucky metal': 'शुभ धातु', 'Lucky gemstone': 'शुभ रत्न', 'Numbers to avoid': 'बचने योग्य अंक', 'Days to be careful': 'सावधानी के दिन',
  'Planets to be careful with': 'सावधानी वाले ग्रह', 'Signs to be careful with': 'सावधानी वाली राशियाँ', 'None in particular': 'कोई विशेष नहीं',
  'Needs birth time and place': 'जन्म समय और स्थान चाहिए',
  // tabs of the Kundli screen
  Traditional: 'पारम्परिक', Navamsa: 'नवमांश', Chandra: 'चन्द्र', Chalit: 'चलित', 'Chalit Table': 'चलित तालिका', Planets: 'ग्रह स्थिति', 'All Positions': 'ग्रह स्थिति सब',
  // names of the panchang, report, rashifal, gochar, muhurat and grahan pages (yearlyTopics.js)
  'Daily Panchang': 'दैनिक पंचांग', 'Monthly Panchang': 'मासिक पंचांग', 'Hindu Calendar': 'हिन्दू कैलेंडर', 'Annual Vrat': 'वार्षिक व्रत', Vrat: 'व्रत', Tyohar: 'त्योहार',
  'Do Ghati Muhurat': 'दो घटी मुहूर्त', 'Shubh Muhurat': 'शुभ मुहूर्त', 'Lagna Table': 'लग्न तालिका', 'Other Calendars': 'अन्य कैलेंडर',
  'Life Report': 'जीवन रिपोर्ट', 'Monthly Report': 'मासिक रिपोर्ट', 'Daily Report': 'दैनिक रिपोर्ट', 'Annual Report': 'वार्षिक रिपोर्ट', 'Sade Sati': 'साढ़े साती', 'Lagna Prediction': 'लग्न फलादेश',
  'Mangal Dosh': 'मंगल दोष', 'Kaalsarp Dosh': 'कालसर्प दोष', 'Pitra Dosh': 'पितृ दोष', 'Moon Sign': 'चंद्र राशि', 'Dasha Report': 'दशा रिपोर्ट', 'Graha Vichar': 'ग्रह विचार', 'Gemstone Report': 'रत्न रिपोर्ट', 'Name Letters': 'नामाक्षर',
  'Lal Kitab Rin': 'लाल किताब ऋण', 'Lal Kitab Teva': 'लाल किताब टेवा', 'Lal Kitab Upay': 'लाल किताब उपाय', 'Lal Kitab upay': 'लाल किताब उपाय', 'Lal Kitab': 'लाल किताब',
  Rashifal: 'राशिफल', 'Love Rashifal': 'प्रेम राशिफल', 'Career Rashifal': 'करियर राशिफल', 'Education Rashifal': 'शिक्षा राशिफल', 'Finance Rashifal': 'आर्थिक राशिफल', 'Weekly Love': 'साप्ताहिक प्रेम राशिफल', 'Chinese Rashifal': 'चीनी राशिफल',
  Gochar: 'गोचर', 'Guru Gochar': 'गुरु गोचर', 'Jupiter Gochar': 'गुरु गोचर', 'Shani Gochar': 'शनि गोचर', Vakri: 'वक्री', 'Vakri Planets': 'वक्री ग्रह', 'Mercury Vakri': 'बुध वक्री',
  Vivah: 'विवाह', Mundan: 'मुंडन', 'Griha Pravesh': 'गृह प्रवेश', Namkaran: 'नामकरण', Annaprashan: 'अन्नप्राशन', Karnavedh: 'कर्णवेध', Vidyarambh: 'विद्यारंभ',
  Grahan: 'ग्रहण', 'Chandra Grahan': 'चंद्र ग्रहण', 'Surya Grahan': 'सूर्य ग्रहण', Numerology: 'अंक ज्योतिष', Varshphal: 'वर्षफल', 'KP System': 'केपी पद्धति', Porutham: 'पोरुथम', Kundli: 'कुंडली', 'Kundli Milan': 'कुंडली मिलान',
}

const KEYS = Object.keys(HI).sort((a, b) => b.length - a.length)
const RX = new RegExp(`(?<![A-Za-z])(${KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z])`, 'g')

/** The text with these names in Hindi when the app is in Hindi; unchanged in every other language. */
export const t = (text) => (currentLanguage() === 'hi' && typeof text === 'string' && text ? text.replace(RX, (m) => HI[m]) : text)

/** True when no English letters are left, apart from the "(R)" of a retrograde planet. */
const allHindi = (text) => !/[A-Za-z]/.test(String(text ?? '').replace(/\(R\)/g, ''))

/**
 * Props for an element that shows text already made Hindi by t() / tv(): Google's page translator must not touch it again. It can turn a
 * name that also means something else (Budh is Mercury and Wednesday) back into English. Text that still has English words in it is
 * left to Google, so no screen is ever half English because of this.
 */
export const noTr = (text) => (currentLanguage() === 'hi' && allHindi(text) ? { translate: 'no' } : {})

const SIGN_RX = '(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)'
/** A row value of the chart tables in Hindi: names, the long "Dasha Bhogya", the running dasha, the yogas and the name letter. */
export const tv = (label, value, hi) => {
  if (currentLanguage() !== 'hi' || typeof value !== 'string') return value
  if (hi) return hi // the backend's own Hindi (name letter)
  let m
  if ((m = value.match(/^(\w+) (\d+) Years (\d+) Months (\d+) Days$/))) return `${t(m[1])} ${m[2]} वर्ष ${m[3]} माह ${m[4]} दिन`
  if ((m = value.match(/^(\w+) \((\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})\)$/))) return `${t(m[1])} (${m[2]} से ${m[3]})`
  if ((m = value.match(/^Present \((mild|strong)\)$/))) return `उपस्थित (${m[1] === 'mild' ? 'सामान्य' : 'प्रबल'})`
  if ((m = value.match(new RegExp(`^Present \\((\\w+) and (\\w+) in ${SIGN_RX}\\)$`)))) return `उपस्थित (${t(m[1])} और ${t(m[2])} एक साथ, ${t(m[3])} राशि में)`
  if ((m = value.match(/^Present \((\d+)(?:st|nd|rd|th) lord (\w+) in house (\d+)\)$/))) return `उपस्थित (${m[1]}वें भाव का स्वामी ${t(m[2])}, भाव ${m[3]} में)`
  return t(value)
}

/** Column headings of the planet and house tables. */
const HEAD = { Planets: 'ग्रह स्थिति', Planet: 'ग्रह', Sign: 'राशि', Degree: 'अंश', House: 'भाव', Nakshatra: 'नक्षत्र', Lord: 'स्वामी' }
export const tHead = (name) => (currentLanguage() === 'hi' ? HEAD[name] || name : name)
