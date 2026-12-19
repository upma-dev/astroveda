import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, X, MoonStar, RotateCcw } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { isTouch } from '@/shared/utils/touch'

const NAME = 'Samadhan AI'
const API = `${import.meta.env.VITE_API_URL || ''}/api/v1/public/assistant`
const KEY = 'as_assistant_chat'

const STARTERS = {
  astrology: ['How do I book a consultation?', 'Which astrologer is online now?', 'How do I add money to my wallet?', 'What if the astrologer rejects my booking?'],
  shop: ['What products do you have?', 'How do I track my order?', 'How do I return an item?', 'What does Verified Astrologer mean?'],
  partner: ['How do I get my profile approved?', 'How do I sell products?', 'How do subscriptions work?', 'How do I withdraw my earnings?'],
  landing: ['What is Astro Samadhan?', 'How do I talk to an astrologer?', 'I am an astrologer. How do I join?', 'Do you sell gemstones and rudraksha?'],
}

/** **bold** only; everything else stays plain text. */
const Rich = ({ text }) => text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))

/**
 * Floating chat bubble for "Samadhan AI". `section` tunes the suggestions and the answers
 * (astrology | shop | partner | landing). `contained` keeps it inside a phone-sized frame instead of the whole window.
 */
export default function AssistantChat({ section = 'landing', contained = false, bottomOffset = 'bottom-5' }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]') } catch { return [] } })
  const scroller = useRef(null)
  const abort = useRef(null)

  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30))) } catch { /* private mode */ } }, [msgs])
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }) }, [msgs, open])
  useEffect(() => () => abort.current?.abort(), [])

  const patchLast = (fn) => setMsgs((m) => m.map((x, i) => (i === m.length - 1 ? fn(x) : x)))

  const send = async (raw) => {
    const text = (raw ?? input).trim()
    if (!text || busy) return
    setInput('')
    const history = [...msgs.filter((m) => m.content), { role: 'user', content: text }]
    setMsgs([...history, { role: 'assistant', content: '', pending: true }])
    setBusy(true)
    const ctrl = new AbortController()
    abort.current = ctrl
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify({ messages: history.slice(-14), section }) })
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.message || `${NAME} is not available right now.`)
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const parts = buf.split('\n\n')
        buf = parts.pop()
        for (const part of parts) {
          if (!part.startsWith('data: ')) continue
          const ev = JSON.parse(part.slice(6))
          if (ev.t) patchLast((x) => ({ ...x, content: x.content + ev.t }))
          if (ev.error) patchLast((x) => ({ ...x, content: x.content || ev.error, failed: true }))
        }
      }
    } catch (e) {
      if (e.name !== 'AbortError') patchLast((x) => ({ ...x, content: x.content || e.message, failed: true }))
    } finally {
      patchLast((x) => ({ ...x, pending: false }))
      setBusy(false)
    }
  }

  const reset = () => { abort.current?.abort(); setMsgs([]); setBusy(false) }

  const pos = contained ? `absolute ${bottomOffset} right-4` : `fixed ${bottomOffset} right-4`
  const panel = contained ? 'absolute inset-x-2 bottom-2 top-16' : 'fixed inset-x-3 bottom-3 top-16 sm:inset-x-auto sm:bottom-24 sm:right-5 sm:top-auto sm:h-[560px] sm:max-h-[78vh] sm:w-[380px]'

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button key="fab" aria-label={`Chat with ${NAME}`} onClick={() => setOpen(true)} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} whileTap={{ scale: 0.9 }} className={cn(pos, 'z-30 flex items-center gap-2')}>
            <motion.span animate={isTouch ? undefined : { y: [0, -5, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }} className="flex items-center gap-2">
              <span className="hidden rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-indigo-950 shadow-lg ring-1 ring-amber-300/70 min-[380px]:block">Ask {NAME}</span>
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-950 via-indigo-800 to-indigo-700 text-amber-300 shadow-[0_10px_28px_-6px_rgba(30,27,75,.8)] ring-2 ring-amber-300">
                <span className="absolute inset-0 animate-ping rounded-full bg-amber-300/30" />
                <MoonStar className="relative h-6 w-6" />
              </span>
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.section key="panel" role="dialog" aria-label={NAME} initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.96 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }} className={cn(panel, 'z-[60] flex flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/40 ring-1 ring-amber-300/60')}>
            <header className="flex items-center gap-3 bg-gradient-to-r from-indigo-950 to-indigo-800 px-4 py-3 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-indigo-950"><MoonStar className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="font-[Outfit] text-[15px] font-semibold">{NAME}</p>
                <p className="flex items-center gap-1.5 text-[11px] text-amber-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Online · replies instantly</p>
              </div>
              {msgs.length > 0 && <button onClick={reset} aria-label="New chat" className="rounded-full p-2 text-white/70 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>}
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-2 text-white/80 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </header>

            <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-[#f4f7fd] to-[#fdf8ee] px-3.5 py-4">
              <div className="flex gap-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-950 text-amber-300"><MoonStar className="h-3.5 w-3.5" /></span>
                <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-800 shadow-sm">Namaste! 🙏 I am {NAME}. Ask me about consultations, astrologers, the store, orders or your account. You can write in English or Hindi.</p>
              </div>

              {msgs.map((m, i) => (
                <div key={i} className={cn('flex gap-2', m.role === 'user' && 'justify-end')}>
                  {m.role === 'assistant' && <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-950 text-amber-300"><MoonStar className="h-3.5 w-3.5" /></span>}
                  <p className={cn('max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-sm', m.role === 'user' ? 'rounded-tr-sm bg-gradient-to-br from-amber-300 to-amber-400 text-indigo-950' : cn('rounded-tl-sm bg-white text-slate-800', m.failed && 'text-rose-700'))}>
                    {m.content ? <Rich text={m.content} /> : null}
                    {m.pending && !m.content && <span className="flex gap-1 py-1">{[0, 1, 2].map((d) => <motion.span key={d} animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }} className="h-1.5 w-1.5 rounded-full bg-slate-400" />)}</span>}
                  </p>
                </div>
              ))}

              {msgs.length === 0 && (
                <div className="flex flex-wrap gap-2 pl-9">
                  {(STARTERS[section] || STARTERS.landing).map((q) => (
                    <button key={q} onClick={() => send(q)} className="rounded-full bg-white px-3 py-1.5 text-left text-xs font-medium text-indigo-900 shadow-sm ring-1 ring-amber-300/70 hover:bg-amber-50">{q}</button>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex items-end gap-2 border-t border-slate-200 bg-white p-2.5">
              <textarea rows={1} value={input} maxLength={500} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder="Type your question…" className="max-h-24 min-h-[42px] flex-1 resize-none rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-800 outline-none ring-1 ring-transparent focus:ring-amber-400" />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-indigo-950 shadow disabled:opacity-40"><Send className="h-4.5 w-4.5" /></button>
            </form>
            <p className="bg-white pb-2 text-center text-[10px] text-slate-400">AI can make mistakes. For payments and refunds, contact support.</p>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}
