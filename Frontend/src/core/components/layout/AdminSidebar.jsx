import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Search, X, Star, ChevronDown, ChevronLeft, ChevronRight, Moon, ShoppingBag, LayoutDashboard, Users, LifeBuoy, CalendarClock,
  AlertTriangle, Sparkles, Receipt, Wallet, Percent, Image, Bell, FileText, Settings, FolderTree, Package, Store, Boxes,
  Undo2, Truck, Ticket, Palette, Globe, LogIn, GalleryHorizontal, LayoutTemplate, ListChecks, MessagesSquare, Tags, Mail, Crown,
} from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { LogoEmblem, BrandName } from '@/shared/components/Logo'
import { astrologyMenu } from '@astrology/utils/adminSidebarMenu'
import { ecommerceMenu } from '@ecommerce/utils/adminSidebarMenu'
import { globalMenu } from '@/modules/Global/utils/adminSidebarMenu'

export const ASTROLOGY_HOME = '/admin/astrology'
export const ECOMMERCE_HOME = '/admin/ecommerce'
export const GLOBAL_HOME = '/admin/global'

const iconMap = {
  LayoutDashboard, Users, LifeBuoy, Star, Moon, CalendarClock, AlertTriangle, Sparkles, Receipt, Wallet, Percent, Image, Bell,
  FileText, Settings, FolderTree, Package, Store, Boxes, ShoppingBag, Undo2, Truck, Ticket, Palette, Globe, LogIn, GalleryHorizontal, LayoutTemplate, ListChecks, MessagesSquare, Tags, Mail, Crown,
}

const STATE_KEY = 'admin_sidebar_state'

