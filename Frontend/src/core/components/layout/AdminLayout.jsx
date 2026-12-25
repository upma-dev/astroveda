import { PageLoader } from '@/shared/components/Loader'
import { Suspense, useEffect, useState } from 'react'
import '@fontsource-variable/inter'
import './admin.css'
import { Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import AdminSidebar from './AdminSidebar'
import AdminNavbar from './AdminNavbar'

const ContentFallback = () => <PageLoader />

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    document.body.classList.add('admin-panel', 'dark')
    return () => document.body.classList.remove('admin-panel', 'dark')
  }, [])

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-200">
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-gray-900/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} onCollapseChange={setCollapsed} />
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out ${collapsed ? 'lg:ml-20' : 'lg:ml-72'}`}>
        <AdminNavbar onMenuClick={() => setSidebarOpen((o) => !o)} />
        <main className="min-h-0 w-full max-w-full flex-1 overflow-y-auto overflow-x-hidden bg-neutral-100">
          <Suspense fallback={<ContentFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
