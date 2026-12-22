import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Loader2, Paperclip, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, Switch, inputClass } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import { ImageControl } from '@/shared/components/FormField'

const SESSION_VARS = ['{name}', '{astrologer}', '{customer}', '{code}', '{amount}', '{minutes}', '{mode}', '{invoice}']
const EARN_VARS = ['{name}', '{customer}', '{code}', '{minutes}', '{mode}', '{earning}', '{commission}']
const ORDER_VARS = ['{name}', '{orderId}', '{total}', '{items}', '{invoice}']
const VENDOR_VARS = ['{name}', '{customer}', '{orderId}', '{total}', '{earning}', '{commission}']
const SCHEDULED_VARS = ['{name}', '{astrologer}', '{code}', '{amount}', '{minutes}', '{mode}', '{when}']
const NOTE_VARS = ['{name}', '{title}', '{body}']

// key = name in the saved settings; who = the person who receives the e-mail
const GROUPS = [
  { title: 'Booked for later', items: [
    { key: 'bookingScheduledUser', who: 'User', attach: 'The price summary of the booking', vars: SCHEDULED_VARS },
  ] },
  { title: 'App notifications', items: [
    { key: 'notificationUser', who: 'User', attach: 'nothing: {title} and {body} are the notification the person got in the app (support, subscription, dispute and so on)', vars: NOTE_VARS },
    { key: 'notificationAstrologer', who: 'Astrologer', attach: 'nothing: {title} and {body} are the notification the astrologer got in the app (payout, review, account and so on)', vars: NOTE_VARS },
    { key: 'notificationVendor', who: 'Vendor', attach: 'nothing: {title} and {body} are the notification the vendor got in the app (payout, order, account and so on)', vars: NOTE_VARS },
  ] },
  { title: 'Consultation ends', items: [
    { key: 'sessionUser', who: 'User', attach: 'The GST bill (PDF) and the price table', vars: SESSION_VARS },
    { key: 'sessionAstrologer', who: 'Astrologer', attach: 'Earning statement: customer paid, platform commission, what the astrologer earns', vars: EARN_VARS },
  ] },
  { title: 'Order placed', items: [
    { key: 'orderPlacedUser', who: 'Customer', attach: 'The order bill (PDF) with delivery charge and GST', vars: ORDER_VARS },
    { key: 'orderPlacedVendor', who: 'Vendor', attach: 'Earning statement for the order', vars: VENDOR_VARS },
  ] },
  { title: 'Order delivered', items: [
    { key: 'orderDeliveredUser', who: 'Customer', attach: 'The final bill (PDF)', vars: ORDER_VARS },
    { key: 'orderDeliveredVendor', who: 'Vendor', attach: 'Earning statement (added to the next payout)', vars: VENDOR_VARS },
  ] },
]
// the grid at the top: one row per moment, one tick per kind of person (a dash = that person never gets this one)
const SCENARIOS = [
  { title: 'A session is booked for a later time', user: 'bookingScheduledUser' },
  { title: 'A consultation ends (bill)', user: 'sessionUser', astrologer: 'sessionAstrologer' },
  { title: 'A shop order is placed', user: 'orderPlacedUser', vendor: 'orderPlacedVendor' },
  { title: 'A shop order is delivered', user: 'orderDeliveredUser', vendor: 'orderDeliveredVendor' },
  { title: 'Any other app notification (support, subscription, payout, review…)', user: 'notificationUser', astrologer: 'notificationAstrologer', vendor: 'notificationVendor' },
]
const SPOT = Object.fromEntries(SCENARIOS.flatMap((r) => ['user', 'astrologer', 'vendor'].filter((w) => r[w]).map((w) => [r[w], { scenario: r.title, who: w }])))
const ALL = GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title })))

