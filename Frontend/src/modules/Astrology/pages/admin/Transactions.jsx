import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { transactionsConfig } from '@/shared/configs/finance'

const config = transactionsConfig('/admin/astrology', 'astrology')

export default function Transactions() {
  return (
    <PageShell title="Transactions" subtitle="Wallet top-ups, consultation payments, report purchases and refunds">
      <ResourcePage config={config} />
    </PageShell>
  )
}
