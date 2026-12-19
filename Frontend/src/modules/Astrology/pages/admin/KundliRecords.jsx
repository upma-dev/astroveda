import { useCallback, useEffect, useState } from 'react'
import { Search, Download, Eye, Trash2, RotateCcw, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { PageShell, Button, Modal, inputClass } from '@/shared/components/ui'
import { adminAPI, apiError } from '@/services/api'
import api from '@/services/api/axios'
import { formatDate, formatDateTime } from '@/shared/utils/format'
import { LANGUAGES } from '@/i18n/translate'
import { cn } from '@/shared/utils/cn'

const PATH = '/admin/astrology/kundli-records'
const SIZE = 10
const TYPES = { kundli: 'Kundli', milan: 'Kundli Milan' }
const langName = (code) => LANGUAGES.find(([c]) => c === code)?.[1] || 'हिन्दी'

/** One person's birth details: the name, and under it the rest. (<div>, as the admin table puts <p>s on one line.) */
const Person = ({ label, p, place }) => (
  <div className="flex items-start gap-3">
    {label && <span className={cn('mt-0.5 w-12 shrink-0 text-[11px] font-semibold uppercase', label === 'Groom' ? 'text-indigo-600' : 'text-rose-600')}>{label}</span>}
    <div className="leading-snug">
      <div className="font-semibold text-slate-900">{p.name || '—'}</div>
      <div className="text-xs text-slate-600">{formatDate(p.dob)} · {p.time || 'time not known'}{place ? ` · ${place}` : ''}</div>
    </div>
  </div>
)

const HOW = { free: 'Free', quota: 'Free download', paid: 'Paid', again: 'Again within 24 hours' }
const Line = ({ label, children }) => (
  <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5"><span className="text-xs font-semibold uppercase text-slate-500">{label}</span><div className="min-w-0 text-slate-900">{children}</div></div>
)

/** Everything about one record: who, what, each download and the free downloads left. */
function History({ id, onClose }) {
  const [r, setR] = useState(null)
  const [failed, setFailed] = useState('')
  useEffect(() => { adminAPI.request('GET', `${PATH}/${id}`).then(setR).catch((e) => setFailed(apiError(e))) }, [id])
  return (
    <Modal wide title="Record history" onClose={onClose} footer={<div className="flex items-center justify-end gap-2">{r && <PdfButtons row={r} withView />}<Button variant="outline" onClick={onClose}>Close</Button></div>}>
      {failed && <p className="text-sm text-rose-600">{failed}</p>}
      {!r && !failed && <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />}
      {r && (
        <div className="space-y-4 text-sm">
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            <Line label="User"><b>{r.customer?.name || 'User'}</b> <span className="text-slate-600">{r.customer?.phone}</span></Line>
            <Line label="Type">{TYPES[r.kind]}</Line>
            <Line label="Birth details">{r.kind === 'milan' ? <div className="space-y-2"><Person label="Groom" p={r.input.boy} /><Person label="Bride" p={r.input.girl} /></div> : <Person p={r.input} place={r.input.city?.name} />}</Line>
            <Line label="Made on">{formatDateTime(r.createdAt)}</Line>
            <Line label="PDF price now">{r.price > 0 ? `₹${r.price}` : 'Free'}</Line>
            <Line label="Free downloads">{r.price > 0 ? `${r.freeLeft} left (${r.freeUsed} used of ${r.freeTotal})` : 'Unlimited, as the PDF has no price'}</Line>
            {r.price > 0 && r.freeAgainUntil && <Line label="Free again until">{formatDateTime(r.freeAgainUntil)}</Line>}
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-slate-900">Downloads ({r.downloads?.length || 0})</h3>
            {r.downloads?.length ? (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {[...r.downloads].reverse().map((d, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <span className="text-slate-800">{formatDateTime(d.at)}</span>
                    <span className="text-slate-600" translate="no">{langName(d.lang)}</span>
                    <span className={cn('font-semibold', d.how === 'paid' ? 'text-indigo-700' : 'text-emerald-700')}>{d.how === 'paid' ? `Paid ₹${d.amount}` : HOW[d.how]}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="rounded-xl border border-slate-200 px-4 py-3 text-slate-500">{r.pdfAt ? `Downloaded on ${formatDateTime(r.pdfAt)} (before history was kept).` : 'Not downloaded yet.'}</p>}
          </div>
        </div>
      )}
    </Modal>
  )
}

/** The PDF is made again from the saved birth details, in the language the user took it in; nothing is stored. */
function PdfButtons({ row, withView }) {
  const [busy, setBusy] = useState('')
  const make = async (how) => {
    // opened at once, inside the click, or the browser blocks it
    const tab = how === 'view' ? window.open('', '_blank') : null
    setBusy(how)
    try {
      const { data } = await api.post(`${PATH}/${row._id}/pdf`, {}, { responseType: 'blob', timeout: 120000 })
      const url = URL.createObjectURL(data)
      if (tab) tab.location = url
      else Object.assign(document.createElement('a'), { href: url, download: `${row.title}-${row.kind}.pdf` }).click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (e) {
      tab?.close()
      toast.error(apiError(e, 'Could not make the PDF'))
    } finally {
      setBusy('')
    }
  }
  return (
    <>
      {withView && <Button variant="outline" disabled={Boolean(busy)} onClick={() => make('view')}>{busy === 'view' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}Open PDF</Button>}
      <Button size="sm" variant="outline" className="px-2 py-1 text-emerald-700" disabled={Boolean(busy)} onClick={() => make('save')} aria-label="Download PDF" title="Download PDF">
        {busy === 'save' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
      </Button>
    </>
  )
}

function Record({ r, onDelete, onRestore, onView, onPurge }) {
  return (
    <tr className="hover:bg-slate-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-slate-900">{r.customer?.name || 'User'}</div>
        <div className="text-xs text-slate-600">{r.customer?.phone}</div>
      </td>
      <td className={cn('px-4 py-3 font-semibold', r.kind === 'milan' ? 'text-rose-700' : 'text-indigo-700')}>{TYPES[r.kind]}</td>
      <td className="px-4 py-3">
        {r.kind === 'milan'
          ? <div className="space-y-2"><Person label="Groom" p={r.input.boy} /><Person label="Bride" p={r.input.girl} /></div>
          : <Person p={r.input} place={r.input.city?.name} />}
      </td>
      <td className="whitespace-nowrap px-4 py-3">
        <div className="font-medium text-slate-900" translate="no">{langName(r.pdfLang)}</div>
        <div className={cn('text-xs font-medium', r.pdfAt ? 'text-emerald-700' : 'text-amber-700')} title={r.pdfAt ? formatDateTime(r.pdfAt) : undefined}>{r.pdfAt ? 'Downloaded' : 'Not downloaded'}</div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDateTime(r.updatedAt)}</td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="outline" className="px-2 py-1 text-indigo-700" onClick={() => onView(r._id)} aria-label="View history" title="View history"><Eye className="h-3.5 w-3.5" /></Button>
          <PdfButtons row={r} />
          {r.deletedAt
            ? <><Button size="sm" variant="outline" className="px-2 py-1" onClick={() => onRestore(r)} aria-label="Restore" title="Restore"><RotateCcw className="h-3.5 w-3.5" /></Button>
              <Button size="sm" variant="outline" className="px-2 py-1 text-rose-600" onClick={() => onPurge(r)} aria-label="Delete permanently" title="Delete permanently"><Trash2 className="h-3.5 w-3.5" /></Button></>
            : <Button size="sm" variant="outline" className="px-2 py-1 text-rose-600" onClick={() => onDelete(r)} aria-label="Delete" title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>}
        </div>
      </td>
    </tr>
  )
}

export default function KundliRecords() {
  const [kind, setKind] = useState('')
  const [deleted, setDeleted] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(null)
  const [purging, setPurging] = useState(null)
  const [viewing, setViewing] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      setData(await adminAPI.list(PATH, { page, limit: SIZE, ...(deleted && { deleted: 1 }), ...(kind && { kind }), ...(search.trim() && { search: search.trim() }) }))
    } catch (e) {
      setError(apiError(e, 'Failed to load'))
    }
  }, [kind, deleted, search, page])

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  const purge = async () => {
    try {
      await adminAPI.request('DELETE', `${PATH}/${purging._id}/permanent`)
      toast.success('Deleted permanently')
      setPurging(null)
      load()
    } catch (e) {
      toast.error(apiError(e))
    }
  }

  const restore = async (r) => {
    try {
      await adminAPI.request('POST', `${PATH}/${r._id}/restore`)
      toast.success('Restored')
      load()
    } catch (e) {
      toast.error(apiError(e))
    }
  }

  const remove = async () => {
    try {
      await adminAPI.remove(PATH, removing._id)
      toast.success('Deleted')
      setRemoving(null)
      load()
    } catch (e) {
      toast.error(apiError(e))
    }
  }

  return (
    <PageShell title="Kundli Records" subtitle="Every Kundli and Kundli Milan users have made, with its PDF">
      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-slate-900">{deleted ? 'Deleted records' : 'Records'}</h2>
          <span className="rounded-full bg-slate-100 px-3 py-0.5 text-sm font-semibold text-slate-700">{data?.total ?? 0}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search by name" className={cn(inputClass, 'py-2 pl-10 text-[13px]')} />
          </div>
          <select aria-label="Type" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1) }} className={cn(inputClass, 'w-auto py-2 text-[13px]')}>
            <option value="">All types</option>
            {Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select aria-label="Status" value={deleted ? 'deleted' : 'active'} onChange={(e) => { setDeleted(e.target.value === 'deleted'); setPage(1) }} className={cn(inputClass, 'w-auto py-2 text-[13px]')}>
            <option value="active">Active</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>
        {deleted && <p className="mt-3 text-xs text-slate-500">Deleted records are removed from the database automatically after two days.</p>}
      </div>

      {error && <p className="py-8 text-center text-sm text-rose-600">{error} <button className="ml-2 underline" onClick={load}>Retry</button></p>}
      {!data && !error && <div className="py-12 text-center text-slate-400"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div>}
      {data && !data.items.length && <p className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">No records found</p>}
      {data?.items.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-[13px] text-slate-700">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-700">
              <tr>{['User', 'Type', 'Birth details', 'PDF', 'Made on'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-3.5 font-bold">{h}</th>)}<th className="px-4 py-3.5 text-right font-bold">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">{data.items.map((r) => <Record key={r._id} r={r} onDelete={setRemoving} onRestore={restore} onView={setViewing} onPurge={setPurging} />)}</tbody>
          </table>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-[13px] text-slate-600">
          <span>Page {page} of {data.pages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" />Prev</Button>
            <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {viewing && <History id={viewing} onClose={() => setViewing('')} />}

      {purging && (
        <Modal title="Delete permanently?" onClose={() => setPurging(null)} footer={<><Button variant="outline" onClick={() => setPurging(null)}>Cancel</Button><Button variant="danger" onClick={purge}>Delete permanently</Button></>}>
          <p className="text-sm text-slate-700">“{purging.title}” will be removed from the database now. This cannot be undone.</p>
        </Modal>
      )}

      {removing && (
        <Modal title="Please confirm" onClose={() => setRemoving(null)} footer={<><Button variant="outline" onClick={() => setRemoving(null)}>Cancel</Button><Button variant="danger" onClick={remove}>Delete</Button></>}>
          <p className="text-sm text-slate-700">Delete the record “{removing.title}”? The user will no longer see it either. You can restore it for two days; after that it is gone for good.</p>
        </Modal>
      )}
    </PageShell>
  )
}
