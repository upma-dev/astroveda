import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, inputClass } from '@/shared/components/ui'
import LegalText from '@/shared/components/LegalText'
import { cn } from '@/shared/utils/cn'

const AUDIENCES = [['website', 'Website (landing page)'], ['customer', 'Customer app'], ['astrologer', 'Astrologer app'], ['vendor', 'Vendor app']]
const TABS = [['terms', 'Terms & Conditions'], ['privacy', 'Privacy Policy'], ['refund', 'Refund Policy'], ['support', 'Contact & support']]

/** Admin > Global > Legal pages: the text shown at /terms, /privacy, /refund and /support, in the website footer and inside every app. */
export default function LegalPages() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'terms'
  const audience = AUDIENCES.some(([k]) => k === params.get('for')) ? params.get('for') : 'website'
  const [pages, setPages] = useState(null)
  const [saved, setSaved] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setPages(null)
    adminAPI.request('GET', `/admin/legal?for=${audience}`).then((d) => { setPages(d); setSaved(JSON.stringify(d)) }).catch((e) => toast.error(apiError(e, 'Could not load')))
  }, [audience])
  const dirty = useMemo(() => pages && JSON.stringify(pages) !== saved, [pages, saved])
  if (!pages) return <PageShell title="Legal pages"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  const p = pages[tab]
  const patch = (v) => setPages((x) => ({ ...x, [tab]: { ...x[tab], ...v } }))
  const save = async (next = pages) => {
    setSaving(true)
    try { const d = await adminAPI.request('PUT', `/admin/legal?for=${audience}`, next); setPages(d); setSaved(JSON.stringify(d)); toast.success('Saved. The page is live.') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }
  const reset = () => { if (window.confirm('Replace this page with the starter text? Your own text will be lost.')) save({ ...pages, [tab]: { ...pages[tab], content: '' } }) }

  return (
    <PageShell
      title="Legal pages"
      subtitle="Terms, Privacy, Refund policy and the contact page. They appear in the website footer, the login screens and the menus of every app"
      actions={<><a href={audience === 'website' ? `/${tab}` : `/legal/${audience}/${tab}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><ExternalLink className="h-4 w-4" />Open page</a><Button variant="gold" loading={saving} disabled={!dirty} onClick={() => save()}>{dirty ? 'Save changes' : 'Saved'}</Button></>}
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {AUDIENCES.map(([k, l]) => <button key={k} onClick={() => setParams({ tab, for: k }, { replace: true })} className={cn('rounded-full px-4 py-2 text-[13px] font-semibold', audience === k ? 'bg-indigo-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200')}>{l}</button>)}
      </div>
      <p className="mb-3 text-xs text-slate-500">A page you have not written for an app shows the website's text. Privacy and Contact for astrologers and vendors have their own text.</p>
      <div className="mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setParams({ tab: k, for: audience }, { replace: true })} className={cn('rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all', tab === k ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>{l}</button>)}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card title="Edit">
          <label className="mb-4 block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Page title</span><input className={inputClass} value={p.title} onChange={(e) => patch({ title: e.target.value })} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Text</span>
            <textarea rows={22} className={`${inputClass} font-mono text-[13px] leading-relaxed`} value={p.content} onChange={(e) => patch({ content: e.target.value })} />
          </label>
          <p className="mt-2 text-xs text-slate-500">Start a line with <code># </code> for a heading and <code>- </code> for a bullet. A blank line starts a new paragraph. <code>{'{phone}'}</code> and <code>{'{email}'}</code> show the details from Business &amp; logos.</p>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">This is starter text. Please have it reviewed by a legal adviser and change it to match your business before going live.</p>
          <button onClick={reset} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600"><RotateCcw className="h-3.5 w-3.5" />Reset to starter text</button>
        </Card>
        <Card title="Preview">
          <h2 className="mb-4 font-[Cormorant_Garamond] text-3xl font-bold text-indigo-950">{p.title}</h2>
          <LegalText text={p.content} />
        </Card>
      </div>
    </PageShell>
  )
}
