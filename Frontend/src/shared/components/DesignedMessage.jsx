import { Volume2, VolumeX } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { keepHindi } from '@/i18n/translate'
import useVideoSound from '@/shared/hooks/useVideoSound'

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

/** The video behind a card, with its sound on, and the button that turns the sound off. Both are sticky: a long message scrolls
 * over the video while they stay in place (the card is overflow-clip, as overflow-hidden would stop that). */
function CardVideo({ src, onError }) {
  const { video, muted, toggle } = useVideoSound(src, /\/call\//.test(window.location.pathname)) // silent over a call that is going on
  const Icon = muted ? VolumeX : Volume2
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0"><video ref={video} src={src} loop playsInline onError={onError} className="sticky top-0 h-full max-h-[90vh] w-full object-cover" /></div>
      {/* to the left of the Close button that the app puts in the corner */}
      <div className="pointer-events-none absolute inset-0 z-10"><button type="button" onClick={toggle} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} className="pointer-events-auto sticky top-3 ml-auto mr-12 block rounded-full bg-black/45 p-1.5 text-white"><Icon className="h-4 w-4" /></button></div>
    </>
  )
}

/** The designed card for a broadcast: used in the admin preview and in the apps. `onAction` runs when the button is tapped.
 * With a `videoUrl` the video plays behind the text; the theme's colours show until it has loaded.
 * `onVideoError` runs when it cannot be played. */
export default function DesignedMessage({ message, onAction, onVideoError, className }) {
  const t = MESSAGE_THEMES[message.theme] || MESSAGE_THEMES.royal
  const video = message.videoUrl
  return (
    <div className={cn('relative overflow-clip rounded-3xl bg-gradient-to-br text-center shadow-xl', t.card, video && 'text-white', className)}>
      {video && <CardVideo src={video} onError={onVideoError} />}
      {t.decor?.map((e, i) => <span key={e} aria-hidden className={cn('pointer-events-none absolute text-2xl opacity-60', ['left-3 top-3', 'right-4 top-12', 'bottom-4 left-5', 'bottom-3 right-4'][i])}>{e}</span>)}
      {message.imageUrl && <img src={message.imageUrl} alt="" className="max-h-60 w-full object-cover" />}
      <div className={cn('relative py-9', video ? 'px-4' : 'px-6')}>
        {message.emoji
          ? <p aria-hidden className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-white/25 text-4xl ring-2 ring-white/40">{message.emoji}</p>
          : <img src="/icon-192.png" alt="" className="mx-auto mb-3 h-16 w-16 rounded-2xl object-cover shadow-lg ring-2 ring-white/50" />} {/* the app's own logo, as on the phone notification */}
        <p {...keepHindi(message.title)} className={cn('break-words font-[Cormorant_Garamond] text-[28px] font-bold leading-tight', video && 'rounded-2xl bg-black/55 px-3 py-2')}>{message.title || 'Title'}</p>
        {t.poetry
          ? <div className={cn('mt-4 border-y border-amber-200/40 py-4', video && 'bg-black/55 px-3')}><p {...keepHindi(message.body)} className="whitespace-pre-line break-words font-[Cormorant_Garamond] text-xl font-semibold italic leading-relaxed">{message.body || 'Your message'}</p></div>
          : <p {...keepHindi(message.body)} className={cn('mt-3 whitespace-pre-line break-words text-sm font-medium leading-relaxed', video && 'rounded-2xl bg-black/55 p-4')}>{message.body || 'Your message'}</p>}
        {message.ctaLabel && message.link && <button type="button" {...keepHindi(message.ctaLabel)} onClick={onAction} className={cn('mt-5 rounded-full px-6 py-2.5 text-sm font-bold shadow-md', t.button)}>{message.ctaLabel}</button>}
      </div>
    </div>
  )
}
