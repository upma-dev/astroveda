import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Search, Plus, Download, Pencil, Trash2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { adminAPI, apiError } from '@/services/api'
import { Badge, Button, Card, Modal, Switch, inputClass } from './ui'
import FormField, { toFormValues, toPayload } from './FormField'
import { getByPath, formatINR, formatDate, formatDateTime, toCSV, downloadCSV } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import useLiveReload from '@/shared/hooks/useLiveReload'

/**
 * Config-driven list page: search, filters, pagination, create/edit modal, row actions, CSV export.
 *
 * config = {
 *   title, endpoint,                      // list endpoint (relative to /api/v1)
 *   columns: [{ key, label, type, render, text }],
 *   searchPlaceholder, filters: [{ key, label, options }],
 *   baseParams,                           // always sent with the list request
 *   fields, defaultValues,                // create/edit form (omit `fields` for read-only)
 *   canCreate, canEdit, canDelete,        // default true when `fields` / endpoint allow
 *   actions: [{ label, tone, when(row), patch | request{method,url(row),body(row)}, fields, confirm }],
 *   exportName, pageSize, embedded
 * }
 */
export default function ResourcePage({ config }) {
  const {
    title, endpoint, columns, filters = [], baseParams, fields, defaultValues, actions = [],
    searchPlaceholder = 'Search…', pageSize = 10, exportName, embedded, canCreate = true, canEdit = true, canDelete = true,
    addLabel = 'Add new',
  } = config

  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [filterValues, setFilterValues] = useState({})
  const [form, setForm] = useState(null) // { row|null, values }
  const [actionDlg, setActionDlg] = useState(null) // { action, row, values }
  const [viewDlg, setViewDlg] = useState(null) // { action, row }: an action that shows its own panel (action.render)
  const [confirm, setConfirm] = useState(null) // { message, run }
  const [busy, setBusy] = useState(false)
  const reqId = useRef(0)
  const navigate = useNavigate()

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [search])

  const params = useMemo(() => {
    const p = { ...baseParams }
    for (const [k, v] of Object.entries(filterValues)) if (v) p[k] = v
    if (debounced) p.search = debounced
    return p
  }, [baseParams, filterValues, debounced])

  const load = useCallback(async () => {
    const id = ++reqId.current
    setLoading(true)
    setError('')
    try {
      const data = await adminAPI.list(endpoint, { ...params, page, limit: pageSize })
      if (id !== reqId.current) return
      setRows(data.items)
      setTotal(data.total)
      setPages(data.pages)
    } catch (e) {
      if (id === reqId.current) setError(apiError(e, 'Failed to load data'))
    } finally {
      if (id === reqId.current) setLoading(false)
    }
  }, [endpoint, params, page, pageSize])

  useEffect(() => { load() }, [load])
  useLiveReload(load) // a new notification means data changed on the server: refresh the list once

  const run = async (fn, okMsg) => {
    setBusy(true)
    try {
      await fn()
      if (okMsg) toast.success(okMsg)
      await load()
      config.onChange?.()
      return true
    } catch (e) {
      toast.error(apiError(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  // ---------- create / edit ----------
  const openForm = (row = null) => setForm({ row, values: toFormValues(fields, row || {}, defaultValues) })
  const saveForm = async () => {
    const { error: err, payload } = toPayload(fields, form.values)
    if (err) return toast.error(err)
    const ok = await run(
      () => (form.row ? adminAPI.update(endpoint, form.row._id, payload) : adminAPI.create(endpoint, payload)),
      form.row ? 'Changes saved' : 'Created successfully'
    )
    if (ok) setForm(null)
  }

  const remove = (row) =>
    setConfirm({ message: 'Delete this record? This cannot be undone.', run: () => run(() => adminAPI.remove(endpoint, row._id), 'Deleted') })

  // ---------- row actions ----------
  const performAction = (action, row, extra = {}) => {
    const exec = () =>
      run(async () => {
        if (action.patch) await adminAPI.update(endpoint, row._id, { ...(typeof action.patch === 'function' ? action.patch(row) : action.patch), ...extra })
        else if (action.request) {
          const { method = 'POST', url, body } = action.request
          const result = await adminAPI.request(method, url(row), { ...(typeof body === 'function' ? body(row) : body), ...extra })
          const next = action.navigateTo?.(result, row)
          if (next) navigate(next)
        }
      }, action.success || `${action.label} done`)
    if (action.confirm) return setConfirm({ message: action.confirm, run: exec })
    return exec()
  }

  const onAction = (action, row) => {
    if (action.to) return navigate(action.to(row)) // plain link, no request
    if (action.render) return setViewDlg({ action, row })
    if (action.fields) setActionDlg({ action, row, values: toFormValues(action.fields, row) })
    else performAction(action, row)
  }

  const togglePatch = (row, key, val) => run(() => adminAPI.update(endpoint, row._id, { [key]: val }))

  // ---------- export ----------
  const cellText = (col, row) => {
    if (col.text) return col.text(row)
    const v = getByPath(row, col.key)
    if (col.type === 'money') return v
    if (col.type === 'date') return formatDate(v)
    if (col.type === 'datetime') return formatDateTime(v)
    return typeof v === 'object' ? '' : v
  }
  const exportCsv = async () => {
    try {
      const data = await adminAPI.list(endpoint, { ...params, page: 1, limit: 1000 })
      const cols = columns.filter((c) => c.type !== 'toggle')
      downloadCSV(`${exportName || title || 'export'}.csv`, toCSV(cols.map((c) => c.label), data.items.map((r) => cols.map((c) => cellText(c, r)))))
      toast.success(`Exported ${data.items.length} rows`)
    } catch (e) {
      toast.error(apiError(e, 'Export failed'))
    }
  }

  const renderCell = (col, row) => {
    if (col.render) return col.render(row)
    const v = getByPath(row, col.key)
    switch (col.type) {
      case 'money': return <span className="font-medium">{formatINR(v)}</span>
      case 'date': return formatDate(v)
      case 'datetime': return formatDateTime(v)
      case 'badge': return v ? <Badge value={v} /> : '—'
      case 'toggle': return <Switch checked={!!v} onChange={(val) => togglePatch(row, col.key, val)} disabled={busy} />
      case 'avatar':
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700">
              {String(v || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-slate-900">{v}</p>
              {col.sub && <p className="truncate text-xs text-slate-500">{col.sub(row)}</p>}
            </div>
          </div>
        )
      default: return v === undefined || v === null || v === '' ? '—' : String(v)
    }
  }

  const showEdit = fields && canEdit
  const hasActions = actions.length > 0 || Boolean(fields && (canEdit || canDelete))

  // the same buttons for a table row and a phone card
  const rowActions = (row) => (
    <>
      {actions.filter((a) => !a.when || a.when(row)).map((a) => (
        <Button key={a.label} size="sm" variant={a.tone || 'outline'} className="whitespace-nowrap px-2.5 py-1 text-[11px]" disabled={busy} onClick={() => onAction(a, row)}>{a.label}</Button>
      ))}
      {showEdit && <Button size="sm" variant="outline" className="px-2 py-1" onClick={() => openForm(row)} aria-label="Edit"><Pencil className="h-3 w-3" /></Button>}
      {canDelete && fields && <Button size="sm" variant="outline" className="px-2 py-1 text-rose-600" onClick={() => remove(row)} aria-label="Delete"><Trash2 className="h-3 w-3" /></Button>}
    </>
  )

  const body = (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {title && <h2 className="text-base font-bold text-slate-900">{title}</h2>}
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{total}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!config.hideSearch && (
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className={cn(inputClass, 'py-2 pl-10 text-[13px]')} placeholder={searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          )}
          {filters.map((f) => (
            <select
              key={f.key}
              aria-label={f.label}
              className={cn(inputClass, 'w-auto py-2 text-[13px]')}
              value={filterValues[f.key] || ''}
              onChange={(e) => { setFilterValues((s) => ({ ...s, [f.key]: e.target.value })); setPage(1) }}
            >
              <option value="">All {f.label}</option>
              {f.options.map((o) => {
                const opt = typeof o === 'string' ? { value: o, label: o.replace(/_/g, ' ') } : o
                return <option key={opt.value} value={opt.value} className="capitalize">{opt.label}</option>
              })}
            </select>
          ))}
          {exportName !== false && (
            <Button variant="outline" className="px-3 py-2 text-[13px]" onClick={exportCsv}><Download className="h-4 w-4" />Export</Button>
          )}
          {fields && canCreate && <Button className="px-3.5 py-2 text-[13px]" onClick={() => openForm()}><Plus className="h-4 w-4" />{addLabel}</Button>}
        </div>
      </div>

      {/* phones: one card per record */}
      <div className="space-y-3 md:hidden">
        {loading && <div className="py-10 text-center text-slate-400"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div>}
        {!loading && error && <p className="py-10 text-center text-rose-600">{error} <button className="ml-2 underline" onClick={load}>Retry</button></p>}
        {!loading && !error && rows.length === 0 && <p className="py-10 text-center text-slate-500">No records found</p>}
        {!loading && !error && rows.map((row) => (
          <div key={row._id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="mb-2 text-sm font-semibold text-slate-900">{renderCell(columns[0], row)}</div>
            <dl className="space-y-1.5">
              {columns.slice(1).map((c) => (
                <div key={c.key + c.label} className="flex items-start justify-between gap-3 text-sm"><dt className="shrink-0 text-xs text-slate-500">{c.label}</dt><dd className="min-w-0 text-right text-slate-800">{renderCell(c, row)}</dd></div>
              ))}
            </dl>
            {hasActions && <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">{rowActions(row)}</div>}
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 md:block">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              {columns.map((c) => <th key={c.key + c.label} className="whitespace-nowrap px-3 py-2 text-[11px]">{c.label}</th>)}
              {hasActions && <th className="whitespace-nowrap px-3 py-2 text-right text-[11px]">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr><td colSpan={columns.length + 1} className="py-12 text-center text-slate-400"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></td></tr>
            )}
            {!loading && error && (
              <tr><td colSpan={columns.length + 1} className="py-12 text-center text-rose-600">{error} <button className="ml-2 underline" onClick={load}>Retry</button></td></tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr><td colSpan={columns.length + 1} className="py-12 text-center text-slate-500">No records found</td></tr>
            )}
            {!loading && !error && rows.map((row) => (
              <tr key={row._id} className="hover:bg-slate-50/70">
                {columns.map((c) => <td key={c.key + c.label} className="px-3 py-2 align-middle text-slate-700">{renderCell(c, row)}</td>)}
                {hasActions && (
                  <td className="px-3 py-2">
                    <div className="flex flex-nowrap items-center justify-end gap-1.5">{rowActions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-[13px] text-slate-600">
        <span>Page {page} of {pages}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" />Prev</Button>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      {form && (
        <Modal
          title={`${form.row ? 'Edit' : 'Add'} ${config.itemName || 'record'}`}
          onClose={() => setForm(null)}
          wide
          footer={<><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button variant="gold" loading={busy} onClick={saveForm}>Save</Button></>}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {fields.filter((f) => !f.showIf || f.showIf(form.values)).map((f) => (f.type === 'note'
              ? <div key={f.name} className="sm:col-span-2">{f.render(form.values, (patch) => setForm((s) => ({ ...s, values: { ...s.values, ...patch } })))}</div>
              : <FormField key={f.name} field={f} value={form.values[f.name]} onChange={(v) => setForm((s) => ({ ...s, values: { ...s.values, [f.name]: v } }))} />
            ))}
          </div>
        </Modal>
      )}

      {actionDlg && (
        <Modal
          title={actionDlg.action.label}
          onClose={() => setActionDlg(null)}
          footer={
            <>
              <Button variant="outline" onClick={() => setActionDlg(null)}>Cancel</Button>
              <Button
                variant="gold"
                loading={busy}
                onClick={async () => {
                  const { error: err, payload } = toPayload(actionDlg.action.fields, actionDlg.values)
                  if (err) return toast.error(err)
                  await performAction(actionDlg.action, actionDlg.row, payload)
                  setActionDlg(null)
                }}
              >
                Confirm
              </Button>
            </>
          }
        >
          <div className="grid gap-4">
            {actionDlg.action.fields.map((f) => (
              <FormField key={f.name} field={f} value={actionDlg.values[f.name]} onChange={(v) => setActionDlg((s) => ({ ...s, values: { ...s.values, [f.name]: v } }))} />
            ))}
          </div>
        </Modal>
      )}

      {viewDlg && viewDlg.action.render(viewDlg.row, () => setViewDlg(null), load)}

      {confirm && (
        <Modal
          title="Please confirm"
          onClose={() => setConfirm(null)}
          footer={
            <>
              <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
              <Button variant="danger" loading={busy} onClick={async () => { const c = confirm; setConfirm(null); await c.run() }}>Yes, continue</Button>
            </>
          }
        >
          <p className="text-sm text-slate-700">{confirm.message}</p>
        </Modal>
      )}
    </>
  )

  return embedded ? body : <Card>{body}</Card>
}
