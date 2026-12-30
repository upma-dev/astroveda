import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Play, Square, Upload } from 'lucide-react'
import { adminAPI, apiError, uploadAudio } from '@/services/api'
import { Button, Switch, inputClass } from '@/shared/components/ui'
import DesignedMessage, { MESSAGE_THEMES } from '@/shared/components/DesignedMessage'
import { TimeBoxes } from '@/shared/components/TimePicker12'
import { RINGS, playRing } from '@/realtime/sounds'
import { withSampleName } from '@/shared/utils/messageName'

const KEY = 'astrology.dailyMessage'
// the same as DAILY_DEFAULTS on the server
const DEFAULTS = { enabled: true, time: '07:00', lateHours: 3, greet: true, title: '', text: '', emoji: '🌞', theme: 'cosmic', ring: 'bhakti', ringUrl: '', speak: true, speakText: 'ॐ नमः शिवाय। राधे राधे।', stay: true }
const REPORT = "🔮 Daily horoscope\nA good day to start something new.\n\n🍀 Lucky colour and number\nWhite 🤍 · 5, 1\n\n…"

const Label = ({ text, help, children }) => (
  <div>
    <p className="mb-1 text-sm font-semibold text-slate-700">{text}</p>
    {children}
    {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
  </div>
)

/** The daily message of the plans with "Daily Horoscope" or "Bhagya Darshan": when it goes, how it rings and what it says. */
export default function DailyMessage() {
  const [cfg, setCfg] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const stop = useRef(null)
  const file = useRef(null)
  useEffect(() => { adminAPI.getSetting(KEY).then((v) => setCfg({ ...DEFAULTS, ...v })).catch((e) => toast.error(apiError(e))) }, [])
  useEffect(() => () => stop.current?.(), [])
  if (!cfg) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />

  const quiet = () => { stop.current?.(); stop.current = null; setPlaying(false) }
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }))
  const listen = () => {
    if (playing) return quiet()
    if (cfg.ring === 'custom' && !cfg.ringUrl) return toast.error('Upload your recording first')
    const end = playRing(cfg.ring === 'custom' ? cfg.ringUrl : cfg.ring, cfg.ring === 'bhakti' && cfg.speak ? cfg.speakText : '')
    const over = setTimeout(quiet, cfg.ring === 'custom' ? 30_000 : cfg.ring === 'chime' ? 1000 : 12_000)
    stop.current = () => { clearTimeout(over); end() }
    setPlaying(true)
  }
  const pick = async (e) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    quiet(); setUploading(true)
    try { set('ringUrl', (await uploadAudio(chosen)).url); toast.success('Recording uploaded. Press Save to use it.') } catch (err) { toast.error(apiError(err, 'Upload failed')) } finally { setUploading(false) }
  }
  const save = async () => {
    if (!cfg.time) return toast.error('Enter the time, with AM or PM')
    if (cfg.ring === 'custom' && !cfg.ringUrl) return toast.error('Upload your recording first')
    setBusy(true)
    try { await adminAPI.putSetting(KEY, cfg); toast.success('Saved') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })
  const line = cfg.text.trim() ? withSampleName({ title: cfg.title.trim() || '{name}', body: cfg.text.trim(), greet: cfg.greet }).body : 'Namaste {name}, here is your horoscope for today, {date}.'
  const fill = (s) => s.replaceAll('{name}', 'Mr Ankit').replaceAll('{date}', date).replaceAll('{rashi}', 'Virgo')

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-4">
        <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900">Jin plans mein <b>Daily Horoscope</b> ya <b>Bhagya Darshan</b> on hai, unke subscribers ko yeh message roz ek baar jata hai. Yahan jo badlenge, <b>Save</b> karte hi lagu ho jayega. Aaj ka message ja chuka ho to naya time kal se chalega.</p>
        <label className="flex items-center gap-3 text-sm font-semibold text-slate-800"><Switch checked={cfg.enabled} onChange={(v) => set('enabled', v)} />Send the daily message</label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Time (India)"><TimeBoxes aria-label="Time" value={cfg.time} onChange={(v) => set('time', v)} /></Label>
          <Label text="If the server was off at that time" help="Later than this, the message is left out for that day">
            <select className={inputClass} aria-label="Send late for" value={cfg.lateHours} onChange={(e) => set('lateHours', Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>Send up to {h} hour{h > 1 ? 's' : ''} late</option>)}
            </select>
          </Label>
        </div>

        <Label text="Ring" help="It plays once in the open app. When the app is closed, the phone uses its own notification sound.">
          <div className="flex gap-2">
            <select className={inputClass} aria-label="Ring" value={cfg.ring} onChange={(e) => { quiet(); set('ring', e.target.value) }}>{RINGS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            <Button type="button" variant="outline" className="shrink-0 px-4" disabled={cfg.ring === 'none'} onClick={listen}>{playing ? <><Square className="h-4 w-4" />Stop</> : <><Play className="h-4 w-4" />Listen</>}</Button>
          </div>
        </Label>
        {cfg.ring === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
            <Button type="button" size="sm" loading={uploading} onClick={() => file.current?.click()}><Upload className="h-4 w-4" />{cfg.ringUrl ? 'Replace recording' : 'Upload recording'}</Button>
            <span className="text-xs text-slate-500">{cfg.ringUrl ? '✅ A recording is uploaded. ' : ''}MP3, WAV, OGG or M4A, up to 2 MB. The first 30 seconds are played.</span>
            <input ref={file} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a" className="hidden" onChange={pick} />
          </div>
        )}
        {cfg.ring === 'bhakti' && (
          <div className="space-y-2 rounded-xl border border-slate-200 p-3">
            <label className="flex items-center gap-3 text-sm font-semibold text-slate-700"><Switch checked={cfg.speak} onChange={(v) => { quiet(); set('speak', v) }} />The phone also says these words</label>
            {cfg.speak && <input className={inputClass} aria-label="Words to say" maxLength={120} value={cfg.speakText} onChange={(e) => set('speakText', e.target.value)} />}
            <p className="text-xs text-slate-500">Spoken by the phone&apos;s own Hindi voice, on phones that have one.</p>
          </div>
        )}

        <Label text="Title" help="{name} = Mr Ankit, {date} = today's date, {rashi}. Left empty, it is written in the person's language."><input className={inputClass} aria-label="Title" maxLength={100} placeholder="Empty = 🌞 {name}: your day today" value={cfg.title} onChange={(e) => set('title', e.target.value)} /></Label>
        <Label text="Normal text above the horoscope" help="This is the first line people read in the phone notification."><textarea rows={3} className={inputClass} aria-label="Normal text" maxLength={400} placeholder="Empty = Namaste {name}, here is your horoscope for today, {date}." value={cfg.text} onChange={(e) => set('text', e.target.value)} /></Label>

        <label className="flex items-center gap-3 text-sm font-semibold text-slate-800"><Switch checked={cfg.greet} onChange={(v) => set('greet', v)} />Always show the customer's own name, also when I leave {'{name}'} out</label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Design"><select className={inputClass} aria-label="Design" value={cfg.theme} onChange={(e) => set('theme', e.target.value)}>{Object.entries(MESSAGE_THEMES).map(([value, t]) => <option key={value} value={value}>{t.label}</option>)}</select></Label>
          <Label text="Icon (emoji)"><input className={inputClass} aria-label="Icon" maxLength={8} value={cfg.emoji} onChange={(e) => set('emoji', e.target.value)} /></Label>
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold text-slate-800"><Switch checked={cfg.stay} onChange={(v) => set('stay', v)} />Stays on the screen until the customer closes it</label>
        <Button variant="gold" loading={busy} disabled={uploading} onClick={save}>Save</Button>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Preview</p>
        <DesignedMessage message={{ theme: cfg.theme, emoji: cfg.emoji || DEFAULTS.emoji, title: fill(cfg.title.trim() || `${cfg.emoji || DEFAULTS.emoji} {name}: your day today`), body: `${fill(line)}\n\n${REPORT}` }} />
      </div>
    </div>
  )
}
