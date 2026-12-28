import { currentLanguage } from '@/i18n/translate'

// the ready-made plans are written in Hindi: their English, which the page translator turns into the other languages
const EN = {
  'रोज का राशिफल': 'Daily horoscope', 'शुभ रंग और शुभ अंक': 'Lucky colour and lucky number', 'शुभ समय': 'Good times of the day', 'क्या करें और क्या न करें': "Do's and don'ts", 'दिन का विशेष संदेश': 'Special message of the day',
  'आज का Love Meter ❤️': "Today's Love Meter ❤️", 'आज का Career Meter 💼': "Today's Career Meter 💼", 'आज का Money Meter 💰': "Today's Money Meter 💰", 'आज का Health & Energy Meter': "Today's Health & Energy Meter",
  'आज का Lucky Direction': "Today's lucky direction", 'आज का Lucky Mantra': "Today's lucky mantra", 'व्यक्ति की राशि के अनुसार Daily Motivation': 'Daily motivation for your rashi',
  '₹21 की सभी सुविधाएँ, साथ में 7 और': 'Everything in the ₹21 plan, and 7 more',
}

/** A plan's own words: as written in Hindi, in English otherwise. Text the admin wrote is left as it is. */
export default function PlanText({ text }) {
  if (!EN[text]) return text
  return currentLanguage() === 'hi' ? <span translate="no">{text}</span> : EN[text]
}
