import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, Switch, inputClass } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import { cn } from '@/shared/utils/cn'

const TABS = [['hero', 'Top banner'], ['sections', 'Sections'], ['footer', 'Footer & contact']]

const setIn = (obj, path, value) => {
  const [k, ...rest] = path
  if (!rest.length) return Array.isArray(obj) ? Object.assign([...obj], { [k]: value }) : { ...obj, [k]: value }
  return Array.isArray(obj) ? Object.assign([...obj], { [k]: setIn(obj[k], rest, value) }) : { ...obj, [k]: setIn(obj[k] ?? {}, rest, value) }
}

const Text = ({ label, value, onChange, rows, hint, placeholder, full }) => (
  <label className={cn('block', full && 'sm:col-span-2')}>
    <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
    {rows ? <textarea rows={rows} className={inputClass} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /> : <input className={inputClass} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
  </label>
)
const Grid = ({ children }) => <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>

/** Admin > Global > Landing page: everything on the public website, with a live preview of it. */
export default function LandingManagement() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'hero'
  const [cfg, setCfg] = useState(null)
  const [saved, setSaved] = useState('')
  const [saving, setSaving] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)

  useEffect(() => { adminAPI.request('GET', '/admin/landing').then((d) => { setCfg(d); setSaved(JSON.stringify(d)) }).catch((e) => toast.error(apiError(e, 'Could not load'))) }, [])
  const dirty = useMemo(() => cfg && JSON.stringify(cfg) !== saved, [cfg, saved])
  if (!cfg) return <PageShell title="Landing page"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  const set = (path, v) => setCfg((c) => setIn(c, path, v))
  const T = (path, label, extra = {}) => <Text key={path.join('.')} label={label} value={path.reduce((o, k) => o?.[k], cfg)} onChange={(v) => set(path, v)} {...extra} />
  const save = async () => {
    setSaving(true)
    try { const d = await adminAPI.request('PUT', '/admin/landing', cfg); setCfg(d); setSaved(JSON.stringify(d)); setPreviewKey((k) => k + 1); toast.success('Saved. The website is updated.') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }
  const sectionBlock = (key, title, extra) => (
    <Card title={title} key={key}>
      <Grid>{T([key, 'kicker'], 'Small heading above')}{T([key, 'title'], 'Heading')}{T([key, 'subtitle'], 'Text under the heading', { rows: 2, full: true })}</Grid>
      {extra}
    </Card>
  )

  return (
    <PageShell
      title="Landing page"
      subtitle="Everything on the public website: texts, picture, sections and footer. The preview updates when you save"
      actions={<><a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><ExternalLink className="h-4 w-4" />Open website</a><Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button></>}
    >
      <div className="mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setParams({ tab: k }, { replace: true })} className={cn('rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all', tab === k ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>{l}</button>)}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-6">
          {tab === 'hero' && (
            <Card title="Top banner">
              <Grid>
                {T(['hero', 'badge'], 'Small badge', { full: true })}
                {T(['hero', 'titleLead'], 'Title: first words')}
                {T(['hero', 'titleHighlight'], 'Title: golden word')}
                {T(['hero', 'titleTail'], 'Title: last words')}
                {T(['hero', 'subtitle'], 'Text under the title', { rows: 3, full: true })}
                {T(['hero', 'primaryCta'], 'Main button')}
                {T(['hero', 'secondaryCta'], 'Second button')}
                <div className="sm:col-span-2"><FormField field={{ name: 'heroImage', label: 'Picture inside the ring', type: 'image', help: 'Optional. A round picture works best. Empty = a golden ॐ' }} value={cfg.hero.image} onChange={(v) => set(['hero', 'image'], v)} /></div>
              </Grid>
            </Card>
          )}

          {tab === 'sections' && (
            <>
              <Card title="Show or hide sections">
                <div className="grid gap-2 sm:grid-cols-2">
                  {[['how', 'How it works'], ['tools', 'Free tools (Kundli, Milan, AI)'], ['services', 'Services'], ['astrologers', 'Astrologers'], ['store', 'Store'], ['partners', 'For astrologers & vendors'], ['finalCta', 'Last call-to-action box']].map(([k, l]) => (
                    <div key={k} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5"><span className="text-sm font-medium text-slate-800">{l}</span><Switch checked={cfg.show[k]} onChange={(v) => set(['show', k], v)} /></div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-500">Services, astrologers and store products shown on the website come from the real app data (Services, Astrologers, Products).</p>
              </Card>
              <Card title="How it works">
                <Grid>{T(['how', 'kicker'], 'Small heading above')}{T(['how', 'title'], 'Heading')}</Grid>
                {cfg.how.steps.map((st, i) => (
                  <div key={i} className="mt-4 rounded-xl border border-slate-200 p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Step {i + 1}</p><Grid>{T(['how', 'steps', i, 'title'], 'Title')}{T(['how', 'steps', i, 'text'], 'Text', { rows: 2 })}</Grid></div>
                ))}
              </Card>
              <Card title="Free tools (Kundli, Milan, AI, first chat)">
                <Grid>{T(['tools', 'kicker'], 'Small heading above')}{T(['tools', 'title'], 'Heading')}</Grid>
                <div className="mt-4">{T(['tools', 'subtitle'], 'Text below the heading', { rows: 2 })}</div>
                {cfg.tools.items.map((it, i) => (
                  <div key={i} className="mt-4 rounded-xl border border-slate-200 p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Card {i + 1}</p><Grid>{T(['tools', 'items', i, 'title'], 'Title')}{T(['tools', 'items', i, 'text'], 'Text', { rows: 2 })}</Grid></div>
                ))}
              </Card>
              {sectionBlock('services', 'Services')}
              {sectionBlock('astrologers', 'Astrologers')}
              {sectionBlock('store', 'Store')}
              <Card title="For astrologers & vendors">
                <Grid>{T(['partners', 'kicker'], 'Small heading above')}{T(['partners', 'title'], 'Heading')}{T(['partners', 'subtitle'], 'Text under the heading', { rows: 2, full: true })}{T(['partners', 'astrologerCta'], 'Astrologer button')}{T(['partners', 'vendorCta'], 'Vendor button')}</Grid>
                {cfg.partners.items.map((it, i) => (
                  <div key={i} className="mt-4 rounded-xl border border-slate-200 p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Benefit {i + 1}</p><Grid>{T(['partners', 'items', i, 'title'], 'Title')}{T(['partners', 'items', i, 'text'], 'Text', { rows: 2 })}</Grid></div>
                ))}
              </Card>
              <Card title="Last call-to-action box"><Grid>{T(['finalCta', 'title'], 'Heading')}{T(['finalCta', 'button'], 'Button')}{T(['finalCta', 'text'], 'Text', { rows: 2, full: true })}</Grid></Card>
              <Card title="Mobile app links"><Grid>{T(['apps', 'playStore'], 'Google Play link', { placeholder: 'https://play.google.com/store/apps/details?id=…', full: true })}{T(['apps', 'appStore'], 'App Store link', { placeholder: 'https://apps.apple.com/…', full: true })}</Grid></Card>
            </>
          )}

          {tab === 'footer' && (
            <>
              <Card title="About & copyright">
                <Grid>{T(['footer', 'about'], 'About us (short)', { rows: 3, full: true })}{T(['footer', 'copyright'], 'Copyright line', { hint: 'The year is added automatically', full: true })}</Grid>
              </Card>
              <Card title="Contact details">
                <p className="mb-3 text-sm text-slate-500">Leave a field empty to hide it from the footer.</p>
                <Grid>{T(['footer', 'phone'], 'Phone', { placeholder: '+91 98765 43210' })}{T(['footer', 'whatsapp'], 'WhatsApp number', { placeholder: '919876543210' })}{T(['footer', 'email'], 'Email', { placeholder: 'support@example.com' })}{T(['footer', 'address'], 'Address', { rows: 2 })}</Grid>
              </Card>
              <Card title="Social links">
                <Grid>{T(['footer', 'instagram'], 'Instagram', { placeholder: 'https://instagram.com/…' })}{T(['footer', 'facebook'], 'Facebook', { placeholder: 'https://facebook.com/…' })}{T(['footer', 'youtube'], 'YouTube', { placeholder: 'https://youtube.com/…' })}{T(['footer', 'x'], 'X (Twitter)', { placeholder: 'https://x.com/…' })}</Grid>
              </Card>
              <p className="text-sm text-slate-500">The footer also shows links to Terms, Privacy and Refund policies. Write them in <b>Legal pages</b>.</p>
            </>
          )}
        </div>

        <div className="xl:sticky xl:top-4">
          <Card className="p-3">
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <iframe key={previewKey} src="/" title="Website preview" className="h-[620px] w-full bg-white" />
            </div>
            <p className="mt-2 text-center text-xs text-slate-500">Live website{dirty ? ' (save to see your changes)' : ''}</p>
          </Card>
        </div>
      </div>
    </PageShell>
  )
}