const SAMPLE = { when: '25 Dec 2026, 6:30 pm', title: 'Support reply', body: 'We have replied to your ticket.', name: 'Rashi', astrologer: 'Pt. Sharma', customer: 'Rashi', code: 'B-1A2B3', amount: '₹236', minutes: '10', mode: 'chat', invoice: 'AS-B-1A2B3', earning: '₹160', commission: '₹40', orderId: 'O-1A2B3', total: '₹1,020', items: 'Rudraksha × 1' }
const fill = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`)

function Suggestions({ items, onChange }) {
  const [draft, setDraft] = useState('')
  const add = () => { const t = draft.trim(); if (t && !items.includes(t)) { onChange([...items, t]); setDraft('') } }
  return (
    <div>
      <ul className="mb-2 space-y-1.5">
        {items.map((t, i) => (
          <li key={i} className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"><span className="flex-1">{t}</span>
            <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button></li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input className={inputClass} value={draft} placeholder="Add a suggestion…" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <Button type="button" variant="outline" onClick={add}><Plus className="h-4 w-4" /></Button>
      </div>
    </div>
  )
}

export default function MessagesEmails() {
  const [params, setParams] = useSearchParams()
  const active = ALL.find((i) => i.key === params.get('t')) || ALL[0]
  const [cfg, setCfg] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { adminAPI.request('GET', '/admin/pricing').then(setCfg).catch((e) => setError(apiError(e, 'Failed to load'))) }, [])
  if (error) return <PageShell title="Messages & Bills"><p className="text-rose-600">{error}</p></PageShell>
  if (!cfg) return <div className="flex min-h-[400px] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>

  const m = cfg.messages[active.key]
  const upd = (patch) => { setCfg((c) => ({ ...c, messages: { ...c.messages, [active.key]: { ...c.messages[active.key], ...patch } } })); setDirty(true) }
  const save = async () => {
    setSaving(true)
    try { setCfg(await adminAPI.request('PUT', '/admin/pricing', cfg)); setDirty(false); toast.success('Messages saved. They apply to the next e-mails.') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }
  const setMsg = (key, patch) => { setCfg((c) => ({ ...c, messages: { ...c.messages, [key]: { ...c.messages[key], ...patch } } })); setDirty(true) }
  const insert = (t) => upd({ body: `${m.body}${m.body && !/\s$/.test(m.body) ? ' ' : ''}${t}` })

  return (
    <PageShell
      title="Messages & Bills"
      subtitle="The wording of every automatic e-mail, and a switch for each: turn it on and the e-mail goes when that happens. The admin does not write or send e-mails by hand."
      actions={<Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button>}
    >
      {!cfg.mailConfigured && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The mail server is not connected yet, so nothing is sent. Add the SMTP details in <b>Global → Env keys → E-mail</b>.</p>}

      <Card title="Who gets an e-mail, and when" className="mb-4">
        <p className="mb-3 text-sm text-slate-600">Tick a box to send that e-mail. Untick it and it stops. Tap <b>Edit</b> to change the words and the picture of that e-mail: the box below the grid shows the one you chose (highlighted).</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 pr-3">When</th><th className="px-3 py-2">User</th><th className="px-3 py-2">Astrologer</th><th className="px-3 py-2">Vendor</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {SCENARIOS.map((r) => (
                <tr key={r.title}>
                  <td className="py-3 pr-3 font-medium text-slate-800">{r.title}</td>
                  {['user', 'astrologer', 'vendor'].map((who) => {
                    const key = r[who]
                    if (!key) return <td key={who} className="px-3 py-3 text-slate-300">—</td>
                    return (
                      <td key={who} className={cn('px-3 py-3', active.key === key && 'rounded-lg bg-indigo-50 ring-2 ring-indigo-300')}>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={cfg.messages[key].enabled} onChange={(e) => setMsg(key, { enabled: e.target.checked })} aria-label={`${r.title}: e-mail to the ${who}`} />
                          <button type="button" onClick={() => { setParams({ t: key }, { replace: true }); document.getElementById('mail-editor')?.scrollIntoView({ behavior: 'smooth' }) }} className={cn('text-xs font-semibold underline-offset-2 hover:underline', active.key === key ? 'text-indigo-700' : 'text-slate-500')}>Edit</button>
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Logo in the e-mails" className="mb-4">
        <p className="mb-3 text-sm text-slate-600">Shown at the top of every e-mail (when no astrologer photo is used) and at the bottom next to the app download button. Leave it empty to use the app's own logo.</p>
        <ImageControl field={{ name: 'mail-logo', uploadUrl: '/admin/uploads' }} value={cfg.email.logoUrl} onChange={(url) => { setCfg((c) => ({ ...c, email: { ...c.email, logoUrl: url } })); setDirty(true) }} />
      </Card>

      <div id="mail-editor" className="grid scroll-mt-24 gap-4 lg:grid-cols-2">
        <Card title={`Editing: ${SPOT[active.key]?.scenario || active.group} → e-mail to the ${SPOT[active.key]?.who || active.who.toLowerCase()}`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3">
              <div><p className="text-sm font-semibold text-slate-800">Send automatically</p><p className="text-xs text-slate-500">To the e-mail saved in their profile</p></div>
              <Switch checked={m.enabled} onChange={(v) => upd({ enabled: v })} />
            </div>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Subject</span><input className={inputClass} value={m.subject} onChange={(e) => upd({ subject: e.target.value })} /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Message</span><textarea className={inputClass} rows={9} value={m.body} onChange={(e) => upd({ body: e.target.value })} /></label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500">Insert:</span>
              {active.vars.map((v) => <button key={v} type="button" onClick={() => insert(v)} className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-700 hover:bg-slate-200">{v}</button>)}
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Picture in this e-mail <span className="font-normal text-slate-400">(optional)</span></span>
              <ImageControl field={{ name: `mail-image-${active.key}`, uploadUrl: '/admin/uploads' }} value={m.imageUrl} onChange={(url) => upd({ imageUrl: url })} />
              <p className="mt-1 text-xs text-slate-400">Shown under your message, full width.</p>
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-indigo-50 p-3 text-xs text-indigo-900"><Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0" />Sent below your message: {active.attach}.</p>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Preview (sample data)">
            <div className="mb-3 flex items-center gap-3 rounded-lg bg-indigo-950 p-3 text-white">
              <img src={cfg.email.logoUrl || '/icon-192.png'} alt="" className="h-12 w-12 rounded-xl object-cover ring-2 ring-amber-400" />
              <p className="text-sm font-bold">{cfg.business?.name}</p>
            </div>
            <p className="text-xs text-slate-500">Subject</p>
            <p className="mb-3 text-sm font-semibold text-slate-900">{fill(m.subject, SAMPLE)}</p>
            <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{fill(m.body, SAMPLE)}</p>
            {m.imageUrl && <img src={m.imageUrl} alt="" className="mt-3 w-full rounded-lg object-cover" />}
          </Card>
          <Card title="Suggestions">
            <p className="mb-3 text-sm text-slate-600">Tap to add a line to your message.</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {m.suggestions.map((t, i) => <button key={i} type="button" onClick={() => upd({ body: `${m.body}${m.body ? '\n\n' : ''}${t}` })} className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-left text-xs text-indigo-800 hover:bg-indigo-100">+ {t}</button>)}
            </div>
            <Suggestions items={m.suggestions} onChange={(v) => upd({ suggestions: v })} />
          </Card>
        </div>
      </div>
    </PageShell>
  )
}
