import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { appAPI } from '@/services/api'

/**
 * A street or city box that suggests addresses from the map while the user types.
 * `onPick` gets { line, city, pincode, lat, lng }; a part the map does not know is ''.
 */
export default function AddressInput({ value, onChange, onPick, near = '', className, placeholder }) {
  const [list, setList] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const q = String(value || '').trim()
    if (!open || q.length < 3) { setList([]); return undefined }
    let live = true
    // the city already filled in narrows a street search to that city
    const t = setTimeout(() => appAPI.get('/user/places', { q: [q, near].filter(Boolean).join(' '), kind: 'address' }).then((d) => live && setList(d)).catch(() => {}), 400)
    return () => { live = false; clearTimeout(t) }
  }, [value, near, open])

  return (
    <div className="relative">
      <input className={className} placeholder={placeholder} value={value} autoComplete="off" onChange={(e) => { setOpen(true); onChange(e.target.value) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
      {open && list.length > 0 && (
        // in the flow of the page, so a form inside a scrolling sheet never cuts the list off
        <ul className="mt-1 max-h-44 overflow-y-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-amber-200" translate="no">
          {list.map((p) => (
            <li key={p.label}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(p); setOpen(false) }} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] text-slate-700 hover:bg-amber-50">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500" />{p.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
