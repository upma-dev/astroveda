import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Crown, Lock } from 'lucide-react'
import useAppConfig from '@/modules/auth/useAppConfig'
import { cn } from '@/shared/utils/cn'
import { PageHead } from '@user/components/KundliBits'
import ServiceIcon from '@user/components/ServiceIcon'

/** The admin's categories with their services; services of no (or a switched-off) category come last. Empty categories are left out. A VIP category has only VIP services. */
export const groupServices = (categories, services) => {
  const groups = categories.map((c) => ({ ...c, items: services.filter((s) => s.category === c.name) })).filter((c) => c.items.length)
  const loose = services.filter((s) => !groups.some((g) => g.name === s.category))
  if (loose.length) groups.push({ _id: 'other', name: 'Other', items: loose })
  return groups.map((g) => ({ ...g, vip: g.items.every((s) => s.vip), locked: g.items.every((s) => s.locked) }))
}

export const VipBadge = ({ className }) => (
  <span translate="no" className={cn('inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-1.5 py-px text-[9px] font-bold text-indigo-950', className)}><Crown className="h-2.5 w-2.5" />VIP</span>
)

/** Why something VIP does not open, and the way to the plans. `plans`: the names of the plans that open it, when not every plan does. */
export function VipNotice({ name, plans }) {
  const plansOn = useAppConfig().control?.userPlans !== false && plans?.length !== 0
  return (
    <>
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-indigo-950 shadow-lg"><Crown className="h-8 w-8" /></span>
      <p className="mt-3 flex justify-center"><VipBadge className="px-3 py-1 text-[12px]" /></p>
      <h2 className="mt-2 font-[Outfit] text-lg font-semibold text-slate-900">{name}</h2>
      <p className="mt-1 text-sm text-slate-600">This is for VIP members. You need to purchase a membership plan to use it.</p>
      {plansOn && plans && <p className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[12px] text-slate-600">{plans.length > 1 ? 'Any one of these plans:' : 'Plan you need:'}{plans.map((p) => <b key={p} className="rounded-full bg-amber-50 px-2.5 py-1 text-indigo-950 ring-1 ring-amber-300">{p}</b>)}</p>}
      {plansOn
        ? <Link to="/user/plans" className="mt-5 block rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md">See membership plans</Link>
        : <p className="mt-3 text-sm font-medium text-amber-700">Membership plans are not on sale right now. Please check back soon.</p>}
    </>
  )
}

/** The whole screen of a tool that this person's plan does not include. */
export const LockedTool = ({ name, plans }) => (
  <div className="pb-6">
    <PageHead title={name} />
    <div className="mx-4 mt-2 rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-amber-200"><VipNotice name={name} plans={plans} /></div>
  </div>
)

export function VipPopup({ name, plans, onClose }) {
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`${name}: VIP`} className="w-full max-w-md rounded-t-3xl bg-white p-6 text-center shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <VipNotice name={name} plans={plans} />
        <button type="button" onClick={onClose} className="mt-3 text-sm font-medium text-slate-500">Not now</button>
      </div>
    </div>,
    document.body
  )
}

/** A white card with one row per service. A tap opens the astrologers for it, or for a locked VIP service tells how to get it. */
export function ServiceList({ items, className }) {
  const navigate = useNavigate()
  const [blocked, setBlocked] = useState('')
  return (
    <div className={cn('divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-amber-200', className)}>
      {items.map((s) => (
        <button key={s._id} type="button" onClick={() => (s.locked ? setBlocked(s.name) : navigate(`/user/astrology/astrologers?service=${encodeURIComponent(s.name)}`))} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-amber-50 text-amber-600"><ServiceIcon icon={s.icon} imageUrl={s.imageUrl} className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5"><b className="min-w-0 text-[13px] text-slate-900">{s.name}</b>{s.vip && <VipBadge />}</span>
            {s.tagline && <span className="block truncate text-[11px] text-slate-500">{s.tagline}</span>}
          </span>
          {s.locked ? <Lock aria-label="Members only" className="h-4 w-4 shrink-0 text-amber-600" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
        </button>
      ))}
      {blocked && <VipPopup name={blocked} onClose={() => setBlocked('')} />}
    </div>
  )
}
