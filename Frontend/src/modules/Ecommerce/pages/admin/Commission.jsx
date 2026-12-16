import { PageShell, Card } from '@/shared/components/ui'
import SettingsForm from '@/shared/components/SettingsForm'

export default function Commission() {
  return (
    <PageShell title="Commission" subtitle="Platform commission on vendor product sales">
      <Card>
        <SettingsForm
          settingKey="ecommerce.commission"
          defaults={{ productCommissionPercent: 10 }}
          fields={[{ name: 'productCommissionPercent', label: 'Default commission on vendor product sales (%)', type: 'number', min: 0, required: true }]}
        />
      </Card>
    </PageShell>
  )
}
