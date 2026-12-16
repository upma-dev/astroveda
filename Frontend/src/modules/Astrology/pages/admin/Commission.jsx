import TabbedPage from '@/shared/components/TabbedPage'
import SettingsForm from '@/shared/components/SettingsForm'

export default function Commission() {
  return (
    <TabbedPage
      title="Commission & Payment Gateway"
      subtitle="Configure the platform commission and wallet / gateway rules"
      tabs={[
        {
          key: 'commission',
          label: 'Commission',
          render: () => (
            <SettingsForm
              settingKey="astrology.commission"
              defaults={{ defaultCommissionPercent: 20, minWithdrawal: 500 }}
              note="Default applies to astrologers without a custom percentage (set per astrologer in Astrologers → Edit)."
              fields={[
                { name: 'defaultCommissionPercent', label: 'Default astrologer commission (%)', type: 'number', min: 0, required: true },
                { name: 'minWithdrawal', label: 'Minimum withdrawal (₹)', type: 'number', min: 0, required: true },
              ]}
            />
          ),
        },
        {
          key: 'gateway',
          label: 'Gateway & wallet',
          render: () => (
            <SettingsForm
              settingKey="astrology.gateway"
              defaults={{ razorpayEnabled: true, minWalletTopup: 100 }}
              note="Razorpay API keys are configured on the server (Backend/.env), never in this panel."
              fields={[
                { name: 'razorpayEnabled', label: 'Razorpay', type: 'checkbox', checkboxLabel: 'Enable online payments (Razorpay)' },
                { name: 'minWalletTopup', label: 'Minimum wallet top-up (₹)', type: 'number', min: 0 },
              ]}
            />
          ),
        },
      ]}
    />
  )
}
