import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { payoutsConfig } from '@/shared/configs/finance'

const config = payoutsConfig('/admin/astrology', 'astrology', 'Astrologer')

export default function Payouts() {
  return (
    <PageShell title="Astrologer Payouts" subtitle="Manage astrologer earnings, commission deductions and settlements">
      <ResourcePage config={config} />
    </PageShell>
  )
}
