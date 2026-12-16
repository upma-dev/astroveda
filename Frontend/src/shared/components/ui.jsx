import { useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { titleCase } from '@/shared/utils/format'

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  red: 'bg-rose-50 text-rose-700 ring-rose-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  gray: 'bg-slate-100 text-slate-600 ring-slate-200',
}

const STATUS_TONE = {
  active: 'green', approved: 'green', completed: 'green', delivered: 'green', success: 'green', settled: 'green', resolved: 'green', paid: 'green', true: 'green',
  pending: 'amber', open: 'amber', queued: 'amber', return_requested: 'amber', low: 'amber',
  placed: 'blue', accepted: 'blue', confirmed: 'blue', shipped: 'blue', refunded: 'blue', sent: 'blue',
  blocked: 'red', suspended: 'red', rejected: 'red', cancelled: 'red', failed: 'red', returned: 'red', out: 'red',
  inactive: 'gray', false: 'gray',
}

export function Badge({ value, label, tone }) {
  const key = String(value ?? '').toLowerCase()
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', TONES[tone || STATUS_TONE[key] || 'gray'])}>
      {label ?? titleCase(value)}
    </span>
  )
}

export function Switch({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-emerald-500' : 'bg-slate-300')}
    >
      <span className={cn('absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
    </button>
  )
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4" onMouseDown={onClose}>
      <div
        className={cn('max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white shadow-2xl', wide ? 'max-w-2xl' : 'max-w-lg')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

const BTN = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  gold: 'bg-amber-400 text-indigo-950 hover:bg-amber-300',
  outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
}

export function Button({ variant = 'primary', size = 'md', loading, className, children, ...props }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-6 py-2.5 text-sm',
        BTN[variant],
        className
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export function Card({ title, action, children, className }) {
  return (
    <div className={cn('rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold text-slate-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

export function PageShell({ title, subtitle, actions, children }) {
  return (
    <div className="min-h-full bg-slate-50 p-4 lg:p-5">
      <div className="mx-auto max-w-[1500px]">
        {(title || actions) && (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-[Outfit] text-xl font-bold text-slate-900">{title}</h1>
              {subtitle && <p className="mt-0.5 text-[13px] text-slate-600">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-3">{actions}</div>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'indigo' }) {
  const tones = { indigo: 'bg-indigo-50 text-indigo-600', amber: 'bg-amber-50 text-amber-600', emerald: 'bg-emerald-50 text-emerald-600', rose: 'bg-rose-50 text-rose-600' }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-5">
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12', tones[tone])}>
        <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>
        <p className="text-xs text-slate-600 sm:text-sm">{label}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  )
}

export function BarChart({ data, format = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex h-56 items-end gap-3 pt-4">
      {data.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[11px] font-medium text-slate-500">{d.value ? format(d.value) : ''}</span>
          <div className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-indigo-600 to-indigo-400" style={{ height: `${Math.max(2, (d.value / max) * 75)}%` }} />
          <span className="text-xs text-slate-500">{d.label}</span>
        </div>
      ))}
    </div>
  )
}
