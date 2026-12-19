import { fileURLToPath } from 'node:url';

/** The languages a report PDF can be made in (Hindi, and those with a word file in i18n/), with the script of their font. */
const SCRIPTS = {
  hi: 'Devanagari', mr: 'Devanagari', ne: 'Devanagari', gu: 'Gujarati', bn: 'Bengali', as: 'Bengali', ta: 'Tamil', te: 'Telugu',
  kn: 'Kannada', ml: 'Malayalam', pa: 'Gurmukhi', or: 'Oriya', en: '',
};
/** Foreign languages (and Urdu, which is written right to left) get the English report. */
export const reportLanguage = (code) => (Object.hasOwn(SCRIPTS, code) ? code : code ? 'en' : 'hi');

// only the two weights the reports use, of each script (SIL Open Font License, see LICENSE_FONT there)
const FONT_DIR = new URL('../../../assets/fonts/', import.meta.url);
export const fontsFor = (lang) => {
  const script = SCRIPTS[lang];
  const path = (w) => fileURLToPath(new URL(`NotoSans${script}_${w}.ttf`, FONT_DIR));
  return { regular: path('400Regular'), bold: path('700Bold') };
};
