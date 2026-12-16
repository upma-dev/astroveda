export const getByPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)

export const titleCase = (s) =>
  String(s ?? '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

export const formatINR = (n) => (n == null || n === '' ? '—' : `₹${Number(n).toLocaleString('en-IN')}`)

export const formatDate = (d) => {
  if (!d) return '—'
  const dt = new Date(d)
  return Number.isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const formatDateTime = (d) => {
  if (!d) return '—'
  const dt = new Date(d)
  return Number.isNaN(dt.getTime())
    ? String(d)
    : dt.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const csvCell = (v) => {
  let s = v == null ? '' : String(v)
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

export const toCSV = (headers, rows) => [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n')

export const downloadCSV = (filename, csv) => {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** The last day of a plan bought today (month ends are clamped, like on the server). */
export const planEndDate = (value, unit, from = new Date()) => {
  const n = Math.floor(Number(value))
  if (!(n >= 1 && n <= 3650)) return null
  const d = new Date(from)
  if (unit === 'day') { d.setDate(d.getDate() + n); return d }
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n * (unit === 'year' ? 12 : 1))
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return d
}

/** "1 month", "7 days", "2 years": a plan's validity (older records only have durationDays). */
export const planDuration = (p) => {
  const value = p.durationValue || p.durationDays
  const unit = p.durationValue ? p.durationUnit || 'day' : 'day'
  return `${value} ${unit}${value === 1 ? '' : 's'}`
}
