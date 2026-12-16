import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Loader2, Paperclip, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, Switch, inputClass } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'

const SESSION_VARS = ['{name}', '{astrologer}', '{customer}', '{code}', '{amount}', '{minutes}', '{mode}', '{invoice}']
const EARN_VARS = ['{name}', '{customer}', '{code}', '{minutes}', '{mode}', '{earning}', '{commission}']
const ORDER_VARS = ['{name}', '{orderId}', '{total}', '{items}', '{invoice}']
const VENDOR_VARS = ['{name}', '{customer}', '{orderId}', '{total}', '{earning}', '{commission}']

// key = name in the saved settings; who = the person who receives the e-mail
const GROUPS = [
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
const ALL = GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title })))

const SAMPLE = { name: 'Rashi', astrologer: 'Pt. Sharma', customer: 'Rashi', code: 'B-1A2B3', amount: '₹236', minutes: '10', mode: 'chat', invoice: 'AS-B-1A2B3', earning: '₹160', commission: '₹40', orderId: 'O-1A2B3', total: '₹1,020', items: 'Rudraksha × 1' }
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
  const insert = (t) => upd({ body: `${m.body}${m.body && !/\s$/.test(m.body) ? ' ' : ''}${t}` })

  return (
    <PageShell
      title="Messages & Bills"
      subtitle="E-mails sent automatically when a consultation ends or a shop order is placed / delivered: one message for the customer and one for the astrologer or vendor"
      actions={<Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button>}
    >
      {!cfg.mailConfigured && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The mail server is not connected yet, so nothing is sent. Add the SMTP details to <code>Backend/.env</code> (see Price Management → Bill &amp; E-mail).</p>}

      <div className="mb-4 space-y-2">
        {GROUPS.map((g) => (
          <div key={g.title} className="flex flex-wrap items-center gap-2">
            <span className="w-36 shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">{g.title}</span>
            <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1">
              {g.items.map((i) => (
                <button key={i.key} onClick={() => setParams({ t: i.key }, { replace: true })} className={cn('rounded-lg px-3.5 py-1.5 text-[13px] font-medium', active.key === i.key ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>
                  To {i.who}{!cfg.messages[i.key].enabled && <span className="ml-1 text-[10px] text-slate-400">(off)</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`${active.group} · e-mail to the ${active.who.toLowerCase()}`}>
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
            <p className="flex items-start gap-2 rounded-lg bg-indigo-50 p-3 text-xs text-indigo-900"><Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0" />Sent below your message: {active.attach}.</p>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Preview (sample data)">
            <div className="mb-3 flex items-center gap-3 rounded-lg bg-indigo-950 p-3 text-white">
              <img src="/seed/brand/person.jpg" alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-amber-400" />
              <p className="text-sm font-bold">{cfg.business?.name}</p>
            </div>
            <p className="text-xs text-slate-500">Subject</p>
            <p className="mb-3 text-sm font-semibold text-slate-900">{fill(m.subject, SAMPLE)}</p>
            <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{fill(m.body, SAMPLE)}</p>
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
