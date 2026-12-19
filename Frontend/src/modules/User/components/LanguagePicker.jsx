import { useState } from 'react'
import { Check } from 'lucide-react'
import { LANGUAGES, currentLanguage, rememberLanguage, setLanguage } from '@/i18n/translate'
import { cn } from '@/shared/utils/cn'

const SAMPLE = { en: 'A', hi: 'अ', mr: 'म', gu: 'ગ', bn: 'ব', ta: 'த', te: 'తె', kn: 'ಕ', ml: 'മ', pa: 'ਪ', or: 'ଓ', as: 'অ', ur: 'ا' }

/** Full-screen "choose your language". A tap calls `onDone`; a language other than the current one then reloads the app. */
export default function LanguagePicker({ onDone }) {
  const [code, setCode] = useState(currentLanguage())
  // one tap is the whole answer, so there is no button below the list to scroll to
  const choose = (next) => {
    setCode(next)
    const changed = next !== currentLanguage()
    onDone()
    if (changed) setLanguage(next)
    else rememberLanguage(next)
  }
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-gradient-to-b from-[#fffdf6] via-[#fff3d6] to-[#ffdca8] p-6" translate="no">
      <div className="my-auto w-full max-w-sm py-4 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#ffffff] text-4xl shadow-lg ring-4 ring-amber-200">🙏</span>
        <h1 className="mt-4 font-[Cormorant_Garamond] text-4xl font-bold text-[#4a2a0a]">Namaste!</h1>
        <p className="mt-1 text-sm font-medium text-amber-800">Choose your language · अपनी भाषा चुनें</p>
        <div className="mt-3 rounded-2xl bg-[#ffffff] px-4 py-2.5 text-[13px] leading-snug text-[#4a2a0a] shadow-sm ring-1 ring-amber-300">
          <b className="block">👇 Tap your language. The app opens in it at once.</b>
          <span className="block">भाषा दबाते ही ऐप उसी भाषा में खुल जाएगा। बाद में Profile से बदल सकते हैं।</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {LANGUAGES.map(([k, label]) => (
            <button key={k} onClick={() => choose(k)} aria-pressed={code === k} className={cn('relative flex w-full items-center gap-2.5 rounded-2xl bg-[#ffffff] p-3 text-left shadow-sm transition-all', code === k ? 'scale-[1.02] shadow-lg ring-2 ring-orange-500' : 'ring-1 ring-amber-200')}>
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl font-bold', code === k ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white' : 'bg-[#fffbeb] text-[#b45309]')}>{SAMPLE[k] || label[0]}</span>
              <b className="min-w-0 flex-1 truncate text-[15px] text-[#1e1b4b]">{label}</b>
              {code === k && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-white"><Check className="h-3.5 w-3.5" /></span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
