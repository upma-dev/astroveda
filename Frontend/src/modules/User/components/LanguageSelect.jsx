import { LANGUAGES, currentLanguage, setLanguage } from '@/i18n/translate'

/** A drop-down of every language the app has text for. */
export default function LanguageSelect() {
  return (
    <select aria-label="Language" translate="no" value={currentLanguage()} onChange={(e) => setLanguage(e.target.value)} className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-indigo-950 ring-1 ring-amber-300 focus:outline-none">
      {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
    </select>
  )
}
