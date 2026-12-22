import { cn } from '@/shared/utils/cn'

export const MESSAGE_THEMES = {
  royal: { label: 'Royal (navy and gold)', card: 'from-indigo-950 via-indigo-900 to-indigo-800 text-white', accent: 'text-amber-300', button: 'bg-amber-400 text-indigo-950' },
  festive: { label: 'Festive (pink and orange)', card: 'from-rose-600 via-pink-600 to-orange-500 text-white', accent: 'text-yellow-200', button: 'bg-white text-rose-700' },
  saffron: { label: 'Saffron (warm)', card: 'from-amber-100 via-orange-100 to-amber-200 text-stone-900', accent: 'text-orange-700', button: 'bg-orange-600 text-white' },
  emerald: { label: 'Emerald (green)', card: 'from-emerald-900 via-emerald-800 to-teal-700 text-white', accent: 'text-lime-300', button: 'bg-lime-300 text-emerald-950' },
  midnight: { label: 'Midnight (black and purple)', card: 'from-slate-950 via-purple-950 to-slate-900 text-white', accent: 'text-fuchsia-300', button: 'bg-fuchsia-400 text-slate-950' },
  sunrise: { label: 'Sunrise (yellow and coral)', card: 'from-yellow-300 via-orange-400 to-rose-500 text-slate-950', accent: 'text-white', button: 'bg-slate-950 text-amber-300', decor: ['🌞', '🌻', '✨', '🌼'] },
  ocean: { label: 'Ocean (blue and teal)', card: 'from-sky-600 via-blue-700 to-indigo-900 text-white', accent: 'text-cyan-200', button: 'bg-cyan-300 text-blue-950', decor: ['🌊', '⭐', '🌙', '✨'] },
  lotus: { label: 'Lotus (purple and pink)', card: 'from-fuchsia-600 via-purple-600 to-indigo-700 text-white', accent: 'text-pink-200', button: 'bg-white text-purple-800', decor: ['🪷', '✨', '🦋', '🌸'] },
  cosmic: { label: 'Cosmic (stars)', card: 'from-indigo-950 via-violet-900 to-fuchsia-900 text-white', accent: 'text-amber-300', button: 'bg-amber-400 text-indigo-950', decor: ['🌟', '🪐', '✨', '🌙'] },
  shayari: { label: 'Shayari (rose)', card: 'from-rose-950 via-rose-800 to-pink-700 text-rose-50', accent: 'text-amber-200', button: 'bg-amber-200 text-rose-900', decor: ['🌹', '🕊️', '✨', '💌'], poetry: true },
}

/** The designed card for a broadcast: used in the admin preview and in the apps. `onAction` runs when the button is tapped. */
export default function DesignedMessage({ message, onAction, className }) {
  const t = MESSAGE_THEMES[message.theme] || MESSAGE_THEMES.royal
  return (
    <div className={cn('relative overflow-hidden rounded-3xl bg-gradient-to-br text-center shadow-xl', t.card, className)}>
      {t.decor?.map((e, i) => <span key={e} aria-hidden className={cn('pointer-events-none absolute text-2xl opacity-60', ['left-3 top-3', 'right-4 top-12', 'bottom-4 left-5', 'bottom-3 right-4'][i])}>{e}</span>)}
      {message.imageUrl && <img src={message.imageUrl} alt="" className="max-h-60 w-full object-cover" />}
      <div className="relative px-6 py-9">
        {message.emoji
          ? <p aria-hidden className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-white/25 text-4xl ring-2 ring-white/40">{message.emoji}</p>
          : <img src="/icon-192.png" alt="" className="mx-auto mb-3 h-16 w-16 rounded-2xl object-cover shadow-lg ring-2 ring-white/50" />} {/* the app's own logo, as on the phone notification */}
        <p className="break-words font-[Cormorant_Garamond] text-[28px] font-bold leading-tight">{message.title || 'Title'}</p>
        {t.poetry
          ? <div className="mt-4 border-y border-amber-200/40 py-4"><p className="whitespace-pre-line break-words font-[Cormorant_Garamond] text-xl font-semibold italic leading-relaxed">{message.body || 'Your message'}</p></div>
          : <p className="mt-3 whitespace-pre-line break-words text-sm font-medium leading-relaxed">{message.body || 'Your message'}</p>}
        {message.ctaLabel && message.link && <button type="button" onClick={onAction} className={cn('mt-5 rounded-full px-6 py-2.5 text-sm font-bold shadow-md', t.button)}>{message.ctaLabel}</button>}
      </div>
    </div>
  )
}
