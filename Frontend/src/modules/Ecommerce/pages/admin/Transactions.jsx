import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { transactionsConfig } from '@/shared/configs/finance'

const config = transactionsConfig('/admin/ecommerce', 'ecommerce')

export default function Transactions() {
  return (
    <PageShell title="Transactions" subtitle="Online payments, Cash on Delivery and refunds for product orders">
      <ResourcePage config={config} />
    </PageShell>
  )
}
