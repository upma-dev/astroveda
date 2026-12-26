import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Send, MoonStar, Loader2, Timer, Heart } from 'lucide-react'
import { appAPI } from '@/services/api'
import { renewToken } from '@/services/api/axios'
import useApi from '@/shared/hooks/useApi'
import { getToken } from '@/core/auth/auth.store'
import { cn } from '@/shared/utils/cn'
import { PageHead, field } from '@user/components/KundliBits'
import { Spinner, ErrorNote, Avatar } from '@user/components/common'
import { formatINR } from '@/shared/utils/format'
import FreeChatPopup from '@user/components/FreeChatPopup'
import { askAppRating } from '@user/components/AppRating'

const API = `${import.meta.env.VITE_API_URL || ''}/api/v1/user/ai-consult`
const MATCH_IDEAS = ['Is this a good match?', 'Explain the doshas in this match', 'What remedies do you suggest?', 'How will their married life be?']
const IDEAS = ['When is a good time for my marriage?', 'What does my career look like?', 'How is my current Dasha?', 'Which gemstone or colour suits me?']

/** **bold** and line breaks of an answer. */
const Rich = ({ text }) => text.split('\n').map((line, i) => (
  <p key={i} className={line ? 'mt-1.5 first:mt-0' : 'h-1'}>
    {line.split(/(\*\*[^*]+\*\*)/).map((t, j) => (t.startsWith('**') ? <b key={j}>{t.slice(2, -2)}</b> : t))}
  </p>
))

/** Shown when the free chat is over: continue with a real astrologer (their actual rate), or add money first. */
function KeepTalking({ timeUp }) {
  const { data } = useApi('/user/astrologers')
  const a = data?.items?.[0] // the server lists those online first
  return (
    <div className="rounded-2xl bg-white p-3.5 ring-2 ring-amber-300">
      <p className="text-center text-[13px] font-semibold text-indigo-950">{timeUp ? 'Your free time for today is over' : 'You have used all free questions for today'}</p>
      {a && (
        <div className="mt-3 flex items-center gap-3">
          <Avatar src={a.imageUrl} name={a.name} size={60} className="!rounded-full ring-2 ring-amber-300" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-slate-900">{a.name}{a.rating > 0 && <span className="ml-1.5 text-[11px] text-amber-600">★ {a.rating.toFixed(1)}</span>}</p>
            <p className="text-[12px] text-slate-600">Continue your consultation with an expert at</p>
            <p className="text-[14px] font-bold text-rose-600">{formatINR(a.offerRate ?? a.consultationCharge)}/min{a.offerRate != null && <s className="ml-1.5 text-[12px] font-normal text-slate-400">{formatINR(a.consultationCharge)}/min</s>}</p>
          </div>
        </div>
      )}
      <Link to={a ? `/user/astrology/astrologers/${a._id}` : '/user/astrology/astrologers'} className="mt-3 block rounded-xl bg-amber-500 py-3 text-center text-[14px] font-bold text-white">Continue Chat</Link>
      <Link to="/user/wallet" className="mt-2 block rounded-xl py-2.5 text-center text-[13px] font-semibold text-indigo-900 ring-1 ring-amber-300">Recharge wallet</Link>
    </div>
  )
}