export default function AdminSidebar({ isOpen, onClose, onCollapseChange }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try { return Boolean(JSON.parse(localStorage.getItem(STATE_KEY) || '{}').isCollapsed) } catch { return false }
  })
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState({})

  const isEcom = location.pathname.startsWith(ECOMMERCE_HOME)
  const isGlobal = location.pathname.startsWith(GLOBAL_HOME)
  const menu = isGlobal ? globalMenu : isEcom ? ecommerceMenu : astrologyMenu

  useEffect(() => { onCollapseChange?.(isCollapsed) }, [isCollapsed, onCollapseChange])

  const toggleCollapsed = () => {
    setIsCollapsed((c) => {
      localStorage.setItem(STATE_KEY, JSON.stringify({ isCollapsed: !c }))
      return !c
    })
  }

  const isActive = (full) => {
    const [path, query] = full.split('?') // a link may carry a tab, e.g. /pricing?tab=shop
    const here = path === ASTROLOGY_HOME || path === ECOMMERCE_HOME || path === GLOBAL_HOME ? location.pathname === path : location.pathname === path || location.pathname.startsWith(`${path}/`)
    return here && (!query || location.search.includes(query))
  }
  // Most specific match wins for sibling sub-items (e.g. /astrologers vs /astrologers/requests).
  const activeSub = (items) => {
    const hits = items.filter((i) => isActive(i.path)).sort((a, b) => b.path.length - a.path.length)
    return hits[0]?.path
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return menu
    const match = (s) => s.toLowerCase().includes(q)
    return menu
      .map((item) => {
        if (item.type === 'section') {
          const items = item.items
            .map((i) => (i.type === 'expandable' ? { ...i, subItems: i.subItems.filter((s) => match(s.label) || match(i.label)) } : i))
            .filter((i) => (i.type === 'expandable' ? i.subItems.length : match(i.label)))
          return items.length ? { ...item, items } : null
        }
        if (item.type === 'expandable') {
          const subItems = item.subItems.filter((s) => match(s.label) || match(item.label))
          return subItems.length ? { ...item, subItems } : null
        }
        return match(item.label) ? item : null
      })
      .filter(Boolean)
  }, [menu, query])

  const closeOnMobile = () => { if (window.innerWidth < 1024) onClose?.() }

  const renderItem = (item, key, inSection) => {
    const Icon = iconMap[item.icon] || LayoutDashboard
    if (item.type === 'link') {
      const active = isActive(item.path)
      return (
        <Link
          key={key}
          to={item.path}
          onClick={closeOnMobile}
          title={isCollapsed ? item.label : undefined}
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[13px] transition-all duration-300 ease-out',
            active ? 'border border-white/15 bg-white/10 font-semibold text-white' : 'text-indigo-100/80 hover:bg-white/5 hover:text-white',
            isCollapsed && 'justify-center px-2'
          )}
        >
          <Icon className={cn('h-4 w-4 shrink-0', active ? 'scale-110 text-amber-300' : 'text-indigo-200/80')} />
          {!isCollapsed && <span className={cn('truncate', inSection ? 'font-semibold' : 'font-medium')}>{item.label}</span>}
        </Link>
      )
    }
    const sectionKey = item.label
    const subActive = activeSub(item.subItems)
    const open = query.trim() ? true : expanded[sectionKey] ?? Boolean(subActive)
    return (
      <div key={key}>
        <button
          onClick={() => (isCollapsed ? navigate(item.subItems[0].path) : setExpanded((s) => ({ ...s, [sectionKey]: !open })))}
          title={isCollapsed ? item.label : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[13px] transition-all duration-300',
            subActive ? 'text-white' : 'text-indigo-100/80 hover:bg-white/5 hover:text-white',
            isCollapsed && 'justify-center px-2'
          )}
        >
          <Icon className="h-4 w-4 shrink-0 text-indigo-200/80" />
          {!isCollapsed && (
            <>
              <span className="flex-1 truncate font-semibold">{item.label}</span>
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-300" style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </>
          )}
        </button>
        {!isCollapsed && open && (
          <div className="ml-5 mt-1 space-y-1 border-l border-white/10 pl-3">
            {item.subItems.map((s) => (
              <Link
                key={s.path}
                to={s.path}
                onClick={closeOnMobile}
                className={cn(
                  'block truncate rounded-lg px-3 py-1 text-[13px] transition-all',
                  s.path === subActive ? 'bg-white/10 font-semibold text-white' : 'text-indigo-100/70 hover:bg-white/5 hover:text-white'
                )}
              >
                {s.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    )
  }

  const tabClass = (on) =>
    cn(
      'flex flex-1 items-center justify-center whitespace-nowrap rounded-lg px-2 py-2 text-[12px] font-bold transition-all duration-300',
      on ? 'scale-[1.02] bg-amber-400 text-indigo-950 shadow-[0_4px_12px_rgba(245,184,61,0.3)]' : 'text-indigo-200/70 hover:bg-white/5 hover:text-white'
    )

  return (
    <div
      className={cn(
        'fixed left-0 top-0 z-50 flex h-screen flex-col overflow-hidden border-r border-white/10 bg-brand-950 transition-all duration-300 ease-in-out lg:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full',
        isCollapsed ? 'w-20' : 'w-72'
      )}
    >
      <div className="shrink-0 border-b border-white/10 bg-brand-900 px-3 py-3">
        <div className="mb-3 flex items-center justify-between">
          <div className={cn('flex items-center gap-3', isCollapsed && 'w-full justify-center')}>
            <LogoEmblem size={36} />
            {!isCollapsed && <BrandName />}
          </div>
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <button onClick={toggleCollapsed} className="hidden rounded-lg p-1.5 text-indigo-200 hover:bg-white/5 hover:text-white lg:block" aria-label="Collapse sidebar">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button onClick={onClose} className="text-indigo-200 hover:text-white lg:hidden" aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
          )}
        </div>
        {isCollapsed && (
          <button onClick={toggleCollapsed} className="mx-auto hidden rounded-lg p-1.5 text-indigo-200 hover:bg-white/5 hover:text-white lg:block" aria-label="Expand sidebar">
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {!isCollapsed && (
          <>
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-200/80">Admin Panel</h2>
            <div className="mb-4 flex gap-1 rounded-xl border border-white/5 bg-white/5 p-1.5 shadow-inner">
              <button type="button" onClick={() => navigate(ASTROLOGY_HOME)} className={tabClass(!isEcom && !isGlobal)}>
                Astrology
              </button>
              <button type="button" onClick={() => navigate(ECOMMERCE_HOME)} className={tabClass(isEcom)}>
                E-commerce
              </button>
              <button type="button" onClick={() => navigate(GLOBAL_HOME)} className={tabClass(isGlobal)}>
                Global
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-300" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Menu..."
                className={cn('w-full rounded-lg border border-white/10 bg-brand-950 py-1.5 pl-9 text-[13px] text-white placeholder:text-indigo-300/50 focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/30', query ? 'pr-9' : 'pr-3')}
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-300 hover:text-white" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <nav className="admin-sidebar-scroll min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-y-contain px-3 py-3">
        {filtered.length === 0 && (
          <div className="px-3 py-12">
            <p className="text-sm font-medium text-indigo-100">No menu items found</p>
            <p className="mt-2 text-sm text-indigo-300/60">Try a different search term</p>
          </div>
        )}
        {filtered.map((item, i) =>
          item.type === 'section' ? (
            <div key={item.label} className={cn(i > 0 && 'mt-4 border-t border-white/10 pt-4')} style={{ animation: 'fadeIn .4s ease-out' }}>
              {!isCollapsed && (
                <div className="mb-1 px-3 py-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300/70">{item.label}</span>
                </div>
              )}
              <div className="space-y-1">{item.items.map((sub) => renderItem(sub, `${item.label}-${sub.label}`, true))}</div>
            </div>
          ) : (
            renderItem(item, item.label, false)
          )
        )}
      </nav>
    </div>
  )
}
