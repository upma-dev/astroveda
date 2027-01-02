import { useEffect, useState } from 'react'
import { useRef, useState as useStateImg } from 'react'
import { toast } from 'sonner'
import { Film, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react'
import { adminAPI, apiError, uploadImage, uploadVideo } from '@/services/api'
import { inputClass, Switch } from './ui'
import { titleCase } from '@/shared/utils/format'

const optionCache = new Map()

// The admin's saved closing-message suggestions (Price Management → Closing message), read once and reused.
let suggestionPromise = null
const loadSuggestions = () => (suggestionPromise ||= adminAPI.request('GET', '/admin/pricing').then((p) => p.messages?.sessionUser?.suggestions || []).catch(() => { suggestionPromise = null; return [] }))
function Suggestions({ value, onChange }) {
  const [list, setList] = useState([])
  useEffect(() => { let alive = true; loadSuggestions().then((l) => alive && setList(l)); return () => { alive = false } }, [])
  if (!list.length) return null
  return (
    <div className="mt-2">
      <p className="mb-1 text-xs font-semibold text-slate-500">Suggestions (tap to add)</p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((t, i) => <button key={i} type="button" onClick={() => onChange(`${value ? `${value}\n\n` : ''}${t}`)} className="rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-left text-xs text-indigo-800 hover:bg-indigo-100">+ {t}</button>)}
      </div>
    </div>
  )
}

const normalise = (opts = []) => opts.map((o) => (typeof o === 'string' ? { value: o, label: titleCase(o) } : o))

function useOptions(field) {
  const [remote, setRemote] = useState(() =>
    field.optionsFrom ? optionCache.get(`${field.optionsFrom.endpoint}|${field.optionsFrom.valueKey || '_id'}|${field.optionsFrom.cacheKey || ''}`) || [] : []
  )
  useEffect(() => {
    if (!field.optionsFrom) return
    const { endpoint, labelKey = 'name', valueKey = '_id', params, label } = field.optionsFrom
    let alive = true
    adminAPI
      .list(endpoint, { limit: 200, ...params })
      .then((d) => {
        const list = (Array.isArray(d) ? d : d.items).map((i) => ({ value: i[valueKey], label: label ? label(i) : i[labelKey] }))
        optionCache.set(`${endpoint}|${valueKey}|${field.optionsFrom.cacheKey || ''}`, list)
        if (alive) setRemote(list)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [field.optionsFrom])
  return field.optionsFrom ? remote : normalise(field.options)
}

const VIDEO_MB = 5

/** A short video: choose, watch, replace or remove. */
function VideoControl({ value, onChange }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > VIDEO_MB * 1024 * 1024) return toast.error(`The video must be ${VIDEO_MB} MB or smaller`)
    setBusy(true)
    try { onChange((await uploadVideo(file)).url); toast.success('Video uploaded. Press Save to use it.') } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }
  const button = 'inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60'
  return (
    <div className="flex items-center gap-4">
      {value && <video src={value} muted loop autoPlay playsInline className="h-40 w-24 shrink-0 rounded-xl bg-slate-900 object-cover" />}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={button}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}{busy ? 'Uploading…' : value ? 'Replace video' : 'Upload video'}</button>
        {value && !busy && <button type="button" onClick={() => onChange('')} className={button}><Trash2 className="h-4 w-4" />Remove</button>}
      </div>
      <input ref={input} type="file" accept="video/mp4,video/webm" className="hidden" onChange={pick} />
    </div>
  )
}

