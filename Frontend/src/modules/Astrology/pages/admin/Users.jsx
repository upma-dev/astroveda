import { useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import api, { apiError } from '@/services/api/axios'
import { Button, PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const BASE = '/admin/astrology'

const config = {
  title: 'Users',
  itemName: 'user',
  endpoint: `${BASE}/customers`,
  searchPlaceholder: 'Search by name or phone',
  filters: [{ key: 'status', label: 'statuses', options: ['active', 'inactive', 'blocked'] }],
  columns: [
    { key: 'name', label: 'User', type: 'avatar', sub: (r) => r.phone },
    { key: 'dob', label: 'Date of birth' },
    { key: 'bookingsCount', label: 'Bookings' },
    { key: 'walletBalance', label: 'Wallet', type: 'money' },
    { key: 'createdAt', label: 'Registered', type: 'date' },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  exportName: false, // the Excel button above has everything
  canCreate: false,
  canDelete: false,
  fields: [
    { name: 'name', label: 'Name', required: true },
    { name: 'phone', label: 'Phone', required: true },
    { name: 'email', label: 'Email', type: 'email', skipEmpty: true },
    { name: 'dob', label: 'Date of birth', type: 'date' },
    { name: 'birthTime', label: 'Birth time', type: 'time' },
    { name: 'birthPlace', label: 'Birth place' },
    { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'blocked'], required: true },
  ],
  actions: [
    { label: 'Block', tone: 'danger', when: (r) => r.status !== 'blocked', confirm: 'Block this user? They will not be able to book consultations or order products.', patch: { status: 'blocked' }, success: 'User blocked' },
    { label: 'Unblock', tone: 'success', when: (r) => r.status === 'blocked', patch: { status: 'active' }, success: 'User unblocked' },
    { label: 'Deactivate', when: (r) => r.status === 'active', patch: { status: 'inactive' }, success: 'User deactivated' },
    { label: 'Activate', when: (r) => r.status === 'inactive', patch: { status: 'active' }, success: 'User activated' },
  ],
}

export default function Users() {
  const [busy, setBusy] = useState(false)
  const download = async () => {
    setBusy(true)
    try {
      const res = await api.get(`${BASE}/customers/export`, { responseType: 'blob', timeout: 120000 })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `clients-${new Date().toLocaleDateString('en-CA')}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) { toast.error(apiError(e, 'Download failed')) } finally { setBusy(false) }
  }
  return (
    <PageShell title="Users" subtitle="View registered users, booking history and manage account status" actions={<Button variant="gold" loading={busy} onClick={download}><Download className="h-4 w-4" />Download Excel</Button>}>
      <ResourcePage config={config} />
    </PageShell>
  )
}
