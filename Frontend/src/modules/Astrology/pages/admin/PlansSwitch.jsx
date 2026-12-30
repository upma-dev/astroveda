import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Switch } from '@/shared/components/ui'

const KEY = 'app.control' // the same record as Global > App control
const TEXT = {
  user: { name: 'userPlans', title: 'Subscription plans for users', off: 'Hidden in the user app. Nobody can buy a plan.' },
  astrologer: { name: 'astrologerPlans', title: 'Subscription plans for astrologers', off: 'Astrologers see no plans and cannot request one.' },
}

/** Puts all plans of one audience on sale, or takes them off. People already on a plan keep it until it ends. */
export default function PlansSwitch({ audience }) {
  const { name, title, off } = TEXT[audience]
  const [on, setOn] = useState(null) // null until read
  const [busy, setBusy] = useState(false)
  useEffect(() => { adminAPI.getSetting(KEY).then((v) => setOn(v?.[name] !== false)).catch((e) => toast.error(apiError(e))) }, [name])

  const change = async (value) => {
    setBusy(true)
    try {
      await adminAPI.putSetting(KEY, { ...(await adminAPI.getSetting(KEY)), [name]: value })
      setOn(value)
      toast.success(value ? 'Plans are on. It applies within a minute.' : 'Plans are off. It applies within a minute.')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{on === false ? off : 'Every plan below that is Active is on sale. Make as many as you like.'} Running plans continue until they end.</p>
      </div>
      {on !== null && <span className="flex shrink-0 items-center gap-2 text-sm font-semibold"><span className={on ? 'text-emerald-600' : 'text-rose-600'}>{on ? 'On' : 'Off'}</span><Switch checked={on} onChange={change} disabled={busy} /></span>}
    </div>
  )
}