/** Upload-first picture control: a big tile to tap, a preview, Replace / Remove. A link can still be pasted from "Use a link instead". */
export function ImageControl({ field, value, onChange }) {
  const input = useRef(null)
  const [busy, setBusy] = useStateImg(false)
  const [link, setLink] = useStateImg(false)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const { url } = await uploadImage(file, field.uploadUrl)
      onChange(url)
    } catch (err) {
      toast.error(apiError(err, 'Upload failed'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => input.current?.click()} aria-label={value ? 'Replace picture' : 'Upload picture'} className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition-colors hover:border-indigo-400 hover:text-indigo-500">
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
          {value && !busy && <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">Replace</span>}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"><ImagePlus className="h-4 w-4" />{value ? 'Replace picture' : 'Upload picture'}</button>
            {value && <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50" onClick={() => onChange('')}><X className="h-3.5 w-3.5" />Remove</button>}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">JPG, PNG or WebP, up to 3 MB</p>
          <button type="button" className="mt-1 text-xs font-medium text-slate-500 underline-offset-2 hover:underline" onClick={() => setLink((v) => !v)}>{link ? 'Hide link' : 'Use a link instead'}</button>
        </div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      </div>
      {link && <input id={field.name} className={`${inputClass} mt-2`} placeholder="Paste an image link (https://…)" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
    </div>
  )
}

const LABELS = ['Colour', 'Size', 'Material', 'Weight', 'Type']
const emptyVariant = (label = 'Colour') => ({ label, value: '', colorHex: label === 'Colour' ? '#c8102e' : '', price: 0, stock: 0, sku: '', imageUrl: '' })

/** Colour / size / material options of a product, each with its own stock, price, SKU and photo. */
function VariantsControl({ field, value, onChange }) {
  const list = Array.isArray(value) ? value : []
  const set = (i, patch) => onChange(list.map((v, j) => (j === i ? { ...v, ...patch } : v)))
  const cell = `${inputClass} !px-2 !py-1.5 text-[13px]`
  return (
    <div className="space-y-2.5">
      {list.length === 0 && <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-500">No options. Add colours or sizes if this product comes in more than one kind. Stock is then counted per option.</p>}
      {list.map((v, i) => (
        <div key={v._id || i} className="rounded-xl border border-slate-200 p-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
            <select aria-label="Type" className={`${cell} sm:col-span-1`} value={LABELS.includes(v.label) ? v.label : 'Type'} onChange={(e) => set(i, { label: e.target.value, colorHex: e.target.value === 'Colour' ? v.colorHex || '#c8102e' : '' })}>{LABELS.map((l) => <option key={l}>{l}</option>)}</select>
            <div className="flex items-center gap-1.5 sm:col-span-2">
              {v.label === 'Colour' && <input type="color" aria-label="Colour" value={v.colorHex || '#c8102e'} onChange={(e) => set(i, { colorHex: e.target.value })} className="h-9 w-10 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />}
              <input aria-label="Name" className={cell} placeholder={v.label === 'Colour' ? 'e.g. Red' : 'e.g. Medium'} value={v.value} onChange={(e) => set(i, { value: e.target.value })} />
            </div>
            <input aria-label="Price" type="number" min="0" className={cell} placeholder="Price (0 = same)" value={v.price ?? ''} onChange={(e) => set(i, { price: e.target.value })} />
            <input aria-label="Stock" type="number" min="0" className={cell} placeholder="Stock" value={v.stock ?? ''} onChange={(e) => set(i, { stock: e.target.value })} />
            <div className="flex items-center gap-1.5">
              <input aria-label="SKU" className={cell} placeholder="SKU" value={v.sku || ''} onChange={(e) => set(i, { sku: e.target.value })} />
              <button type="button" aria-label="Remove option" onClick={() => onChange(list.filter((_, j) => j !== i))} className="shrink-0 rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="mt-2"><ImageControl field={{ name: `${field.name}-${i}`, uploadUrl: field.uploadUrl }} value={v.imageUrl} onChange={(url) => set(i, { imageUrl: url })} /></div>
        </div>
      ))}
      <div className="flex gap-3">
        <button type="button" onClick={() => onChange([...list, emptyVariant(list[list.length - 1]?.label || 'Colour')])} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"><Plus className="h-4 w-4" />Add option</button>
        {list.length > 0 && <span className="text-xs text-slate-500 self-center">Total stock: {list.reduce((n, v) => n + (Number(v.stock) || 0), 0)}</span>}
      </div>
    </div>
  )
}

export default function FormField({ field, value, onChange }) {
  const options = useOptions(field)
  const common = { id: field.name, className: inputClass, placeholder: field.placeholder }

  let control
  if (field.type === 'variants') {
    control = <VariantsControl field={field} value={value} onChange={onChange} />
  } else if (field.type === 'multiselect') {
    const chosen = Array.isArray(value) ? value : []
    const toggle = (v) => onChange(chosen.includes(v) ? chosen.filter((x) => x !== v) : [...chosen, v])
    control = (
      <div className={`${field.toggles ? 'max-h-72' : 'max-h-56'} space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2`}>
        {options.length === 0 && <p className="px-2 py-2 text-sm text-slate-500">{field.emptyLabel || 'Nothing to choose yet.'}</p>}
        {options.map((o) => (field.toggles ? (
          <div key={o.value} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
            <span>{o.label}</span>
            <Switch checked={chosen.includes(o.value)} onChange={() => toggle(o.value)} />
          </div>
        ) : (
          <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={chosen.includes(o.value)} onChange={() => toggle(o.value)} />
            {o.label}
          </label>
        )))}
      </div>
    )
  } else if (field.type === 'image') {
    control = <ImageControl field={field} value={value} onChange={onChange} />
  } else if (field.type === 'video') {
    control = <VideoControl value={value} onChange={onChange} />
  } else if (field.type === 'textarea') {
    control = (
      <>
        <textarea {...common} rows={field.rows || 3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        {field.suggestions && <Suggestions value={value} onChange={onChange} />}
      </>
    )
  } else if (field.type === 'select') {
    control = (
      <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{field.emptyLabel || 'Select…'}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    )
  } else if (field.type === 'checkbox') {
    control = (
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {field.checkboxLabel || field.label}
      </label>
    )
  } else {
    control = (
      <input
        {...common}
        type={field.type || 'text'}
        min={field.min}
        max={field.max}
        step={field.step}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  if (field.type === 'note') return null // needs the other values: drawn by the form itself
  if (field.type === 'hidden') return null // carried into the payload, never shown

  return (
    <div className={field.full ? 'sm:col-span-2' : ''}>
      {field.type !== 'checkbox' && (
        <label htmlFor={field.name} className="mb-2 block text-sm font-semibold text-slate-700">
          {field.label}
          {field.required && <span className="text-rose-500"> *</span>}
        </label>
      )}
      {control}
      {field.help && <p className="mt-1 text-xs text-slate-500">{field.help}</p>}
    </div>
  )
}

/** Turns a record (possibly with populated refs) into form values. */
export const toFormValues = (fields, row = {}, defaults = {}) => {
  const out = {}
  for (const f of fields) {
    let v = row[f.name]
    if (f.type === 'multiselect') v = (Array.isArray(v) ? v : []).map((x) => (x && typeof x === 'object' ? x._id : x))
    else if (v && typeof v === 'object' && v._id) v = v._id
    const fallback = defaults[f.name] ?? f.defaultValue
    if ((v === undefined || v === null || (v === '' && fallback !== undefined)) && fallback !== undefined) v = fallback
    out[f.name] = v ?? (f.type === 'checkbox' ? false : '')
  }
  return out
}

/** Validates and converts form values into an API payload. Returns { error } or { payload }. */
export const toPayload = (fields, values) => {
  const payload = {}
  for (const f of fields) {
    if (f.type === 'note') continue
    const v = values[f.name]
    if (f.required && (v === '' || v == null)) return { error: `${f.label} is required` }
    if (f.type === 'number') {
      if (v === '' || v == null) { if (f.nullable) payload[f.name] = null; continue }
      const n = Number(v)
      if (Number.isNaN(n)) return { error: `${f.label} must be a number` }
      if (n < f.min) return { error: `${f.label} cannot be less than ${f.min}` }
      if (n > f.max) return { error: `${f.label} cannot be more than ${f.max}` }
      payload[f.name] = n
    } else if (f.type === 'select' && f.nullable && v === '') {
      payload[f.name] = null
    } else if (v === '' && f.skipEmpty) {
      continue
    } else {
      payload[f.name] = v
    }
  }
  return { payload }
}
