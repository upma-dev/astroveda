import { currentLanguage } from '@/i18n/translate'
import { ZODIAC } from '@user/components/common'

// Google's translator turns some sign names and leaves others (Leo, Virgo …) in English, so these are written by hand.
// Each list is in the order of ZODIAC: Aries … Pisces.
const NAMES = {
  hi: 'मेष|वृषभ|मिथुन|कर्क|सिंह|कन्या|तुला|वृश्चिक|धनु|मकर|कुंभ|मीन',
  mr: 'मेष|वृषभ|मिथुन|कर्क|सिंह|कन्या|तूळ|वृश्चिक|धनु|मकर|कुंभ|मीन',
  ne: 'मेष|वृष|मिथुन|कर्कट|सिंह|कन्या|तुला|वृश्चिक|धनु|मकर|कुम्भ|मीन',
  gu: 'મેષ|વૃષભ|મિથુન|કર્ક|સિંહ|કન્યા|તુલા|વૃશ્ચિક|ધનુ|મકર|કુંભ|મીન',
  bn: 'মেষ|বৃষ|মিথুন|কর্কট|সিংহ|কন্যা|তুলা|বৃশ্চিক|ধনু|মকর|কুম্ভ|মীন',
  as: 'মেষ|বৃষ|মিথুন|কৰ্কট|সিংহ|কন্যা|তুলা|বৃশ্চিক|ধনু|মকৰ|কুম্ভ|মীন',
  ta: 'மேஷம்|ரிஷபம்|மிதுனம்|கடகம்|சிம்மம்|கன்னி|துலாம்|விருச்சிகம்|தனுசு|மகரம்|கும்பம்|மீனம்',
  te: 'మేష|వృషభ|మిథున|కర్కాటక|సింహ|కన్య|తుల|వృశ్చిక|ధనుస్సు|మకర|కుంభ|మీన',
  kn: 'ಮೇಷ|ವೃಷಭ|ಮಿಥುನ|ಕರ್ಕ|ಸಿಂಹ|ಕನ್ಯಾ|ತುಲಾ|ವೃಶ್ಚಿಕ|ಧನು|ಮಕರ|ಕುಂಭ|ಮೀನ',
  ml: 'മേടം|ഇടവം|മിഥുനം|കർക്കടകം|ചിങ്ങം|കന്നി|തുലാം|വൃശ്ചികം|ധനു|മകരം|കുംഭം|മീനം',
  pa: 'ਮੇਖ|ਬ੍ਰਿਖ|ਮਿਥੁਨ|ਕਰਕ|ਸਿੰਘ|ਕੰਨਿਆ|ਤੁਲਾ|ਬ੍ਰਿਸ਼ਚਕ|ਧਨੁ|ਮਕਰ|ਕੁੰਭ|ਮੀਨ',
  or: 'ମେଷ|ବୃଷ|ମିଥୁନ|କର୍କଟ|ସିଂହ|କନ୍ୟା|ତୁଳା|ବିଛା|ଧନୁ|ମକର|କୁମ୍ଭ|ମୀନ',
  ur: 'حمل|ثور|جوزا|سرطان|اسد|سنبلہ|میزان|عقرب|قوس|جدی|دلو|حوت',
  ar: 'الحمل|الثور|الجوزاء|السرطان|الأسد|العذراء|الميزان|العقرب|القوس|الجدي|الدلو|الحوت',
  es: 'Aries|Tauro|Géminis|Cáncer|Leo|Virgo|Libra|Escorpio|Sagitario|Capricornio|Acuario|Piscis',
  fr: 'Bélier|Taureau|Gémeaux|Cancer|Lion|Vierge|Balance|Scorpion|Sagittaire|Capricorne|Verseau|Poissons',
  de: 'Widder|Stier|Zwillinge|Krebs|Löwe|Jungfrau|Waage|Skorpion|Schütze|Steinbock|Wassermann|Fische',
  ru: 'Овен|Телец|Близнецы|Рак|Лев|Дева|Весы|Скорпион|Стрелец|Козерог|Водолей|Рыбы',
  'zh-CN': '白羊座|金牛座|双子座|巨蟹座|狮子座|处女座|天秤座|天蝎座|射手座|摩羯座|水瓶座|双鱼座',
  ja: '牡羊座|牡牛座|双子座|蟹座|獅子座|乙女座|天秤座|蠍座|射手座|山羊座|水瓶座|魚座',
}

/** A zodiac sign's name (given in English) in the chosen language. */
export default function SignName({ sign }) {
  const name = NAMES[currentLanguage()]?.split('|')[Object.keys(ZODIAC).indexOf(sign)]
  return name ? <span translate="no">{name}</span> : sign
}
