import useTranslation from '@/i18n/useTranslation'
import LanguageSelect from '@user/components/LanguageSelect'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Menu, LogOut, ChevronDown } from 'lucide-react'
import { clearSession, getAdmin } from '@/core/auth/auth.store'
import { ECOMMERCE_HOME, GLOBAL_HOME } from './AdminSidebar'
import NotificationBell from '@/realtime/NotificationBell'
import { LogoEmblem } from '@/shared/components/Logo'

export default function AdminNavbar({ onMenuClick }) {
  useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const admin = getAdmin()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const section = pathname.startsWith(GLOBAL_HOME) ? 'Global' : pathname.startsWith(ECOMMERCE_HOME) ? 'E-commerce' : 'Astrology'

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const logout = () => {
    clearSession()
    navigate('/admin/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-5 py-2">
        <div className="flex items-center gap-3">
          <button onClick={onMenuClick} className="rounded-md p-2 text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-black lg:hidden" aria-label="Toggle menu">
            <Menu className="h-5 w-5" />
          </button>
          <LogoEmblem size={32} className="hidden sm:block" />
          <div>
            <p className="font-[Cormorant_Garamond] text-lg font-bold leading-tight text-indigo-950">Astro Samadhan</p>
            <p className="text-xs text-neutral-500">Master Admin · {section}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
        <LanguageSelect />
        <NotificationBell />
        <div className="relative" ref={ref}>
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-3 rounded-full border border-neutral-200 bg-neutral-50 py-1.5 pl-1.5 pr-3 transition-colors hover:bg-neutral-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
              {(admin?.name || 'A')[0].toUpperCase()}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-[13px] font-semibold leading-tight text-neutral-900">{admin?.name || 'Admin'}</span>
              <span className="block text-xs text-neutral-500">{admin?.email}</span>
            </span>
            <ChevronDown className="h-4 w-4 text-neutral-500" />
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
              <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-3 text-sm text-rose-600 hover:bg-rose-50">
                <LogOut className="h-4 w-4" />Logout
              </button>
            </div>
          )}
        </div>
        </div>
      </div>
    </header>
  )
}