export default function AiConsult() {
  const { data: st, loading, error, reload, setData } = useApi('/user/ai-consult/status')
  const { data: home } = useApi('/user/home') // for the admin's free chat card: this is the first page after login
  const [msgs, setMsgs] = useState([])
  const [query, setQuery] = useSearchParams()
  const [input, setInput] = useState(query.get('ask') || '') // a question picked on the home screen, ready to send
  const [busy, setBusy] = useState(false)
  // coming from Kundli Milan: the couple is analysed instead of the person's own chart
  const { state: nav } = useLocation()
  const match = nav?.match?.boy?.dob && nav?.match?.girl?.dob ? nav.match : null
  const matchId = match ? `match-${match.boy.dob.slice(0, 10)}-${match.girl.dob.slice(0, 10)}` : ''
  // coming from a Kundli screen: that chart is asked about, whoever it belongs to
  const chart = nav?.kundli?.dob ? nav.kundli : null
  const [profile, setProfile] = useState(matchId || (chart ? `kundli-${chart.dob.slice(0, 10)}-${(chart.time || '').slice(0, 5)}` : 'self'))
  const [loaded, setLoaded] = useState(false) // the saved conversation has been read
  const auto = useRef(false)
  const sendRef = useRef(null)
  const guideId = query.get('guide') || 'samadhan'
  const [endsAt, setEndsAt] = useState(null) // when the free time runs out (ms), once the first question started the clock
  const [now, setNow] = useState(Date.now())
  const end = useRef(null)
  const abort = useRef(null)

  // past conversation with this person stays saved: load it when the page opens or the person changes
  useEffect(() => {
    let live = true
    appAPI.get('/user/ai-consult/history', { profile, guide: guideId }).then((rows) => { if (live) { setMsgs(rows.map((r) => ({ role: r.role, content: r.content }))); setLoaded(rows.length === 0) } }).catch(() => {})
    return () => { live = false }
  }, [profile, guideId])
  // the match analysis starts by itself the first time (not when the saved conversation is opened again)
  useEffect(() => {
    if (!match || !loaded || auto.current || !st?.enabled || st.left <= 0 || msgs.length) return
    auto.current = true
    sendRef.current?.(nav.ask || 'Please analyse this Kundli Milan.')
  }, [match, loaded, st, msgs.length, nav])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs])
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => { if (st?.started && st.secondsLeft != null) setEndsAt(Date.now() + st.secondsLeft * 1000) }, [st?.started, st?.secondsLeft])
  useEffect(() => { if (!endsAt) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [endsAt])

  if (loading) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  const guide = st.guides?.find((g) => g.id === guideId) || st.guides?.[0] || { name: 'Samadhan AI' }
  const me = st.profiles.find((p) => p.id === profile) || st.profiles[0]
  const timed = st.freeMinutes > 0
  const secsLeft = !timed ? null : endsAt ? Math.max(0, Math.round((endsAt - now) / 1000)) : st.freeMinutes * 60
  const timeUp = timed && secsLeft === 0
  const out = st.left <= 0 || timeUp
  const clock = secsLeft == null ? '' : `${String(Math.floor(secsLeft / 60)).padStart(2, '0')}:${String(secsLeft % 60).padStart(2, '0')}`
  const patchLast = (fn) => setMsgs((m) => m.map((x, i) => (i === m.length - 1 ? fn(x) : x)))

  const send = async (raw) => {
    const text = (raw ?? input).trim()
    if (!text || busy || out) return
    setInput('')
    const history = [...msgs.filter((m) => m.content && !m.failed), { role: 'user', content: text }]
    setMsgs([...history, { role: 'assistant', content: '', pending: true }])
    setBusy(true)
    const ctrl = new AbortController()
    abort.current = ctrl
    let answered = false
    try {
      const send = () => fetch(API, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken('user')}` }, body: JSON.stringify({ messages: history.slice(-14), profile, guide: guideId, ...(match && { match }), ...(chart && { kundli: chart }) }) })
      let res = await send()
      if (res.status === 401 && (await renewToken('user').catch(() => null))) res = await send() // the access token ran out: renewed quietly
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).message || 'AI is not available right now.')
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
          if (ev.t) { answered = true; patchLast((x) => ({ ...x, content: x.content + ev.t })) }
          if (ev.error) patchLast((x) => ({ ...x, content: x.content || ev.error, failed: true }))
        }
      }
    } catch (e) {
      if (e.name !== 'AbortError') patchLast((x) => ({ ...x, content: x.content || e.message, failed: true }))
    } finally {
      patchLast((x) => ({ ...x, pending: false }))
      setBusy(false)
      if (answered) {
        askAppRating('ai', 3000)
        setData((d) => ({ ...d, used: d.used + 1, left: Math.max(0, d.left - 1) }))
        if (timed && !endsAt) appAPI.get('/user/ai-consult/status').then((s) => { if (s.secondsLeft != null) { setNow(Date.now()); setEndsAt(Date.now() + s.secondsLeft * 1000) } }).catch(() => {}) // the first question starts the clock
      } else reload() // a failed question is not counted: show the true number
    }
  }

  sendRef.current = send

  if (!st.enabled) return <div><PageHead title="AI Jyotish" /><p className="px-4 py-10 text-center text-sm text-slate-500">AI consultation is unavailable right now. Please check back later.</p></div>

  return (
    <div className="flex min-h-[calc(100vh-11rem)] flex-col pb-2">
      {home && <FreeChatPopup cfg={home.homeConfig || {}} />}
      <PageHead title="AI Astrologer" subtitle={match ? 'Questions about this Kundli Milan' : 'Ask questions based on your own birth chart'} />

      <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto px-4">
        {st.guides?.map((g) => (
          <button key={g.id} onClick={() => { if (g.id === guideId) return; abort.current?.abort(); setMsgs([]); setQuery({ guide: g.id }, { replace: true, state: nav }) }} className={cn('shrink-0 rounded-xl px-3 py-1.5 text-left ring-1', g.id === guide.id ? 'bg-indigo-950 text-white ring-indigo-950' : 'bg-white text-slate-700 ring-amber-200')}>
            <span className="flex items-center gap-2">{g.imageUrl && <img src={g.imageUrl} alt="" className="h-8 w-8 rounded-full object-cover" />}<span><b className="block text-[12px]">{g.name}</b><span className="block text-[10px] opacity-70">{g.topic}</span></span></span>
          </button>
        ))}
      </div>

      <div className="mx-4 flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[12px] shadow-sm ring-1 ring-amber-200/70">
        {match
          ? <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate font-semibold text-indigo-950"><Heart className="h-3.5 w-3.5 shrink-0 fill-rose-500 text-rose-500" /><span className="truncate" translate="no">{match.boy.name || 'Male'} &amp; {match.girl.name || 'Female'} · Kundli Milan</span></span>
          : chart
          ? <span className="min-w-0 flex-1 truncate font-semibold text-indigo-950" translate="no">{chart.name || 'This'} · Kundli</span>
          : st.profiles.length > 1
          ? <select value={profile} onChange={(e) => { abort.current?.abort(); setProfile(e.target.value); setMsgs([]) }} className="min-w-0 flex-1 bg-transparent font-semibold text-indigo-950 focus:outline-none">{st.profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
          : <span className="min-w-0 flex-1 truncate font-semibold text-indigo-950">{me.label}</span>}
        {timed && <span className={cn('flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-bold tabular-nums', timeUp ? 'bg-rose-100 text-rose-700' : secsLeft <= 60 && endsAt ? 'bg-amber-100 text-amber-700' : 'bg-indigo-50 text-indigo-800')}><Timer className="h-3 w-3" />{clock}</span>}
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 font-bold', out ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700')}>{st.left}/{st.limit} free questions today</span>
      </div>

      {!match && !chart && !me.complete && (
        <Link to="/user/profile" className="mx-4 mt-2 block rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">Add your date of birth in Profile so the AI can answer from your chart. Time of birth is not required. <b className="underline">Open Profile</b></Link>
      )}
      {!match && !chart && me.complete && !me.hasPlace && <p className="mx-4 mt-2 rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">Your place of birth did not match a city in our list, so the Ascendant could not be worked out. Enter the nearest large city in Profile.</p>}

      <div className="flex-1 space-y-3 px-4 py-3">
        {msgs.length === 0 && !out && (
          <div className="rounded-2xl bg-gradient-to-br from-[#fff9ec] to-[#e3ecfa] p-4 ring-1 ring-amber-300/60">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-950 text-amber-300"><MoonStar className="h-5 w-5" /></span>
            <p className="mt-2 font-[Outfit] text-[15px] font-semibold text-indigo-950">Namaste! I am {guide.name}.</p>
            <p className="mt-1 text-[12.5px] text-slate-600">Ask about career, marriage, Dasha or anything else. {st.limit} free questions{timed ? ` and ${st.freeMinutes} free minutes` : ''} every day{timed ? '. The timer starts with your first question.' : '.'}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{(match ? MATCH_IDEAS : IDEAS).map((q) => <button key={q} onClick={() => send(q)} disabled={out} className="rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-indigo-900 ring-1 ring-amber-300 disabled:opacity-50">{q}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} translate="no" className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed', m.role === 'user' ? 'bg-brand-900 text-white' : m.failed ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'bg-white text-slate-800 shadow-sm ring-1 ring-amber-200/70')}>
              {m.content ? <Rich text={m.content} /> : <Loader2 className="h-4 w-4 animate-spin text-amber-500" />}
            </div>
          </div>
        ))}
        {out && <KeepTalking timeUp={timeUp} />}
        <div ref={end} />
      </div>

      {msgs.length > 0 && !out && !busy && !input && (
        <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto px-3">{(match ? MATCH_IDEAS : IDEAS).map((q) => <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-indigo-900 ring-1 ring-amber-300">{q}</button>)}</div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send() }} className="sticky bottom-2 mx-3 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-lg ring-1 ring-amber-300">
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} disabled={out} placeholder={out ? (timeUp ? 'Free time is over' : 'Daily limit reached') : 'Type your question…'} className={cn(field, '!rounded-full !border-0 !py-2 !ring-0 focus:!ring-0')} />
        <button disabled={!input.trim() || busy || out} aria-label="Send" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-indigo-950 disabled:opacity-40">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</button>
      </form>
    </div>
  )
}
