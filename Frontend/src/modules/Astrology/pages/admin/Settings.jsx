import TabbedPage from '@/shared/components/TabbedPage'
import SettingsForm from '@/shared/components/SettingsForm'
import { Badge } from '@/shared/components/ui'

// From SOW section 4. Status is "Not connected" until the credentials/SDK are wired on the server.
const INTEGRATIONS = [
  ['OTP Integration', 'Mobile number verification'],
  ['Razorpay', 'Payment gateway'],
  ['Audio / Video SDK', 'Online consultations'],
  ['Real-time chat', 'Chat consultations'],
  ['Google Maps', 'Birthplace and location selection'],
  ['Firebase Cloud Messaging', 'Push notifications'],
  ['Shiprocket', 'E-commerce shipping & tracking'],
  ['PDF generation', 'Astrology reports and Kundli downloads'],
]

export default function Settings() {
  return (
    <TabbedPage
      title="General settings"
      subtitle="App details, policies and third-party integrations. Looks, login screens and signup questions are in App customization."
      tabs={[
        {
          key: 'app',
          label: 'App settings',
          render: () => (
            <SettingsForm
              settingKey="astrology.app"
              fields={[
                { name: 'appName', label: 'App name', defaultValue: 'Astrology Samadhan' },
                { name: 'supportEmail', label: 'Support email', type: 'email' },
                { name: 'supportPhone', label: 'Support phone' },
                { name: 'minAppVersion', label: 'Minimum app version', placeholder: '1.0.0' },
              ]}
            />
          ),
        },
        {
          key: 'policies',
          label: 'Policies',
          render: () => (
            <SettingsForm
              settingKey="astrology.policies"
              fields={[
                { name: 'termsAndConditions', label: 'Terms and conditions', type: 'textarea', rows: 6, full: true },
                { name: 'privacyPolicy', label: 'Privacy policy', type: 'textarea', rows: 6, full: true },
                { name: 'refundPolicy', label: 'Refund / return policy', type: 'textarea', rows: 6, full: true },
              ]}
            />
          ),
        },
        {
          key: 'integrations',
          label: 'Integrations',
          render: () => (
            <div>
              <p className="mb-4 text-sm text-slate-500">API keys live in the server environment (Backend/.env). This list tracks the SOW integrations.</p>
              <ul className="divide-y divide-slate-100">
                {INTEGRATIONS.map(([name, desc]) => (
                  <li key={name} className="flex items-center justify-between py-3">
                    <span><b className="text-slate-900">{name}</b><br /><span className="text-xs text-slate-500">{desc}</span></span>
                    <Badge value="pending" label="Not connected" />
                  </li>
                ))}
              </ul>
            </div>
          ),
        },
      ]}
    />
  )
}
