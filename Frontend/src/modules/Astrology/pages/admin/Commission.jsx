import { Card, PageShell } from '@/shared/components/ui'
import SettingsForm from '@/shared/components/SettingsForm'

export default function Commission() {
  return (
    <PageShell title="Default Commission" subtitle="What the platform keeps of a consultation, and the smallest withdrawal">
      <Card>
        <SettingsForm
          settingKey="astrology.commission"
          defaults={{ defaultCommissionPercent: 20, minWithdrawal: 500 }}
          note="The commission is given to every astrologer who joins from now on. For one who has already joined, change it in Astrologer Rates & Commission."
          fields={[
            { name: 'defaultCommissionPercent', label: 'Default astrologer commission (%)', type: 'number', min: 0, max: 100, required: true },
            { name: 'minWithdrawal', label: 'Minimum withdrawal (₹)', type: 'number', min: 0, required: true },
          ]}
        />
      </Card>
    </PageShell>
  )
}
